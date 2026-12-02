// Package core holds the race domain model: events, pilots, channels, rounds,
// races, detections, laps and results. Its shapes line up with common event
// files so imported events keep all their data, but it uses Go-native types
// (time.Time, time.Duration). The event-file JSON shapes live in
// internal/eventfile.
package core

import (
	"time"

	"github.com/google/uuid"
)

// ID is a GUID (the same form as a .NET System.Guid).
type ID = uuid.UUID

// NilID is the zero GUID.
var NilID = uuid.Nil

// NewID returns a fresh random GUID.
func NewID() ID { return uuid.New() }

// Base is embedded in every stored object.
type Base struct {
	ID       ID        `json:"id"`
	Created  time.Time `json:"created"`
	Modified time.Time `json:"modified"`
	// ExternalID links the object to an outside system (e.g. an AUFPV bracket
	// race or bracket pilot id). 0 = none. Same meaning as an event file's ExternalID.
	ExternalID int `json:"externalId,omitempty"`
}

// EventType names the kind of event (names as used in event files).
type EventType string

const (
	EventPractice       EventType = "Practice"
	EventTimeTrial      EventType = "TimeTrial"
	EventRace           EventType = "Race"
	EventFreestyle      EventType = "Freestyle"
	EventEndurance      EventType = "Endurance"
	EventCasualPractice EventType = "CasualPractice"
	EventGame           EventType = "Game"
	EventTraining       EventType = "Training"
)

// UsesTimingSystem reports whether races of this type record laps.
func (t EventType) UsesTimingSystem() bool {
	return t != EventFreestyle && t != EventGame
}

// TimingLocation is where the primary timing gate sits.
type TimingLocation string

const (
	TimingEndOfLap TimingLocation = "EndOfLap"
	TimingHoleshot TimingLocation = "Holeshot"
)

// Event is a race meeting.
type Event struct {
	Base
	Name                      string         `json:"name"`
	Type                      EventType      `json:"type"`
	Start                     time.Time      `json:"start"`
	End                       time.Time      `json:"end"`
	Laps                      int            `json:"laps"`
	PBLaps                    int            `json:"pbLaps"`
	PackLimit                 int            `json:"packLimit"`
	RaceLength                time.Duration  `json:"raceLength"`
	MinStartDelay             time.Duration  `json:"minStartDelay"`
	MaxStartDelay             time.Duration  `json:"maxStartDelay"`
	PrimaryTimingLocation     TimingLocation `json:"primaryTimingLocation"`
	RaceStartIgnoreDetections time.Duration  `json:"raceStartIgnoreDetections"`
	MinLapTime                time.Duration  `json:"minLapTime"`
	LastOpened                time.Time      `json:"lastOpened"`
	Enabled                   bool           `json:"enabled"`
	RulesLocked               bool           `json:"rulesLocked"`
	VisibleOnline             bool           `json:"visibleOnline"`
	TimeZone                  string         `json:"timeZone,omitempty"`
	ClubID                    ID             `json:"clubId"`
	TrackID                   ID             `json:"trackId"`
	GameTypeName              string         `json:"gameTypeName,omitempty"`

	// Channels used at this event, in display order, with optional colour and
	// display-name overrides (same index as Channels).
	Channels            []ID     `json:"channels"`
	ChannelColors       []string `json:"channelColors"`
	ChannelDisplayNames []string `json:"channelDisplayNames"`
	// ChannelLanes is each channel's lane colour 1–8 (the theme's
	// var(--lane-N)), same index as Channels; 0 or a length mismatch = the
	// channel's position. fpv-race-pits extension.
	ChannelLanes []int `json:"channelLanes,omitempty"`
	// ChannelCollectionID / ChannelCollectionName name the saved channel
	// collection the set was applied from ("" = a preset or a custom set).
	ChannelCollectionID   string `json:"channelCollectionId,omitempty"`
	ChannelCollectionName string `json:"channelCollectionName,omitempty"`

	// PilotChannels is each registered pilot's default channel.
	PilotChannels []PilotChannel `json:"pilotChannels"`
	RemovedPilots []ID           `json:"removedPilots"`
	Flags         []time.Time    `json:"flags"`

	// fpv-race-pits extensions (not part of an event file's Event.json).
	Location string `json:"location,omitempty"`
	// Description is a few words about the meeting (Edit details on the event page).
	Description string `json:"description,omitempty"`
	Archived    bool   `json:"archived,omitempty"`
	// FinishedAt is when the race director finished the race day (Finish race day on the event page): the event
	// list shows it as finished and the club site stops showing it live. A heat that starts later reopens it
	// (RaceDayFinished). nil = not finished by hand.
	FinishedAt *time.Time `json:"finishedAt,omitempty"`
	TemplateID string     `json:"templateId,omitempty"`
	ThemeID    string     `json:"themeId,omitempty"`
	// TimeUpBehaviour is what happens when RaceLength runs out:
	// "end-immediately", "finish-lap" (default) or "horn-only".
	TimeUpBehaviour string `json:"timeUpBehaviour,omitempty"`
	// FinishLapGrace bounds how long pilots get to finish their last lap
	// after time is up (0 = no limit).
	FinishLapGrace time.Duration `json:"finishLapGrace,omitempty"`
	// FinishHold is what happens once everyone has finished: "hold" (the
	// default, "" too) shows the race for FinishHoldDelay before results,
	// "wait" keeps it up until race control ends the race.
	FinishHold string `json:"finishHold,omitempty"`
	// FinishHoldDelay is the hold (nil = DefaultFinishHold; 0 = results at once).
	FinishHoldDelay *time.Duration `json:"finishHoldDelay,omitempty"`
	// Points awarded by race position (index 0 = 1st). Empty = no points.
	Points []int `json:"points,omitempty"`
	// RecordAfterFinish keeps taking gate passes once a pilot (or the heat)
	// has finished, until the next heat is staged: they are recorded as
	// "after finish" laps (Race.AfterFinishLaps), shown but never counted in
	// results, standings, points or best laps. nil = on (the default).
	RecordAfterFinish *bool `json:"recordAfterFinish,omitempty"`
	// Picks runs the club website's Race Picks game (a free "pick the
	// winner" game for pilots and spectators) for this event: sent with the
	// event when it syncs. nil = leave it as the website has it.
	Picks *bool `json:"picks,omitempty"`
}

