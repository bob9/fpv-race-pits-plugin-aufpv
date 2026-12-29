// Package fakeaufpv is an in-process stand-in for the AUFPV platform that
// speaks the same wire contract as AUFPV (its venue-agent API):
// browser sign-in + PKCE claim, gzip snapshot ingest with ETag/204 and
// X-DD-Partial, lap-correction long-poll + ack, the meetings list, the
// laptop-key check and meeting setup (setup.go). Tests drive it directly;
// --demo runs one on a loopback port so the Website & sharing page can link
// and unlink for real.
//
// It is a fake: verified behaviour against the real AUFPV is limited to the
// contract these handlers reproduce.
package fakeaufpv

import (
	"archive/zip"
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/siteauth/fakeauth"
	"html/template"
	"io"
	"net"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
)

// Ingest is one snapshot the fake received.
type Ingest struct {
	Snapshot aufpv.Snapshot
	Gzip     bool
	Hash     string // If-None-Match the client sent
	Status   int
	Agent    string
	Size     int // uncompressed bytes
}

// Correction is a queued lap correction and where it is in its life.
type Correction struct {
	aufpv.LapCorrection
	Status string // approved | sending | applied | failed
	Detail string
}

type handoff struct {
	name    string
	expires time.Time
}

// Server is the fake AUFPV.
type Server struct {
	// Engine draws brackets as AUFPV does (nil: brackets show their structure and op log only).
	Engine Engine
	// ClubEventJSON is the body GET /dronedash/v2/events/{id}/registrations returns, by club event id (tests).
	ClubEventJSON map[string]string
	// ClubName is what claims report (and the meeting-setups list).
	ClubName string
	// MeetingVenues are the venues the meeting-setups list reports (by id).
	MeetingVenues map[int]string
	// AutoApprove skips the sign-in page: the setup URL redirects straight
	// to the callback (tests).
	AutoApprove bool
	// DemoCorrections makes the first finished heat that arrives with two or
	// more laps for a pilot produce one lap correction (demo only).
	DemoCorrections bool
	// Meetings are listed besides the ones learnt from ingest.
	Meetings []aufpv.Meeting
	// NoWhoAmI makes GET /dronedash/v2/whoami answer 404 (an older AUFPV that can't name a key's club).
	NoWhoAmI bool
	// RefuseBrackets makes bracket pushes fail with this reason (tests).
	RefuseBrackets string
	// NoWatchLinks makes POST /dronedash/v2/watch-links answer 404 (an AUFPV from before video links; SetNoWatchLinks).
	NoWatchLinks bool
	// OAuth is AUFPV's sign-in (OAuth 2.1 with PKCE): its access tokens are taken wherever a
	// laptop key is, for the token's club on that club's own address (another club's: 403 wrong_site).
	OAuth *fakeauth.Server
	// Person is who signed in (whoami with a token).
	Person string
	// Members are each club's members (GET /dronedash/v2/members), by the club's host (127.0.0.1:port, localhost:port).
	Members map[string][]aufpv.Member
	// Changed are pilots the change feed (GET /dronedash/v2/changes) reports next, by host (then emptied).
	Changed map[string][]aufpv.Member
	// MemberSince are the since values the members feed was asked with, in order.
	MemberSince []string
	// SiteEvents are each club's events (GET /dronedash/v2/events), by host; POST adds or updates by app_event_id.
	SiteEvents map[string][]aufpv.SiteEvent
	// CreatedIn are the bodies POST /dronedash/v2/events got, in order.
	CreatedIn []aufpv.CreateEventIn
	// NoEventsEdit: the person may not edit the club's events, so registration stays closed (with a note).
	NoEventsEdit bool
	// Pronunciations are what PUT /dronedash/v2/pilots/{id}/pronunciation stored, by AUFPV pilot id.
	Pronunciations map[int]aufpv.WirePronunciation

	URL string

	mu          sync.Mutex
	oauthUses   int // requests made with a sign-in's token
	tokens      map[string]bool
	handoffs    map[string]handoff // hash(code, challenge) → handoff
	ingests     []Ingest
	lastHash    string
	corrections []*Correction
	nextID      int64
	meetingIDs  map[string]int // event-file event id → meeting id
	meetingName map[string]string
	unavailable bool
	demoDone    bool
	wake        chan struct{}
	packs       map[string][]byte
	setups      *setupState
	goggles     *elrsState
	remote      remoteState
	brk         *bracketState
	watchLinks  []WatchLinkPush
	site        *ClubSite // the club's public website (clubtheme.go)

	srv *http.Server
	ln  net.Listener
}

