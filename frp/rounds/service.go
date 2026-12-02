package rounds

import (
	"context"
	"sort"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Service is an event's rounds and heats, over the app's REST API. Creates answer the core documents (read back with
// store.*), as the app's own service did.
type Service struct {
	h  frp.Host
	st *store.Store
}

func New(d deps.Deps) *Service { return &Service{h: d.Host, st: d.Store} }

// created is the id of what a create answered (the app answers the rendered document; the core one is read back
// with store.*).
type created struct {
	ID      core.ID `json:"id"`
	EventID core.ID `json:"eventId"`
}

// TimeTrialResult is what making time-trial rounds answered: the rounds made.
type TimeTrialResult struct {
	Applied bool      `json:"applied"`
	Summary string    `json:"summary"`
	Created []created `json:"created"`
}

// GeneratedHeats is what generating heats answered.
type GeneratedHeats struct {
	Applied  bool     `json:"applied"`
	Warnings []string `json:"warnings"`
}

// CreateRound adds a round (POST /events/{id}/rounds).
func (s *Service) CreateRound(ctx context.Context, eventID core.ID, b RoundBody) (core.Round, error) {
	var c created
	if err := s.h.API(ctx, "POST", "/events/"+eventID.String()+"/rounds", b, &c); err != nil {
		return core.Round{}, err
	}
	return s.round(ctx, eventID, c.ID)
}

// CreateRace adds a heat (POST /events/{id}/races).
func (s *Service) CreateRace(ctx context.Context, eventID core.ID, b RaceBody) (core.Race, error) {
	var c created
	if err := s.h.API(ctx, "POST", "/events/"+eventID.String()+"/races", b, &c); err != nil {
		return core.Race{}, err
	}
	return s.st.GetRace(ctx, c.ID)
}

// CreateTimeTrials makes time-trial rounds (POST /events/{id}/rounds/time-trials), in b.Lang.
func (s *Service) CreateTimeTrials(ctx context.Context, eventID core.ID, b TimeTrialRequest) (TimeTrialResult, error) {
	var res TimeTrialResult
	err := s.h.API(frp.WithLang(ctx, b.Lang), "POST", "/events/"+eventID.String()+"/rounds/time-trials", b, &res)
	return res, err
}

// GenerateHeatsFor fills a round with heats (POST /rounds/{id}/generate-heats), in b.Lang.
func (s *Service) GenerateHeatsFor(ctx context.Context, rd core.Round, b GenerateRequest) (GeneratedHeats, error) {
	var res GeneratedHeats
	err := s.h.API(frp.WithLang(ctx, b.Lang), "POST", "/rounds/"+rd.ID.String()+"/generate-heats", b, &res)
	return res, err
}

// RoundRaces is the round's heats in number order (the stored race is the live one: race control saves it with every
// change).
func (s *Service) RoundRaces(ctx context.Context, rd core.Round) ([]core.Race, error) {
	all, err := s.st.ListRaces(ctx, rd.EventID)
	if err != nil {
		return nil, err
	}
	var out []core.Race
	for _, rc := range all {
		if rc.RoundID == rd.ID {
			out = append(out, rc)
		}
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].Number < out[j].Number })
	return out, nil
}

// DeleteRaces deletes heats (DELETE /races/{id} each; one already gone is fine).
func (s *Service) DeleteRaces(ctx context.Context, races []core.Race) error {
	for _, rc := range races {
		if err := s.h.API(ctx, "DELETE", "/races/"+rc.ID.String(), nil, nil); err != nil && !frp.IsNotFound(err) {
			return err
		}
	}
	return nil
}

// DeleteRoundIfEmpty deletes a round with no heats left (DELETE /rounds/{id}); one still in use or already gone is
// left as it is.
func (s *Service) DeleteRoundIfEmpty(ctx context.Context, rd core.Round) error {
	err := s.h.API(ctx, "DELETE", "/rounds/"+rd.ID.String(), nil, nil)
	if err == nil || frp.IsNotFound(err) || frp.Status(err) == 409 {
		return nil
	}
	return err
}

// FindRound is a round by id, whichever event it is in.
func (s *Service) FindRound(ctx context.Context, id core.ID) (core.Round, error) {
	var c created
	if err := s.h.API(ctx, "GET", "/rounds/"+id.String(), nil, &c); err != nil {
		return core.Round{}, err
	}
	return s.round(ctx, c.EventID, id)
}

// UpdateRound changes a round (PATCH /rounds/{id}): name, type, stage kind, class, AUFPV id and settings; its unflown
// heats take the settings' laps and time limit, and the app tells everyone (event.updated).
func (s *Service) UpdateRound(ctx context.Context, id core.ID, b RoundBody) error {
	return s.h.API(ctx, "PATCH", "/rounds/"+id.String(), b, nil)
}

// SaveTimeTrialRanking keeps a class's time-trial ranking rule (PUT /classes/{id}/qualifying/time-trial-rule); a
// locked class is left alone.
func (s *Service) SaveTimeTrialRanking(ctx context.Context, eventID, classID core.ID, b TimeTrialRequest) error {
	return s.h.API(frp.WithLang(ctx, b.Lang), "PUT", "/classes/"+classID.String()+"/qualifying/time-trial-rule", b, nil)
}

func (s *Service) round(ctx context.Context, eventID, id core.ID) (core.Round, error) {
	rs, err := s.st.ListRounds(ctx, eventID)
	if err != nil {
		return core.Round{}, err
	}
	for _, rd := range rs {
		if rd.ID == id {
			return rd, nil
		}
	}
	return core.Round{}, frp.ErrNotFound
}
