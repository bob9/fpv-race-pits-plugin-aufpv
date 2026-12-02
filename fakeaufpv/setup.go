package fakeaufpv

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
)

// Meeting setup, as AUFPV serves it to a laptop key: the list, a conditional long-poll
// GET and a PATCH of key-addressed changes guarded by If-Match. Changes are
// applied with aufpv.ApplySetupChanges, the same rules fpv-race-pits uses.

// SetupPatchLog is one PATCH the fake received.
type SetupPatchLog struct {
	EventID int
	IfMatch string
	Patch   aufpv.SetupPatch
	Status  int
}

type setupState struct {
	docs    map[int]*aufpv.SetupDoc
	patches []SetupPatchLog
	wake    chan struct{}
	current int // the meeting flagged current in the list
}

func (s *Server) setupLocked() *setupState {
	if s.setups == nil {
		s.setups = &setupState{docs: map[int]*aufpv.SetupDoc{}, wake: make(chan struct{})}
		d := DemoSetup()
		s.setups.docs[d.EventID] = &d
		s.setups.current = d.EventID
	}
	return s.setups
}

// DemoSetup is the meeting the fake offers by default: "Spring Cup · Round 2"
// with two classes, ten entrants (one scratched) and a time trial plan.
func DemoSetup() aufpv.SetupDoc {
	at := time.Date(2026, 11, 2, 9, 0, 0, 0, time.UTC)
	d := aufpv.SetupDoc{EventID: 41, Name: "Spring Cup · Round 2", Date: "2026-11-07", Version: 1, UpdatedAt: at, UpdatedBy: "Race Director (website)",
		Classes: []aufpv.SetupClass{{Key: "open", Name: "Open Class"}, {Key: "spec", Name: "Spec"}}}
	type e struct {
		name, class, video, ch string
		id                     int
		scratched              bool
	}
	for i, x := range []e{
		{"Nova", "open", "Analog", "R1", 31, false}, {"Vortex", "open", "HDZero", "R2", 32, false}, {"Hex", "open", "Analog", "R3", 33, false},
		{"Mako", "open", "Analog", "R4", 34, false}, {"Blitz", "open", "Analog", "R5", 35, false}, {"Jinx", "open", "HDZero", "R6", 36, false},
		{"Comet", "spec", "Analog", "R7", 37, false}, {"Rook", "spec", "Analog", "R8", 38, false}, {"Sparrow", "spec", "Analog", "R1", 39, false},
		{"Kestrel", "spec", "Analog", "R2", 0, true},
	} {
		key := fmt.Sprintf("u%d", x.id)
		if x.id == 0 {
			key = fmt.Sprintf("r%d", 900+i)
		}
		st := aufpv.EntrantEntered
		if x.scratched {
			st = aufpv.EntrantScratched
		}
		d.Entrants = append(d.Entrants, aufpv.SetupEntrant{Key: key, PilotID: x.id, Callsign: x.name, Class: x.class, Video: x.video, Channel: x.ch,
			Status: st, Source: "registration"})
	}
	d.Rounds = []aufpv.SetupRound{
		{Key: "p2", ID: 2, Stage: aufpv.StageTimeTrial, Class: "open", Name: "Open time trials", Format: aufpv.SetupFormat{Kind: aufpv.FormatTimeTrial,
			WindowMs: 120000, Attempts: 3, CountBest: 2, Metric: "best-consecutive", ConsecutiveLaps: 3, PilotsPerHeat: 3, FixedPattern: true}},
		{Key: "p3", ID: 3, Stage: aufpv.StageTimeTrial, Class: "spec", Name: "Spec time trials", Format: aufpv.SetupFormat{Kind: aufpv.FormatTimeTrial,
			Laps: 3, Attempts: 2, Metric: "fastest-race-time", PilotsPerHeat: 3, FixedPattern: true},
			Heats: []aufpv.SetupHeat{{ID: 4, Seats: []aufpv.SetupSeat{{Entrant: "u37", Channel: "R1"}, {Entrant: "u38", Channel: "R4"}, {Entrant: "u39", Channel: "R7"}}}}},
		{Key: "p5", ID: 5, Stage: aufpv.StageFinal, Class: "open", Name: "Open finals", Format: aufpv.SetupFormat{Kind: aufpv.FormatFinal, Bracket: "double-elimination", Size: 6, PilotsPerHeat: 3}},
	}
	d.NextID = 6
	d.Changes = []aufpv.SetupChangeLog{{Version: 1, At: at, Source: "web", Actor: "Race Director", Summary: "Meeting set up"}}
	return d
}