// New returns a fake (not yet listening). Start it with Listen.
func New() *Server {
	return &Server{ClubName: "Riverside FPV", tokens: map[string]bool{}, handoffs: map[string]handoff{},
		meetingIDs: map[string]int{}, meetingName: map[string]string{}, nextID: 1000, wake: make(chan struct{}),
		Meetings: []aufpv.Meeting{{ID: 41, Name: "Spring Cup · Round 2"}, {ID: 42, Name: "Winter Series · Round 1"}}}
}

// Listen serves on addr (e.g. "127.0.0.1:0") and sets URL.
func (s *Server) Listen(addr string) error {
	ln, err := net.Listen("tcp", addr)
	if err != nil {
		return err
	}
	s.ln = ln
	s.URL = "http://" + ln.Addr().String()
	s.srv = &http.Server{Handler: s, ReadHeaderTimeout: 5 * time.Second}
	go func() { _ = s.srv.Serve(ln) }()
	return nil
}

// Close stops the server.
func (s *Server) Close() {
	if s.srv != nil {
		_ = s.srv.Close()
	}
}

// AddToken accepts an existing laptop key (e.g. after a demo restart).
func (s *Server) AddToken(tok string) {
	s.mu.Lock()
	s.tokens[tok] = true
	s.mu.Unlock()
}

// Revoke rejects a laptop key from now on.
func (s *Server) Revoke(tok string) {
	s.mu.Lock()
	delete(s.tokens, tok)
	s.mu.Unlock()
}

// Tokens lists accepted keys.
func (s *Server) Tokens() []string {
	s.mu.Lock()
	defer s.mu.Unlock()
	var out []string
	for t := range s.tokens {
		out = append(out, t)
	}
	sort.Strings(out)
	return out
}

// SetUnavailable makes every data endpoint answer 503 (an outage).
func (s *Server) SetUnavailable(v bool) {
	s.mu.Lock()
	s.unavailable = v
	s.mu.Unlock()
}

// Ingests returns what was ingested, oldest first.
func (s *Server) Ingests() []Ingest {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]Ingest(nil), s.ingests...)
}

// QueueCorrection approves a correction (as the lap-review page does) and
// returns its id.
func (s *Server) QueueCorrection(lc aufpv.LapCorrection) int64 {
	s.mu.Lock()
	s.nextID++
	lc.ID = s.nextID
	s.corrections = append(s.corrections, &Correction{LapCorrection: lc, Status: "approved"})
	close(s.wake)
	s.wake = make(chan struct{})
	s.mu.Unlock()
	return lc.ID
}

// Corrections returns every correction and its status.
func (s *Server) Corrections() []Correction {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Correction, 0, len(s.corrections))
	for _, c := range s.corrections {
		out = append(out, *c)
	}
	return out
}

