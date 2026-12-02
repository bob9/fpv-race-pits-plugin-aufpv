package aufpv

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"sort"
	"strings"
	"time"
)

// The wire format the AUFPV cloud ingests at POST /dronedash/v2/ingest. It is
// the classic event-file live race-day JSON (PascalCase), bundled into one payload —
// ported field-for-field from fpv-race-pits v1 internal/dronedash (types.go,
// snapshot.go) and identical to what AUFPV's ingest reads, so
// the cloud decodes it unchanged. fpv-race-pits v2 ids are GUIDs like the event files', so they
// go on the wire as-is and lap corrections come back keyed by them.

// SnapEvent is the event-file Event.json (the subset the cloud reads).
type SnapEvent struct {
	ID                          string   `json:"ID"`
	Name                        string   `json:"Name"`
	EventType                   string   `json:"EventType"`
	Start                       string   `json:"Start"`
	End                         string   `json:"End"`
	Laps                        int      `json:"Laps"`
	PBLaps                      int      `json:"PBLaps"`
	PackLimit                   int      `json:"PackLimit"`
	PrimaryTimingSystemLocation string   `json:"PrimaryTimingSystemLocation"`
	Rounds                      []string `json:"Rounds"`
	Races                       []string `json:"Races"`
	Channels                    []string `json:"Channels"`
	ChannelColors               []string `json:"ChannelColors"`
	// ClubEventID is the club website's event it was set up from (0 = none).
	ClubEventID int `json:"ClubEventID,omitempty"`
	// PilotChannels is the event's own pilot list (who is entered). The
	// website drops a pilot deleted here — one with nothing recorded — and
	// stops re-adding them, only when this list is sent.
	PilotChannels []SnapPilotChannel `json:"PilotChannels,omitempty"`
}

// SnapPilot is the event-file Pilot. ExternalID routes results back to an AUFPV bracket
// pilot (race_bracket_pilots.id); 0 = none.
type SnapPilot struct {
	ID            string `json:"ID"`
	Name          string `json:"Name"`
	FirstName     string `json:"FirstName"`
	LastName      string `json:"LastName"`
	DiscordID     string `json:"DiscordID"`
	PracticePilot bool   `json:"PracticePilot"`
	ExternalID    int    `json:"ExternalID"`
}

// SnapChannel is the event-file Channel.
type SnapChannel struct {
	ID            string `json:"ID"`
	Number        int    `json:"Number"`
	Band          string `json:"Band"`
	ShortBand     string `json:"ShortBand"`
	ChannelPrefix string `json:"ChannelPrefix"`
	Frequency     int    `json:"Frequency"`
	DisplayName   string `json:"DisplayName"`
}

// SnapRound is the event-file Round.
type SnapRound struct {
	ID          string `json:"ID"`
	Name        string `json:"Name"`
	RoundNumber int    `json:"RoundNumber"`
	EventType   string `json:"EventType"`
	RoundType   string `json:"RoundType"`
	Valid       bool   `json:"Valid"`
	Order       int    `json:"Order"`
}

// SnapDetection is the event-file Detection. TimingSystemIndex 0 is the start/finish gate,
// 1..N split gates; RaceSector = LapNumber*100 + index.
type SnapDetection struct {
	ID                string `json:"ID"`
	Channel           string `json:"Channel"`
	Time              string `json:"Time"`
	Pilot             string `json:"Pilot"`
	LapNumber         int    `json:"LapNumber"`
	Valid             bool   `json:"Valid"`
	ValidityType      string `json:"ValidityType"`
	IsLapEnd          bool   `json:"IsLapEnd"`
	IsHoleshot        bool   `json:"IsHoleshot"`
	TimingSystemIndex int    `json:"TimingSystemIndex"`
	RaceSector        int    `json:"RaceSector"`
}