// SetSetup replaces (or adds) a meeting's setup.
func (s *Server) SetSetup(d aufpv.SetupDoc) {
	s.mu.Lock()
	st := s.setupLocked()
	c := d.Clone()
	st.docs[d.EventID] = &c
	close(st.wake)
	st.wake = make(chan struct{})
	s.mu.Unlock()
}

// SetCurrentSetup flags the meeting the club has open (0 = none).
func (s *Server) SetCurrentSetup(id int) {
	s.mu.Lock()
	s.setupLocked().current = id
	s.mu.Unlock()
}

// Setup returns a meeting's current setup.
func (s *Server) Setup(id int) (aufpv.SetupDoc, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	d, ok := s.setupLocked().docs[id]
	if !ok {
		return aufpv.SetupDoc{}, false
	}
	return d.Clone(), true
}

// EditSetup changes a meeting on the "website" (as a club admin would) and
// wakes long-polls. It returns the new version.
func (s *Server) EditSetup(id int, actor string, changes ...aufpv.SetupChange) (aufpv.SetupDoc, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	st := s.setupLocked()
	cur, ok := st.docs[id]
	if !ok {
		return aufpv.SetupDoc{}, fmt.Errorf("no meeting %d", id)
	}
	next, err := aufpv.ApplySetupChanges(*cur, changes)
	if err != nil {
		return aufpv.SetupDoc{}, err
	}
	stamp(&next, "web", actor, changes)
	st.docs[id] = &next
	close(st.wake)
	st.wake = make(chan struct{})
	return next.Clone(), nil
}

// SetupPatches returns the PATCHes received, oldest first.
func (s *Server) SetupPatches() []SetupPatchLog {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]SetupPatchLog(nil), s.setupLocked().patches...)
}

func stamp(d *aufpv.SetupDoc, source, actor string, changes []aufpv.SetupChange) {
	d.Version++
	d.UpdatedAt = time.Now().UTC()
	who := actor
	if source == "field" {
		who = actor + " (from the field laptop)"
	} else if source == "web" {
		who = actor + " (website)"
	}
	d.UpdatedBy = who
	var parts []string
	for _, c := range changes {
		parts = append(parts, aufpv.DescribeChange(c, *d))
	}
	summary := strings.Join(parts, "; ")
	if len(summary) > 250 {
		summary = summary[:247] + "…"
	}
	d.Changes = append(d.Changes, aufpv.SetupChangeLog{Version: d.Version, At: d.UpdatedAt, Source: source, Actor: actor, Summary: summary})
	if len(d.Changes) > 30 {
		d.Changes = d.Changes[len(d.Changes)-30:]
	}
}

