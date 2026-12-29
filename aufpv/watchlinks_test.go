package aufpv_test

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/url"
	"sort"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/fakeaufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/clock"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/race"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/settings"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/rpc"
)

// fakeHost is fpv-race-pits as far as the video links need it: the plugin's KV storage, the event and its races,
// the active event, the club-site watch links and the broadcasts.
type fakeHost struct {
	mu         sync.Mutex
	kv         map[string]map[string]protocol.KVDoc
	events     map[core.ID]core.Event
	races      map[core.ID][]core.Race
	active     core.ID
	watch      map[core.ID][]map[string]any // GET /clubsite/watch-links, by event
	broadcasts map[core.ID][]map[string]any // GET /stream/broadcasts, by event
	apiCalls   []string
	looks      map[string]json.RawMessage // PUT /club-looks/{lookId} (clublooks_test.go); nil = an app without club looks
}

func newFakeHost() *fakeHost {
	return &fakeHost{kv: map[string]map[string]protocol.KVDoc{}, events: map[core.ID]core.Event{}, races: map[core.ID][]core.Race{},
		watch: map[core.ID][]map[string]any{}, broadcasts: map[core.ID][]map[string]any{}}
}

func answer(v, out any) error {
	if out == nil {
		return nil
	}
	raw, err := json.Marshal(v)
	if err != nil {
		return err
	}
	return json.Unmarshal(raw, out)
}

func notFound() error { return rpc.Errorf(rpc.CodeNotFound, "not found") }

func (h *fakeHost) Call(_ context.Context, method string, params, result any) error {
	raw, _ := json.Marshal(params)
	h.mu.Lock()
	defer h.mu.Unlock()
	switch method {
	case protocol.MethodKVGet:
		var k protocol.KVKey
		_ = json.Unmarshal(raw, &k)
		d, ok := h.kv[k.Collection][k.ID]
		if !ok {
			return notFound()
		}
		return answer(d, result)
	case protocol.MethodKVPut:
		var p protocol.KVPutParams
		_ = json.Unmarshal(raw, &p)
		if h.kv[p.Collection] == nil {
			h.kv[p.Collection] = map[string]protocol.KVDoc{}
		}
		cur, ok := h.kv[p.Collection][p.ID]
		if p.Version != nil && ((*p.Version == 0 && ok) || (*p.Version != 0 && (!ok || cur.Version != *p.Version))) {
			return rpc.Errorf(rpc.CodeInvalidState, "changed meanwhile")
		}
		h.kv[p.Collection][p.ID] = protocol.KVDoc{Collection: p.Collection, ID: p.ID, EventID: p.EventID, Version: cur.Version + 1,
			UpdatedAt: time.Now(), Data: p.Data}
		return answer(protocol.KVPutResult{Version: cur.Version + 1}, result)
	case protocol.MethodKVDelete:
		var k protocol.KVKey
		_ = json.Unmarshal(raw, &k)
		delete(h.kv[k.Collection], k.ID)
		return nil
	case protocol.MethodKVList:
		var p protocol.KVListParams
		_ = json.Unmarshal(raw, &p)
		var docs []protocol.KVDoc
		for _, d := range h.kv[p.Collection] {
			if p.EventID == "" || d.EventID == p.EventID {
				docs = append(docs, d)
			}
		}
		sort.Slice(docs, func(i, j int) bool { return docs[i].ID < docs[j].ID })
		return answer(protocol.KVListResult{Docs: docs}, result)
	case protocol.MethodStoreGetEvent:
		var p protocol.IDParams
		_ = json.Unmarshal(raw, &p)
		ev, ok := h.events[uuidOf(p.ID)]
		if !ok {
			return notFound()
		}
		return answer(ev, result)
	case protocol.MethodStoreListRaces:
		var p protocol.IDParams
		_ = json.Unmarshal(raw, &p)
		return answer(append([]core.Race{}, h.races[uuidOf(p.ID)]...), result)
	case protocol.MethodStoreGetRace:
		var p protocol.IDParams
		_ = json.Unmarshal(raw, &p)
		for _, rs := range h.races {
			for _, r := range rs {
				if r.ID.String() == p.ID {
					return answer(r, result)
				}
			}
		}
		return notFound()
	case protocol.MethodStoreListRounds, protocol.MethodStoreListResults, protocol.MethodStoreListPilots, protocol.MethodStoreListStages:
		return answer([]any{}, result)
	case protocol.MethodBusPublish:
		return nil
	}
	return notFound()
}

func uuidOf(s string) core.ID {
	var id core.ID
	_ = id.UnmarshalText([]byte(s))
	return id
}

