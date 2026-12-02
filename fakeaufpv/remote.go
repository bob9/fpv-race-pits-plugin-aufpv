package fakeaufpv

// The website's remote control, marshal relay, deck jobs and booth cues
// (AUFPV's remote-control, marshal, deck and commentary console API):
// the laptop reports its state and long-polls for queued work, then posts
// what came of it. Tests queue work with the Go methods; Playwright and the
// cross-system suite use the /fake/… control endpoints.

import (
	"encoding/json"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/streamdeck"
)

// RemoteCommand is a queued remote-control command and its outcome.
type RemoteCommand struct {
	aufpv.RemoteCommand
	Status string          `json:"status"` // pending | delivered | done | failed
	Detail string          `json:"detail,omitempty"`
	Result json.RawMessage `json:"result,omitempty"`
}

// MarshalRequest is a queued marshal-page request and its answer.
type MarshalRequest struct {
	aufpv.MarshalRequest
	Status string          `json:"status"` // pending | delivered | done | failed
	Detail string          `json:"detail,omitempty"`
	Result json.RawMessage `json:"result,omitempty"`
}

// DeckJob is a queued imported-key press and its outcome.
type DeckJob struct {
	ID     int64          `json:"id"`
	Job    streamdeck.Job `json:"job"`
	Status string         `json:"status"` // pending | delivered | done | failed
	Detail string         `json:"detail,omitempty"`
}

type remoteState struct {
	status     *aufpv.RemoteStatus
	statusAt   time.Time
	statusSeen int
	cmds       []*RemoteCommand
	rh         []*MarshalRequest
	rhStatus   *aufpv.MarshalRelayStatus
	deck       []*DeckJob
	deckStatus *streamdeck.AgentStatus
	booth      []aufpv.BoothCue
	boothRep   *aufpv.BoothReport
	old        bool // behave like a website without these endpoints (404)
}

// SetOldWebsite makes remote control, marshal, deck and booth endpoints 404,
// like a website from before they existed.
func (s *Server) SetOldWebsite(v bool) {
	s.mu.Lock()
	s.remote.old = v
	s.mu.Unlock()
}

func (s *Server) wakeLocked() {
	close(s.wake)
	s.wake = make(chan struct{})
}

// QueueRemoteCommand queues a command for an event (as the bracket page or
// race control on a phone does) and returns its id.
func (s *Server) QueueRemoteCommand(typ, eventID string, payload any) int64 {
	raw, _ := json.Marshal(payload)
	if payload == nil {
		raw = nil
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.nextID++
	s.remote.cmds = append(s.remote.cmds, &RemoteCommand{RemoteCommand: aufpv.RemoteCommand{ID: s.nextID, Type: typ,
		EventID: eventID, Payload: raw}, Status: "pending"})
	s.wakeLocked()
	return s.nextID
}

// RemoteCommands returns every queued command and its outcome.
func (s *Server) RemoteCommands() []RemoteCommand {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]RemoteCommand, 0, len(s.remote.cmds))
	for _, c := range s.remote.cmds {
		out = append(out, *c)
	}
	return out
}

// RedeliverRemote returns delivered-but-unacked commands to pending (a lost ack).
func (s *Server) RedeliverRemote() {
	s.mu.Lock()
	for _, c := range s.remote.cmds {
		if c.Status == "delivered" || c.Status == "done" || c.Status == "failed" {
			c.Status = "pending"
		}
	}
	s.wakeLocked()
	s.mu.Unlock()
}

// RemoteStatus is the laptop's last report (ok false when none yet).
func (s *Server) RemoteStatus() (aufpv.RemoteStatus, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.remote.status == nil {
		return aufpv.RemoteStatus{}, false
	}
	return *s.remote.status, true
}

// QueueMarshal queues a marshal-page request and returns its id.
func (s *Server) QueueMarshal(op string, args any) int64 {
	var raw json.RawMessage
	if args != nil {
		raw, _ = json.Marshal(args)
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.nextID++
	s.remote.rh = append(s.remote.rh, &MarshalRequest{MarshalRequest: aufpv.MarshalRequest{ID: s.nextID, Op: op, Args: raw}, Status: "pending"})
	s.wakeLocked()
	return s.nextID
}

// MarshalRequests returns every marshal request and its answer.
func (s *Server) MarshalRequests() []MarshalRequest {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]MarshalRequest, 0, len(s.remote.rh))
	for _, r := range s.remote.rh {
		out = append(out, *r)
	}
	return out
}

