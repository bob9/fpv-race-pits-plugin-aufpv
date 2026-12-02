package aufpv

import (
	"context"
	"strconv"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// EventLink is EventPlatformLink: a local event mapped to a remote meeting.
type EventLink struct {
	PlatformID    string  `json:"platformId"`
	EventID       string  `json:"eventId,omitempty"`
	RemoteEventID *string `json:"remoteEventId"`
	RemoteName    string  `json:"remoteName"`
	// ClubEventID is the event on the club's own website it was set up from
	// (registrations come from there); RemoteEventID stays the results meeting.
	ClubEventID   *string   `json:"clubEventId,omitempty"`
	ClubEventName string    `json:"clubEventName,omitempty"`
	AutoPush      bool      `json:"autoPush"`
	Visible       bool      `json:"visible"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

func linkKey(ev core.ID, platform string) string { return ev.String() + ":" + platform }

// EventLinks lists an event's platform links.
func (s *Service) EventLinks(ctx context.Context, ev core.ID) ([]EventLink, error) {
	out, err := s.links.List(ctx, ev.String())
	if out == nil {
		out = []EventLink{}
	}
	return out, err
}

// SetEventLink creates or replaces the link for l.PlatformID and queues a
// push when the event is published automatically.
func (s *Service) SetEventLink(ctx context.Context, ev core.ID, l EventLink) (EventLink, error) {
	l.EventID, l.UpdatedAt = ev.String(), s.now()
	if l.RemoteEventID != nil && *l.RemoteEventID == "" {
		l.RemoteEventID = nil
	}
	if err := s.links.Put(ctx, linkKey(ev, l.PlatformID), ev.String(), l); err != nil {
		return EventLink{}, err
	}
	if st, err := s.load(ctx); err == nil && st.linked() && st.Enabled && l.AutoPush {
		_, _ = s.Enqueue(ctx, KindSnapshot, ev, core.NilID, nil)
	}
	return l, nil
}

// DeleteEventLink removes the link.
func (s *Service) DeleteEventLink(ctx context.Context, ev core.ID, platform string) error {
	return s.links.Delete(ctx, linkKey(ev, platform))
}

// RemoteEvent is the API RemoteEvent.
type RemoteEvent struct {
	RemoteEventID string `json:"remoteEventId"`
	Name          string `json:"name"`
	Date          string `json:"date,omitempty"`
	Registrations *int   `json:"registrations,omitempty"`
	Current       bool   `json:"current,omitempty"`
}

// RemoteEvents lists the club's meetings on AUFPV.
func (s *Service) RemoteEvents(ctx context.Context) ([]RemoteEvent, error) {
	st, err := s.load(ctx)
	if err != nil {
		return nil, err
	}
	c := s.client(st)
	if c == nil {
		return nil, ErrNotLinked
	}
	ms, err := c.Meetings(ctx)
	if err != nil {
		return nil, err
	}
	out := make([]RemoteEvent, 0, len(ms))
	for _, m := range ms {
		out = append(out, RemoteEvent{RemoteEventID: strconv.Itoa(m.ID), Name: m.Name, Current: m.Current})
	}
	return out, nil
}