// ServeHTTP routes the AUFPV endpoints.
func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if s.serveELRS(w, r) || s.serveRemote(w, r) || s.serveBrackets(w, r) || s.serveWatchLinks(w, r) || s.serveClubSite(w, r) {
		return
	}
	switch {
	case r.URL.Path == "/dronedash/pits/setup" && r.Method == http.MethodGet:
		s.setup(w, r)
	case r.URL.Path == "/dronedash/pits/setup/approve" && r.Method == http.MethodPost:
		s.approve(w, r)
	case r.URL.Path == "/dronedash/pits/setup/claim" && r.Method == http.MethodPost:
		s.claim(w, r)
	case r.URL.Path == "/dronedash/v2/ingest" && r.Method == http.MethodPost:
		s.ingest(w, r)
	case r.URL.Path == "/dronedash/v2/lap-corrections" && r.Method == http.MethodGet:
		s.lapCorrections(w, r)
	case r.URL.Path == "/dronedash/v2/lap-corrections/ack" && r.Method == http.MethodPost:
		s.ack(w, r)
	case strings.HasPrefix(r.URL.Path, "/admin/export/trackside-pack/") && r.Method == http.MethodGet:
		s.pilotPack(w, r)
	case strings.HasPrefix(r.URL.Path, "/dronedash/v2/events/") && strings.HasSuffix(r.URL.Path, "/registrations") && r.Method == http.MethodGet:
		id := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/dronedash/v2/events/"), "/registrations")
		s.mu.Lock()
		body, ok := s.ClubEventJSON[id]
		s.mu.Unlock()
		if !ok {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(body))
	case r.URL.Path == "/dronedash/meetings.json" && r.Method == http.MethodGet:
		s.meetings(w, r)
	case r.URL.Path == "/dronedash/v2/whoami" && r.Method == http.MethodGet && !s.NoWhoAmI:
		// Whose key this is: the club's name and its AUFPV address (the website and the app show "Connected to …").
		if !s.authorized(w, r) {
			return
		}
		if s.OAuth != nil && s.OAuth.IsToken(r) {
			writeJSON(w, map[string]any{"club_name": s.ClubName, "base_url": "http://" + r.Host, "auth": "oauth", "can_publish": true,
				"person": map[string]any{"id": 12, "name": s.Person, "callsign": s.Person}, "laptop_name": "Race Laptop"})
			return
		}
		writeJSON(w, map[string]any{"club_name": s.ClubName, "base_url": s.URL})
	case r.URL.Path == "/dronedash/v2/events" && s.SiteEvents != nil && r.Method == http.MethodGet:
		if !s.authorized(w, r) {
			return
		}
		s.mu.Lock()
		list := append([]aufpv.SiteEvent{}, s.SiteEvents[r.Host]...)
		s.mu.Unlock()
		writeJSON(w, map[string]any{"events": list})
	case r.URL.Path == "/dronedash/v2/events" && s.SiteEvents != nil && r.Method == http.MethodPost:
		s.createEvent(w, r)
	case r.URL.Path == "/dronedash/v2/changes" && r.Method == http.MethodGet:
		if !s.authorized(w, r) {
			return
		}
		s.mu.Lock()
		changed := append([]aufpv.Member(nil), s.Changed[r.Host]...)
		if s.Changed != nil {
			delete(s.Changed, r.Host)
		}
		s.mu.Unlock()
		writeJSON(w, map[string]any{"as_of": time.Now().UTC().Format(time.RFC3339Nano), "since": r.URL.Query().Get("since"), "pilots": changed})
	case r.URL.Path == "/dronedash/v2/members" && r.Method == http.MethodGet:
		s.members(w, r)
	case strings.HasPrefix(r.URL.Path, "/dronedash/v2/pilots/") && strings.HasSuffix(r.URL.Path, "/pronunciation") && r.Method == http.MethodPut:
		s.putPronunciation(w, r)
	case r.URL.Path == "/dronedash/v2/agent-update" && r.Method == http.MethodGet:
		if !s.authorized(w, r) {
			return
		}
		writeJSON(w, map[string]any{"version": "fake", "update": false})
	case strings.HasPrefix(r.URL.Path, "/dronedash/v2/meeting-setups"):
		s.serveSetup(w, r)
	default:
		http.NotFound(w, r)
	}
}

func isSecret(v string) bool {
	if len(v) != 64 {
		return false
	}
	_, err := hex.DecodeString(v)
	return err == nil
}

