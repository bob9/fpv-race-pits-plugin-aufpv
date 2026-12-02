package dto

import (
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// EventRules is the API EventRules (the race rules part of an event).
type EventRules struct {
	Laps                        int                 `json:"laps"`
	PBLaps                      int                 `json:"pbLaps"`
	PackLimit                   int                 `json:"packLimit"`
	RaceLengthMs                int64               `json:"raceLengthMs"`
	MinStartDelayMs             int64               `json:"minStartDelayMs"`
	MaxStartDelayMs             int64               `json:"maxStartDelayMs"`
	PrimaryTimingLocation       core.TimingLocation `json:"primaryTimingLocation"`
	RaceStartIgnoreDetectionsMs int64               `json:"raceStartIgnoreDetectionsMs"`
	MinLapTimeMs                int64               `json:"minLapTimeMs"`
	TimeUpBehaviour             string              `json:"timeUpBehaviour"`
	FinishLapGraceMs            int64               `json:"finishLapGraceMs"`
	// FinishHold: once everyone has finished, "hold" shows the race for
	// FinishHoldMs before the results, "wait" until race control ends it.
	// ApplyRules leaves the event's setting alone when it is "".
	FinishHold   string `json:"finishHold"`
	FinishHoldMs int64  `json:"finishHoldMs"`
	Points       []int  `json:"points"`
	// RecordAfterFinish: passes after a pilot's finish keep being recorded
	// as "after finish" laps (shown, never counted). Always set by RulesOf
	// (default true); ApplyRules leaves the event's setting alone when nil.
	RecordAfterFinish *bool `json:"recordAfterFinish,omitempty"`
}

// RulesOf extracts an event's rules.
func RulesOf(e core.Event) EventRules {
	r := EventRules{
		Laps: e.Laps, PBLaps: e.PBLaps, PackLimit: e.PackLimit,
		RaceLengthMs: Ms(e.RaceLength), MinStartDelayMs: Ms(e.MinStartDelay), MaxStartDelayMs: Ms(e.MaxStartDelay),
		PrimaryTimingLocation: e.PrimaryTimingLocation, RaceStartIgnoreDetectionsMs: Ms(e.RaceStartIgnoreDetections),
		MinLapTimeMs: Ms(e.MinLapTime), TimeUpBehaviour: e.TimeUpBehaviour, FinishLapGraceMs: Ms(e.FinishLapGrace),
		Points: e.Points, RecordAfterFinish: BoolPtr(e.RecordsAfterFinish()),
	}
	r.FinishHold, r.FinishHoldMs = core.FinishHoldTimed, Ms(core.DefaultFinishHold)
	if e.FinishHold == core.FinishHoldWait {
		r.FinishHold = core.FinishHoldWait
	}
	if e.FinishHoldDelay != nil && *e.FinishHoldDelay >= 0 {
		r.FinishHoldMs = Ms(*e.FinishHoldDelay)
	}
	if r.TimeUpBehaviour == "" {
		r.TimeUpBehaviour = "finish-lap"
	}
	if r.PrimaryTimingLocation == "" {
		r.PrimaryTimingLocation = core.TimingEndOfLap
	}
	if r.Points == nil {
		r.Points = []int{}
	}
	return r
}

// ApplyRules writes rules onto an event.
func ApplyRules(e *core.Event, r EventRules) {
	e.Laps, e.PBLaps, e.PackLimit = r.Laps, r.PBLaps, r.PackLimit
	e.RaceLength = Dur(r.RaceLengthMs)
	e.MinStartDelay, e.MaxStartDelay = Dur(r.MinStartDelayMs), Dur(r.MaxStartDelayMs)
	e.PrimaryTimingLocation = r.PrimaryTimingLocation
	e.RaceStartIgnoreDetections = Dur(r.RaceStartIgnoreDetectionsMs)
	e.MinLapTime = Dur(r.MinLapTimeMs)
	e.TimeUpBehaviour = r.TimeUpBehaviour
	e.FinishLapGrace = Dur(r.FinishLapGraceMs)
	if r.FinishHold != "" {
		e.FinishHold = r.FinishHold
		d := Dur(r.FinishHoldMs)
		e.FinishHoldDelay = &d
	}
	e.Points = r.Points
	if r.RecordAfterFinish != nil {
		e.RecordAfterFinish = BoolPtr(*r.RecordAfterFinish)
	}
}

// Event is the API Event.
type Event struct {
	ID                          core.ID             `json:"id"`
	Created                     time.Time           `json:"created"`
	Modified                    time.Time           `json:"modified"`
	ExternalID                  int                 `json:"externalId"`
	Name                        string              `json:"name"`
	Type                        core.EventType      `json:"type"`
	Start                       *time.Time          `json:"start"`
	End                         *time.Time          `json:"end"`
	Laps                        int                 `json:"laps"`
	PBLaps                      int                 `json:"pbLaps"`
	PackLimit                   int                 `json:"packLimit"`
	RaceLengthMs                int64               `json:"raceLengthMs"`
	MinStartDelayMs             int64               `json:"minStartDelayMs"`
	MaxStartDelayMs             int64               `json:"maxStartDelayMs"`
	PrimaryTimingLocation       core.TimingLocation `json:"primaryTimingLocation"`
	RaceStartIgnoreDetectionsMs int64               `json:"raceStartIgnoreDetectionsMs"`
	MinLapTimeMs                int64               `json:"minLapTimeMs"`
	RecordAfterFinish           bool                `json:"recordAfterFinish"`
	LastOpened                  *time.Time          `json:"lastOpened"`
	Enabled                     bool                `json:"enabled"`
	RulesLocked                 bool                `json:"rulesLocked"`
	VisibleOnline               bool                `json:"visibleOnline"`
	// Picks: the club website runs Race Picks for this event.
	Picks               bool                `json:"picks"`
	TimeZone            string              `json:"timeZone"`
	ClubID              *core.ID            `json:"clubId"`
	TrackID             *core.ID            `json:"trackId"`
	GameTypeName        string              `json:"gameTypeName"`
	Location            string              `json:"location"`
	Description         string              `json:"description"`
	Channels            []core.ID           `json:"channels"`
	ChannelColors       []string            `json:"channelColors"`
	ChannelDisplayNames []string            `json:"channelDisplayNames"`
	PilotChannels       []core.PilotChannel `json:"pilotChannels"`
	RemovedPilots       []core.ID           `json:"removedPilots"`
	Flags               []time.Time         `json:"flags"`
	Status              string              `json:"status"`
	Archived            bool                `json:"archived"`
	FinishedAt          *time.Time          `json:"finishedAt"`
	Active              bool                `json:"active"`
	TemplateID          *string             `json:"templateId"`
	ThemeID             *string             `json:"themeId"`
	ClassIDs            []core.ID           `json:"classIds"`
	PilotCount          int                 `json:"pilotCount"`
	PresentCount        int                 `json:"presentCount"`
	RaceCount           int                 `json:"raceCount"`
	ConfirmedRaceCount  int                 `json:"confirmedRaceCount"`
	Rules               EventRules          `json:"rules"`
}

// EventStats are the derived counters on an Event.
type EventStats struct {
	Active             bool
	Status             string
	ClassIDs           []core.ID
	PilotCount         int
	PresentCount       int
	RaceCount          int
	ConfirmedRaceCount int
}

func nonNil[T any](s []T) []T {
	if s == nil {
		return []T{}
	}
	return s
}

// FromEvent converts an event.
func FromEvent(e core.Event, st EventStats) Event {
	r := RulesOf(e)
	out := Event{
		ID: e.ID, Created: e.Created, Modified: e.Modified, ExternalID: e.ExternalID,
		Name: e.Name, Type: e.Type, Start: TimePtr(e.Start), End: TimePtr(e.End),
		Laps: e.Laps, PBLaps: e.PBLaps, PackLimit: e.PackLimit,
		RaceLengthMs: r.RaceLengthMs, MinStartDelayMs: r.MinStartDelayMs, MaxStartDelayMs: r.MaxStartDelayMs,
		PrimaryTimingLocation: r.PrimaryTimingLocation, RaceStartIgnoreDetectionsMs: r.RaceStartIgnoreDetectionsMs,
		MinLapTimeMs: r.MinLapTimeMs, RecordAfterFinish: e.RecordsAfterFinish(), LastOpened: TimePtr(e.LastOpened), Enabled: e.Enabled,
		RulesLocked: e.RulesLocked, VisibleOnline: e.VisibleOnline, Picks: e.Picks != nil && *e.Picks, TimeZone: e.TimeZone,
		ClubID: IDPtr(e.ClubID), TrackID: IDPtr(e.TrackID), GameTypeName: e.GameTypeName, Location: e.Location, Description: e.Description,
		Channels: nonNil(e.Channels), ChannelColors: nonNil(e.ChannelColors), ChannelDisplayNames: nonNil(e.ChannelDisplayNames),
		PilotChannels: nonNil(e.PilotChannels), RemovedPilots: nonNil(e.RemovedPilots), Flags: nonNil(e.Flags),
		Status: st.Status, Archived: e.Archived, FinishedAt: e.FinishedAt, Active: st.Active,
		TemplateID: StrPtr(e.TemplateID), ThemeID: StrPtr(e.ThemeID),
		ClassIDs: nonNil(st.ClassIDs), PilotCount: st.PilotCount, PresentCount: st.PresentCount,
		RaceCount: st.RaceCount, ConfirmedRaceCount: st.ConfirmedRaceCount, Rules: r,
	}
	if out.Type == "" {
		out.Type = core.EventRace
	}
	if out.Status == "" {
		out.Status = "setup"
	}
	return out
}
