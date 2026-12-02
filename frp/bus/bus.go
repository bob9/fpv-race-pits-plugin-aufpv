// Package bus is the AUFPV plugin's message bus, with the app bus's names: the plugin's code subscribes to the
// app's events (race.*, event.*, …) and publishes its own (sync.*).
//
//   - What the app announces comes in over the plugin protocol (the plugin subscribes on the host; main.go hands each
//     event to Deliver) and fans out to Subscribe's subscribers here.
//   - What the plugin publishes under its own topics (sync.status, sync.meeting-setup, …) goes to the host as
//     "plugin.<id>.<topic>", where the plugin's pages hear it.
//   - The app's own topics (event.updated, pilot.updated, import.updated) are announced by the app itself when the
//     plugin changes something through the REST API, so publishing them here goes nowhere.
package bus

import (
	"context"
	"encoding/json"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
)

// Message is one bus message.
type Message struct {
	Seq   uint64          `json:"seq"`
	Time  time.Time       `json:"time"`
	Topic string          `json:"topic"`
	Data  json.RawMessage `json:"data,omitempty"`
	Scope Scope           `json:"-"`
}

// Scope tags a message for stream filtering (kept for the code's sake: the host's bus.publish carries no scope).
type Scope struct {
	EventID  string   `json:"eventId,omitempty"`
	RaceID   string   `json:"raceId,omitempty"`
	PilotID  string   `json:"pilotId,omitempty"`
	PilotIDs []string `json:"pilotIds,omitempty"`
}

// Bus fans the app's messages out to the plugin's subscribers, and sends the plugin's own to the host.
type Bus struct {
	h   frp.Host
	own []string // topic prefixes the plugin owns ("sync.")

	mu      sync.RWMutex
	seq     uint64
	subs    map[*Sub]struct{}
	now     func() time.Time
	watches []func(topic string, data json.RawMessage)
}

// Watch calls fn for each of the plugin's own messages as it publishes them (the program reacts to its own
// sync.meeting-setup, as the built-in did on the app's bus).
func (b *Bus) Watch(fn func(topic string, data json.RawMessage)) {
	b.mu.Lock()
	b.watches = append(b.watches, fn)
	b.mu.Unlock()
}

// New is the bus over h; own are the topic prefixes the plugin publishes under its own namespace.
func New(h frp.Host, own ...string) *Bus {
	return &Bus{h: h, own: own, subs: map[*Sub]struct{}{}, now: time.Now}
}

// Sub is a subscription. Read from C; call Close when done.
type Sub struct {
	C     <-chan Message
	c     chan Message
	b     *Bus
	match func(topic string) bool
}

// Subscribe receives the app's messages whose topic satisfies match (nil = all).
func (b *Bus) Subscribe(buffer int, match func(topic string) bool) *Sub {
	if buffer <= 0 {
		buffer = 256
	}
	c := make(chan Message, buffer)
	s := &Sub{C: c, c: c, b: b, match: match}
	b.mu.Lock()
	b.subs[s] = struct{}{}
	b.mu.Unlock()
	return s
}

// Close ends the subscription and closes C.
func (s *Sub) Close() {
	s.b.mu.Lock()
	if _, ok := s.b.subs[s]; ok {
		delete(s.b.subs, s)
		close(s.c)
	}
	s.b.mu.Unlock()
}

// Deliver hands an event from the app to the subscribers (a slow one drops it rather than hold the others up, as on
// the app's bus).
func (b *Bus) Deliver(ev protocol.Event) {
	b.mu.Lock()
	b.seq++
	m := Message{Seq: b.seq, Time: ev.Time, Topic: ev.Topic, Data: ev.Data}
	if m.Time.IsZero() {
		m.Time = b.now()
	}
	for s := range b.subs {
		if s.match != nil && !s.match(m.Topic) {
			continue
		}
		select {
		case s.c <- m:
		default:
		}
	}
	b.mu.Unlock()
}

// Publish sends data on topic.
func (b *Bus) Publish(topic string, data any) Message {
	return b.PublishScoped(topic, Scope{}, data)
}

// PublishScoped sends data on topic: the plugin's own topics go to the host under its namespace.
func (b *Bus) PublishScoped(topic string, scope Scope, data any) Message {
	var raw json.RawMessage
	switch v := data.(type) {
	case nil:
	case json.RawMessage:
		raw = v
	default:
		raw, _ = json.Marshal(v)
	}
	b.mu.Lock()
	b.seq++
	m := Message{Seq: b.seq, Time: b.now(), Topic: topic, Data: raw, Scope: scope}
	watches := append([]func(string, json.RawMessage){}, b.watches...)
	b.mu.Unlock()
	for _, fn := range watches {
		fn(topic, raw)
	}
	if b.owns(topic) && b.h != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		_ = b.h.Call(ctx, protocol.MethodBusPublish, protocol.PublishParams{Topic: b.h.Topic(topic), Data: raw}, nil)
		cancel()
	}
	return m
}

func (b *Bus) owns(topic string) bool {
	for _, p := range b.own {
		if strings.HasPrefix(topic, p) {
			return true
		}
	}
	return false
}
