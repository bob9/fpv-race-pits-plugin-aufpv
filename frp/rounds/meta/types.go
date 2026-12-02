package meta

import (
	"context"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// RoundsCollection stores RoundSettings keyed by round id.
const RoundsCollection = "round-settings"

const KindPractice = "practice"

const KindQualifying = "qualifying"

const KindMains = "mains"

const KindFinal = "final"

const KindOther = "other"

const OptKind = "frp:kind"

// RoundSettings are a round's fpv-race-pits settings.
type RoundSettings struct {
	RoundID core.ID `json:"roundId"`
	EventID core.ID `json:"eventId"`
	// Counts marks a qualifying round that counts towards the standings
	// (nil = counts).
	Counts *bool `json:"counts,omitempty"`
	// HeatSize is pilots per race (0 = DefaultHeatSize).
	HeatSize int `json:"heatSize,omitempty"`
	// TargetLaps / TimeLimitMs override the event rules for new races (nil = event).
	TargetLaps  *int   `json:"targetLaps,omitempty"`
	TimeLimitMs *int64 `json:"timeLimitMs,omitempty"`
	// StaggeredStartMs is the gap between pilots' starts in this round's
	// heats (nil = the default in Race rules; 0 = everyone together).
	StaggeredStartMs *int64 `json:"staggeredStartMs,omitempty"`
	// ChannelIDs is the channel set heats in this round use (empty = the event's channels).
	ChannelIDs []core.ID `json:"channelIds,omitempty"`
	// Ordering is how generated heats order pilots: current-rank, seeded,
	// minimise-repeats, random, registration, fixed.
	Ordering string `json:"ordering,omitempty"`
	// BracketID links a finals round to its bracket.
	BracketID *core.ID `json:"bracketId,omitempty"`
	// Seats is each race's seat count when larger than its lineup (raceId → seats).
	Seats map[string]int `json:"seats,omitempty"`
	// BestOf is the ranking rule a time-trial round was made with ("Set up time trials": Ranked on, Laps in a
	// row, Rounds that count). It is the same rule as the class's qualifying Rules (ranking.Config): setting
	// either updates the other, and ranking.LoadConfig reads it for a class whose rule was never set.
	BestOf *BestOf `json:"bestOf,omitempty"`
}

// BestOf is a time-trial best-of rule (a qualifying metric, its laps in a row, how many rounds count).
type BestOf struct {
	Metric          string `json:"metric"`
	ConsecutiveLaps int    `json:"consecutiveLaps,omitempty"`
	// CountBest is how many rounds count (0 = every round).
	CountBest int `json:"countBest,omitempty"`
}

// EventRounds returns every round's settings for an event, by round id.
func EventRounds(ctx context.Context, st *store.Store, eventID core.ID) (map[core.ID]RoundSettings, error) {
	// The app keeps round settings in its own collection: read over REST (see docs/plugins/aufpv-phase4.md).
	var out map[core.ID]RoundSettings
	err := st.Host().API(ctx, "GET", "/events/"+eventID.String()+"/round-settings", nil, &out)
	return out, err
}

// StageKind returns a stage's kind, inferring it from its StageType when unset.
func StageKind(s core.Stage) string {
	if k, ok := s.Options[OptKind].(string); ok && k != "" {
		return k
	}
	switch s.Type {
	case core.StageFinal, core.StageDoubleElimination, core.StageChaseTheAce:
		return KindFinal
	}
	n := strings.ToLower(s.Name)
	switch {
	case strings.Contains(n, "practi"):
		return KindPractice
	case strings.Contains(n, "qual"):
		return KindQualifying
	case strings.Contains(n, "final") || strings.Contains(n, "main"):
		return KindFinal
	}
	return KindOther
}

// IsFinalsKind reports kinds that belong in the Finals group.
func IsFinalsKind(k string) bool { return k == KindFinal || k == KindMains }

// RoundKind is a round's stage kind: its stage's kind, else "final" for a
// bracket round, "practice" for practice types, otherwise "qualifying".
func RoundKind(r core.Round, stages map[core.ID]core.Stage, s RoundSettings) string {
	if st, ok := stages[r.StageID]; ok && r.StageID != core.NilID {
		k := StageKind(st)
		if k != KindOther {
			return k
		}
	}
	if s.BracketID != nil && *s.BracketID != core.NilID {
		return KindFinal
	}
	switch r.Type {
	case core.EventPractice, core.EventCasualPractice, core.EventTraining, core.EventFreestyle:
		return KindPractice
	}
	return KindQualifying
}

// StagesByID lists an event's stages keyed by id.
func StagesByID(ctx context.Context, st *store.Store, eventID core.ID) (map[core.ID]core.Stage, error) {
	stages, err := st.ListStages(ctx, eventID)
	if err != nil {
		return nil, err
	}
	out := make(map[core.ID]core.Stage, len(stages))
	for _, s := range stages {
		out[s.ID] = s
	}
	return out, nil
}

// SortRounds orders rounds in running order (see core.SortRounds).
func SortRounds(rs []core.Round) {
	core.SortRounds(rs)
}