func handoffKey(code, challenge string) string {
	sum := sha256.Sum256([]byte("fpv-race-pits-setup-v1:" + code + ":" + challenge))
	return hex.EncodeToString(sum[:])
}

// setupRequest validates the query as AUFPV does.
func setupRequest(v url.Values) (state, challenge, callback, name string, ok bool) {
	for _, k := range []string{"state", "challenge", "callback", "name"} {
		if len(v[k]) != 1 {
			return "", "", "", "", false
		}
	}
	state, challenge, callback, name = v.Get("state"), v.Get("challenge"), v.Get("callback"), strings.TrimSpace(v.Get("name"))
	u, err := url.Parse(callback)
	if err != nil || u.Scheme != "http" || u.Hostname() != "127.0.0.1" || u.User != nil || u.Path != "/auth/callback" || u.RawQuery != "" || u.Fragment != "" {
		return "", "", "", "", false
	}
	port, err := strconv.Atoi(u.Port())
	ok = err == nil && port >= 1024 && port <= 65535 && isSecret(state) && isSecret(challenge) && name != "" && len(name) <= 128 &&
		!strings.ContainsAny(name, "\r\n\x00")
	return state, challenge, callback, name, ok
}

var setupPage = template.Must(template.New("setup").Parse(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect fpv-race-pits · AUFPV (test server)</title>
<style>
:root{color-scheme:light dark;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:Canvas;color:CanvasText}
main{max-width:420px;padding:32px;display:flex;flex-direction:column;gap:16px}
h1{margin:0;font-size:28px;letter-spacing:-0.02em}p{margin:0;opacity:.75;line-height:1.5}
label{display:flex;flex-direction:column;gap:6px;font-weight:600}
select,button{min-height:44px;font:inherit;border-radius:10px;padding:0 14px}
button{border:0;font-weight:700;cursor:pointer;background:AccentColor;color:AccentColorText}
small{opacity:.6}
</style></head><body><main>
<h1>Connect fpv-race-pits</h1>
<p>Signed in as <strong>Race Director</strong>. Allow <strong>{{.Name}}</strong> to publish live timing to your club page?</p>
<form method="post" action="/dronedash/pits/setup/approve">
<input type="hidden" name="state" value="{{.State}}"><input type="hidden" name="challenge" value="{{.Challenge}}">
<input type="hidden" name="callback" value="{{.Callback}}"><input type="hidden" name="name" value="{{.Name}}">
<label>Club<select name="club_id"><option value="1">{{.Club}}</option></select></label>
<p><button type="submit">Connect this computer</button></p>
</form>
<small>AUFPV test server — part of the fpv-race-pits demo. Nothing leaves this computer.</small>
</main></body></html>`))

func (s *Server) setup(w http.ResponseWriter, r *http.Request) {
	state, challenge, callback, name, ok := setupRequest(r.URL.Query())
	if !ok {
		http.Error(w, "Start sign-in again from fpv-race-pits", http.StatusBadRequest)
		return
	}
	if s.AutoApprove {
		s.redirectWithCode(w, r, state, challenge, callback, name)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	_ = setupPage.Execute(w, map[string]string{"State": state, "Challenge": challenge, "Callback": callback, "Name": name, "Club": s.ClubName})
}

func (s *Server) approve(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 4096)
	if r.ParseForm() != nil {
		http.Error(w, "Invalid setup request", http.StatusBadRequest)
		return
	}
	state, challenge, callback, name, ok := setupRequest(r.PostForm)
	if !ok {
		http.Error(w, "Choose your club again", http.StatusBadRequest)
		return
	}
	s.redirectWithCode(w, r, state, challenge, callback, name)
}

func (s *Server) redirectWithCode(w http.ResponseWriter, r *http.Request, state, challenge, callback, name string) {
	code := aufpv.Secret()
	s.mu.Lock()
	s.handoffs[handoffKey(code, challenge)] = handoff{name: name, expires: time.Now().Add(2 * time.Minute)}
	s.mu.Unlock()
	target, _ := url.Parse(callback)
	target.RawQuery = url.Values{"state": {state}, "code": {code}}.Encode()
	http.Redirect(w, r, target.String(), http.StatusSeeOther)
}

func (s *Server) claim(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Code     string `json:"code"`
		Verifier string `json:"verifier"`
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096))
	dec.DisallowUnknownFields()
	if dec.Decode(&in) != nil || !isSecret(in.Code) || !isSecret(in.Verifier) {
		http.Error(w, "Start sign-in again from fpv-race-pits", http.StatusBadRequest)
		return
	}
	key := handoffKey(in.Code, aufpv.Digest(in.Verifier))
	s.mu.Lock()
	h, ok := s.handoffs[key]
	delete(s.handoffs, key) // one use
	if !ok || time.Now().After(h.expires) {
		s.mu.Unlock()
		http.Error(w, "Sign-in expired or already used. Start again.", http.StatusUnauthorized)
		return
	}
	tok := "ddi_" + aufpv.Secret()[:40]
	s.tokens[tok] = true
	s.mu.Unlock()
	writeJSON(w, map[string]any{"base_url": s.URL, "club_name": s.ClubName, "token": tok, "computer_name": h.name})
}

func (s *Server) authorized(w http.ResponseWriter, r *http.Request) bool {
	s.mu.Lock()
	down := s.unavailable
	s.mu.Unlock()
	if down {
		http.Error(w, "upstream unavailable", http.StatusServiceUnavailable)
		return false
	}
	if s.OAuth != nil && s.OAuth.IsToken(r) {
		if _, ref := s.OAuth.Check(r, "http://"+r.Host); ref != nil {
			ref.Write(w)
			return false
		}
		s.mu.Lock()
		s.oauthUses++
		s.mu.Unlock()
		return true
	}
	tok := strings.TrimSpace(strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer "))
	s.mu.Lock()
	ok := tok != "" && s.tokens[tok]
	s.mu.Unlock()
	if !ok {
		http.Error(w, "invalid token", http.StatusUnauthorized)
		return false
	}
	return true
}

func (s *Server) ingest(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-DD-Partial", "1")
	if !s.authorized(w, r) {
		return
	}
	clientHash := strings.Trim(r.Header.Get("If-None-Match"), `"`)
	s.mu.Lock()
	if clientHash != "" && clientHash == s.lastHash {
		s.ingests = append(s.ingests, Ingest{Hash: clientHash, Status: http.StatusNoContent, Agent: r.Header.Get("X-DD-Agent-Version"),
			Gzip: strings.EqualFold(r.Header.Get("Content-Encoding"), "gzip")})
		s.mu.Unlock()
		_, _ = io.Copy(io.Discard, r.Body)
		w.Header().Set("ETag", `"`+clientHash+`"`)
		w.WriteHeader(http.StatusNoContent)
		return
	}
	s.mu.Unlock()
	gz := strings.EqualFold(r.Header.Get("Content-Encoding"), "gzip")
	body, err := readBody(r, gz)
	if err != nil {
		http.Error(w, "read body: "+err.Error(), http.StatusBadRequest)
		return
	}
	var snap aufpv.Snapshot
	if err := json.Unmarshal(body, &snap); err != nil {
		http.Error(w, "decode snapshot: "+err.Error(), http.StatusBadRequest)
		return
	}
	if snap.Event.ID == "" {
		http.Error(w, "snapshot missing event.ID", http.StatusBadRequest)
		return
	}
	sum := sha256.Sum256(body)
	verified := clientHash != "" && hex.EncodeToString(sum[:]) == clientHash
	s.mu.Lock()
	if verified {
		s.lastHash = clientHash
	}
	id, ok := s.meetingIDs[snap.Event.ID]
	if !ok {
		id = 100 + len(s.meetingIDs)
		s.meetingIDs[snap.Event.ID] = id
	}
	s.meetingName[snap.Event.ID] = snap.Event.Name
	s.ingests = append(s.ingests, Ingest{Snapshot: snap, Gzip: gz, Hash: clientHash, Status: http.StatusOK,
		Agent: r.Header.Get("X-DD-Agent-Version"), Size: len(body)})
	demo := s.DemoCorrections && !s.demoDone
	s.mu.Unlock()
	if demo {
		s.maybeDemoCorrection(snap)
	}
	laps := 0
	for _, rc := range snap.Races {
		laps += len(rc.Laps)
	}
	w.Header().Set("ETag", `"`+clientHash+`"`)
	writeJSON(w, map[string]any{"ok": true, "event_id": id, "event": snap.Event.Name, "races": len(snap.Races), "laps": laps,
		"ingest_at": time.Now().UTC().Format(time.RFC3339)})
}

// maybeDemoCorrection raises one "false crossing" correction for the first
// finished heat in which a pilot has two or more laps (the lap-review page's
// typical fix), so the demo shows the back-channel working.
func (s *Server) maybeDemoCorrection(snap aufpv.Snapshot) {
	names := map[string]string{}
	for _, p := range snap.Pilots {
		names[p.ID] = p.Name
	}
	for _, rc := range snap.Races {
		if aufpv.ParseSnapTime(rc.End).IsZero() {
			continue
		}
		byPilot := map[string][]aufpv.SnapDetection{}
		for _, d := range rc.Detections {
			if d.Valid && d.IsLapEnd && d.TimingSystemIndex == 0 && d.LapNumber > 0 {
				byPilot[d.Pilot] = append(byPilot[d.Pilot], d)
			}
		}
		for pilot, dets := range byPilot {
			if len(dets) < 2 {
				continue
			}
			last := dets[len(dets)-1]
			s.mu.Lock()
			if s.demoDone {
				s.mu.Unlock()
				return
			}
			s.demoDone = true
			s.mu.Unlock()
			s.QueueCorrection(aufpv.LapCorrection{EventID: snap.Event.ID, RaceID: rc.ID, PilotID: pilot, Pilot: names[pilot],
				Invalidate: []string{last.ID}})
			return
		}
	}
}

func readBody(r *http.Request, gz bool) ([]byte, error) {
	const max = 10 << 20
	if !gz {
		return io.ReadAll(io.LimitReader(r.Body, max))
	}
	zr, err := gzip.NewReader(io.LimitReader(r.Body, max))
	if err != nil {
		return nil, fmt.Errorf("gzip: %w", err)
	}
	defer zr.Close()
	b, err := io.ReadAll(io.LimitReader(zr, max+1))
	if err != nil {
		return nil, err
	}
	if len(b) > max {
		return nil, errors.New("decompressed body too large")
	}
	return b, nil
}

// claimCorrections hands out approved corrections (approved → sending).
func (s *Server) claimCorrections(event string) []aufpv.LapCorrection {
	s.mu.Lock()
	defer s.mu.Unlock()
	var out []aufpv.LapCorrection
	for _, c := range s.corrections {
		if c.Status != "approved" || (event != "" && c.EventID != event) {
			continue
		}
		c.Status = "sending"
		out = append(out, c.LapCorrection)
		if len(out) == 10 {
			break
		}
	}
	return out
}

func (s *Server) lapCorrections(w http.ResponseWriter, r *http.Request) {
	if !s.authorized(w, r) {
		return
	}
	wait, _ := strconv.Atoi(r.URL.Query().Get("wait"))
	if wait < 0 {
		wait = 0
	}
	if wait > 25 {
		wait = 25
	}
	event := strings.TrimSpace(r.URL.Query().Get("event"))
	deadline := time.NewTimer(time.Duration(wait) * time.Second)
	defer deadline.Stop()
	for {
		s.mu.Lock()
		wake := s.wake
		s.mu.Unlock()
		if lcs := s.claimCorrections(event); len(lcs) > 0 {
			writeJSON(w, aufpv.LapCorrectionsResponse{Corrections: lcs})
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

// ResendUnacked returns "sending" corrections to "approved", as the real
// server does after its resend interval when no ack arrived.
func (s *Server) ResendUnacked() {
	s.mu.Lock()
	for _, c := range s.corrections {
		if c.Status == "sending" {
			c.Status = "approved"
		}
	}
	close(s.wake)
	s.wake = make(chan struct{})
	s.mu.Unlock()
}

func (s *Server) ack(w http.ResponseWriter, r *http.Request) {
	if !s.authorized(w, r) {
		return
	}
	var req aufpv.LapCorrectionAck
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<16)).Decode(&req); err != nil {
		http.Error(w, "decode: "+err.Error(), http.StatusBadRequest)
		return
	}
	s.mu.Lock()
	for _, res := range req.Results {
		for _, c := range s.corrections {
			if c.ID == res.ID && c.Status == "sending" {
				c.Status, c.Detail = "failed", res.Detail
				if res.OK {
					c.Status = "applied"
				}
			}
		}
	}
	s.mu.Unlock()
	writeJSON(w, map[string]bool{"ok": true})
}

// PilotPacks maps a meeting id to the pilot pack zip the fake serves; a
// meeting without one gets a small generated pack (demo).
func (s *Server) SetPilotPack(meetingID string, zip []byte) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.packs == nil {
		s.packs = map[string][]byte{}
	}
	s.packs[meetingID] = zip
}

func (s *Server) pilotPack(w http.ResponseWriter, r *http.Request) {
	if !s.authorized(w, r) {
		return
	}
	id := strings.TrimPrefix(r.URL.Path, "/admin/export/trackside-pack/")
	s.mu.Lock()
	b, ok := s.packs[id]
	s.mu.Unlock()
	if !ok {
		var err error
		if b, err = demoPilotPack(); err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
	}
	w.Header().Set("Content-Type", "application/zip")
	_, _ = w.Write(b)
}

// demoPilotPack is a pilot pack with three pilots (paste list + names).
func demoPilotPack() ([]byte, error) {
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	files := map[string]string{
		"pilots-paste-list.txt": "Nova\nVortex\nComet\n",
		"pilots.csv":            "Callsign,First Name,Last Name\nNova,Ava,Stone\nVortex,Sam,Reid\nComet,Kai,Lee\n",
		"README.txt":            "Pilot pack from the AUFPV test server.\n",
	}
	for _, name := range []string{"pilots-paste-list.txt", "pilots.csv", "README.txt"} {
		f, err := zw.Create(name)
		if err != nil {
			return nil, err
		}
		if _, err := f.Write([]byte(files[name])); err != nil {
			return nil, err
		}
	}
	if err := zw.Close(); err != nil {
		return nil, err
	}
	return buf.Bytes(), nil
}

func (s *Server) meetings(w http.ResponseWriter, _ *http.Request) {
	s.mu.Lock()
	if s.unavailable {
		s.mu.Unlock()
		http.Error(w, "upstream unavailable", http.StatusServiceUnavailable)
		return
	}
	out := append([]aufpv.Meeting{}, s.Meetings...)
	for ev, id := range s.meetingIDs {
		out = append(out, aufpv.Meeting{ID: id, Name: s.meetingName[ev], Current: true})
	}
	s.mu.Unlock()
	sort.Slice(out, func(i, j int) bool { return out[i].ID > out[j].ID })
	writeJSON(w, map[string]any{"meetings": out})
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(v)
}

// OAuthUses is how many requests came with a sign-in's token.
func (s *Server) OAuthUses() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.oauthUses
}

