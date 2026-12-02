package pilots

import (
	"context"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Service is the app's pilots, over its REST API.
type Service struct {
	h  frp.Host
	st *store.Store
}

func New(d deps.Deps) *Service { return &Service{h: d.Host, st: d.Store} }

// Create adds a pilot with in's name (and AUFPV id when set) (POST /pilots).
func (s *Service) Create(ctx context.Context, in dto.Pilot) (dto.Pilot, error) {
	body := map[string]any{"name": in.Name}
	if in.ExternalID != 0 {
		body["externalId"] = in.ExternalID
	}
	var p dto.Pilot
	err := s.h.API(ctx, "POST", "/pilots", body, &p)
	return p, err
}

// Resolve is the pilot id stands for now (following merges); false when it was never a pilot.
func (s *Service) Resolve(ctx context.Context, id core.ID) (core.Pilot, bool) {
	var r struct {
		PilotID core.ID `json:"pilotId"`
	}
	if err := s.h.API(ctx, "GET", "/pilots/"+id.String()+"/resolved", nil, &r); err != nil {
		return core.Pilot{}, false
	}
	p, err := s.st.GetPilot(ctx, r.PilotID)
	if err != nil {
		return core.Pilot{}, false
	}
	return p, true
}

// SetExternalID records the pilot's AUFPV id (PATCH /pilots/{id}; the app publishes pilot.updated).
func (s *Service) SetExternalID(ctx context.Context, id core.ID, ext int) error {
	return s.h.API(ctx, "PATCH", "/pilots/"+id.String(), map[string]any{"externalId": ext}, nil)
}