func (s *Server) serveSetup(w http.ResponseWriter, r *http.Request) {
	if !s.authorized(w, r) {
		return
	}
	rest := strings.Trim(strings.TrimPrefix(r.URL.Path, "/dronedash/v2/meeting-setups"), "/")
	if rest == "" {
		if r.Method != http.MethodGet {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		s.mu.Lock()
		var out []aufpv.SetupMeeting
		for _, d := range s.setupLocked().docs {
			n := 0
			for _, e := range d.Entrants {
				if e.Status == aufpv.EntrantEntered {
					n++
				}
			}
			out = append(out, aufpv.SetupMeeting{EventID: d.EventID, Name: d.Name, Date: d.Date, Version: d.Version, Entrants: n, Rounds: len(d.Rounds),
				Current: d.EventID == s.setups.current, Club: s.ClubName, Venue: s.MeetingVenues[d.EventID], Status: "open"})
		}
		s.mu.Unlock()
		sort.Slice(out, func(i, j int) bool { return out[i].EventID < out[j].EventID })
		writeJSON(w, map[string]any{"meetings": out})
		return
	}
	id, err := strconv.Atoi(rest)
	if err != nil {
		http.NotFound(w, r)
		return
	}
	switch r.Method {
	case http.MethodGet:
		s.getSetup(w, r, id)
	case http.MethodPatch, http.MethodPost:
		s.patchSetup(w, r, id)
	default:
		http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func (s *Server) getSetup(w http.ResponseWriter, r *http.Request, id int) {
	wait, _ := strconv.Atoi(r.URL.Query().Get("wait"))
	if wait < 0 {
		wait = 0
	}
	if wait > 25 {
		wait = 25
	}
	inm := strings.TrimSpace(r.Header.Get("If-None-Match"))
	deadline := time.NewTimer(time.Duration(wait) * time.Second)
	defer deadline.Stop()
	for {
		s.mu.Lock()
		st := s.setupLocked()
		d, ok := st.docs[id]
		var doc aufpv.SetupDoc
		if ok {
			doc = d.Clone()
		}
		wake := st.wake
		s.mu.Unlock()
		if !ok {
			http.Error(w, "no such meeting", http.StatusNotFound)
			return
		}
		if inm == "" || inm != doc.ETag() {
			w.Header().Set("ETag", doc.ETag())
			writeJSON(w, doc)
			return
		}
		select {
		case <-r.Context().Done():
			return
		case <-deadline.C:
			w.Header().Set("ETag", doc.ETag())
			w.WriteHeader(http.StatusNotModified)
			return
		case <-wake:
		}
	}
}

func (s *Server) patchSetup(w http.ResponseWriter, r *http.Request, id int) {
	var p aufpv.SetupPatch
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&p); err != nil {
		http.Error(w, "decode: "+err.Error(), http.StatusBadRequest)
		return
	}
	ifMatch := strings.TrimSpace(r.Header.Get("If-Match"))
	s.mu.Lock()
	defer s.mu.Unlock()
	st := s.setupLocked()
	log := SetupPatchLog{EventID: id, IfMatch: ifMatch, Patch: p}
	cur, ok := st.docs[id]
	if !ok {
		log.Status = http.StatusNotFound
		st.patches = append(st.patches, log)
		http.Error(w, "no such meeting", http.StatusNotFound)
		return
	}
	if ifMatch == "" {
		log.Status = http.StatusPreconditionRequired
		st.patches = append(st.patches, log)
		http.Error(w, "If-Match is required", http.StatusPreconditionRequired)
		return
	}
	if ifMatch != cur.ETag() {
		log.Status = http.StatusPreconditionFailed
		st.patches = append(st.patches, log)
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("ETag", cur.ETag())
		w.WriteHeader(http.StatusPreconditionFailed)
		_ = json.NewEncoder(w).Encode(aufpv.SetupConflict{Error: "conflict",
			Message: "This meeting was changed on AUFPV (" + cur.UpdatedBy + ") since your laptop last saw it.", Current: cur.Clone()})
		return
	}
	next, err := aufpv.ApplySetupChanges(*cur, p.Changes)
	if err != nil {
		log.Status = http.StatusUnprocessableEntity
		st.patches = append(st.patches, log)
		http.Error(w, err.Error(), http.StatusUnprocessableEntity)
		return
	}
	device := strings.TrimSpace(p.Device)
	if device == "" {
		device = "Field laptop"
	}
	if len(p.Changes) > 0 {
		stamp(&next, "field", device, p.Changes)
		close(st.wake)
		st.wake = make(chan struct{})
	}
	st.docs[id] = &next
	log.Status = http.StatusOK
	st.patches = append(st.patches, log)
	w.Header().Set("ETag", next.ETag())
	writeJSON(w, next)
}

// DemoMeetings are extra meetings for the demo's meeting picker: a past
// round and the season final (copies of DemoSetup with other names and dates).
func DemoMeetings() []aufpv.SetupDoc {
	var out []aufpv.SetupDoc
	for _, m := range []struct {
		id         int
		name, date string
		drop       int
	}{{38, "Winter Series · Round 4", "2026-08-16", 1}, {44, "Club Championship · Final", "2026-12-05", 0}, {45, "Twilight Practice", "2026-11-21", 1}} {
		d := DemoSetup()
		d.EventID, d.Name, d.Date = m.id, m.name, m.date
		d.Entrants = d.Entrants[:len(d.Entrants)-m.drop]
		out = append(out, d)
	}
	return out
}