// SnapLap is the event-file Lap.
type SnapLap struct {
	ID            string  `json:"ID"`
	Detection     string  `json:"Detection"`
	LengthSeconds float64 `json:"LengthSeconds"`
	LapNumber     int     `json:"LapNumber"`
	StartTime     string  `json:"StartTime"`
	EndTime       string  `json:"EndTime"`
}

// SnapPilotChannel is a seat in a race.
type SnapPilotChannel struct {
	ID      string `json:"ID"`
	Pilot   string `json:"Pilot"`
	Channel string `json:"Channel"`
}

// SnapRace is the event-file Race. ExternalID is the AUFPV bracket race id from a Paste
// Round, so a finished heat's result routes back to its bracket race.
type SnapRace struct {
	ID              string             `json:"ID"`
	Laps            []SnapLap          `json:"Laps"`
	Detections      []SnapDetection    `json:"Detections"`
	Start           string             `json:"Start"`
	End             string             `json:"End"`
	TotalPausedTime string             `json:"TotalPausedTime"`
	PilotChannels   []SnapPilotChannel `json:"PilotChannels"`
	RaceNumber      int                `json:"RaceNumber"`
	Round           string             `json:"Round"`
	TargetLaps      int                `json:"TargetLaps"`
	Valid           bool               `json:"Valid"`
	Event           string             `json:"Event"`
	Bracket         string             `json:"Bracket"`
	ExternalID      int                `json:"ExternalID"`
}

// SnapResult is the event-file Result.
type SnapResult struct {
	ID         string `json:"ID"`
	Points     int    `json:"Points"`
	Position   int    `json:"Position"`
	Valid      bool   `json:"Valid"`
	Event      string `json:"Event"`
	Pilot      string `json:"Pilot"`
	Race       string `json:"Race"`
	Round      string `json:"Round"`
	DNF        bool   `json:"DNF"`
	ResultType string `json:"ResultType"`
}

// Snapshot is one push to the cloud: the whole meeting, or (Partial) only the
// running/cued heat with exactly the rounds, pilots and results it references.
type Snapshot struct {
	Event    SnapEvent     `json:"event"`
	Channels []SnapChannel `json:"channels"`
	Pilots   []SnapPilot   `json:"pilots"`
	Rounds   []SnapRound   `json:"rounds"`
	Races    []SnapRace    `json:"races"`
	Results  []SnapResult  `json:"results"`
	// CapturedAt is this machine's wall clock (RFC 3339 UTC), stamped while a
	// heat is running so the cloud can correct the live timer for clock skew.
	CapturedAt string `json:"captured_at,omitempty"`
	// Partial marks a current-race-only snapshot (safe: the cloud only upserts
	// what is present and never deletes what is absent).
	Partial bool `json:"partial,omitempty"`
	// SelectedRaceID is the heat cued in race control (loaded, not yet run).
	SelectedRaceID string `json:"selected_race_id,omitempty"`
	// Specs is each seat's effective spec (a fpv-race-pits extension the website
	// can read for its Pro Spec leaderboard; ignored by older sites).
	Specs []SnapSeatSpec `json:"specs,omitempty"`
}

// SnapSeatSpec is one seat's spec: the race, the pilot, the spec's name and
// whether it is a Pro Spec class.
type SnapSeatSpec struct {
	Race     string `json:"race"`
	Pilot    string `json:"pilot"`
	Spec     string `json:"spec"`
	ProSpec  bool   `json:"pro_spec,omitempty"`
	Verified bool   `json:"verified,omitempty"`
}

// zeroTimeSentinel is the event-file DateTime.MinValue sentinel ("not set").
const zeroTimeSentinel = "0001-01-01T00:00:00"

// FormatSnapTime renders a time as the cloud expects it: UTC RFC 3339 (what the
// v1 agent's normalizeSnapshotTimes produces), or the event-file zero sentinel.
func FormatSnapTime(t time.Time) string {
	if t.IsZero() || t.Year() <= 1 {
		return zeroTimeSentinel
	}
	return t.UTC().Format(time.RFC3339Nano)
}

