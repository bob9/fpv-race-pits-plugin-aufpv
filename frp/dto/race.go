package dto

import (
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// Round is the API Round.
type Round struct {
	ID                 core.ID        `json:"id"`
	Created            time.Time      `json:"created"`
	Modified           time.Time      `json:"modified"`
	ExternalID         int            `json:"externalId"`
	EventID            core.ID        `json:"eventId"`
	ClassID            *core.ID       `json:"classId"`
	StageID            *core.ID       `json:"stageId"`
	Name               string         `json:"name"`
	Number             int            `json:"number"`
	Type               core.EventType `json:"type"`
	Valid              bool           `json:"valid"`
	ScheduledStart     *time.Time     `json:"scheduledStart"`
	Handicapped        bool           `json:"handicapped"`
	Order              int            `json:"order"`
	GameTypeName       string         `json:"gameTypeName"`
	Status             string         `json:"status"`
	RaceCount          int            `json:"raceCount"`
	ConfirmedRaceCount int            `json:"confirmedRaceCount"`
}

// RoundName is a round's display name ("Round 2" when unnamed).
func RoundName(r core.Round) string {
	if r.Name != "" {
		return r.Name
	}
	return fmt.Sprintf("Round %d", r.Number)
}

// FromRound converts a round; races are the round's races (for counts/status).
func FromRound(r core.Round, races []core.Race) Round {
	out := Round{ID: r.ID, Created: r.Created, Modified: r.Modified, ExternalID: r.ExternalID, EventID: r.EventID,
		ClassID: IDPtr(r.ClassID), StageID: IDPtr(r.StageID), Name: RoundName(r), Number: r.Number, Type: r.Type,
		Valid: r.Valid, ScheduledStart: TimePtr(r.ScheduledStart), Handicapped: r.Handicapped, Order: r.Order,
		GameTypeName: r.GameTypeName, RaceCount: len(races)}
	running := false
	for _, rc := range races {
		switch rc.EffectiveStatus() {
		case core.RaceConfirmed:
			out.ConfirmedRaceCount++
		case core.RaceScheduled, core.RaceCancelled, core.RaceAborted:
		default:
			running = true
		}
	}
	switch {
	case len(races) == 0:
		out.Status = "planned"
	case out.ConfirmedRaceCount == len(races):
		out.Status = "complete"
	case running || out.ConfirmedRaceCount > 0:
		out.Status = "running"
	default:
		out.Status = "generated"
	}
	if out.Type == "" {
		out.Type = core.EventRace
	}
	return out
}

// RacePilot is the API RacePilot.
type RacePilot struct {
	PilotID          core.ID              `json:"pilotId"`
	ChannelID        core.ID              `json:"channelId"`
	HandicapOffsetMs int64                `json:"handicapOffsetMs"`
	HandicapManual   bool                 `json:"handicapManual,omitempty"`
	Lane             int                  `json:"lane"`
	Status           core.RacePilotStatus `json:"status"`
	StatusReason     string               `json:"statusReason"`
	Pilot            *PilotSummary        `json:"pilot,omitempty"`
	Channel          *Channel             `json:"channel,omitempty"`
	Color            string               `json:"color"`
	// ColorIndex (1–8) is the pilot's colour, var(--lane-N): the channel's
	// place in the event's channel set (see ColorIndex).
	ColorIndex int     `json:"colorIndex"`
	Seed       *int    `json:"seed"`
	SeedLabel  *string `json:"seedLabel"`
	// ClassID is the class this seat's flight counts for when it isn't the
	// race's (absent: the race's class).
	ClassID *core.ID `json:"classId,omitempty"`
}

// Lookup resolves names for embedded summaries.
type Lookup struct {
	Event  *core.Event
	Pilots map[core.ID]core.Pilot
}

// Pilot returns a summary for id (name "Unknown pilot" when missing).
func (l Lookup) Pilot(id core.ID) PilotSummary {
	if p, ok := l.Pilots[id]; ok {
		return SummaryOf(p)
	}
	return PilotSummary{ID: id, Name: "Unknown pilot"}
}

// FromRacePilots converts a lineup.
func FromRacePilots(ps []core.RacePilot, l Lookup) []RacePilot {
	out := make([]RacePilot, 0, len(ps))
	for i, p := range ps {
		lane := p.Lane
		if lane == 0 {
			lane = i + 1
		}
		st := p.Status
		if st == "" {
			st = core.PilotRacing
		}
		sum := l.Pilot(p.PilotID)
		out = append(out, RacePilot{PilotID: p.PilotID, ChannelID: p.ChannelID, HandicapOffsetMs: Ms(p.HandicapOffset), HandicapManual: p.HandicapManual,
			Lane: lane, Status: st, StatusReason: p.StatusReason, Pilot: &sum, Channel: ChannelPtr(p.ChannelID),
			Color: ChannelColor(l.Event, p.ChannelID, lane-1), ColorIndex: ColorIndex(l.Event, p.ChannelID, lane-1), ClassID: IDPtr(p.ClassID)})
	}
	return out
}

// ToRacePilots converts an API lineup back (lane order kept).
func ToRacePilots(in []RacePilot) []core.RacePilot {
	out := make([]core.RacePilot, 0, len(in))
	for _, p := range in {
		st := p.Status
		if st == core.PilotRacing || st == core.PilotFinished {
			st = ""
		}
		seat := core.RacePilot{PilotID: p.PilotID, ChannelID: p.ChannelID,
			HandicapOffset: Dur(p.HandicapOffsetMs), Lane: p.Lane, Status: st, StatusReason: p.StatusReason}
		if p.ClassID != nil {
			seat.ClassID = *p.ClassID
		}
		out = append(out, seat)
	}
	return out
}

// Race is the API Race.
type Race struct {
	ID                    core.ID             `json:"id"`
	Created               time.Time           `json:"created"`
	Modified              time.Time           `json:"modified"`
	ExternalID            int                 `json:"externalId"`
	EventID               core.ID             `json:"eventId"`
	RoundID               core.ID             `json:"roundId"`
	ClassID               *core.ID            `json:"classId"`
	BracketID             *core.ID            `json:"bracketId"`
	BracketRaceKey        *string             `json:"bracketRaceKey"`
	HeatName              string              `json:"heatName,omitempty"`
	Number                int                 `json:"number"`
	Name                  string              `json:"name"`
	Bracket               string              `json:"bracket"`
	Pilots                []RacePilot         `json:"pilots"`
	Start                 *time.Time          `json:"start"`
	End                   *time.Time          `json:"end"`
	TotalPausedTimeMs     int64               `json:"totalPausedTimeMs"`
	TargetLaps            int                 `json:"targetLaps"`
	TimeLimitMs           *int64              `json:"timeLimitMs"`
	PrimaryTimingLocation core.TimingLocation `json:"primaryTimingLocation"`
	Valid                 bool                `json:"valid"`
	ScheduledStart        *time.Time          `json:"scheduledStart"`
	Status                core.RaceStatus     `json:"status"`
	ConfirmedAt           *time.Time          `json:"confirmedAt"`
	DurationMs            *int64              `json:"durationMs"`
	Notes                 string              `json:"notes"`
	Replaces              *core.ID            `json:"replaces,omitempty"`
	ReplacedBy            *core.ID            `json:"replacedBy,omitempty"`
	Laps                  []Lap               `json:"laps,omitempty"`
	Detections            []Detection         `json:"detections,omitempty"`
	Results               []Result            `json:"results,omitempty"`
}

// RaceName is "Round 2 · Heat 3".
func RaceName(roundName string, r core.Race) string {
	if t := AceHeatTitle(r.Notes); t != "" {
		return t
	}
	heat := HeatLabel(r.Number, r.HeatName)
	if roundName == "" {
		return heat
	}
	return roundName + " · " + heat
}

// customHeatNumber is a heat number a custom name starts with ("Heat 5 · Pros", "Heat 5: Pros", "Heat 5").
var customHeatNumber = regexp.MustCompile(`(?i)^heat\s*\d+\s*(?:[·:\-–—|]\s*)?`)

// HeatLabel names a heat: its number, always (the position in its round, which a re-run shares with
// the run it replaces), plus the name the race director gave it, if any: "Heat 2", "Heat 2 · Pros".
// Renaming never hides the number and renumbering keeps the name; a name typed with a heat number
// ("Heat 5 · Pros") shows the current number instead. Shared by every place that names a heat.
func HeatLabel(number int, custom string) string {
	heat := fmt.Sprintf("Heat %d", number)
	c := strings.TrimSpace(customHeatNumber.ReplaceAllString(strings.TrimSpace(custom), ""))
	if c == "" {
		return heat
	}
	return heat + " · " + c
}

// AceHeatTitle is a chase the ace heat's own title ("Chase the Ace · Heat 3",
// "B Main · Chase the Ace · Heat 2"), which the bracket writes as the first
// line of the race's notes; "" for any other race. Chase the ace heats go by
// that title everywhere: the run sheet, the stream and the caller.
func AceHeatTitle(notes string) string {
	first, _, _ := strings.Cut(notes, "\n")
	first = strings.TrimSpace(first)
	if len(first) > 80 || !strings.Contains(first, "Chase the Ace · Heat ") {
		return ""
	}
	return first
}

// FromRace converts a race (laps/detections are embedded by the caller via include).
func FromRace(r core.Race, roundName string, l Lookup) Race {
	out := Race{ID: r.ID, Created: r.Created, Modified: r.Modified, ExternalID: r.ExternalID, EventID: r.EventID,
		RoundID: r.RoundID, ClassID: IDPtr(r.ClassID), Number: r.Number, Name: RaceName(roundName, r), HeatName: r.HeatName,
		Bracket: string(r.Bracket), Pilots: FromRacePilots(r.Pilots, l), Start: TimePtr(r.Start), End: TimePtr(r.End),
		TotalPausedTimeMs: Ms(r.TotalPausedTime), TargetLaps: r.TargetLaps, TimeLimitMs: MsPtr(r.TimeLimit),
		PrimaryTimingLocation: r.PrimaryTimingLocation, Valid: r.Valid, ScheduledStart: TimePtr(r.ScheduledStart),
		Status: r.EffectiveStatus(), ConfirmedAt: TimePtr(r.ConfirmedAt), Notes: r.Notes}
	if r.Replaces != core.NilID {
		out.Replaces = IDPtr(r.Replaces)
	}
	if r.ReplacedBy != core.NilID {
		out.ReplacedBy = IDPtr(r.ReplacedBy)
	}
	if !r.Start.IsZero() && !r.End.IsZero() {
		out.DurationMs = MsPtr(r.End.Sub(r.Start))
	}
	return out
}

// Lap is the API Lap.
type Lap struct {
	ID              core.ID      `json:"id"`
	Created         time.Time    `json:"created"`
	Modified        time.Time    `json:"modified"`
	RaceID          core.ID      `json:"raceId"`
	PilotID         core.ID      `json:"pilotId"`
	DetectionID     core.ID      `json:"detectionId"`
	Number          int          `json:"number"`
	LengthMs        int64        `json:"lengthMs"`
	StartTime       time.Time    `json:"startTime"`
	EndTime         time.Time    `json:"endTime"`
	Valid           bool         `json:"valid"`
	IsHoleshot      bool         `json:"isHoleshot"`
	IsPersonalBest  bool         `json:"isPersonalBest"`
	IsEventBest     bool         `json:"isEventBest"`
	IsRaceBest      bool         `json:"isRaceBest"`
	Flagged         bool         `json:"flagged"`
	FlagIDs         []core.ID    `json:"flagIds"`
	Sectors         []SectorTime `json:"sectors"`
	SectorsComplete bool         `json:"sectorsComplete"`
	SpeedKmh        *float64     `json:"speedKmh"`
	// AfterFinish marks a lap flown after the pilot's finish: shown for the
	// record, never counted (results, standings, points, best laps).
	AfterFinish bool `json:"afterFinish"`
}

// SectorTime is one split within a lap.
type SectorTime struct {
	Index       int      `json:"index"`
	Name        string   `json:"name"`
	TimeMs      *int64   `json:"timeMs"`
	Complete    bool     `json:"complete"`
	TimerIndex  int      `json:"timerIndex"`
	DetectionID *core.ID `json:"detectionId"`
}

// FromLap converts a lap (sectors are filled by the caller).
func FromLap(raceID core.ID, l core.Lap) Lap {
	return Lap{ID: l.ID, Created: l.Created, Modified: l.Modified, RaceID: raceID, PilotID: l.PilotID,
		DetectionID: l.DetectionID, Number: l.Number, LengthMs: Ms(l.Length), StartTime: l.StartTime,
		EndTime: l.EndTime, Valid: !l.AfterFinish, IsHoleshot: l.Number == 0 && !l.AfterFinish, AfterFinish: l.AfterFinish, FlagIDs: []core.ID{},
		Sectors: []SectorTime{}, SectorsComplete: true}
}

// Detection is the API Detection.
type Detection struct {
	ID           core.ID           `json:"id"`
	Created      time.Time         `json:"created"`
	Modified     time.Time         `json:"modified"`
	ExternalID   int               `json:"externalId"`
	RaceID       core.ID           `json:"raceId"`
	PilotID      core.ID           `json:"pilotId"`
	ChannelID    core.ID           `json:"channelId"`
	Time         time.Time         `json:"time"`
	RaceTimeMs   int64             `json:"raceTimeMs"`
	Peak         int               `json:"peak"`
	TimerIndex   int               `json:"timerIndex"`
	TimerID      *string           `json:"timerId"`
	TimerType    string            `json:"timerType"`
	LapNumber    int               `json:"lapNumber"`
	Valid        bool              `json:"valid"`
	ValidityType core.ValidityType `json:"validityType"`
	IsLapEnd     bool              `json:"isLapEnd"`
	IsHoleshot   bool              `json:"isHoleshot"`
	RaceSector   int               `json:"raceSector"`
	Source       string            `json:"source"`
	Note         string            `json:"note"`
	// AfterFinish: this pass ends a lap flown after the pilot's finish (shown,
	// never counted). PostRace: it came in after the heat had ended.
	AfterFinish bool `json:"afterFinish"`
	PostRace    bool `json:"postRace"`
	// BelowLevel: the timer reported it under the level it counts from (shown, not counted).
	BelowLevel bool `json:"belowLevel"`
	// NoSignal: the node's own signal shows no pass here (a suspect pass: shown, not counted).
	NoSignal bool `json:"noSignal"`
	// Correction says what the lap computation did with the pass and why ("" = nothing).
	Correction string `json:"correction,omitempty"`
}

// FromDetection converts a detection of race r.
func FromDetection(r *core.Race, d core.Detection) Detection {
	out := Detection{ID: d.ID, Created: d.Created, Modified: d.Modified, ExternalID: d.ExternalID, RaceID: r.ID,
		PilotID: d.PilotID, ChannelID: d.ChannelID, Time: d.Time, Peak: d.Peak, TimerIndex: d.TimerIndex,
		TimerID: StrPtr(d.TimerID), TimerType: d.TimerType, LapNumber: d.LapNumber, Valid: d.Valid,
		ValidityType: d.ValidityType, IsLapEnd: d.IsLapEnd, IsHoleshot: d.IsHoleshot() && d.Valid,
		RaceSector: d.RaceSector(), Source: d.Source, Note: d.Note, AfterFinish: d.AfterFinish, PostRace: d.PostRace, BelowLevel: d.BelowLevel,
		NoSignal: d.NoSignal, Correction: d.Correction}
	if !r.Start.IsZero() {
		out.RaceTimeMs = Ms(d.Time.Sub(r.Start))
	}
	if out.Source == "" {
		out.Source = "timer"
	}
	if out.ValidityType == "" {
		out.ValidityType = core.ValidityAuto
	}
	return out
}

// Result is the API Result.
type Result struct {
	ID                core.ID              `json:"id"`
	Created           time.Time            `json:"created"`
	Modified          time.Time            `json:"modified"`
	ExternalID        int                  `json:"externalId"`
	EventID           core.ID              `json:"eventId"`
	RaceID            core.ID              `json:"raceId"`
	RoundID           core.ID              `json:"roundId"`
	ClassID           *core.ID             `json:"classId"`
	PilotID           core.ID              `json:"pilotId"`
	Points            float64              `json:"points"`
	Position          int                  `json:"position"`
	Valid             bool                 `json:"valid"`
	DNF               bool                 `json:"dnf"`
	Type              core.ResultType      `json:"type"`
	TimeMs            int64                `json:"timeMs"`
	LapsFinished      int                  `json:"lapsFinished"`
	BestLapMs         *int64               `json:"bestLapMs"`
	BestConsecutiveMs *int64               `json:"bestConsecutiveMs"`
	HoleshotMs        *int64               `json:"holeshotMs"`
	Status            core.RacePilotStatus `json:"status"`
	DNFReason         *string              `json:"dnfReason"`
	IncidentID        *core.ID             `json:"incidentId"`
	Pilot             *PilotSummary        `json:"pilot,omitempty"`
}
