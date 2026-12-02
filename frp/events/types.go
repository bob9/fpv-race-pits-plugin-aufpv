package events

import (
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/classes"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// CreateBody is the API EventCreate.
type CreateBody struct {
	Name              string               `json:"name"`
	Type              core.EventType       `json:"type,omitempty"`
	TemplateID        string               `json:"templateId,omitempty"`
	Start             *time.Time           `json:"start,omitempty"`
	End               *time.Time           `json:"end,omitempty"`
	TimeZone          string               `json:"timeZone,omitempty"`
	Location          string               `json:"location,omitempty"`
	ClubID            *core.ID             `json:"clubId,omitempty"`
	TrackID           *core.ID             `json:"trackId,omitempty"`
	Rules             *rulesBody           `json:"rules,omitempty"`
	Classes           []classes.CreateBody `json:"classes,omitempty"`
	PilotIDs          []core.ID            `json:"pilotIds,omitempty"`
	ChannelPresetName string               `json:"channelPresetName,omitempty"`
	ChannelIDs        []core.ID            `json:"channelIds,omitempty"`
	// ChannelColorIndexes are lane colours 1–8 for ChannelIDs (same index;
	// 0 = by position), and ChannelCollectionID/Name the saved channel
	// collection they came from.
	ChannelColorIndexes   []int     `json:"channelColorIndexes,omitempty"`
	ChannelCollectionID   string    `json:"channelCollectionId,omitempty"`
	ChannelCollectionName string    `json:"channelCollectionName,omitempty"`
	TimerIDs              []core.ID `json:"timerIds,omitempty"`
	VisibleOnline         bool      `json:"visibleOnline,omitempty"`
	Activate              *bool     `json:"activate,omitempty"`
	CopyFromEventID       *core.ID  `json:"copyFromEventId,omitempty"`
	// Lang is the language of a preview's summary and warnings (the request's; default English).
	Lang string `json:"-"`
}

// rulesBody is the API EventRules as a patch (all optional).
type rulesBody struct {
	Laps                        *int                 `json:"laps,omitempty"`
	PBLaps                      *int                 `json:"pbLaps,omitempty"`
	PackLimit                   *int                 `json:"packLimit,omitempty"`
	RaceLengthMs                *int64               `json:"raceLengthMs,omitempty"`
	MinStartDelayMs             *int64               `json:"minStartDelayMs,omitempty"`
	MaxStartDelayMs             *int64               `json:"maxStartDelayMs,omitempty"`
	PrimaryTimingLocation       *core.TimingLocation `json:"primaryTimingLocation,omitempty"`
	RaceStartIgnoreDetectionsMs *int64               `json:"raceStartIgnoreDetectionsMs,omitempty"`
	MinLapTimeMs                *int64               `json:"minLapTimeMs,omitempty"`
	TimeUpBehaviour             *string              `json:"timeUpBehaviour,omitempty"`
	FinishLapGraceMs            *int64               `json:"finishLapGraceMs,omitempty"`
	FinishHold                  *string              `json:"finishHold,omitempty"`
	FinishHoldMs                *int64               `json:"finishHoldMs,omitempty"`
	Points                      *[]int               `json:"points,omitempty"`
	RecordAfterFinish           *bool                `json:"recordAfterFinish,omitempty"`
	// Accepted for API compatibility; owned by later features.
	StaggeredStartMs    *int64   `json:"staggeredStartMs,omitempty"`
	HandicapStarts      *bool    `json:"handicapStarts,omitempty"`
	PointsTableID       *core.ID `json:"pointsTableId,omitempty"`
	DNFScoresZero       *bool    `json:"dnfScoresZero,omitempty"`
	DropWorstRound      *bool    `json:"dropWorstRound,omitempty"`
	RoundPositionRoll   *bool    `json:"roundPositionRollover,omitempty"`
	TimeSummary         *string  `json:"timeSummary,omitempty"`
	CrashOutEndsRace    *bool    `json:"crashOutEndsRace,omitempty"`
	SmartChannelChanges *bool    `json:"smartChannelChanges,omitempty"`
	PilotOrdering       *string  `json:"pilotOrdering,omitempty"`
	AutoConfirmClean    *bool    `json:"autoConfirmClean,omitempty"`
}