func (h *fakeHost) Notify(context.Context, string, any) error { return nil }
func (h *fakeHost) Topic(name string) string                  { return "plugin.test." + name }
func (h *fakeHost) APIRaw(context.Context, string, string, string, []byte, any) error {
	return &frp.APIError{Status: 404}
}

func (h *fakeHost) API(_ context.Context, method, path string, body, out any) error {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.apiCalls = append(h.apiCalls, method+" "+path)
	u, _ := url.Parse(path)
	ev := uuidOf(u.Query().Get("eventId"))
	switch {
	case method == "GET" && u.Path == "/active-event":
		if h.active == core.NilID {
			return &frp.APIError{Status: 404}
		}
		return answer(map[string]any{"eventId": h.active}, out)
	case method == "GET" && u.Path == "/clubsite/watch-links":
		if _, ok := h.events[ev]; !ok {
			return &frp.APIError{Status: 404}
		}
		return answer(append([]map[string]any{}, h.watch[ev]...), out)
	case method == "GET" && u.Path == "/stream/broadcasts":
		return answer(map[string]any{"items": append([]map[string]any{}, h.broadcasts[ev]...)}, out)
	case strings.HasPrefix(u.Path, "/club-looks/") && h.looks != nil:
		id := strings.TrimPrefix(u.Path, "/club-looks/")
		switch method {
		case "PUT":
			raw, _ := json.Marshal(body)
			h.looks[id] = raw
			return nil
		case "DELETE":
			if _, ok := h.looks[id]; !ok {
				return &frp.APIError{Status: 404}
			}
			delete(h.looks, id)
			return nil
		}
	}
	return &frp.APIError{Status: 404}
}

func (h *fakeHost) set(fn func()) {
	h.mu.Lock()
	defer h.mu.Unlock()
	fn()
}

// rig is the service over a fake fpv-race-pits and a fake AUFPV, with a hand-driven clock.
type rig struct {
	t   *testing.T
	ctx context.Context
	h   *fakeHost
	f   *fakeaufpv.Server
	clk *clock.Fake
	s   *aufpv.Service
}

func newRig(t *testing.T) *rig {
	t.Helper()
	f := fakeaufpv.New()
	if err := f.Listen("127.0.0.1:0"); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(f.Close)
	f.AddToken("ddi_watch_test")
	h := newFakeHost()
	link, _ := json.Marshal(map[string]any{"enabled": true, "autoPush": true,
		"credential": map[string]any{"base_url": f.URL, "token": "ddi_watch_test", "club_name": "Riverside FPV", "computer_name": "Test"}})
	h.kv["platforms"] = map[string]protocol.KVDoc{"aufpv": {Collection: "platforms", ID: "aufpv", Version: 1, Data: link}}
	clk := clock.NewFake(time.Date(2026, 12, 12, 1, 0, 0, 0, time.UTC))
	st := store.New(h)
	d := deps.Deps{Host: h, Store: st, Bus: bus.New(h), Clock: clk, Logger: slog.New(slog.NewTextHandler(io.Discard, nil)),
		Settings: settings.New(h, func() string { return "en" }), Race: race.NewEngine(h, st)}
	s := aufpv.New(d, aufpv.Options{Debounce: time.Second, WatchRetry: time.Minute, Hostname: func() string { return "Test" }})
	return &rig{t: t, ctx: t.Context(), h: h, f: f, clk: clk, s: s}
}

// event adds an event with n races and makes it the active one.
func (r *rig) event(name string, n int) (core.ID, []core.ID) {
	ev := core.NewID()
	var ids []core.ID
	r.h.set(func() {
		r.h.events[ev] = core.Event{Base: core.Base{ID: ev}, Name: name}
		for i := 0; i < n; i++ {
			id := core.NewID()
			ids = append(ids, id)
			r.h.races[ev] = append(r.h.races[ev], core.Race{Base: core.Base{ID: id}, EventID: ev, Number: i + 1})
		}
		r.h.active = ev
	})
	return ev, ids
}

func (r *rig) link(ev, race core.ID, videoID string, offsetMs int64) {
	r.h.set(func() {
		l := map[string]any{"raceId": race.String(), "url": "https://youtu.be/" + videoID + "?t=" + itoa(offsetMs/1000),
			"videoId": videoID, "offsetMs": offsetMs, "title": "▶ Watch on YouTube", "source": "app"}
		list := r.h.watch[ev][:0:0]
		for _, x := range r.h.watch[ev] {
			if x["raceId"] != race.String() {
				list = append(list, x)
			}
		}
		r.h.watch[ev] = append(list, l)
	})
}