// RecordsAfterFinish reports whether laps after the finish are recorded
// (Event.RecordAfterFinish; on unless turned off).
func (e Event) RecordsAfterFinish() bool { return e.RecordAfterFinish == nil || *e.RecordAfterFinish }

// PilotChannel pairs a pilot with a channel.
type PilotChannel struct {
	PilotID   ID `json:"pilotId"`
	ChannelID ID `json:"channelId"`
}

// Pilot is a person who flies.
type Pilot struct {
	Base
	Name                     string `json:"name"` // callsign
	FirstName                string `json:"firstName,omitempty"`
	LastName                 string `json:"lastName,omitempty"`
	SillyName                string `json:"sillyName,omitempty"`
	DiscordID                string `json:"discordId,omitempty"`
	Aircraft                 string `json:"aircraft,omitempty"`
	CatchPhrase              string `json:"catchPhrase,omitempty"`
	BestResult               string `json:"bestResult,omitempty"`
	TimingSensitivityPercent int    `json:"timingSensitivityPercent"`
	PracticePilot            bool   `json:"practicePilot"`
	PhotoPath                string `json:"photoPath,omitempty"`
	VideoFlipped             bool   `json:"videoFlipped"`
	VideoMirrored            bool   `json:"videoMirrored"`
	VelocidroneUID           string `json:"velocidroneUid,omitempty"`
	// Pronunciation overrides how TTS says the callsign.
	Pronunciation string `json:"pronunciation,omitempty"`
	// ELRSUID is the pilot's ExpressLRS backpack UID (hex) for goggle OSD.
	ELRSUID string `json:"elrsUid,omitempty"`
}

// StageType names the kind of stage (names as used in event files).
type StageType string

const (
	StageDefault           StageType = "Default"
	StageDoubleElimination StageType = "DoubleElimination"
	StageChaseTheAce       StageType = "ChaseTheAce"
	StageStreetLeague      StageType = "StreetLeague"
	StageFinal             StageType = "Final"
)

// Stage groups rounds that share a format and summary rules.
type Stage struct {
	Base
	Name                  string         `json:"name"`
	Type                  StageType      `json:"type"`
	Order                 int            `json:"order"`
	Valid                 bool           `json:"valid"`
	Color                 string         `json:"color,omitempty"`
	RoundPositionRollover bool           `json:"roundPositionRollover"`
	DropWorstRound        bool           `json:"dropWorstRound"`
	TimeSummary           string         `json:"timeSummary,omitempty"` // PB | EventLap | RaceTime
	IncludeAllRounds      bool           `json:"includeAllRounds"`
	PackCountAfterRound   bool           `json:"packCountAfterRound"`
	LapCountAfterRound    bool           `json:"lapCountAfterRound"`
	SheetFormatFilename   string         `json:"sheetFormatFilename,omitempty"`
	ScriptFormatFilename  string         `json:"scriptFormatFilename,omitempty"`
	GameTypeName          string         `json:"gameTypeName,omitempty"`
	Options               map[string]any `json:"options,omitempty"`
}