// IngestCount is how many pushes arrived.
func (s *Server) IngestCount() int {
	s.mu.Lock()
	defer s.mu.Unlock()
	return len(s.ingests)
}

func (s *Server) members(w http.ResponseWriter, r *http.Request) {
	if s.OAuth == nil || !s.OAuth.IsToken(r) {
		writeJSONStatus(w, http.StatusForbidden, map[string]string{"error": "sign_in_required"})
		return
	}
	if !s.authorized(w, r) {
		return
	}
	s.mu.Lock()
	s.MemberSince = append(s.MemberSince, r.URL.Query().Get("since"))
	list := append([]aufpv.Member(nil), s.Members[r.Host]...)
	s.mu.Unlock()
	ids := []int{}
	for _, m := range list {
		ids = append(ids, m.PilotID)
	}
	writeJSON(w, map[string]any{"as_of": time.Now().UTC().Format(time.RFC3339Nano), "pilot_ids": ids, "members": list, "count": len(list)})
}

func (s *Server) putPronunciation(w http.ResponseWriter, r *http.Request) {
	if !s.authorized(w, r) {
		return
	}
	id, _ := strconv.Atoi(strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/dronedash/v2/pilots/"), "/pronunciation"))
	var in aufpv.PronunciationPut
	_ = json.NewDecoder(r.Body).Decode(&in)
	at, _ := time.Parse(time.RFC3339Nano, in.UpdatedAt)
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.Pronunciations == nil {
		s.Pronunciations = map[int]aufpv.WirePronunciation{}
	}
	cur, has := s.Pronunciations[id]
	curAt, _ := time.Parse(time.RFC3339Nano, cur.UpdatedAt)
	// Newest wins; on a tie the pilot's own edit beats an official's. The server records who (the signed-in person).
	if has && (at.Before(curAt) || at.Equal(curAt) && cur.UpdatedBy == "pilot") {
		writeJSON(w, map[string]any{"applied": false, "pronunciation": cur})
		return
	}
	text := ""
	if in.Text != nil {
		text = *in.Text
	}
	p := aufpv.WirePronunciation{Text: text, UpdatedAt: at.UTC().Format(time.RFC3339Nano), UpdatedBy: "official", ByName: s.Person}
	s.Pronunciations[id] = p
	writeJSON(w, map[string]any{"applied": true, "pronunciation": p})
}

func writeJSONStatus(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

// Created is what POST /dronedash/v2/events got, in order (a copy).
func (s *Server) Created() []aufpv.CreateEventIn {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]aufpv.CreateEventIn{}, s.CreatedIn...)
}