func itoa(n int64) string { b, _ := json.Marshal(n); return string(b) }

// observe delivers a bus message and lets the debounce run.
func (r *rig) observe(topic string, data any) {
	raw, _ := json.Marshal(data)
	r.s.Observe(r.ctx, bus.Message{Topic: topic, Data: raw, Time: r.clk.Now()})
	r.clk.Advance(2 * time.Second)
}

func (r *rig) item(ev core.ID) aufpv.QueueItem {
	r.t.Helper()
	items, err := r.s.Queue(r.ctx, "")
	if err != nil {
		r.t.Fatal(err)
	}
	for _, it := range items {
		if it.Kind == aufpv.KindWatchLinks && it.EventID != nil && *it.EventID == ev.String() {
			return it
		}
	}
	r.t.Fatalf("no video links item for %s in %+v", ev, items)
	return aufpv.QueueItem{}
}

func countKind(items []aufpv.QueueItem, kind string) int {
	n := 0
	for _, it := range items {
		if it.Kind == kind {
			n++
		}
	}
	return n
}

// TestWatchLinksReachAUFPV: a meeting's ▶ Watch links go to AUFPV as a whole set — before AUFPV has the route they
// wait without holding the results back, they go once it has, a resend of the same set says nothing, a nudge goes
// again, links wait for a meeting AUFPV hasn't got and for heats it hasn't got yet, and the broadcast's status
// counts only when it changes.
func TestWatchLinksReachAUFPV(t *testing.T) {
	r := newRig(t)
	ev, races := r.event("Club Day", 2)
	r.link(ev, races[0], "abcdefghijk", 597_400)
	r.h.set(func() { // heat 2's only link is a local recording: not for AUFPV
		r.h.watch[ev] = append(r.h.watch[ev], map[string]any{"raceId": races[1].String(), "url": "http://192.168.1.5:8068/v.mp4", "videoId": ""})
	})
	live := time.Date(2026, 12, 12, 0, 50, 0, 0, time.UTC)
	r.h.set(func() {
		r.h.broadcasts[ev] = []map[string]any{
			{"id": "old", "status": "complete", "startedAt": live.Add(-24 * time.Hour), "watchUrls": []map[string]any{{"url": "https://www.youtube.com/watch?v=yesterday01"}}},
			{"id": "b1", "status": "live", "startedAt": live, "watchUrls": []map[string]any{{"url": "https://www.youtube.com/watch?v=abcdefghijk"}}},
			{"id": "draft", "status": "ready", "watchUrls": []map[string]any{{"url": "https://www.youtube.com/watch?v=notlive0001"}}},
		}
	})

	// 1. An AUFPV from before video links: the links wait, the results don't.
	r.f.SetNoWatchLinks(true)
	r.observe("race.videoLink", map[string]any{"op": "add", "raceId": races[0].String()})
	r.s.Flush(r.ctx)
	if n := len(r.f.Ingests()); n != 1 {
		t.Fatalf("results pushes = %d, want 1", n)
	}
	it := r.item(ev)
	if it.Status != aufpv.StatusPending || it.Waiting != "aufpv" || it.NextAttemptAt == nil {
		t.Fatalf("links on an older AUFPV: %+v", it)
	}
	if p, _ := r.s.Platform(r.ctx); p.Status.QueueLength != 0 || p.VideoLinks == nil || p.VideoLinks.State != "waiting" {
		t.Fatalf("waiting links must not read as unsent results: %+v %+v", p.Status, p.VideoLinks)
	}
	if _, err := r.s.Enqueue(r.ctx, aufpv.KindSnapshot, ev, core.NilID, nil); err != nil {
		t.Fatal(err)
	}
	r.s.Flush(r.ctx)
	if n := len(r.f.Ingests()); n != 2 {
		t.Fatalf("a results push queued after the waiting links must still go: %d pushes", n)
	}

	// 2. AUFPV is updated: the links go on the next try.
	r.f.SetNoWatchLinks(false)
	r.clk.Advance(time.Minute)
	r.s.Flush(r.ctx)
	pushes := r.f.WatchLinks()
	if len(pushes) != 1 {
		t.Fatalf("pushes = %d, want 1", len(pushes))
	}
	p := pushes[0]
	if p.Event != ev.String() || len(p.Heats) != 1 || p.Heats[0].Race != races[0].String() || p.Heats[0].OffsetMs == nil || *p.Heats[0].OffsetMs != 597_400 ||
		!strings.Contains(p.Heats[0].URL, "abcdefghijk") {
		t.Fatalf("heats = %+v", p.Heats)
	}
	if p.Stream == nil || p.Stream.URL != "https://www.youtube.com/watch?v=abcdefghijk" || p.Stream.StartedAt == nil || !p.Stream.StartedAt.Equal(live) {
		t.Fatalf("stream = %+v (the live broadcast, not yesterday's or one never live)", p.Stream)
	}
	if it := r.item(ev); it.Status != aufpv.StatusSent || it.Waiting != "" {
		t.Fatalf("after sending: %+v", it)
	}
	if st := r.s.WatchLinksStatus(r.ctx, ev); st.State != "sent" || st.Heats != 1 || !strings.Contains(st.Summary, "1 heat") {
		t.Fatalf("status = %+v", st)
	}

	// 3. A heat starting with nothing moved: the same set isn't sent again.
	r.observe("race.state", map[string]any{"state": "running"})
	r.s.Flush(r.ctx)
	if n := len(r.f.WatchLinks()); n != 1 {
		t.Fatalf("an unchanged set was sent again (%d pushes)", n)
	}

	// 4. The operator nudges: the moved link goes.
	r.link(ev, races[0], "abcdefghijk", 601_000)
	r.observe("race.videoLink", map[string]any{"op": "update", "raceId": races[0].String()})
	r.s.Flush(r.ctx)
	pushes = r.f.WatchLinks()
	if len(pushes) != 2 || *pushes[1].Heats[0].OffsetMs != 601_000 {
		t.Fatalf("nudge: %d pushes, last %+v", len(pushes), pushes[len(pushes)-1].Heats)
	}

	// 5. The broadcast's status: a change sends, fresh stats with the same status don't.
	before, _ := r.s.Queue(r.ctx, "")
	r.observe("stream.status", map[string]any{"broadcastId": "b1", "status": "live"})
	r.s.Flush(r.ctx)
	mid, _ := r.s.Queue(r.ctx, "")
	r.observe("stream.status", map[string]any{"broadcastId": "b1", "status": "live", "stats": map[string]any{"fps": 60}})
	r.s.Flush(r.ctx)
	after, _ := r.s.Queue(r.ctx, "")
	if countKind(mid, aufpv.KindWatchLinks) != countKind(before, aufpv.KindWatchLinks)+1 ||
		countKind(after, aufpv.KindWatchLinks) != countKind(mid, aufpv.KindWatchLinks) {
		t.Fatalf("stream.status: video links items %d → %d → %d", countKind(before, aufpv.KindWatchLinks),
			countKind(mid, aufpv.KindWatchLinks), countKind(after, aufpv.KindWatchLinks))
	}

	// 6. A meeting AUFPV hasn't got: the links wait for its results, then go straight after them.
	ev2, races2 := r.event("Night Race", 2)
	r.link(ev2, races2[0], "nightrace01", 30_000)
	if _, err := r.s.Enqueue(r.ctx, aufpv.KindWatchLinks, ev2, core.NilID, nil); err != nil {
		t.Fatal(err)
	}
	r.s.Flush(r.ctx)
	if it := r.item(ev2); it.Status != aufpv.StatusPending || it.Waiting != "meeting" {
		t.Fatalf("unknown meeting: %+v", it)
	}
	if st := r.s.WatchLinksStatus(r.ctx, ev2); st.State != "waiting" {
		t.Fatalf("status while waiting for the meeting = %+v", st)
	}
	if _, err := r.s.Enqueue(r.ctx, aufpv.KindSnapshot, ev2, core.NilID, nil); err != nil {
		t.Fatal(err)
	}
	r.s.Flush(r.ctx) // no clock advance: the results going up wakes the links
	pushes = r.f.WatchLinks()
	if last := pushes[len(pushes)-1]; last.Event != ev2.String() || len(last.Answer.Unknown) != 0 {
		t.Fatalf("links after the meeting went up: %+v", last)
	}

	// 7. A heat AUFPV hasn't got yet: sent again once its results are there.
	extra := core.NewID()
	r.link(ev2, extra, "nightrace01", 90_000)
	r.observe("race.videoLink", map[string]any{"op": "add", "raceId": extra.String()})
	if _, err := r.s.Enqueue(r.ctx, aufpv.KindWatchLinks, ev2, core.NilID, nil); err != nil { // ahead of the results
		t.Fatal(err)
	}
	r.s.Flush(r.ctx)
	pushes = r.f.WatchLinks()
	var sawUnknown bool
	for _, p := range pushes {
		if p.Event == ev2.String() && len(p.Answer.Unknown) == 1 && p.Answer.Unknown[0] == extra.String() {
			sawUnknown = true
		}
	}
	if !sawUnknown {
		t.Fatal("the new heat should have reached AUFPV before its results (unknown)")
	}
	r.h.set(func() {
		r.h.races[ev2] = append(r.h.races[ev2], core.Race{Base: core.Base{ID: extra}, EventID: ev2, Number: 3})
	})
	if _, err := r.s.Enqueue(r.ctx, aufpv.KindSnapshot, ev2, core.NilID, nil); err != nil {
		t.Fatal(err)
	}
	r.s.Flush(r.ctx)
	pushes = r.f.WatchLinks()
	if last := pushes[len(pushes)-1]; last.Event != ev2.String() || len(last.Heats) != 2 || len(last.Answer.Unknown) != 0 {
		t.Fatalf("after the heat's results went up: %+v", last)
	}
}

