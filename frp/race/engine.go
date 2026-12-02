package race

// Engine is race control as the AUFPV code uses it: read a race (race control's live copy while it runs), change a
// few of its fields, add and remove a lap detection. In the plugin each is a REST call; the app's race control does
// the work, as before.

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Edit is what a detection change did.
type Edit struct {
	Race                core.Race
	Detection           *core.Detection
	PilotID             core.ID
	ResultsRecalculated bool
}

// Engine calls the app's race control.
type Engine struct {
	h  frp.Host
	st *store.Store
}

// NewEngine is race control over h.
func NewEngine(h frp.Host, st *store.Store) *Engine { return &Engine{h: h, st: st} }

// TODO(aufpv-phase4): the REST paths below follow docs/plugins/aufpv-phase4.md "REST for AUFPV's writes" once
// written; until then they are placeholders and the plugin isn't run.

// LoadedRaceID is the race race control has loaded (nil when none).
func (e *Engine) LoadedRaceID() core.ID {
	var rc struct {
		RaceID *core.ID `json:"raceId"`
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := e.h.API(ctx, "GET", "/race-control", nil, &rc); err != nil || rc.RaceID == nil {
		return core.NilID
	}
	return *rc.RaceID
}

// Race is a race, race control's live copy when it is loaded.
func (e *Engine) Race(ctx context.Context, id core.ID) (core.Race, error) {
	var r core.Race
	err := e.h.API(ctx, "GET", "/races/"+id.String()+"?shape=core", nil, &r)
	if frp.Status(err) == 404 || frp.Status(err) == 400 {
		return e.st.GetRace(ctx, id)
	}
	return r, err
}

// patchable maps the race fields the AUFPV code changes to the REST patch's names.
var patchable = map[string]func(r core.Race) (string, any){
	"externalId": func(r core.Race) (string, any) { return "externalId", r.ExternalID },
	"targetLaps": func(r core.Race) (string, any) { return "targetLaps", r.TargetLaps },
	"timeLimit":  func(r core.Race) (string, any) { return "timeLimitMs", r.TimeLimit.Milliseconds() },
}

// Mutate applies fn to a copy of the race and sends what it changed. Only the fields the AUFPV code changes may
// change (patchable); anything else is refused rather than silently dropped.
func (e *Engine) Mutate(ctx context.Context, id core.ID, fn func(r *core.Race) error) (core.Race, error) {
	before, err := e.Race(ctx, id)
	if err != nil {
		return core.Race{}, err
	}
	after := before
	after.Pilots = append([]core.RacePilot(nil), before.Pilots...)
	after.Detections = append([]core.Detection(nil), before.Detections...)
	after.Laps = append([]core.Lap(nil), before.Laps...)
	if err := fn(&after); err != nil {
		return core.Race{}, err
	}
	b, _ := json.Marshal(before)
	a, _ := json.Marshal(after)
	var bm, am map[string]json.RawMessage
	_ = json.Unmarshal(b, &bm)
	_ = json.Unmarshal(a, &am)
	patch := map[string]any{}
	for k, v := range am {
		if string(bm[k]) == string(v) {
			continue
		}
		f, ok := patchable[k]
		if !ok {
			return core.Race{}, fmt.Errorf("race: the plugin can't change %q over the API", k)
		}
		name, val := f(after)
		patch[name] = val
	}
	for k := range bm {
		if _, ok := am[k]; !ok {
			if _, ok := patchable[k]; !ok {
				return core.Race{}, fmt.Errorf("race: the plugin can't clear %q over the API", k)
			}
			name, val := patchable[k](after)
			patch[name] = val
		}
	}
	if len(patch) == 0 {
		return before, nil
	}
	if err := e.h.API(ctx, "PATCH", "/races/"+id.String(), patch, nil); err != nil {
		return core.Race{}, err
	}
	return e.Race(ctx, id)
}

// AddDetection adds a lap detection to a race (a lap correction).
func (e *Engine) AddDetection(ctx context.Context, raceID core.ID, d core.Detection) (Edit, error) {
	var out struct {
		ID core.ID `json:"id"`
	}
	// The whole detection as race control keeps it (the REST body is settled in docs/plugins/aufpv-phase4.md).
	body := d
	if err := e.h.API(ctx, "POST", "/races/"+raceID.String()+"/detections", body, &out); err != nil {
		return Edit{}, err
	}
	r, err := e.Race(ctx, raceID)
	d.ID = out.ID
	return Edit{Race: r, Detection: &d, PilotID: d.PilotID}, err
}

// RemoveDetection removes a lap detection.
func (e *Engine) RemoveDetection(ctx context.Context, detectionID core.ID) (Edit, error) {
	if err := e.h.API(ctx, "DELETE", "/detections/"+detectionID.String(), nil, nil); err != nil {
		return Edit{}, err
	}
	return Edit{}, nil
}
