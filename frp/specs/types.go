package specs

import (
	"context"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// SeatSpec is one seat's effective spec, for pushes to outside websites.
type SeatSpec struct {
	RaceID   core.ID
	PilotID  core.ID
	SpecID   core.ID
	Spec     string
	Verified bool
	// ProSpec: the spec is a "Pro Spec" class (the AUFPV website keeps a
	// separate Pro Spec leaderboard of exactly these heats).
	ProSpec bool
}

// SeatSpecs resolves every seat of races to its effective spec (the race's own flag, else the pilot's day default),
// leaving out seats with none. The app keeps specs in its own collections: read over REST.
// TODO(aufpv-phase4): path from docs/plugins/aufpv-phase4.md "REST for AUFPV's writes".
func SeatSpecs(ctx context.Context, st *store.Store, eventID core.ID, races []core.Race) ([]SeatSpec, error) {
	ids := make([]string, 0, len(races))
	for _, r := range races {
		ids = append(ids, r.ID.String())
	}
	var out []SeatSpec
	err := st.Host().API(ctx, "POST", "/events/"+eventID.String()+"/seat-specs/resolve", map[string]any{"raceIds": ids}, &out)
	return out, err
}