// TestWatchLinksGoUpWhenTheWebsitePostsResults: with the club website posting the meeting's results, the laptop
// sends none of them, but the website doesn't carry video links, so those still go from here.
func TestWatchLinksGoUpWhenTheWebsitePostsResults(t *testing.T) {
	r := newRig(t)
	r.s.Website = func(context.Context) (*aufpv.SiteLink, error) {
		return &aufpv.SiteLink{Connected: true, BaseURL: r.f.URL, LaptopKey: "ddi_watch_test", Push: aufpv.PushWebsite}, nil
	}
	ev, races := r.event("Website Day", 1)
	r.link(ev, races[0], "websiteday1", 12_000)
	// The website forwarded the meeting's results to AUFPV.
	snap, err := aufpv.BuildSnapshot(r.ctx, aufpv.SnapshotInput{Store: store.New(r.h)}, ev)
	if err != nil {
		t.Fatal(err)
	}
	gz, _, hash, err := aufpv.EncodeSnapshot(snap)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := (&aufpv.Client{Base: r.f.URL, Token: "ddi_watch_test"}).Ingest(r.ctx, gz, hash); err != nil {
		t.Fatal(err)
	}
	r.observe("race.videoLink", map[string]any{"op": "add", "raceId": races[0].String()})
	r.s.Flush(r.ctx)
	if n := len(r.f.Ingests()); n != 1 {
		t.Fatalf("the laptop posted results the website posts (%d ingests)", n)
	}
	pushes := r.f.WatchLinks()
	if len(pushes) != 1 || pushes[0].Event != ev.String() || len(pushes[0].Heats) != 1 || pushes[0].Answer.Linked != 1 {
		t.Fatalf("video links with the website posting results: %+v", pushes)
	}
}

