package aufpv

// The meeting's ▶ Watch links on AUFPV. fpv-race-pits streams the meeting to YouTube itself and places every heat
// in the video (off-air gaps, the operator's nudges and anchors, reruns), so it has the right link for each heat,
// live and afterwards. This sends that whole set — the meeting's stream and every heat's link — to AUFPV
// (POST /dronedash/v2/watch-links), again whenever any of it changes: a heat starts or ends, the operator nudges or
// anchors, a heat video finishes uploading, the broadcast goes live or ends. The set is idempotent (never a delta),
// so a resend is harmless and a missed one is made good by the next.
//
// What is sent is what the app's club-site watch links say (GET /clubsite/watch-links: the best link of each heat,
// the app's own stream first, else the heat's own video), YouTube links only, plus the event's broadcast
// (GET /stream/broadcasts). AUFPV keeps a link a person set on the website; the laptop's links fill the rest.
//
// AUFPV may not take them yet: a site older than this plugin answers 404 (no such route), and a meeting whose
// results haven't gone up answers 404 unknown-meeting. Neither is a connection problem, so the item waits
// (QueueItem.Waiting) without holding anything else back, and goes again after Options.WatchRetry or, for the
// meeting, as soon as its results have gone up. Heats AUFPV doesn't have yet go again after the next results push.

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// KindWatchLinks is a meeting's ▶ Watch links (one queue item per event).
const KindWatchLinks = "watch-links"

// streamStatusTopic is the app's broadcast status (StatusEvent: broadcastId, status, stats — sent with fresh stats
// too, so only a change of status counts).
const streamStatusTopic = "stream.status"

// watchTopics move a heat's link: the app stamps it when the heat starts (race.start, race.state), moves it on a
// nudge, an anchor or an off-air gap, and adds the heat's video when its upload finishes (race.videoLink).
var watchTopics = map[string]bool{"race.videoLink": true, "race.start": true, "race.state": true, "race.updated": true}

func watchTopic(topic string) bool { return watchTopics[topic] }

// WatchLinksPush is the body of POST /dronedash/v2/watch-links.
type WatchLinksPush struct {
	Event  string            `json:"event"` // the event's id here (the snapshot's event id)
	Stream *WatchLinksStream `json:"stream,omitempty"`
	Heats  []WatchLinksHeat  `json:"heats"`
}

// WatchLinksStream is the meeting's broadcast: its watch page and when it went live (this laptop's clock).
type WatchLinksStream struct {
	URL       string     `json:"url"`
	StartedAt *time.Time `json:"startedAt,omitempty"`
}

// WatchLinksHeat is one heat's link: the race's id here, the link, and where the heat starts in the video.
type WatchLinksHeat struct {
	Race     string `json:"race"`
	URL      string `json:"url"`
	OffsetMs *int64 `json:"offsetMs,omitempty"`
}

// WatchLinksResult is AUFPV's answer.
type WatchLinksResult struct {
	Meeting int      `json:"meeting"`
	Linked  int      `json:"linked"`  // heats carrying this laptop's link
	Changed int      `json:"changed"` // links this push wrote
	Kept    int      `json:"kept"`    // heats whose link a person set on the website (kept)
	Cleared int      `json:"cleared"` // this laptop's links taken off heats it no longer lists
	Unknown []string `json:"unknown,omitempty"`
	Invalid []string `json:"invalid,omitempty"`
	Stream  string   `json:"stream,omitempty"` // set, unchanged, kept (a person's), cleared
}

// WatchLinksNotYet is AUFPV not taking video links yet (a 404): Reason "aufpv" (the site has no such route: it's
// older than this plugin) or "meeting" (the meeting's results aren't there yet).
type WatchLinksNotYet struct {
	Reason string
}

func (e *WatchLinksNotYet) Error() string {
	if e.Reason == "meeting" {
		return i18n.Mark("Video links wait for this meeting’s results to reach AUFPV.")
	}
	return i18n.Mark("This AUFPV site doesn’t take video links yet. They go up once it does.")
}

// PushWatchLinks sends a meeting's links (POST /dronedash/v2/watch-links).
func (c *Client) PushWatchLinks(ctx context.Context, p WatchLinksPush) (WatchLinksResult, error) {
	var out WatchLinksResult
	b, err := json.Marshal(p)
	if err != nil {
		return out, err
	}
	req, err := c.newRequest(ctx, http.MethodPost, "/dronedash/v2/watch-links", bytes.NewReader(b))
	if err != nil {
		return out, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return out, err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		var re RemoteError
		if json.Unmarshal(raw, &re) == nil && re.Code == "unknown-meeting" {
			return out, &WatchLinksNotYet{Reason: "meeting"}
		}
		return out, &WatchLinksNotYet{Reason: "aufpv"}
	}
	if resp.StatusCode/100 != 2 {
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		var re RemoteError
		if json.Unmarshal(raw, &re) == nil && re.Message != "" {
			return out, &HTTPError{Status: resp.StatusCode, Body: re.Message}
		}
		return out, &HTTPError{Status: resp.StatusCode, Body: strings.TrimSpace(string(raw))}
	}
	return out, json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&out)
}

