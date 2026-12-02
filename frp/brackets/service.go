package brackets

// The app's brackets as the plugin's bracket sync uses them (GET/PUT/POST under /brackets, /events/{id}/brackets,
// /classes/{id}/brackets): the app keeps the bracket and runs its engine; the plugin only carries placings to and
// from AUFPV. That way the bracket is always drawn by the app's own engine, the same one fpv-race-pits.com shows.

import (
	"context"
	"strconv"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/bracketsync"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/raceformat"
)

// Info is SyncInfo with the fresh drawing's line-ups (none for a draft, or an engine only the app has).
type Info struct {
	SyncInfo
	Lineups []bracketsync.Lineup `json:"lineups"`
}

// Service calls the app's bracket sync endpoints.
type Service struct{ h frp.Host }

// New is the app's brackets over h.
func New(h frp.Host) *Service { return &Service{h: h} }

// SyncInfo reads one bracket for the sync.
func (s *Service) SyncInfo(ctx context.Context, id core.ID) (Info, error) {
	var out Info
	err := s.h.API(ctx, "GET", "/brackets/"+id.String()+"/sync-info", nil, &out)
	return out, err
}

// ApplyRemotePlacing records a result entered on AUFPV ([] = not run); false when the bracket already had it.
func (s *Service) ApplyRemotePlacing(ctx context.Context, id core.ID, key string, placing []string) (bool, error) {
	if placing == nil {
		placing = []string{}
	}
	var out struct {
		Applied bool `json:"applied"`
	}
	err := s.h.API(ctx, "PUT", "/brackets/"+id.String()+"/remote-placings/"+key, map[string]any{"placing": placing}, &out)
	return out.Applied, err
}

// ByExternalID finds the bracket taken in from AUFPV's bracket ext.
func (s *Service) ByExternalID(ctx context.Context, eventID core.ID, ext int) (core.ID, bool) {
	var out struct {
		ID core.ID `json:"id"`
	}
	if err := s.h.API(ctx, "GET", "/events/"+eventID.String()+"/brackets/by-external/"+strconv.Itoa(ext), nil, &out); err != nil {
		return core.NilID, false
	}
	return out.ID, out.ID != core.NilID
}

// MatchImport finds this event's pilots for AUFPV's seeds.
func (s *Service) MatchImport(ctx context.Context, eventID core.ID, names []string) (core.ID, []core.ID, []string, error) {
	var out struct {
		ClassID  *core.ID  `json:"classId"`
		PilotIDs []core.ID `json:"pilotIds"`
		Missing  []string  `json:"missing"`
	}
	err := s.h.API(ctx, "POST", "/events/"+eventID.String()+"/brackets/match", map[string]any{"names": names}, &out)
	cls := core.NilID
	if out.ClassID != nil {
		cls = *out.ClassID
	}
	return cls, out.PilotIDs, out.Missing, err
}

// ImportLocked takes in a bracket made on AUFPV, already locked.
func (s *Service) ImportLocked(ctx context.Context, classID core.ID, name string, ext int, kind raceformat.FormatKind, cfg raceformat.Config) (core.ID, error) {
	var out struct {
		ID core.ID `json:"id"`
	}
	err := s.h.API(ctx, "POST", "/classes/"+classID.String()+"/brackets/import",
		map[string]any{"name": name, "externalId": ext, "kind": kind, "config": cfg}, &out)
	return out.ID, err
}

// Preview is the app's engine replaying placings onto a bracket (no side effects): its line-ups, the races the
// placings applied to, and the ones that didn't fit.
func (s *Service) Preview(ctx context.Context, kind raceformat.FormatKind, cfg raceformat.Config, placings map[string][]string) (lineups []bracketsync.Lineup, applied, stale []string, err error) {
	var out struct {
		Lineups []bracketsync.Lineup `json:"lineups"`
		Applied []string             `json:"applied"`
		Stale   []string             `json:"stale"`
	}
	err = s.h.API(ctx, "POST", "/brackets/preview", map[string]any{"kind": kind, "config": cfg, "placings": placings}, &out)
	return out.Lineups, out.Applied, out.Stale, err
}