// ParseSnapTime parses any event-file timestamp form (RFC 3339, .NET ISO with
// or without fraction, slash-separated culture form); naive values are UTC.
// the event-file zero sentinels and unparseable values give the zero time.
func ParseSnapTime(s string) time.Time {
	s = strings.TrimSpace(s)
	if s == "" || strings.HasPrefix(s, "0001-01-01") || strings.HasPrefix(s, "0001/01/01") {
		return time.Time{}
	}
	for _, l := range []string{time.RFC3339Nano, time.RFC3339, "2006-01-02T15:04:05.0000000", "2006-01-02T15:04:05.000",
		"2006-01-02T15:04:05", "2006-01-02 15:04:05", "2006/01/02 15:04:05.999999999"} {
		if t, err := time.ParseInLocation(l, s, time.UTC); err == nil {
			return t
		}
	}
	return time.Time{}
}

func running(r SnapRace) bool {
	return !ParseSnapTime(r.Start).IsZero() && ParseSnapTime(r.End).IsZero()
}

// RunningSignature is a stable key for the set of running heats. A change
// (a heat starting or finishing) is structural and needs a full push.
func (s Snapshot) RunningSignature() string {
	var ids []string
	for _, r := range s.Races {
		if running(r) {
			ids = append(ids, r.ID)
		}
	}
	sort.Strings(ids)
	return strings.Join(ids, ",")
}

// HasRunningRace reports a heat in flight.
func (s Snapshot) HasRunningRace() bool { return s.RunningSignature() != "" }

// CurrentRacePartial carries only the running heat(s) and the cued heat plus
// exactly the rounds, pilots and results they reference (event header and
// channels ride along). ok is false when there is nothing to send that way.
func (s Snapshot) CurrentRacePartial() (Snapshot, bool) {
	pilotIDs, roundIDs, raceIDs := map[string]bool{}, map[string]bool{}, map[string]bool{}
	var races []SnapRace
	add := func(r SnapRace) {
		if raceIDs[r.ID] {
			return
		}
		races = append(races, r)
		raceIDs[r.ID], roundIDs[r.Round] = true, true
		for _, pc := range r.PilotChannels {
			pilotIDs[pc.Pilot] = true
		}
		for _, d := range r.Detections {
			if d.Pilot != "" {
				pilotIDs[d.Pilot] = true
			}
		}
	}
	for _, r := range s.Races {
		if running(r) {
			add(r)
		}
	}
	if s.SelectedRaceID != "" {
		for _, r := range s.Races {
			if r.ID == s.SelectedRaceID {
				add(r)
				break
			}
		}
	}
	if len(races) == 0 {
		return Snapshot{}, false
	}
	out := Snapshot{Event: s.Event, Channels: s.Channels, Races: races, CapturedAt: s.CapturedAt, Partial: true,
		SelectedRaceID: s.SelectedRaceID, Pilots: []SnapPilot{}, Rounds: []SnapRound{}, Results: []SnapResult{}}
	for _, sp := range s.Specs {
		if raceIDs[sp.Race] {
			out.Specs = append(out.Specs, sp)
		}
	}
	for _, p := range s.Pilots {
		if pilotIDs[p.ID] {
			out.Pilots = append(out.Pilots, p)
		}
	}
	for _, rd := range s.Rounds {
		if roundIDs[rd.ID] {
			out.Rounds = append(out.Rounds, rd)
		}
	}
	for _, res := range s.Results {
		if raceIDs[res.Race] {
			out.Results = append(out.Results, res)
		}
	}
	return out, true
}

// ContentHash fingerprints a snapshot ignoring CapturedAt (restamped on every
// push while a heat runs) so unchanged data is recognised as unchanged.
func (s Snapshot) ContentHash() string {
	s.CapturedAt = ""
	b, err := json.Marshal(s)
	if err != nil {
		return ""
	}
	sum := sha256.Sum256(b)
	return hex.EncodeToString(sum[:])
}