// watchState is the service's in-memory side of video links (under Service.mu).
type watchState struct {
	dirty  map[core.ID]bool  // events whose links may have changed (debounced, flushDirty)
	force  map[core.ID]bool  // events to send even when the set is the one last sent
	status map[string]string // broadcast id → its last status (stream.status)
}

// watchSent is the last set AUFPV took for an event (collection aufpv-watch-links, by event id).
type watchSent struct {
	Sig     string    `json:"sig"`
	Base    string    `json:"base"` // the AUFPV site it went to
	At      time.Time `json:"at"`
	Meeting int       `json:"meeting"`
	Heats   int       `json:"heats"` // heats in the set
	Linked  int       `json:"linked"`
	Kept    int       `json:"kept"`
	// Unknown are heats AUFPV didn't have yet: the set goes again once a results push carries one of them.
	Unknown []string `json:"unknown,omitempty"`
}

func (s *Service) watchSentDocs() *store.Collection[watchSent] {
	return store.NewCollection[watchSent](s.d.Store, "aufpv-watch-links")
}

// watchGoesUp: an event's video links go to AUFPV when its results do, and also when the club website posts the
// results (the website doesn't carry video links; like brackets, they go from here either way).
func (s *Service) watchGoesUp(ctx context.Context, ev core.ID) bool {
	return s.bracketsGoUp(ctx, ev)
}

// observeWatch marks an event's links to go up after the debounce.
func (s *Service) observeWatch(ctx context.Context, ev core.ID) {
	if ev == core.NilID || !s.watchGoesUp(ctx, ev) {
		return
	}
	s.mu.Lock()
	if s.watch.dirty == nil {
		s.watch.dirty = map[core.ID]bool{}
	}
	s.watch.dirty[ev] = true
	if s.debounce == nil {
		s.debounce = s.clk.AfterFunc(s.opt.Debounce, func() { s.flushDirty(ctx) })
	}
	s.mu.Unlock()
}

// CatchUpWatch puts every AUFPV event's ▶ Watch links up once when the plugin starts (an update or a restart), so
// meetings streamed before their links went to AUFPV get them too: the open event and every event linked to AUFPV.
// A set AUFPV already has isn't sent again (watchSent), and an event with no links says nothing.
func (s *Service) CatchUpWatch(ctx context.Context) {
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled || !st.AutoPush {
		return
	}
	evs := map[core.ID]bool{}
	if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
		evs[a.EventID] = true
	}
	if links, err := s.links.List(ctx, ""); err == nil {
		for _, l := range links {
			if l.PlatformID != PlatformID {
				continue
			}
			if ev, err := parseID(l.EventID); err == nil && ev != core.NilID {
				evs[ev] = true
			}
		}
	}
	for ev := range evs {
		s.observeWatch(ctx, ev)
	}
}

// observeStream follows the broadcast's status: going live, ending or failing changes the meeting's stream (and
// the links stamped while it ran). The open event's links go up.
func (s *Service) observeStream(ctx context.Context, m bus.Message) {
	var ev struct {
		BroadcastID string `json:"broadcastId"`
		Status      string `json:"status"`
	}
	if json.Unmarshal(m.Data, &ev) != nil || ev.BroadcastID == "" || ev.Status == "" {
		return
	}
	s.mu.Lock()
	if s.watch.status == nil {
		s.watch.status = map[string]string{}
	}
	changed := s.watch.status[ev.BroadcastID] != ev.Status
	s.watch.status[ev.BroadcastID] = ev.Status
	s.mu.Unlock()
	if !changed {
		return
	}
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled || !st.AutoPush {
		return
	}
	if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
		s.observeWatch(ctx, a.EventID)
	}
}

