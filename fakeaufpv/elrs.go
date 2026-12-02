package fakeaufpv

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
)

// The goggle (ELRS) endpoints: the pilot goggle config, the race-director
// command queue with long-poll + ack, and the delivery report upload.

type elrsState struct {
	mu         sync.Mutex
	config     *aufpv.ELRSConfig
	commands   []aufpv.ELRSCommand
	nextID     int64
	acks       []aufpv.ELRSAckRequest
	deliveries []aufpv.ELRSDeliveryMessage
	wake       chan struct{}
	configGets int
	disabled   bool // an older AUFPV: 404 everywhere
	resend     bool // the next poll re-delivers everything (a lost ack)
}

// ResendELRS makes the next command poll re-deliver every command, as
// AUFPV does when an ack was lost (at-least-once delivery).
func (s *Server) ResendELRS() {
	e := s.elrs()
	e.mu.Lock()
	e.resend = true
	e.mu.Unlock()
}

func (s *Server) elrs() *elrsState {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.goggles == nil {
		s.goggles = &elrsState{wake: make(chan struct{}), nextID: 500}
	}
	return s.goggles
}

// SetELRSConfig sets what GET /dronedash/v2/elrs-config returns (nil = 404).
func (s *Server) SetELRSConfig(cfg *aufpv.ELRSConfig) {
	e := s.elrs()
	e.mu.Lock()
	e.config = cfg
	e.mu.Unlock()
}

// DisableELRS makes the goggle endpoints answer 404 (an older AUFPV).
func (s *Server) DisableELRS(v bool) {
	e := s.elrs()
	e.mu.Lock()
	e.disabled = v
	e.mu.Unlock()
}

// QueueELRSCommand queues a race-director command and returns its id.
func (s *Server) QueueELRSCommand(cmd aufpv.ELRSCommand) int64 {
	e := s.elrs()
	e.mu.Lock()
	e.nextID++
	cmd.ID = e.nextID
	e.commands = append(e.commands, cmd)
	close(e.wake)
	e.wake = make(chan struct{})
	e.mu.Unlock()
	return cmd.ID
}

// ELRSAcks returns every ack the venue posted.
func (s *Server) ELRSAcks() []aufpv.ELRSAckRequest {
	e := s.elrs()
	e.mu.Lock()
	defer e.mu.Unlock()
	return append([]aufpv.ELRSAckRequest(nil), e.acks...)
}

// ELRSDeliveries returns every uploaded delivery message.
func (s *Server) ELRSDeliveries() []aufpv.ELRSDeliveryMessage {
	e := s.elrs()
	e.mu.Lock()
	defer e.mu.Unlock()
	return append([]aufpv.ELRSDeliveryMessage(nil), e.deliveries...)
}

// ELRSConfigGets counts config fetches answered with a body.
func (s *Server) ELRSConfigGets() int {
	e := s.elrs()
	e.mu.Lock()
	defer e.mu.Unlock()
	return e.configGets
}

func (s *Server) serveELRS(w http.ResponseWriter, r *http.Request) bool {
	switch {
	case r.URL.Path == "/dronedash/v2/elrs-config" && r.Method == http.MethodGet:
	case r.URL.Path == "/dronedash/v2/elrs-commands" && r.Method == http.MethodGet:
	case r.URL.Path == "/dronedash/v2/elrs-commands/ack" && r.Method == http.MethodPost:
	case r.URL.Path == "/dronedash/v2/elrs-delivery" && r.Method == http.MethodPost:
	default:
		return false
	}
	if !s.authorized(w, r) {
		return true
	}
	e := s.elrs()
	e.mu.Lock()
	disabled := e.disabled
	e.mu.Unlock()
	if disabled {
		http.NotFound(w, r)
		return true
	}
	switch r.URL.Path {
	case "/dronedash/v2/elrs-config":
		e.mu.Lock()
		cfg := e.config
		e.mu.Unlock()
		if cfg == nil {
			http.Error(w, "no current meeting", http.StatusNotFound)
			return true
		}
		raw, _ := json.Marshal(cfg)
		sum := sha256.Sum256(raw)
		etag := `"` + hex.EncodeToString(sum[:8]) + `"`
		if r.Header.Get("If-None-Match") == etag {
			w.WriteHeader(http.StatusNotModified)
			return true
		}
		e.mu.Lock()
		e.configGets++
		e.mu.Unlock()
		w.Header().Set("ETag", etag)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write(raw)
	case "/dronedash/v2/elrs-commands":
		after, _ := strconv.ParseInt(r.URL.Query().Get("after"), 10, 64)
		wait, _ := strconv.Atoi(r.URL.Query().Get("wait"))
		if wait > 25 {
			wait = 25
		}
		deadline := time.After(time.Duration(wait) * time.Second)
		for {
			e.mu.Lock()
			var out []aufpv.ELRSCommand
			for _, c := range e.commands {
				if c.ID > after || e.resend {
					out = append(out, c)
				}
			}
			e.resend = false
			wake := e.wake
			e.mu.Unlock()
			if len(out) > 0 {
				writeJSON(w, map[string]any{"commands": out})
				return true
			}
			select {
			case <-wake:
			case <-deadline:
				w.WriteHeader(http.StatusNoContent)
				return true
			case <-r.Context().Done():
				return true
			}
		}
	case "/dronedash/v2/elrs-commands/ack":
		var ack aufpv.ELRSAckRequest
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&ack) != nil {
			http.Error(w, "bad ack", http.StatusBadRequest)
			return true
		}
		e.mu.Lock()
		e.acks = append(e.acks, ack)
		e.mu.Unlock()
		writeJSON(w, map[string]any{"ok": true})
	case "/dronedash/v2/elrs-delivery":
		var batch struct {
			Messages []aufpv.ELRSDeliveryMessage `json:"messages"`
		}
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<20)).Decode(&batch) != nil {
			http.Error(w, "bad batch", http.StatusBadRequest)
			return true
		}
		allowed := map[string]bool{}
		for _, k := range aufpv.ELRSDeliveryKinds {
			allowed[k] = true
		}
		for _, m := range batch.Messages {
			if !allowed[m.Kind] {
				http.Error(w, "unknown kind "+m.Kind, http.StatusBadRequest)
				return true
			}
		}
		e.mu.Lock()
		e.deliveries = append(e.deliveries, batch.Messages...)
		e.mu.Unlock()
		writeJSON(w, map[string]any{"ok": true, "accepted": len(batch.Messages)})
	}
	return true
}
