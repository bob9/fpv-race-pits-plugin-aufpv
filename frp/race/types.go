package race

import (
	"context"
	"errors"
	"sort"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

var ErrNotInRace = errors.New("race: pilot is not in this race")

// ScheduleOrder returns an event's races in running order: rounds by
// (order, number), races by number.
func ScheduleOrder(ctx context.Context, st *store.Store, eventID core.ID) ([]core.Race, error) {
	rounds, err := st.ListRounds(ctx, eventID)
	if err != nil {
		return nil, err
	}
	rank := map[core.ID]int{}
	core.SortRounds(rounds)
	for i, r := range rounds {
		rank[r.ID] = i
	}
	races, err := st.ListRaces(ctx, eventID)
	if err != nil {
		return nil, err
	}
	sort.SliceStable(races, func(i, j int) bool {
		ri, rj := rank[races[i].RoundID], rank[races[j].RoundID]
		if ri != rj {
			return ri < rj
		}
		return races[i].Number < races[j].Number
	})
	return races, nil
}