// resultsWentUp: a results push for the item's event reached AUFPV carrying races, so the meeting and those heats
// are there. Video links waiting for the meeting go now, and a set that named one of those heats before AUFPV had
// it goes again.
func (s *Service) resultsWentUp(ctx context.Context, it QueueItem, races []string) {
	if it.EventID == nil {
		return
	}
	ev, err := parseID(*it.EventID)
	if err != nil {
		return
	}
	woke := false
	items, _ := s.queue.List(ctx, "")
	for _, q := range items {
		if q.Kind == KindWatchLinks && q.Status == StatusPending && q.Waiting == "meeting" && q.EventID != nil && *q.EventID == *it.EventID {
			_, _ = s.queue.Update(ctx, q.ID, func(q *QueueItem) error { q.NextAttemptAt = nil; return nil })
			woke = true
		}
	}
	again := false
	if last, err := s.watchSentDocs().Get(ctx, ev.String()); err == nil && len(last.Unknown) > 0 {
		carried := map[string]bool{}
		for _, r := range races {
			carried[r] = true
		}
		for _, u := range last.Unknown {
			again = again || carried[u]
		}
	}
	if again {
		s.mu.Lock()
		if s.watch.force == nil {
			s.watch.force = map[core.ID]bool{}
		}
		s.watch.force[ev] = true
		s.mu.Unlock()
		_, _ = s.Enqueue(ctx, KindWatchLinks, ev, core.NilID, nil)
	} else if woke {
		s.poke()
	}
}

// appWatchLink is an item of the app's GET /clubsite/watch-links.
type appWatchLink struct {
	RaceID   string `json:"raceId"`
	URL      string `json:"url"`
	VideoID  string `json:"videoId"`
	OffsetMs *int64 `json:"offsetMs"`
}

// appBroadcast is what the links need of the app's GET /stream/broadcasts items.
type appBroadcast struct {
	Status    string  `json:"status"`
	WatchURL  *string `json:"watchUrl"`
	WatchURLs []struct {
		URL string `json:"url"`
	} `json:"watchUrls"`
	StartedAt *time.Time `json:"startedAt"`
}

// youTubeID is a YouTube link's video id ("" for anything else).
func youTubeID(raw string) string {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil {
		return ""
	}
	host := strings.TrimPrefix(strings.ToLower(u.Hostname()), "www.")
	host = strings.TrimPrefix(host, "m.")
	switch host {
	case "youtu.be":
		return strings.Trim(u.Path, "/")
	case "youtube.com", "music.youtube.com":
		if v := u.Query().Get("v"); v != "" {
			return v
		}
		for _, p := range []string{"/live/", "/embed/", "/shorts/"} {
			if rest, ok := strings.CutPrefix(u.Path, p); ok {
				return strings.Trim(rest, "/")
			}
		}
	}
	return ""
}

// videoIDs are a broadcast's YouTube videos.
func (b appBroadcast) videoIDs() []string {
	var out []string
	for _, w := range b.WatchURLs {
		if id := youTubeID(w.URL); id != "" {
			out = append(out, id)
		}
	}
	if b.WatchURL != nil {
		if id := youTubeID(*b.WatchURL); id != "" {
			out = append(out, id)
		}
	}
	sort.Strings(out)
	return out
}

// watchLinksFor reads the event's set from the app. Any read that fails fails the whole set (it is never sent in
// part): the item tries again.
func (s *Service) watchLinksFor(ctx context.Context, ev core.ID) (WatchLinksPush, error) {
	push := WatchLinksPush{Event: ev.String(), Heats: []WatchLinksHeat{}}
	var links []appWatchLink
	if err := s.d.Host.API(ctx, http.MethodGet, "/clubsite/watch-links?eventId="+ev.String(), nil, &links); err != nil {
		if frp.Status(err) == http.StatusNotFound {
			return push, store.ErrNotFound // the event is gone
		}
		return push, err
	}
	inLinks := map[string]bool{}
	for _, l := range links {
		if l.VideoID == "" || l.URL == "" || l.RaceID == "" {
			continue // YouTube links only: AUFPV plays them in the page, live and afterwards
		}
		push.Heats = append(push.Heats, WatchLinksHeat{Race: l.RaceID, URL: l.URL, OffsetMs: l.OffsetMs})
		inLinks[l.VideoID] = true
	}
	sort.Slice(push.Heats, func(i, j int) bool { return push.Heats[i].Race < push.Heats[j].Race })

	// The meeting's stream: the event's broadcast that is on air, else the one that went live last.
	var page struct {
		Items []appBroadcast `json:"items"`
	}
	err := s.d.Host.API(ctx, http.MethodGet, "/stream/broadcasts?limit=100&eventId="+url.QueryEscape(ev.String()), nil, &page)
	switch st := frp.Status(err); {
	case err == nil:
	case st == http.StatusNotFound || st == http.StatusForbidden || st == http.StatusUnauthorized:
		return push, nil // no streaming here (or not for this plugin): the heats go, the stream stays as AUFPV has it
	default:
		return push, err
	}
	var best *appBroadcast
	for i := range page.Items {
		b := &page.Items[i]
		if b.StartedAt == nil || len(b.videoIDs()) == 0 {
			continue // never went live
		}
		if best == nil {
			best = b
			continue
		}
		bLive, bestLive := b.Status == "live", best.Status == "live"
		if bLive != bestLive {
			if bLive {
				best = b
			}
			continue
		}
		if b.StartedAt.After(*best.StartedAt) {
			best = b
		}
	}
	if best != nil {
		ids := best.videoIDs()
		vid := ids[0]
		for _, id := range ids { // the video the heats link, when the broadcast went to more than one channel
			if inLinks[id] {
				vid = id
				break
			}
		}
		started := best.StartedAt.UTC()
		push.Stream = &WatchLinksStream{URL: "https://www.youtube.com/watch?v=" + vid, StartedAt: &started}
	}
	return push, nil
}