// Round is one pass through the field (heats of a given type).
type Round struct {
	Base
	EventID        ID        `json:"eventId"`
	Name           string    `json:"name,omitempty"`
	Number         int       `json:"number"`
	Type           EventType `json:"type"`
	Valid          bool      `json:"valid"`
	ScheduledStart time.Time `json:"scheduledStart"`
	Handicapped    bool      `json:"handicapped"`
	Order          int       `json:"order"`
	GameTypeName   string    `json:"gameTypeName,omitempty"`
	StageID        ID        `json:"stageId"`
	ClassID        ID        `json:"classId,omitempty"` // fpv-race-pits: the class this round belongs to
}

// Bracket names a bracket ("None", "Winners", "Losers", "A".."Z").
type Bracket string

// RacePilotStatus is a pilot's state within a race.
type RacePilotStatus string

const (
	PilotRacing       RacePilotStatus = "racing"
	PilotFinished     RacePilotStatus = "finished"
	PilotDNF          RacePilotStatus = "dnf"
	PilotCrashed      RacePilotStatus = "crashed"
	PilotDisqualified RacePilotStatus = "disqualified"
	PilotDNS          RacePilotStatus = "dns"
	PilotWithdrawn    RacePilotStatus = "withdrawn"
)

// Out reports a status that stops the pilot scoring further laps.
func (s RacePilotStatus) Out() bool {
	return s == PilotDNF || s == PilotCrashed || s == PilotDisqualified || s == PilotDNS || s == PilotWithdrawn
}

// RacePilot is a pilot's seat in a race.
type RacePilot struct {
	PilotID        ID            `json:"pilotId"`
	ChannelID      ID            `json:"channelId"`
	HandicapOffset time.Duration `json:"handicapOffset"`

	// fpv-race-pits extensions.
	// HandicapManual: the start delay was set by hand for this seat, so a
	// staggered start leaves it alone.
	HandicapManual bool `json:"handicapManual,omitempty"`
	Lane           int  `json:"lane,omitempty"`
	// Status is set by race control for pilots who are out (crashed, DNS…);
	// empty while racing normally. Finished is derived from laps.
	Status       RacePilotStatus `json:"status,omitempty"`
	StatusReason string          `json:"statusReason,omitempty"`
	// OutAt is the race-relative time a pilot went out (crash out); passes
	// after it no longer count.
	OutAt time.Duration `json:"outAt,omitempty"`
	// ClassID is the class this seat's flight counts for when it isn't the
	// race's (a Pro Spec pilot in a 5-inch heat, or a pilot's chosen class in
	// a round that mixes classes). Empty: the race's (or round's) class.
	ClassID ID `json:"classId,omitempty"`
}

// RaceStatus is a race's lifecycle state.
type RaceStatus string

const (
	RaceScheduled RaceStatus = "scheduled"
	RaceLoaded    RaceStatus = "loaded"
	RaceStaged    RaceStatus = "staged"
	RaceArmed     RaceStatus = "armed"
	RaceRunning   RaceStatus = "running"
	RaceFinishing RaceStatus = "finishing"
	RaceReview    RaceStatus = "review"
	RaceConfirmed RaceStatus = "confirmed"
	RaceCancelled RaceStatus = "cancelled"
	RaceAborted   RaceStatus = "aborted"
)

