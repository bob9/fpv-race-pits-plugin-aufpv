package rounds

import (
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

const MethodSeeded = "seeded"

const MethodRandom = "random"

const MethodMinimiseRepeats = "minimise-repeats"

const MethodRankedBlocks = "ranked-blocks"

const MethodFixed = "fixed"

// GenerateRequest is the API GenerateHeatsRequest.
type GenerateRequest struct {
	Method       string     `json:"method,omitempty"`
	HeatSize     *int       `json:"heatSize,omitempty"`
	PilotIDs     *[]core.ID `json:"pilotIds,omitempty"`
	KeepChannels *bool      `json:"keepChannels,omitempty"`
	SeedFrom     string     `json:"seedFrom,omitempty"`
	FormatID     *string    `json:"formatId,omitempty"`
	Apply        *bool      `json:"apply,omitempty"`
	// EveryClass (a round that mixes classes): a pilot registered in more
	// than one class flies once per class, the extra flights in heats of
	// their own after the rest. Off: once, in their first class.
	EveryClass bool `json:"everyClass,omitempty"`
	// Lang is the language of the warnings (the request's; default English).
	Lang string `json:"-"`
}

type roundBody struct {
	ExternalID     *int            `json:"externalId,omitempty"`
	ClassID        *core.ID        `json:"classId,omitempty"`
	StageID        *core.ID        `json:"stageId,omitempty"`
	Name           *string         `json:"name,omitempty"`
	Number         *int            `json:"number,omitempty"`
	Type           *core.EventType `json:"type,omitempty"`
	Valid          *bool           `json:"valid,omitempty"`
	ScheduledStart *time.Time      `json:"scheduledStart,omitempty"`
	Handicapped    *bool           `json:"handicapped,omitempty"`
	Order          *int            `json:"order,omitempty"`
	GameTypeName   *string         `json:"gameTypeName,omitempty"`
	// fpv-race-pits extensions.
	Counts    *bool              `json:"counts,omitempty"`
	StageKind *string            `json:"stageKind,omitempty"`
	Settings  *RoundSettingsBody `json:"settings,omitempty"`
}

type RoundSettingsBody struct {
	HeatSize    *int   `json:"heatSize,omitempty"`
	TargetLaps  *int   `json:"targetLaps,omitempty"`
	TimeLimitMs *int64 `json:"timeLimitMs,omitempty"`
	// StaggeredStartMs: the gap between pilots' starts (0 = everyone
	// together, -1 = back to the Race rules default).
	StaggeredStartMs *int64     `json:"staggeredStartMs,omitempty"`
	ChannelIDs       *[]core.ID `json:"channelIds,omitempty"`
	Ordering         *string    `json:"ordering,omitempty"`
	// Seats sets race seat counts (raceId → seats).
	Seats *map[string]int `json:"seats,omitempty"`
}

// RoundBody is the exported RoundCreate shape.
type RoundBody = roundBody

// RacePilotInput is the API RacePilot as accepted on writes.
type RacePilotInput struct {
	PilotID          core.ID              `json:"pilotId"`
	ChannelID        core.ID              `json:"channelId"`
	HandicapOffsetMs int64                `json:"handicapOffsetMs,omitempty"`
	Lane             int                  `json:"lane,omitempty"`
	Status           core.RacePilotStatus `json:"status,omitempty"`
	StatusReason     string               `json:"statusReason,omitempty"`
	// ClassID is the class the seat's flight counts for when it isn't the
	// race's. Absent: the pilot's seat keeps the class it had.
	ClassID *core.ID `json:"classId,omitempty"`
	// Read-only fields clients echo back from GET are tolerated.
	Pilot     any     `json:"pilot,omitempty"`
	Channel   any     `json:"channel,omitempty"`
	Color     string  `json:"color,omitempty"`
	Seed      *int    `json:"seed,omitempty"`
	SeedLabel *string `json:"seedLabel,omitempty"`
}

type raceBody struct {
	ExternalID            *int                 `json:"externalId,omitempty"`
	RoundID               *core.ID             `json:"roundId,omitempty"`
	Number                *int                 `json:"number,omitempty"`
	Bracket               *string              `json:"bracket,omitempty"`
	Pilots                *[]RacePilotInput    `json:"pilots,omitempty"`
	TargetLaps            *int                 `json:"targetLaps,omitempty"`
	TimeLimitMs           *int64               `json:"timeLimitMs,omitempty"`
	PrimaryTimingLocation *core.TimingLocation `json:"primaryTimingLocation,omitempty"`
	Valid                 *bool                `json:"valid,omitempty"`
	ScheduledStart        *time.Time           `json:"scheduledStart,omitempty"`
	Notes                 *string              `json:"notes,omitempty"`
	// HeatName renames the heat ("" = back to "Heat <number>").
	HeatName *string `json:"heatName,omitempty"`
	// ClassID moves the heat to another class of the event; its results count there.
	ClassID *core.ID `json:"classId,omitempty"`
}

// RaceBody is the exported RaceCreate shape.
type RaceBody = raceBody

const TimeTrialWindow = "window"

const TimeTrialLaps = "laps"

// TimeTrialRequest is the API TimeTrialRequest.
type TimeTrialRequest struct {
	ClassID *core.ID `json:"classId,omitempty"`
	// Name is the base name: rounds are "<Name> 1" … "<Name> N" (default "Time Trial").
	Name string `json:"name,omitempty"`
	// Mode "window" (fly as many laps as fit in WindowMs) or "laps" (fly Laps laps).
	Mode     string `json:"mode,omitempty"`
	WindowMs int64  `json:"windowMs,omitempty"`
	Laps     int    `json:"laps,omitempty"`
	// Metric is the best-of rule (a qualifying metric); ConsecutiveLaps its
	// window for best-consecutive; CountBest how many rounds count (0 = all).
	Metric          string `json:"metric,omitempty"`
	ConsecutiveLaps int    `json:"consecutiveLaps,omitempty"`
	CountBest       int    `json:"countBest,omitempty"`
	PilotsPerHeat   int    `json:"pilotsPerHeat,omitempty"`
	Rounds          int    `json:"rounds,omitempty"`
	// SamePattern keeps round 1's heats (pilots and channels) every round (default true).
	SamePattern *bool `json:"samePattern,omitempty"`
	// HeatOrder fills round 1: registration (default), random or seeded (by current rank).
	HeatOrder string     `json:"heatOrder,omitempty"`
	PilotIDs  *[]core.ID `json:"pilotIds,omitempty"`
	// Heats are fixed round-1 line-ups (with channels) instead of generating them.
	Heats [][]RacePilotInput `json:"heats,omitempty"`
	// GenerateHeats false makes empty rounds (default true).
	GenerateHeats *bool `json:"generateHeats,omitempty"`
	// Apply false returns the plan without creating anything (default true).
	Apply *bool `json:"apply,omitempty"`
	// Lang is the language of the summary and warnings (the request's; default English).
	Lang string `json:"-"`
}
