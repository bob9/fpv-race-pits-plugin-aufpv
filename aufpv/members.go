package aufpv

// Club members are the club's pilots : for each club this
// laptop is signed in to, its members come in as pilots (for walk-ups at check-in), one pilot per person matched by
// AUFPV pilot id and tagged with each of their clubs. They bring their AUFPV defaults — name, usual channel, video
// system, goggles-direct — and, for the caller and the AI commentary, their pronunciation and commentary details.
//
// AUFPV values are defaults: a field changed here (a channel move, a picture-shape fix) is never overwritten by a
// refresh, because each refresh only changes a field that still holds what AUFPV set last time.
//
// The refresh runs between heats — when a heat finishes, before the next is staged, and every few minutes while
// nothing races — never during a running heat (Racing). GET /dronedash/v2/members?since=<as_of> is incremental;
// pilot_ids lists every current member (a person no longer in it is no longer that club's).

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"path"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pronounce"
)

// MembersEvery is how often members are refreshed while nothing races.
var MembersEvery = 5 * time.Minute

// applied is what AUFPV last set on a pilot (a field still holding it may be updated; one changed here is kept).
type applied struct {
	FirstName     string `json:"firstName,omitempty"`
	LastName      string `json:"lastName,omitempty"`
	VideoSystem   string `json:"videoSystem,omitempty"`
	Channel       string `json:"channel,omitempty"`
	GogglesDirect *bool  `json:"gogglesDirect,omitempty"`
	MultiGPID     string `json:"multigpId,omitempty"`
}

// MultiGPLinkKey is the pilot link holding a pilot's MultiGP pilot ID (the app registers them in the club's MultiGP
// race with it, and sends their results).
const MultiGPLinkKey = "multigp"

// isMultiGPID: a MultiGP pilot ID is digits.
func isMultiGPID(s string) bool {
	if s == "" || len(s) > 12 {
		return false
	}
	for _, r := range s {
		if r < '0' || r > '9' {
			return false
		}
	}
	return true
}

// memberRecord is one AUFPV person on this laptop (collection "aufpv-members", doc "u<pilot id>").
type memberRecord struct {
	AUFPVID string   `json:"aufpvId"`
	PilotID string   `json:"pilotId"`
	Clubs   []string `json:"clubs"` // the clubs (ids) they are a member of
	Applied applied  `json:"applied"`
	// Commentary is what they share for commentary (null: opted out).
	Commentary json.RawMessage `json:"commentary,omitempty"`
	Callsign   string          `json:"callsign,omitempty"`
	UpdatedAt  string          `json:"updatedAt,omitempty"`
	// PhotoURL is the member photo already looked at (taken, or left because the pilot has a picture here).
	PhotoURL string `json:"photoUrl,omitempty"`
}

// PhotoStore keeps pilots' photos (pilot media), wired by the app; nil = member photos aren't brought in.
type PhotoStore interface {
	HasPhoto(ctx context.Context, pilot core.ID) bool
	SetPhoto(ctx context.Context, pilot core.ID, data []byte, fileName, source string) error
}

// photoLimit is the largest member photo taken.
const photoLimit = 8 << 20

