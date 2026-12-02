package elrs

import (
	"encoding/json"
	"errors"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

const KeyPosition = "position"

const KeyLap = "lap"

const KeyLastLap = "last-lap"

const KeyDelta = "delta"

const KeyTimer = "timer"

const KeyMessage = "message"

const KeyName = "name"

const KeyChannel = "channel"

const

// Race-day readouts.
KeyGapAhead = "gap-ahead" // the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
KeyGapBehind = "gap-behind" // the chaser and how far back: "VORTEX -0.85"

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
KeyRecentLaps = "recent-laps" // a rolling list, one lap per row: "HS:2.14", "L1:21.05"

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
KeyBestConsec = "best-consec" // best N consecutive laps (time trials): "B3:1:02.40"

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
KeyTotal = "total" // total race time: "T1:03.21"

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
// total race time: "T1:03.21"
KeyResults = "results" // two rows at the finish: "P2" / "T1:03.21" (or B3:…)

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
// total race time: "T1:03.21"
// two rows at the finish: "P2" / "T1:03.21" (or B3:…)
KeyHeat = "heat" // heat name while staged

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
// total race time: "T1:03.21"
// two rows at the finish: "P2" / "T1:03.21" (or B3:…)
// heat name while staged
KeyClass = "class" // class name while staged

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
// total race time: "T1:03.21"
// two rows at the finish: "P2" / "T1:03.21" (or B3:…)
// heat name while staged
// class name while staged
KeyEvent = "event" // event name while staged

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
// total race time: "T1:03.21"
// two rows at the finish: "P2" / "T1:03.21" (or B3:…)
// heat name while staged
// class name while staged
// event name while staged
// KeyRaceStatus takes the race calls (GET READY, GO!, LAST LAP, FINISHED P2, LAND NOW, RACE ABORTED,
// PAUSED) off the message row when it is on; announcements stay on the message row. Off or absent
// (every layout made before it existed), the calls stay on the message row.
KeyRaceStatus = "race-status"

const

// Race-day readouts.
// the pilot ahead and how far: "NOVA +0.85" (leader: "RACE LEADER")
// the chaser and how far back: "VORTEX -0.85"
// a rolling list, one lap per row: "HS:2.14", "L1:21.05"
// best N consecutive laps (time trials): "B3:1:02.40"
// total race time: "T1:03.21"
// two rows at the finish: "P2" / "T1:03.21" (or B3:…)
// heat name while staged
// class name while staged
// event name while staged
// KeyRaceStatus takes the race calls (GET READY, GO!, LAST LAP, FINISHED P2, LAND NOW, RACE ABORTED,
// PAUSED) off the message row when it is on; announcements stay on the message row. Off or absent
// (every layout made before it existed), the calls stay on the message row.

// KeyLapResult is the lap result line: the last lap and the total, "19.71 | T1:03.21" (time trials: the
// best consecutive, "19.71 | B3:1:02.40").
KeyLapResult = "lap-result"

// ElementKeys lists every element in editor order.
var ElementKeys = []string{KeyPosition, KeyLap, KeyLastLap, KeyDelta, KeyTimer, KeyMessage, KeyName, KeyChannel,
	KeyGapAhead, KeyGapBehind, KeyRecentLaps, KeyBestConsec, KeyTotal, KeyResults, KeyHeat, KeyClass, KeyEvent,
	KeyRaceStatus, KeyLapResult}

const HoldStay = -1

const MaxHoldSecs = 60

const

// MaxRecentLaps caps the rolling list.
MaxRecentLaps = 5

const AlignLeft = "left"

const AlignCenter = "center"

const AlignRight = "right"

// OsdElement is one field on the goggle OSD (API OsdElement).
type OsdElement struct {
	Key     string `json:"key"`
	Row     int    `json:"row"`
	Col     int    `json:"col"`
	Enabled bool   `json:"enabled"`
	Format  string `json:"format,omitempty"`
	Align   string `json:"align,omitempty"`
	// HoldSecs: -1 stays until replaced, 0 normal, >0 cleared after that
	// many seconds without a change.
	HoldSecs int `json:"holdSecs,omitempty"`
	// Lines is the recent-laps window (1-5, default 3).
	Lines int `json:"lines,omitempty"`
}

// DefaultElements is the "Corners" layout from the design: position and lap
// across the top, last lap + delta and the race clock across the bottom,
// race messages in the middle. The race-day readouts start hidden.
func DefaultElements() []OsdElement {
	return []OsdElement{
		{Key: KeyPosition, Row: 1, Col: 2, Enabled: true, Align: AlignLeft},
		{Key: KeyLap, Row: 1, Col: 47, Enabled: true, Align: AlignRight},
		{Key: KeyLastLap, Row: 16, Col: 2, Enabled: true, Align: AlignLeft},
		{Key: KeyDelta, Row: 16, Col: 8, Enabled: true, Align: AlignLeft},
		{Key: KeyTimer, Row: 16, Col: 47, Enabled: true, Align: AlignRight},
		{Key: KeyMessage, Row: 8, Col: 25, Enabled: true, Align: AlignCenter},
		{Key: KeyName, Row: 2, Col: 2, Enabled: false, Align: AlignLeft},
		{Key: KeyChannel, Row: 2, Col: 47, Enabled: false, Align: AlignRight},
		{Key: KeyGapAhead, Row: 14, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyGapBehind, Row: 13, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyRecentLaps, Row: 4, Col: 2, Enabled: false, Align: AlignLeft, Lines: 3},
		{Key: KeyBestConsec, Row: 15, Col: 47, Enabled: false, Align: AlignRight},
		{Key: KeyTotal, Row: 15, Col: 2, Enabled: false, Align: AlignLeft},
		{Key: KeyResults, Row: 10, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyHeat, Row: 6, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyClass, Row: 5, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyEvent, Row: 4, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyRaceStatus, Row: 7, Col: 25, Enabled: false, Align: AlignCenter},
		{Key: KeyLapResult, Row: 12, Col: 25, Enabled: false, Align: AlignCenter},
	}
}

// ErrLocked means another fpv-race-pits holds the lock.
var ErrLocked = errors.New("another fpv-race-pits holds this lock")

const KindOSD = "osd"

const KindRTC = "rtc"

const KindChannel = "channel"

// Delivery is one logical message to a goggle (API ElrsDelivery).
type Delivery struct {
	ID       string    `json:"id"`
	At       time.Time `json:"at"`
	PilotID  *core.ID  `json:"pilotId"`
	Pilot    string    `json:"pilot,omitempty"`
	UID      string    `json:"uid,omitempty"`
	Kind     string    `json:"kind"`
	Summary  string    `json:"summary"`
	OK       bool      `json:"ok"`
	Acked    bool      `json:"acked"` // the goggle's radio acknowledged (Netpack/simulator reports)
	Error    *string   `json:"error"`
	Attempts int       `json:"attempts"`
	RaceID   *core.ID  `json:"raceId,omitempty"`
	// Status: sent (no report) | delivered | partial | failed.
	Status string `json:"status"`
	// Frames are the Netpack delivery reports credited to this message.
	Frames       int `json:"frames"`
	FramesOK     int `json:"framesOk"`
	FramesFailed int `json:"framesFailed"`
	// Tag is the AUFPV delivery-report kind (dvr_label, osd_go, clock…).
	Tag     string   `json:"tag,omitempty"`
	EventID *core.ID `json:"eventId,omitempty"`
	Race    string   `json:"race,omitempty"`

	summary i18n.Message // Summary, for other languages (see In)
}

const OSDCols = 50

const OSDRows = 18

// SourceLayout is an OSD layout a source sends, in fpv-race-pits' own elements.
type SourceLayout struct {
	ShowAfterLaps int          `json:"showAfterLaps,omitempty"`
	Elements      []OsdElement `json:"elements"`
}

// SourcePilotConfig is one pilot's entry: their goggle UID (12 hex) and layout (nil = the source's default layout).
type SourcePilotConfig struct {
	UID    string        `json:"uid"`
	Layout *SourceLayout `json:"layout,omitempty"`
}

// SourceConfig is everything a source says about pilots' goggles. Pilots are keyed by callsign (any case).
type SourceConfig struct {
	// Label names the source's layouts here ("AUFPV" → "AUFPV · club default").
	Label         string                       `json:"label"`
	DefaultLayout *SourceLayout                `json:"defaultLayout,omitempty"`
	Pilots        map[string]SourcePilotConfig `json:"pilots"`
	// OptOut lists the callsigns of pilots who turned goggle messages off.
	OptOut []string `json:"optOut,omitempty"`
}

// SourceCommand is one command from a source's race-director console.
type SourceCommand struct {
	ID       int64           `json:"id"`
	Type     string          `json:"type"`
	Target   string          `json:"target"`
	Callsign string          `json:"callsign,omitempty"`
	Payload  json.RawMessage `json:"payload,omitempty"`
}

// TestLayoutPayload is test_layout's payload: a layout previewed on one pair of goggles (by UID, so the pilot
// needn't be in a heat).
type TestLayoutPayload struct {
	UID        string       `json:"uid"`
	Layout     SourceLayout `json:"layout"`
	DurationMs int          `json:"duration_ms"`
}

// SourceAck is one command's outcome ("acked" | "failed").
type SourceAck struct {
	ID     int64  `json:"id"`
	Status string `json:"status"`
	Detail string `json:"detail,omitempty"`
}

// SourceAcks are a batch's outcomes and the backpack's state.
type SourceAcks struct {
	Results           []SourceAck `json:"results"`
	BackpackConnected bool        `json:"backpackConnected"`
	BackpackVersion   string      `json:"backpackVersion,omitempty"`
}

// ErrSourceNotLinked: the goggle source isn't set up on this laptop.
var ErrSourceNotLinked = errors.New("the goggle source isn't linked")

// CloudStatus is a goggle source's state for the setup guide (API ElrsCloud).
type CloudStatus struct {
	Linked          bool       `json:"linked"`
	State           string     `json:"state"` // off | ok | waiting | busy | error
	Detail          string     `json:"detail"`
	SyncedAt        *time.Time `json:"syncedAt"`
	Pilots          int        `json:"pilots"`
	OptOuts         int        `json:"optOuts"`
	Matched         int        `json:"matched"`
	LastError       *string    `json:"lastError"`
	CommandsHandled int        `json:"commandsHandled"`
	Uploaded        int        `json:"uploaded"`

	detail i18n.Message // Detail, for other languages (see In)
}