// Race is a single heat.
type Race struct {
	Base
	EventID ID  `json:"eventId"`
	RoundID ID  `json:"roundId"`
	Number  int `json:"number"`
	// HeatName is a name the race director gave the heat ("Pros", "Juniors
	// warm-up"); empty: it's "Heat <number>".
	HeatName              string         `json:"heatName,omitempty"`
	Bracket               Bracket        `json:"bracket,omitempty"`
	Pilots                []RacePilot    `json:"pilots"`
	Start                 time.Time      `json:"start"`
	End                   time.Time      `json:"end"`
	TotalPausedTime       time.Duration  `json:"totalPausedTime"`
	TargetLaps            int            `json:"targetLaps"`
	PrimaryTimingLocation TimingLocation `json:"primaryTimingLocation"`
	Valid                 bool           `json:"valid"`
	ScheduledStart        time.Time      `json:"scheduledStart"`
	Detections            []Detection    `json:"detections"`
	Laps                  []Lap          `json:"laps"`
	// AfterFinishLaps (fpv-race-pits) are laps flown after a pilot's finish
	// (or after the heat ended), derived from the passes like Laps. They are
	// for the record only: nothing that scores a race reads them.
	AfterFinishLaps []Lap       `json:"afterFinishLaps,omitempty"`
	GamePoints      []GamePoint `json:"gamePoints,omitempty"`

	// fpv-race-pits extensions.
	Status    RaceStatus    `json:"status,omitempty"` // empty = scheduled
	ClassID   ID            `json:"classId,omitempty"`
	TimeLimit time.Duration `json:"timeLimit,omitempty"` // overrides the event's RaceLength when > 0
	// EndLimit is the effective time limit of the run that race control ended
	// early with End (no lap target: time's up at that moment, laps in progress
	// still count). It applies to that flown run only (the race has started);
	// a reset/abort clears it, and re-runs and copies never carry it.
	EndLimit time.Duration `json:"endLimit,omitempty"`
	// Open races (practice) run until stopped: the event's default race
	// length and lap target don't apply, so every lap counts and is called.
	// A TimeLimit or TargetLaps set on the race itself still does.
	Open        bool      `json:"open,omitempty"`
	ConfirmedAt time.Time `json:"confirmedAt,omitempty"`
	Notes       string    `json:"notes,omitempty"`
	// AutoStagger: the seats' start delays were set by the round's staggered
	// start (so turning it off clears them again).
	AutoStagger bool `json:"autoStagger,omitempty"`
	// Replaces is the earlier run this race re-runs: once this one is
	// confirmed, that race is set aside (status cancelled, ReplacedBy set) so
	// only the re-run's result counts. Its laps and results stay for the record.
	Replaces ID `json:"replaces,omitempty"`
	// ReplacedBy is the re-run whose confirmed result replaced this race's.
	ReplacedBy ID `json:"replacedBy,omitempty"`
}

// EffectiveStatus returns Status, defaulting to scheduled.
func (r *Race) EffectiveStatus() RaceStatus {
	if r.Status == "" {
		return RaceScheduled
	}
	return r.Status
}

// Seat returns the lineup entry for pilot (nil when not in the race).
func (r *Race) Seat(pilot ID) *RacePilot {
	for i := range r.Pilots {
		if r.Pilots[i].PilotID == pilot {
			return &r.Pilots[i]
		}
	}
	return nil
}

// Running reports a started, unfinished race.
func (r *Race) Running() bool { return !r.Start.IsZero() && r.End.IsZero() }

// Ended reports a finished race.
func (r *Race) Ended() bool { return !r.End.IsZero() }

// ValidityType says who decided a detection's validity.
type ValidityType string

const (
	ValidityAuto           ValidityType = "Auto"
	ValidityManualOverride ValidityType = "ManualOverride"
	ValidityMarshall       ValidityType = "Marshall"
)

// Detection is a single gate pass reported by a timer (or added by hand).
type Detection struct {
	Base
	PilotID ID `json:"pilotId"`
	// ChannelID is the channel the pass was seen on.
	ChannelID ID        `json:"channelId"`
	Time      time.Time `json:"time"`
	Peak      int       `json:"peak"`
	// TimerIndex is 0 for the primary gate, 1..N for split (sector) gates.
	TimerIndex   int          `json:"timerIndex"`
	TimerType    string       `json:"timerType"`
	LapNumber    int          `json:"lapNumber"` // 0 = holeshot
	Valid        bool         `json:"valid"`
	ValidityType ValidityType `json:"validityType"`
	IsLapEnd     bool         `json:"isLapEnd"`
	// FlightStart (open practice races): this pass started a flight (the first
	// pass, or the first after a battery change), so it ends no lap.
	FlightStart bool `json:"flightStart,omitempty"`
	// Correction (open practice races) says what was done with this pass and why,
	// for the race log: a battery change, or a lap that made no sense and was ignored.
	Correction string `json:"correction,omitempty"`

	// fpv-race-pits extensions.
	TimerID string `json:"timerId,omitempty"`
	Source  string `json:"source,omitempty"` // timer | manual | marshal | video | platform | plugin
	Note    string `json:"note,omitempty"`
	// PostRace: the pass came in after the heat had ended (review or later,
	// see Event.RecordAfterFinish). It never counts as a race lap unless a
	// person validates it by hand.
	PostRace bool `json:"postRace,omitempty"`
	// AfterFinish (derived by the lap computation): this pass ends an
	// after-finish lap (Race.AfterFinishLaps).
	AfterFinish bool `json:"afterFinish,omitempty"`
	// BelowLevel: the timer reported the pass but it peaked under the level
	// it counts from (timing.Detection.BelowLevel). It never counts unless a
	// person or the marshal validates it.
	BelowLevel bool `json:"belowLevel,omitempty"`
	// NoSignal: the node's own recorded signal was there all around the pass
	// and never rose to its enter level (a false trigger, or the node picking
	// up another quad). Set from the stored signal (race.MarkNoSignal); like
	// BelowLevel it is kept for the marshal and never counts unless a person
	// or the marshal validates it.
	NoSignal bool `json:"noSignal,omitempty"`
}