// MarshalStatus is what the laptop last said about its timer.
func (s *Server) MarshalStatus() (aufpv.MarshalRelayStatus, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.remote.rhStatus == nil {
		return aufpv.MarshalRelayStatus{}, false
	}
	return *s.remote.rhStatus, true
}

// QueueDeckJob queues an imported Stream Deck key press and returns its id.
func (s *Server) QueueDeckJob(j streamdeck.Job) int64 {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.nextID++
	s.remote.deck = append(s.remote.deck, &DeckJob{ID: s.nextID, Job: j, Status: "pending"})
	s.wakeLocked()
	return s.nextID
}

// DeckJobs returns every deck job and its outcome.
func (s *Server) DeckJobs() []DeckJob {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]DeckJob, 0, len(s.remote.deck))
	for _, j := range s.remote.deck {
		out = append(out, *j)
	}
	return out
}

// DeckStatus is what the laptop last said it can run.
func (s *Server) DeckStatus() (streamdeck.AgentStatus, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.remote.deckStatus == nil {
		return streamdeck.AgentStatus{}, false
	}
	return *s.remote.deckStatus, true
}

// QueueBoothCue queues a commentary cue for the venue booth.
func (s *Server) QueueBoothCue(c aufpv.BoothCue) int64 {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.nextID++
	c.ID = s.nextID
	s.remote.booth = append(s.remote.booth, c)
	return c.ID
}

// BoothReport is the booth's last report and how many cues wait.
func (s *Server) BoothReport() (aufpv.BoothReport, int, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.remote.boothRep == nil {
		return aufpv.BoothReport{}, len(s.remote.booth), false
	}
	return *s.remote.boothRep, len(s.remote.booth), true
}

// serveRemote handles the remote-control family; false = not one of them.
func (s *Server) serveRemote(w http.ResponseWriter, r *http.Request) bool {
	p := r.URL.Path
	if strings.HasPrefix(p, "/fake/") {
		s.serveControl(w, r)
		return true
	}
	var handle func(http.ResponseWriter, *http.Request)
	switch {
	case p == "/dronedash/v2/ft-control/status" && r.Method == http.MethodPost:
		handle = s.remoteStatusPost
	case p == "/dronedash/v2/ft-commands" && r.Method == http.MethodGet:
		handle = s.remoteCommandsGet
	case p == "/dronedash/v2/ft-commands/ack" && r.Method == http.MethodPost:
		handle = s.remoteCommandsAck
	case p == "/dronedash/v2/rh-requests" && r.Method == http.MethodPost:
		handle = s.rhPoll
	case p == "/dronedash/v2/rh-results" && r.Method == http.MethodPost:
		handle = s.rhResults
	case p == "/dronedash/v2/deck-jobs" && r.Method == http.MethodPost:
		handle = s.deckPoll
	case p == "/dronedash/v2/deck-jobs/results" && r.Method == http.MethodPost:
		handle = s.deckResults
	case p == "/dronedash/v2/booth-cues" && r.Method == http.MethodPost:
		handle = s.boothCues
	default:
		return false
	}
	s.mu.Lock()
	old := s.remote.old
	s.mu.Unlock()
	if old {
		http.NotFound(w, r)
		return true
	}
	if !s.authorized(w, r) {
		return true
	}
	handle(w, r)
	return true
}

