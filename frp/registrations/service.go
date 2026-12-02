package registrations

import (
	"context"
	"encoding/json"
	"slices"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
)

// Service is an event's entries, over the app's REST API.
type Service struct{ h frp.Host }

func New(d deps.Deps) *Service { return &Service{h: d.Host} }

// List is the event's entries (GET /events/{id}/registrations).
func (s *Service) List(ctx context.Context, eventID core.ID) ([]Registration, error) {
	return frp.ListAll[Registration](ctx, s.h, "/events/"+eventID.String()+"/registrations")
}

// Create enters a pilot (POST /events/{id}/registrations), with b.Source as the entry's source ("aufpv").
func (s *Service) Create(ctx context.Context, eventID core.ID, b Body) (Registration, error) {
	raw, err := json.Marshal(b)
	if err != nil {
		return Registration{}, err
	}
	body := map[string]any{}
	if err := json.Unmarshal(raw, &body); err != nil {
		return Registration{}, err
	}
	if b.Source != "" {
		body["source"] = b.Source
	}
	var rg Registration
	err = s.h.API(ctx, "POST", "/events/"+eventID.String()+"/registrations", body, &rg)
	return rg, err
}

// Edit changes an entry's classes, video system, channel or status as fn does to the current one, sending only what
// changed (PATCH /registrations/{id}?leaveHeats=false: the pilot keeps the heats already set, as the meeting sync sets
// heats itself).
func (s *Service) Edit(ctx context.Context, id core.ID, fn func(rg *Registration)) (Registration, error) {
	var cur Registration
	if err := s.h.API(ctx, "GET", "/registrations/"+id.String(), nil, &cur); err != nil {
		return Registration{}, err
	}
	next := cur
	next.ClassIDs = slices.Clone(cur.ClassIDs)
	fn(&next)
	patch := map[string]any{}
	if !slices.Equal(next.ClassIDs, cur.ClassIDs) {
		patch["classIds"] = next.ClassIDs
	}
	if next.VideoSystem != cur.VideoSystem {
		patch["videoSystem"] = next.VideoSystem
	}
	if !sameID(next.ChannelID, cur.ChannelID) && next.ChannelID != nil {
		patch["channelId"] = *next.ChannelID
	}
	if next.Status != cur.Status {
		patch["status"] = next.Status
	}
	if len(patch) == 0 {
		return cur, nil
	}
	var out Registration
	err := s.h.API(ctx, "PATCH", "/registrations/"+id.String()+"?leaveHeats=false", patch, &out)
	return out, err
}

func sameID(a, b *core.ID) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}

// EventPool is the event's channels, in its order.
func EventPool(ev core.Event) []core.Channel {
	var pool []core.Channel
	for _, id := range ev.Channels {
		if c, ok := core.ChannelByID(id); ok {
			pool = append(pool, c)
		}
	}
	return pool
}