// IsHoleshot reports the start-gate pass that begins lap 1.
func (d *Detection) IsHoleshot() bool { return d.LapNumber == 0 && d.IsLapEnd }

// RaceSector is the sector index: LapNumber*100 + TimerIndex.
func (d *Detection) RaceSector() int { return d.LapNumber*100 + d.TimerIndex }

// Lap is a completed lap ending at a detection.
type Lap struct {
	Base
	PilotID     ID            `json:"pilotId,omitempty"` // fpv-race-pits: denormalised from the detection
	DetectionID ID            `json:"detectionId"`
	Number      int           `json:"number"`
	Length      time.Duration `json:"length"`
	StartTime   time.Time     `json:"startTime"`
	EndTime     time.Time     `json:"endTime"`
	// AfterFinish marks a lap flown after the pilot's finish (fpv-race-pits):
	// kept for the record, never counted.
	AfterFinish bool `json:"afterFinish,omitempty"`
}

// GamePoint is a point scored in a game-mode race.
type GamePoint struct {
	Base
	PilotID   ID        `json:"pilotId"`
	ChannelID ID        `json:"channelId"`
	Time      time.Time `json:"time"`
	Valid     bool      `json:"valid"`
}

// ResultType names the kind of result (names as used in event files).
type ResultType string

const (
	ResultRace          ResultType = "Race"
	ResultRoundRollOver ResultType = "RoundRollOver"
)

// Result is a pilot's outcome in a race.
type Result struct {
	Base
	EventID      ID            `json:"eventId"`
	RaceID       ID            `json:"raceId"`
	RoundID      ID            `json:"roundId"`
	PilotID      ID            `json:"pilotId"`
	Points       int           `json:"points"`
	Position     int           `json:"position"`
	Valid        bool          `json:"valid"`
	DNF          bool          `json:"dnf"`
	Type         ResultType    `json:"type"`
	Time         time.Duration `json:"time"`
	LapsFinished int           `json:"lapsFinished"`
}

// Club is a racing club.
type Club struct {
	Base
	Name string `json:"name"`
}

// Started reports a race that has a start time.
func (r *Race) Started() bool { return !r.Start.IsZero() }

// What happens once every pilot has finished (Event.FinishHold).
const (
	// FinishHoldTimed shows the finished race for a while, then the results.
	FinishHoldTimed = "hold"
	// FinishHoldWait keeps the finished race up until race control ends it.
	FinishHoldWait = "wait"
	// DefaultFinishHold is how long the finished race stays up by default.
	DefaultFinishHold = 10 * time.Second
	// MaxFinishHold bounds the hold.
	MaxFinishHold = 10 * time.Minute
)

// FinishHoldFor is the event's finish hold: wait for race control, or hold
// for the returned duration (0 = straight to results).
func (e Event) FinishHoldFor() (wait bool, hold time.Duration) {
	if e.FinishHold == FinishHoldWait {
		return true, 0
	}
	if e.FinishHoldDelay == nil {
		return false, DefaultFinishHold
	}
	if *e.FinishHoldDelay < 0 {
		return false, 0
	}
	return false, *e.FinishHoldDelay
}

// RaceDayFinished reports whether a race day is over, and since when: the race director finished it (FinishedAt,
// until a heat starts after that), or every heat of it is confirmed (since the last of them ended, or changed when it
// never ran). It is what the event list shows as Finished and what tells the club site the race day is over (clubsite
// push.go). Explicit is true when the race director finished it by hand.
func RaceDayFinished(e Event, races []Race) (finished, explicit bool, since time.Time) {
	reopened := false
	confirmed := 0
	var last time.Time
	for _, r := range races {
		if e.FinishedAt != nil && !r.Start.IsZero() && r.Start.After(*e.FinishedAt) {
			reopened = true
		}
		if r.EffectiveStatus() == RaceConfirmed {
			confirmed++
		}
		at := r.End
		if at.IsZero() {
			at = r.Modified
		}
		if at.After(last) {
			last = at
		}
	}
	if e.FinishedAt != nil && !reopened {
		return true, true, *e.FinishedAt
	}
	if len(races) > 0 && confirmed == len(races) {
		return true, false, last
	}
	return false, false, time.Time{}
}