func (s *Server) remoteStatusPost(w http.ResponseWriter, r *http.Request) {
	var st aufpv.RemoteStatus
	if err := json.NewDecoder(io.LimitReader(r.Body, 64<<10)).Decode(&st); err != nil {
		http.Error(w, "decode: "+err.Error(), http.StatusBadRequest)
		return
	}
	s.mu.Lock()
	s.remote.status, s.remote.statusAt = &st, time.Now()
	s.remote.statusSeen++
	s.mu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

func waitParam(r *http.Request, def int) time.Duration {
	wait, err := strconv.Atoi(r.URL.Query().Get("wait"))
	if err != nil {
		wait = def
	}
	if wait < 0 {
		wait = 0
	}
	if wait > 25 {
		wait = 25
	}
	return time.Duration(wait) * time.Second
}

// longPoll calls claim until it returns something or the wait runs out.
func (s *Server) longPoll(w http.ResponseWriter, r *http.Request, wait time.Duration, claim func() any) {
	deadline := time.NewTimer(wait)
	defer deadline.Stop()
	for {
		s.mu.Lock()
		wake := s.wake
		s.mu.Unlock()
		if out := claim(); out != nil {
			writeJSON(w, out)
			return
		}
		select {
		case <-r.Context().Done():
			return
		case <-deadline.C:
			w.WriteHeader(http.StatusNoContent)
			return
		case <-wake:
		}
	}
}

func (s *Server) remoteCommandsGet(w http.ResponseWriter, r *http.Request) {
	event := strings.TrimSpace(r.URL.Query().Get("event"))
	if event == "" {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	s.longPoll(w, r, waitParam(r, 0), func() any {
		s.mu.Lock()
		defer s.mu.Unlock()
		var out []aufpv.RemoteCommand
		for _, c := range s.remote.cmds {
			if c.Status == "pending" && (c.EventID == "" || c.EventID == event) {
				c.Status = "delivered"
				out = append(out, c.RemoteCommand)
			}
		}
		if len(out) == 0 {
			return nil
		}
		return map[string]any{"commands": out}
	})
}

func (s *Server) remoteCommandsAck(w http.ResponseWriter, r *http.Request) {
	var ack struct {
		Results []aufpv.RemoteCommandResult `json:"results"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(&ack); err != nil {
		http.Error(w, "decode", http.StatusBadRequest)
		return
	}
	s.mu.Lock()
	for _, res := range ack.Results {
		for _, c := range s.remote.cmds {
			if c.ID == res.ID {
				c.Status, c.Detail, c.Result = "done", res.Detail, res.Result
				if !res.OK {
					c.Status = "failed"
				}
			}
		}
	}
	s.mu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

func (s *Server) rhPoll(w http.ResponseWriter, r *http.Request) {
	var st aufpv.MarshalRelayStatus
	_ = json.NewDecoder(io.LimitReader(r.Body, 8<<10)).Decode(&st)
	s.mu.Lock()
	s.remote.rhStatus = &st
	s.mu.Unlock()
	s.longPoll(w, r, waitParam(r, 20), func() any {
		s.mu.Lock()
		defer s.mu.Unlock()
		var out []aufpv.MarshalRequest
		for _, q := range s.remote.rh {
			if q.Status == "pending" {
				q.Status = "delivered"
				out = append(out, q.MarshalRequest)
			}
		}
		if len(out) == 0 {
			return nil
		}
		return map[string]any{"requests": out}
	})
}

func (s *Server) rhResults(w http.ResponseWriter, r *http.Request) {
	var post struct {
		Results []aufpv.MarshalResult `json:"results"`
	}
	if err := json.NewDecoder(io.LimitReader(r.Body, 16<<20)).Decode(&post); err != nil {
		http.Error(w, "decode", http.StatusBadRequest)
		return
	}
	s.mu.Lock()
	for _, res := range post.Results {
		for _, q := range s.remote.rh {
			if q.ID == res.ID {
				q.Status, q.Detail, q.Result = "done", res.Detail, res.Result
				if !res.OK {
					q.Status = "failed"
				}
			}
		}
	}
	s.mu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

func (s *Server) deckPoll(w http.ResponseWriter, r *http.Request) {
	var st streamdeck.AgentStatus
	_ = json.NewDecoder(io.LimitReader(r.Body, 8<<10)).Decode(&st)
	s.mu.Lock()
	s.remote.deckStatus = &st
	s.mu.Unlock()
	s.longPoll(w, r, waitParam(r, 20), func() any {
		s.mu.Lock()
		defer s.mu.Unlock()
		type item struct {
			ID  int64          `json:"id"`
			Job streamdeck.Job `json:"job"`
		}
		var out []item
		for _, j := range s.remote.deck {
			if j.Status == "pending" {
				j.Status = "delivered"
				out = append(out, item{ID: j.ID, Job: j.Job})
			}
		}
		if len(out) == 0 {
			return nil
		}
		return map[string]any{"jobs": out}
	})
}

func (s *Server) deckResults(w http.ResponseWriter, r *http.Request) {
	var results []aufpv.DeckJobResult
	if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&results); err != nil {
		http.Error(w, "decode", http.StatusBadRequest)
		return
	}
	s.mu.Lock()
	for _, res := range results {
		for _, j := range s.remote.deck {
			if j.ID == res.ID {
				j.Status, j.Detail = "done", res.Detail
				if !res.OK {
					j.Status = "failed"
				}
			}
		}
	}
	s.mu.Unlock()
	writeJSON(w, map[string]any{"ok": true})
}

func (s *Server) boothCues(w http.ResponseWriter, r *http.Request) {
	var rep aufpv.BoothReport
	_ = json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&rep)
	s.mu.Lock()
	s.remote.boothRep = &rep
	cues := s.remote.booth
	s.remote.booth = nil
	s.mu.Unlock()
	if cues == nil {
		cues = []aufpv.BoothCue{}
	}
	writeJSON(w, map[string]any{"cues": cues})
}

// serveControl is the test control API (no laptop key: loopback tests only).
//
//	POST /fake/remote-commands {type, event_id, payload} → {id}
//	GET  /fake/remote-commands                          → [{…, status, detail, result}]
//	GET  /fake/remote-status                            → the laptop's last report (404 none)
//	POST /fake/rh-requests {op, args}                   → {id}
//	GET  /fake/rh-requests                              → [{…, status, detail, result}]
//	POST /fake/deck-jobs {job}                          → {id}
//	GET  /fake/deck-jobs                                → [{…}]
//	POST /fake/booth-cues {kind, text}                  → {id}
//	GET  /fake/booth                                    → {report, waiting}
//	GET  /fake/races                                    → what the website holds per race (RaceSummaries)
func (s *Server) serveControl(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	if r.Method == http.MethodOptions {
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.WriteHeader(http.StatusNoContent)
		return
	}
	dec := func(v any) bool {
		if err := json.NewDecoder(io.LimitReader(r.Body, 4<<20)).Decode(v); err != nil {
			http.Error(w, "decode: "+err.Error(), http.StatusBadRequest)
			return false
		}
		return true
	}
	switch {
	case r.URL.Path == "/fake/remote-commands" && r.Method == http.MethodPost:
		var in struct {
			Type    string          `json:"type"`
			EventID string          `json:"event_id"`
			Payload json.RawMessage `json:"payload"`
		}
		if !dec(&in) {
			return
		}
		var payload any
		if len(in.Payload) > 0 {
			payload = in.Payload
		}
		writeJSON(w, map[string]int64{"id": s.QueueRemoteCommand(in.Type, in.EventID, payload)})
	case r.URL.Path == "/fake/remote-commands" && r.Method == http.MethodGet:
		writeJSON(w, s.RemoteCommands())
	case r.URL.Path == "/fake/remote-status" && r.Method == http.MethodGet:
		st, ok := s.RemoteStatus()
		if !ok {
			http.NotFound(w, r)
			return
		}
		writeJSON(w, st)
	case r.URL.Path == "/fake/rh-requests" && r.Method == http.MethodPost:
		var in struct {
			Op   string          `json:"op"`
			Args json.RawMessage `json:"args"`
		}
		if !dec(&in) {
			return
		}
		var args any
		if len(in.Args) > 0 {
			args = in.Args
		}
		writeJSON(w, map[string]int64{"id": s.QueueMarshal(in.Op, args)})
	case r.URL.Path == "/fake/rh-requests" && r.Method == http.MethodGet:
		writeJSON(w, s.MarshalRequests())
	case r.URL.Path == "/fake/deck-jobs" && r.Method == http.MethodPost:
		var in struct {
			Job streamdeck.Job `json:"job"`
		}
		if !dec(&in) {
			return
		}
		writeJSON(w, map[string]int64{"id": s.QueueDeckJob(in.Job)})
	case r.URL.Path == "/fake/deck-jobs" && r.Method == http.MethodGet:
		writeJSON(w, s.DeckJobs())
	case r.URL.Path == "/fake/booth-cues" && r.Method == http.MethodPost:
		var in aufpv.BoothCue
		if !dec(&in) {
			return
		}
		writeJSON(w, map[string]int64{"id": s.QueueBoothCue(in)})
	case r.URL.Path == "/fake/booth" && r.Method == http.MethodGet:
		rep, waiting, _ := s.BoothReport()
		writeJSON(w, map[string]any{"report": rep, "waiting": waiting})
	case r.URL.Path == "/fake/races" && r.Method == http.MethodGet:
		writeJSON(w, s.RaceSummaries())
	default:
		http.NotFound(w, r)
	}
}
