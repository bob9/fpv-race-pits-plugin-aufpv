package events

import (
	"context"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
)

// Service makes events, over the app's REST API.
type Service struct{ h frp.Host }

func New(d deps.Deps) *Service { return &Service{h: d.Host} }

// Create makes an event (POST /events), in b.Lang.
func (s *Service) Create(ctx context.Context, b CreateBody) (dto.Event, error) {
	var ev dto.Event
	err := s.h.API(frp.WithLang(ctx, b.Lang), "POST", "/events", b, &ev)
	return ev, err
}
