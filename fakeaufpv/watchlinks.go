package fakeaufpv

import (
	"encoding/json"
	"net/http"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
)

// WatchLinkPush is a POST /dronedash/v2/watch-links AUFPV took, and what it answered.
type WatchLinkPush struct {
	aufpv.WatchLinksPush
	Answer aufpv.WatchLinksResult
}

// serveWatchLinks is POST /dronedash/v2/watch-links: a meeting's ▶ Watch links, keyed as the ingest keys them
// (the meeting by the snapshot's event id, heats by its race ids). A meeting no snapshot brought up is 404
// unknown-meeting; heats no snapshot carried come back as unknown. NoWatchLinks makes the route missing (an AUFPV
// from before it).
func (s *Server) serveWatchLinks(w http.ResponseWriter, r *http.Request) bool {
	if r.URL.Path != "/dronedash/v2/watch-links" || r.Method != http.MethodPost {
		return false
	}
	s.mu.Lock()
	missing := s.NoWatchLinks
	s.mu.Unlock()
	if missing {
		http.NotFound(w, r)
		return true
	}
	if !s.authorized(w, r) {
		return true
	}
	var p aufpv.WatchLinksPush
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		writeJSONStatus(w, http.StatusBadRequest, map[string]string{"error": "bad-json", "message": err.Error()})
		return true
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	meeting, ok := s.meetingIDs[p.Event]
	if !ok {
		writeJSONStatus(w, http.StatusNotFound, map[string]string{"error": "unknown-meeting", "message": "AUFPV doesn't have this meeting yet"})
		return true
	}
	known := map[string]bool{}
	for _, in := range s.ingests {
		if in.Snapshot.Event.ID != p.Event {
			continue
		}
		for _, rc := range in.Snapshot.Races {
			known[rc.ID] = true
		}
	}
	res := aufpv.WatchLinksResult{Meeting: meeting}
	for _, h := range p.Heats {
		if known[h.Race] {
			res.Linked++
			res.Changed++
		} else {
			res.Unknown = append(res.Unknown, h.Race)
		}
	}
	if p.Stream != nil {
		res.Stream = "set"
	}
	s.watchLinks = append(s.watchLinks, WatchLinkPush{WatchLinksPush: p, Answer: res})
	writeJSON(w, res)
	return true
}

// WatchLinks are the pushes AUFPV took, oldest first.
func (s *Server) WatchLinks() []WatchLinkPush {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]WatchLinkPush(nil), s.watchLinks...)
}

// SetNoWatchLinks makes POST /dronedash/v2/watch-links missing (true) or there (false).
func (s *Server) SetNoWatchLinks(v bool) {
	s.mu.Lock()
	s.NoWatchLinks = v
	s.mu.Unlock()
}