// sendWatchLinks sends the item's event's set, unless AUFPV already has exactly it. It reports the body's size and
// whether nothing changed.
func (s *Service) sendWatchLinks(ctx context.Context, c *Client, it QueueItem) (int64, bool, error) {
	if it.EventID == nil {
		return 0, false, store.ErrNotFound
	}
	ev, err := parseID(*it.EventID)
	if err != nil {
		return 0, false, store.ErrNotFound
	}
	push, err := s.watchLinksFor(ctx, ev)
	if err != nil {
		return 0, false, err
	}
	body, err := json.Marshal(push)
	if err != nil {
		return 0, false, err
	}
	sig := string(body)
	s.mu.Lock()
	force := s.watch.force[ev]
	delete(s.watch.force, ev)
	s.mu.Unlock()
	last, lerr := s.watchSentDocs().Get(ctx, ev.String())
	// AUFPV has this set. One that named heats AUFPV hadn't got goes again on the next change, in case their results
	// went up before AUFPV's answer was recorded (resultsWentUp sends it as soon as a results push carries them).
	if lerr == nil && !force && last.Sig == sig && last.Base == c.Base && len(last.Unknown) == 0 {
		return 0, true, nil
	}
	if lerr != nil && len(push.Heats) == 0 && push.Stream == nil {
		return 0, true, nil // nothing to say, and nothing was ever said
	}
	res, err := c.PushWatchLinks(ctx, push)
	if err != nil {
		return int64(len(body)), false, err
	}
	// Heats AUFPV doesn't have yet (their results are on the way) are remembered: the set goes again when a results
	// push carries one of them (resultsWentUp).
	rec := watchSent{Sig: sig, Base: c.Base, At: s.now(), Meeting: res.Meeting, Heats: len(push.Heats), Linked: res.Linked,
		Kept: res.Kept, Unknown: res.Unknown}
	if err := s.watchSentDocs().Put(ctx, ev.String(), ev.String(), rec); err != nil {
		s.log.Warn("aufpv: remember video links", "err", err)
	}
	return int64(len(body)), res.Changed == 0 && res.Cleared == 0 && (res.Stream == "" || res.Stream == "unchanged" || res.Stream == "kept"), nil
}

// WatchLinksStatus is an event's video links on AUFPV, for its status line.
type WatchLinksStatus struct {
	EventID string     `json:"eventId"`
	State   string     `json:"state"` // "" (none) | sent | sending | waiting
	Summary string     `json:"summary,omitempty"`
	SentAt  *time.Time `json:"sentAt,omitempty"`
	Heats   int        `json:"heats"` // heats in the last set AUFPV took
	Kept    int        `json:"kept"`  // of those, heats whose link a person set on the website (kept there)
}

// WatchLinksStatus says how an event's video links stand on AUFPV, in the reader's language.
func (s *Service) WatchLinksStatus(ctx context.Context, ev core.ID) WatchLinksStatus {
	lang := s.lang(ctx)
	out := WatchLinksStatus{EventID: ev.String()}
	last, err := s.watchSentDocs().Get(ctx, ev.String())
	if err == nil {
		at := last.At
		out.State, out.SentAt, out.Heats, out.Kept = "sent", &at, last.Heats, last.Kept
		out.Summary = i18n.T(lang, "{count, plural, one {Video links: # heat on AUFPV} other {Video links: # heats on AUFPV}}", "count", last.Heats)
		if last.Kept > 0 {
			out.Summary += " · " + i18n.T(lang, "{count, plural, one {# set on the website is kept} other {# set on the website are kept}}", "count", last.Kept)
		}
	}
	items, _ := s.queue.List(ctx, "")
	for _, q := range items {
		if q.Kind != KindWatchLinks || q.EventID == nil || *q.EventID != ev.String() || (q.Status != StatusPending && q.Status != StatusSending) {
			continue
		}
		switch q.Waiting {
		case "meeting":
			out.State, out.Summary = "waiting", i18n.T(lang, "Video links go to AUFPV once this meeting’s results are there")
		case "aufpv":
			out.State, out.Summary = "waiting", i18n.T(lang, "Video links wait for AUFPV: this site doesn’t take them yet")
		default:
			if out.State == "" {
				out.State, out.Summary = "sending", i18n.T(lang, "Video links: sending to AUFPV")
			}
		}
	}
	return out
}
