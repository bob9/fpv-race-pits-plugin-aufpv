package classes

import (
	"context"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
)

// Service is an event's classes, over the app's REST API.
type Service struct{ h frp.Host }

func New(d deps.Deps) *Service { return &Service{h: d.Host} }

// List is the event's classes (GET /events/{id}/classes).
func (s *Service) List(ctx context.Context, eventID core.ID) ([]Class, error) {
	return frp.ListAll[Class](ctx, s.h, "/events/"+eventID.String()+"/classes")
}

// Get is one class (GET /classes/{id}).
func (s *Service) Get(ctx context.Context, id core.ID) (Class, error) {
	var c Class
	err := s.h.API(ctx, "GET", "/classes/"+id.String(), nil, &c)
	return c, err
}

// Create adds a class to the event (POST /events/{id}/classes).
func (s *Service) Create(ctx context.Context, eventID core.ID, b CreateBody) (Class, error) {
	var c Class
	err := s.h.API(ctx, "POST", "/events/"+eventID.String()+"/classes", b, &c)
	return c, err
}

// Rename renames a class (PATCH /classes/{id}; the app tells everyone, event.updated).
func (s *Service) Rename(ctx context.Context, id core.ID, name string) error {
	return s.h.API(ctx, "PATCH", "/classes/"+id.String(), map[string]any{"name": name}, nil)
}