// memberPhoto brings a member's AUFPV photo to their pilot, only when the pilot has no picture here (one chosen at
// the field always stays). Downloaded once per photo address, without the club's token (it may be on a file server).
func (s *Service) memberPhoto(ctx context.Context, pilot core.ID, callsign, photoURL string, rec *memberRecord) {
	photoURL = strings.TrimSpace(photoURL)
	if s.Photos == nil || photoURL == "" || rec.PhotoURL == photoURL {
		return
	}
	if s.Photos.HasPhoto(ctx, pilot) {
		rec.PhotoURL = photoURL
		return
	}
	u, err := url.Parse(photoURL)
	if err != nil || (u.Scheme != "https" && !(u.Scheme == "http" && isLoopbackHost(u.Hostname()))) {
		return
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
	if err != nil {
		return
	}
	req.Header.Set("User-Agent", "fpv-race-pits/"+s.d.Version)
	hc := s.opt.HTTP
	if hc == nil {
		hc = defaultHTTP(30 * time.Second)
	}
	resp, err := hc.Do(req)
	if err != nil {
		return // offline or unreachable: tried again on the next refresh
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK || !strings.HasPrefix(resp.Header.Get("Content-Type"), "image/") {
		rec.PhotoURL = photoURL // not a picture there: don't ask again until it changes
		return
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, photoLimit+1))
	if err != nil || len(b) > photoLimit {
		return
	}
	if err := s.Photos.SetPhoto(ctx, pilot, b, callsign+path.Ext(u.Path), "aufpv"); err != nil {
		s.log.Debug("aufpv: a member's photo", "pilot", pilot, "err", err)
		return
	}
	rec.PhotoURL = photoURL
}

// memberCursor is a club's feed positions (collection "aufpv-member-cursors", doc = club id): the members feed, and
// the change feed (which starts from a members pull's as_of).
type memberCursor struct {
	Since        string `json:"since"`
	ChangesSince string `json:"changesSince,omitempty"`
	// Feed is the memberFeedVersion the members pull was made with (0 = before versions).
	Feed int `json:"feed,omitempty"`
}

// memberFeedVersion is what each member brings. It goes up when members bring something new, so each club's next
// members pull is a full one: the feed is incremental (?since=), and members whose AUFPV profile hasn't changed since
// would never bring it. 2 = MultiGP pilot IDs.
const memberFeedVersion = 2

// pullSince is where a club's next members pull starts: from the last pull, or from the start when the last was made
// by a version that read less of each member.
func (c memberCursor) pullSince() string {
	if c.Feed < memberFeedVersion {
		return ""
	}
	return c.Since
}

// MembersResult is one refresh.
type MembersResult struct {
	Clubs   int  `json:"clubs"`
	Created int  `json:"created"`
	Updated int  `json:"updated"`
	Linked  int  `json:"linked"`
	Left    int  `json:"left"`
	Waiting bool `json:"waiting,omitempty"` // a heat is running: it waits until the heat is over
}

func memberDoc(id string) string { return "u" + id }

// videoSystemOf maps AUFPV's video system onto the app's (DJI keeps the pilot's own DJI kind when there is one).
func videoSystemOf(aufpv, current string) string {
	switch strings.ToLower(strings.TrimSpace(aufpv)) {
	case "analog":
		return "analog"
	case "hdzero":
		return "hdzero"
	case "walksnail":
		return "walksnail"
	case "dji":
		if strings.HasPrefix(current, "dji") {
			return current
		}
		return "dji-o3"
	}
	return ""
}

func channelID(short string) *core.ID {
	short = strings.ToUpper(strings.TrimSpace(short))
	if short == "" {
		return nil
	}
	for _, c := range core.AllChannels() {
		if c.BandChannelText() == short { // "R3", "F4", "ZR1" (HDZero)…
			id := c.ID
			return &id
		}
	}
	return nil
}

func channelShort(id *core.ID) string {
	if id == nil {
		return ""
	}
	if c, ok := core.ChannelByID(*id); ok {
		return c.BandChannelText()
	}
	return ""
}

// racing reports a heat on the line or running (members wait until it is over).
func (s *Service) racing() bool { return s.Racing != nil && s.Racing() }

// RefreshMembers brings every signed-in club's members in as pilots (never during a running heat).
func (s *Service) RefreshMembers(ctx context.Context) (MembersResult, error) {
	var out MembersResult
	if s.Pilots == nil || !s.Active() {
		return out, nil
	}
	if s.racing() {
		out.Waiting = true
		return out, nil
	}
	st, err := s.load(ctx)
	if err != nil {
		return out, err
	}
	s.membersMu.Lock()
	defer s.membersMu.Unlock()
	var errs []error
	for _, c := range st.targets() {
		if c.Auth != AuthOAuth {
			continue // the members feed is for a signed-in person (a club key gets 403 sign_in_required)
		}
		if s.racing() {
			out.Waiting = true
			break
		}
		if err := s.refreshClubMembers(ctx, c.Credential, &out); err != nil {
			errs = append(errs, err)
		}
		out.Clubs++
	}
	if s.Pronounce != nil {
		s.Pronounce.Flush(ctx, core.NilID) // tell sites what waited (offline before)
	}
	if out.Created+out.Updated+out.Left > 0 {
		s.log.Info("aufpv: club members", "created", out.Created, "updated", out.Updated, "left", out.Left)
	}
	return out, errors.Join(errs...)
}

func (s *Service) refreshClubMembers(ctx context.Context, cred Credential, out *MembersResult) error {
	club := clubIDOf(cred.BaseURL)
	cur, _ := s.memberCursors.Get(ctx, club)
	page, err := s.clientFor(cred).Members(ctx, cur.pullSince())
	if err != nil {
		if signInRequired(err) || IsUnauthorized(err) {
			return nil // no permission to see the members (View Members): nothing to bring in
		}
		return err
	}
	for _, m := range page.Members {
		if err := s.applyMember(ctx, club, m, out); err != nil {
			s.log.Debug("aufpv: a member", "pilot", m.PilotID, "err", err)
		}
	}
	if page.PilotIDs != nil {
		s.dropFormerMembers(ctx, club, page.PilotIDs, out)
	}
	if page.AsOf != "" {
		cur.Since, cur.Feed = page.AsOf, memberFeedVersion
		if cur.ChangesSince == "" {
			cur.ChangesSince = page.AsOf
		}
		_ = s.memberCursors.Put(ctx, club, "", cur)
	}
	return s.refreshClubChanges(ctx, cred, out)
}

// refreshClubChanges reads what changed on the club's site since last time (two-way updates, the laptop as the hub):
// pilots' details (pronunciation and commentary included) are applied now — between heats — and the registrations,
// brackets and lap corrections of the open event come through their own feeds as they always have.
func (s *Service) refreshClubChanges(ctx context.Context, cred Credential, out *MembersResult) error {
	club := clubIDOf(cred.BaseURL)
	cur, _ := s.memberCursors.Get(ctx, club)
	if cur.ChangesSince == "" {
		return nil
	}
	ch, err := s.clientFor(cred).Changes(ctx, cur.ChangesSince, nil)
	if err != nil {
		var he *HTTPError
		if errors.As(err, &he) && (he.Status == 404 || he.Status == 405) || signInRequired(err) || IsUnauthorized(err) {
			return nil // an AUFPV without the change feed, or no permission to read it
		}
		return err
	}
	if !ch.PilotsWithheld {
		for _, m := range ch.Pilots {
			if err := s.applyMember(ctx, club, m, out); err != nil {
				s.log.Debug("aufpv: a changed pilot", "pilot", m.PilotID, "err", err)
			}
		}
	}
	// Registrations and schedule changes of the open event arrive through its registrations long-poll
	// (clubRegistrationsLoop), lap corrections through theirs, and brackets through the bracket sync.
	if ch.AsOf != "" {
		cur.ChangesSince = ch.AsOf
		_ = s.memberCursors.Put(ctx, club, "", cur)
	}
	return nil
}

// applyMember makes or updates the person's one pilot.
func (s *Service) applyMember(ctx context.Context, club string, m Member, out *MembersResult) error {
	if m.PilotID <= 0 {
		return nil
	}
	aid := strconv.Itoa(m.PilotID)
	callsign := firstNonEmpty(m.Callsign, m.Name)
	if callsign == "" {
		return nil
	}
	rec, err := s.members.Get(ctx, memberDoc(aid))
	if err != nil {
		rec = memberRecord{AUFPVID: aid}
	}
	want := applied{FirstName: strings.TrimSpace(m.FirstName), LastName: strings.TrimSpace(m.LastName), Channel: strings.ToUpper(strings.TrimSpace(m.Channel))}
	gd := m.GogglesDirect
	want.GogglesDirect = &gd
	if id := strings.TrimSpace(m.MultiGPPilotID); isMultiGPID(id) {
		want.MultiGPID = id
	}
	pid, ok := s.AppPilotFor(ctx, aid)
	if !ok {
		// A pilot made before this laptop signed in, with the same callsign and no AUFPV person yet: that's them.
		if all, err := s.Pilots.All(ctx); err == nil {
			for _, p := range all {
				if strings.EqualFold(strings.TrimSpace(p.Name), callsign) && strings.TrimSpace(p.Links[PilotLinkKey]) == "" {
					pid, ok = p.ID, true
					out.Linked++
					break
				}
			}
		}
	}
	if !ok {
		np := dto.Pilot{Name: callsign, FirstName: want.FirstName, LastName: want.LastName, TimingSensitivityPercent: 100}
		np.Links = map[string]string{PilotLinkKey: aid}
		if want.MultiGPID != "" {
			np.Links[MultiGPLinkKey] = want.MultiGPID
		}
		if vs := videoSystemOf(m.VideoSystem, ""); vs != "" {
			np.VideoSystem, want.VideoSystem = vs, vs
		}
		np.GogglesDirect = gd
		np.PreferredChannelID = channelID(want.Channel)
		created, err := s.Pilots.Create(ctx, np)
		if err != nil {
			return err
		}
		pid = created.ID
		out.Created++
	} else {
		p, err := s.Pilots.Get(ctx, pid)
		if err != nil {
			return err
		}
		var patch PilotPatch
		changed := false
		// A field is AUFPV's to change while it still holds what AUFPV set last time (or is empty).
		take := func(cur, last, next string) bool { return next != "" && next != cur && (cur == last || cur == "") }
		if take(p.FirstName, rec.Applied.FirstName, want.FirstName) {
			patch.FirstName, changed = &want.FirstName, true
		}
		if take(p.LastName, rec.Applied.LastName, want.LastName) {
			patch.LastName, changed = &want.LastName, true
		}
		if vs := videoSystemOf(m.VideoSystem, p.VideoSystem); vs != "" {
			want.VideoSystem = vs
			last := rec.Applied.VideoSystem
			if last == "" && rec.PilotID == "" {
				last = "analog" // the app's default: a pilot never set up here takes AUFPV's
			}
			if take(p.VideoSystem, last, vs) {
				patch.VideoSystem, changed = &vs, true
			}
		}
		curCh := channelShort(p.PreferredChannelID)
		if take(curCh, rec.Applied.Channel, want.Channel) {
			if id := channelID(want.Channel); id != nil {
				patch.PreferredChannelID, changed = id, true
			}
		}
		if p.GogglesDirect != gd && (rec.Applied.GogglesDirect == nil || *rec.Applied.GogglesDirect == p.GogglesDirect) {
			patch.GogglesDirect, changed = &gd, true
		}
		if p.Links[PilotLinkKey] != aid {
			patch.Links, changed = map[string]string{PilotLinkKey: aid}, true
		}
		if take(strings.TrimSpace(p.Links[MultiGPLinkKey]), rec.Applied.MultiGPID, want.MultiGPID) {
			if patch.Links == nil {
				patch.Links = map[string]string{}
			}
			patch.Links[MultiGPLinkKey], changed = want.MultiGPID, true
		}
		if changed {
			if _, err := s.Pilots.Update(ctx, pid, patch); err != nil {
				return err
			}
			out.Updated++
		}
	}
	s.LinkPilot(ctx, pid, aid)
	s.memberPhoto(ctx, pid, callsign, m.PhotoURL, &rec)
	rec.PilotID, rec.Applied, rec.Callsign, rec.UpdatedAt = pid.String(), want, callsign, m.UpdatedAt
	if !slices.Contains(rec.Clubs, club) {
		rec.Clubs = append(rec.Clubs, club)
	}
	rec.Commentary = m.Commentary
	if err := s.members.Put(ctx, memberDoc(aid), "", rec); err != nil {
		return err
	}
	pron := ""
	if m.Pronunciation != nil {
		pron = m.Pronunciation.Text
	}
	s.rememberCommentary(callsign, m.Commentary, pron)
	// Pronunciation: the laptop is the hub (newest wins; the pilot's own beats an official's on a tie).
	if m.Pronunciation != nil && s.Pronounce != nil {
		if c, ok := pronunciationChange(m.Pronunciation); ok {
			_, _ = s.Pronounce.FromSite(ctx, pid, c)
		}
	}
	return nil
}

// pronunciationChange reads AUFPV's pronunciation.
func pronunciationChange(w *WirePronunciation) (pronounce.Change, bool) {
	at, err := time.Parse(time.RFC3339Nano, strings.TrimSpace(w.UpdatedAt))
	if err != nil {
		return pronounce.Change{}, false
	}
	by := pronounce.ByOfficial
	if w.UpdatedBy == pronounce.ByPilot {
		by = pronounce.ByPilot
	}
	return pronounce.Change{Text: strings.TrimSpace(w.Text), AudioURL: w.AudioURL, UpdatedAt: at.UTC(), UpdatedBy: by, ByName: w.ByName, From: SignInSiteID}, true
}

// dropFormerMembers takes the club off people who are no longer its members (their pilots stay).
func (s *Service) dropFormerMembers(ctx context.Context, club string, ids []int, out *MembersResult) {
	current := map[string]bool{}
	for _, id := range ids {
		current[strconv.Itoa(id)] = true
	}
	all, err := s.members.List(ctx, "")
	if err != nil {
		return
	}
	for _, r := range all {
		if !slices.Contains(r.Clubs, club) || current[r.AUFPVID] {
			continue
		}
		r.Clubs = slices.DeleteFunc(r.Clubs, func(c string) bool { return c == club })
		_ = s.members.Put(ctx, memberDoc(r.AUFPVID), "", r)
		out.Left++
	}
}

// MemberClubs are the clubs (ids) an app pilot is a member of here ("" = not an AUFPV member).
func (s *Service) MemberClubs(ctx context.Context, pilot core.ID) (aufpvID string, clubs []string) {
	all, err := s.members.List(ctx, "")
	if err != nil {
		return "", nil
	}
	for _, r := range all {
		if r.PilotID == pilot.String() {
			return r.AUFPVID, r.Clubs
		}
	}
	return "", nil
}

// rememberCommentary keeps what a pilot shares for commentary (PilotFacts reads it).
func (s *Service) rememberCommentary(callsign string, raw json.RawMessage, pronunciation string) {
	var card map[string]any
	if len(raw) == 0 || string(raw) == "null" || json.Unmarshal(raw, &card) != nil {
		s.profMu.Lock()
		if s.commentary != nil {
			delete(s.commentary, callsignKey(callsign))
		}
		s.profMu.Unlock()
		return
	}
	if v, _ := card["pronunciation"].(string); strings.TrimSpace(v) == "" && strings.TrimSpace(pronunciation) != "" {
		card["pronunciation"] = pronunciation // how to say their name, as the laptop keeps it
	}
	s.profMu.Lock()
	if s.commentary == nil {
		s.commentary = map[string]map[string]any{}
	}
	s.commentary[callsignKey(callsign)] = card
	s.profMu.Unlock()
}

// membersLoop refreshes members between heats: when a heat finishes, and every MembersEvery while nothing races.
func (s *Service) membersLoop(ctx context.Context) {
	sub := s.d.Bus.Subscribe(64, func(t string) bool { return t == "race.state" || t == "account.status" })
	defer sub.Close()
	t := time.NewTicker(MembersEvery)
	defer t.Stop()
	due := true
	run := func() {
		if !s.SignedIn(ctx) {
			return
		}
		res, err := s.RefreshMembers(ctx)
		due = res.Waiting || err != nil
		if err != nil {
			s.log.Debug("aufpv: members", "err", err)
		}
	}
	run()
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			run()
		case m := <-sub.C:
			// A heat finished (or the laptop signed in): if a refresh is due, now is between heats.
			if m.Topic == "account.status" {
				due = true
			}
			if due && !s.racing() {
				run()
			}
		}
	}
}