func (s *Server) createEvent(w http.ResponseWriter, r *http.Request) {
	if s.OAuth == nil || !s.OAuth.IsToken(r) {
		writeJSONStatus(w, http.StatusForbidden, map[string]string{"error": "sign_in_required"})
		return
	}
	if !s.authorized(w, r) {
		return
	}
	var in aufpv.CreateEventIn
	_ = json.NewDecoder(r.Body).Decode(&in)
	s.mu.Lock()
	defer s.mu.Unlock()
	s.CreatedIn = append(s.CreatedIn, in)
	// As AUFPV: registration opens only for someone who may edit the club's events; new events start closed.
	reg, note := "closed", ""
	if in.Registration == "open" {
		if s.NoEventsEdit {
			note = "You can't change registration for events here, so it was left as it was — ask a club admin, or change it on the event's page on the website."
		} else {
			reg = "open"
		}
	}
	answer := func(e aufpv.SiteEvent, created bool) map[string]any {
		return map[string]any{"id": e.ID, "app_event_id": e.AppEventID, "title": e.Title, "status": e.Status, "date": e.Date, "url": e.URL,
			"created": created, "registration": reg, "registration_note": note}
	}
	list := s.SiteEvents[r.Host]
	for i, e := range list {
		if e.AppEventID == in.AppEventID && in.AppEventID != "" {
			list[i].Title, list[i].Date = in.Title, in.Date
			writeJSONStatus(w, http.StatusOK, answer(list[i], false))
			return
		}
	}
	e := aufpv.SiteEvent{ID: 500 + len(list), Title: in.Title, Date: in.Date, Status: "published", AppEventID: in.AppEventID, URL: "http://" + r.Host + "/events/" + in.AppEventID}
	s.SiteEvents[r.Host] = append(list, e)
	writeJSONStatus(w, http.StatusCreated, answer(e, true))
}