// TestWatchLinksCatchUpOnStart: when the plugin starts (an update or a restart), a meeting streamed before its links
// went to AUFPV gets them, without any heat changing; starting again sends nothing new.
func TestWatchLinksCatchUpOnStart(t *testing.T) {
	r := newRig(t)
	past, races := r.event("December Night", 2)
	r.link(past, races[0], "decembernt1", 7_411_035)
	r.link(past, races[1], "decembernt1", 7_914_980)
	if _, err := r.s.SetEventLink(r.ctx, past, aufpv.EventLink{PlatformID: aufpv.PlatformID, AutoPush: true}); err != nil {
		t.Fatal(err)
	}
	// Its results are on AUFPV already (raced and published before the links went there).
	snap, err := aufpv.BuildSnapshot(r.ctx, aufpv.SnapshotInput{Store: store.New(r.h)}, past)
	if err != nil {
		t.Fatal(err)
	}
	gz, _, hash, err := aufpv.EncodeSnapshot(snap)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := (&aufpv.Client{Base: r.f.URL, Token: "ddi_watch_test"}).Ingest(r.ctx, gz, hash); err != nil {
		t.Fatal(err)
	}
	r.event("Today", 1) // another event is open now, with no links
	if n := len(r.f.WatchLinks()); n != 0 {
		t.Fatalf("links went before the plugin started: %d", n)
	}

	r.s.CatchUpWatch(r.ctx)
	r.clk.Advance(2 * time.Second)
	r.s.Flush(r.ctx)
	pushes := r.f.WatchLinks()
	if len(pushes) != 1 || pushes[0].Event != past.String() || len(pushes[0].Heats) != 2 || pushes[0].Answer.Linked != 2 {
		t.Fatalf("the past meeting's links on start: %+v", pushes)
	}

	// Started again: AUFPV has this set, so nothing goes.
	r.s.CatchUpWatch(r.ctx)
	r.clk.Advance(2 * time.Second)
	r.s.Flush(r.ctx)
	if n := len(r.f.WatchLinks()); n != 1 {
		t.Fatalf("an unchanged set went again on the next start: %d pushes", n)
	}
}