// PronunciationSink sends a pronunciation change made here (or on fpv-race-pits.com) to AUFPV, for every signed-in
// club the pilot is a member of. Only the text: the pilot's own recording is theirs (AUFPV records who changed it).
func (s *Service) PronunciationSink(ctx context.Context, pilot core.ID, c pronounce.Change) (bool, *pronounce.Change, error) {
	aid, clubs := s.MemberClubs(ctx, pilot)
	n, _ := strconv.Atoi(aid)
	if n <= 0 || len(clubs) == 0 || !s.Active() {
		return false, nil, pronounce.ErrNotThere
	}
	st, err := s.load(ctx)
	if err != nil {
		return false, nil, err
	}
	var (
		applied, sent bool
		now           *pronounce.Change
		lastErr       error
	)
	for _, club := range clubs {
		_, sc := st.savedClub(club)
		if sc == nil || sc.Auth != AuthOAuth {
			continue
		}
		text := c.Text
		res, err := s.clientFor(sc.Credential).PutPronunciation(ctx, n, PronunciationPut{Text: &text,
			UpdatedAt: c.UpdatedAt.UTC().Format(time.RFC3339Nano), UpdatedBy: c.UpdatedBy, ByName: c.ByName})
		if err != nil {
			if !IsPermanent(err) {
				lastErr = err
			}
			continue
		}
		sent = true
		applied = applied || res.Applied
		if res.Pronunciation != nil {
			if pc, ok := pronunciationChange(res.Pronunciation); ok && (now == nil || pronounce.Wins(pc, *now)) {
				now = &pc
			}
		}
	}
	if !sent {
		if lastErr != nil {
			return false, nil, lastErr
		}
		return false, nil, pronounce.ErrNotThere
	}
	return applied, now, nil
}
