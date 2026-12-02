package sitecontrol

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/streamdeck"
)

// LogCollection holds the command log.
const LogCollection = "site-control-commands"

// CommandRecord is a received command and what came of it.
type CommandRecord struct {
	ID         int64               `json:"id"`
	Type       string              `json:"type"`
	Label      string              `json:"label"`
	EventID    string              `json:"eventId,omitempty"`
	ReceivedAt time.Time           `json:"receivedAt"`
	Result     RemoteCommandResult `json:"result"`
	Acked      bool                `json:"acked"`
	// Site is the website it came from (cloud, aufpv, …).
	Site string `json:"site"`
}

// MeetingPlan is the rounds and heats the website wants here. Everything is
// matched by external id, so sending the same plan twice changes nothing.
type MeetingPlan struct {
	Pilots        []PlanPilot `json:"pilots"`
	Rounds        []PlanRound `json:"rounds"`
	RemoveMissing bool        `json:"removeMissing"`
	DryRun        bool        `json:"dryRun"`
}

// PlanPilot is a pilot the plan refers to by external id.
type PlanPilot struct {
	ExternalID int    `json:"externalId"`
	Name       string `json:"name"`
}

// PlanRound is one round of heats.
type PlanRound struct {
	ExternalID int        `json:"externalId"`
	EventType  string     `json:"eventType,omitempty"`
	Name       string     `json:"name,omitempty"`
	Races      []PlanRace `json:"races"`
}

// PlanRace is one heat.
type PlanRace struct {
	ExternalID int        `json:"externalId"`
	Pilots     []PlanSeat `json:"pilots"`
	TargetLaps int        `json:"targetLaps,omitempty"`
}

// PlanSeat is a pilot ("ext:<id>" or a name) on a channel (a label, a
// frequency in MHz, or empty for a free one).
type PlanSeat struct {
	Pilot   string `json:"pilot"`
	Channel string `json:"channel,omitempty"`
}

// SyncResult says what a plan did.
type SyncResult struct {
	DryRun   bool         `json:"dryRun"`
	Changed  int          `json:"changed"`
	Pilots   []SyncAction `json:"pilots"`
	Rounds   []SyncAction `json:"rounds"`
	Races    []SyncAction `json:"races"`
	Warnings []string     `json:"warnings"`
}

// SyncAction is one thing a plan created, updated, left alone or refused.
type SyncAction struct {
	ExternalID int    `json:"externalId"`
	ID         string `json:"id"`
	Action     string `json:"action"` // created | updated | unchanged | locked | conflict | removed
	Message    string `json:"message"`
}

const MarshalOpEvent = "event" // args none → the saved runs

const
// args none → the saved runs
MarshalOpRun = "run" // args {pilotrace_id} → one run with its signal trace

const
// args none → the saved runs
// args {pilotrace_id} → one run with its signal trace
MarshalOpSave = "save" // args a run's laps + levels (+ apply_levels) → the run again

const
// args none → the saved runs
// args {pilotrace_id} → one run with its signal trace
// args a run's laps + levels (+ apply_levels) → the run again
MarshalOpLevels = "levels" // args {node, enter_at, exit_at} → {}

const
// args none → the saved runs
// args {pilotrace_id} → one run with its signal trace
// args a run's laps + levels (+ apply_levels) → the run again
// args {node, enter_at, exit_at} → {}
MarshalOpSuggest = "suggest" // args {pilotrace_id} → suggested levels

// MarshalRelayStatus is what each marshal poll reports about the timer.
type MarshalRelayStatus struct {
	TimerURL  string `json:"timer_url"`
	Connected bool   `json:"connected"`
	Problem   string `json:"problem,omitempty"`
}

// MarshalRequest is one request from a website's marshal page.
type MarshalRequest struct {
	ID   int64           `json:"id"`
	Op   string          `json:"op"`
	Args json.RawMessage `json:"args,omitempty"`
}

// MarshalResult is the answer to one request.
type MarshalResult struct {
	ID     int64           `json:"id"`
	OK     bool            `json:"ok"`
	Detail string          `json:"detail,omitempty"`
	Result json.RawMessage `json:"result,omitempty"`
}

// MarshalRelay answers a website's marshal page from fpv-race-pits' own runs.
type MarshalRelay interface {
	RelayStatus(ctx context.Context) MarshalRelayStatus
	RelayAnswer(ctx context.Context, op string, args json.RawMessage) (any, error)
}

// DeckRelay runs imported Stream Deck keys on this laptop.
type DeckRelay interface {
	DeckStatus(ctx context.Context) streamdeck.AgentStatus
	RunDeckJob(ctx context.Context, job streamdeck.Job) error
}

// DeckJobResult is the answer for one deck job.
type DeckJobResult struct {
	ID     int64  `json:"id"`
	OK     bool   `json:"ok"`
	Detail string `json:"detail,omitempty"`
}

// BoothCue is one cue from a website's commentary console or deck.
type BoothCue struct {
	ID         int64  `json:"id"`
	Kind       string `json:"kind"` // staged | finish | silence | meeting_open | meeting_talk | topic | announce | replay
	RaceSource string `json:"race_source,omitempty"`
	Text       string `json:"text,omitempty"`
	VoicePBP   string `json:"voice_pbp,omitempty"`
	VoiceColor string `json:"voice_color,omitempty"`
	ReplayRef  string `json:"replay_ref,omitempty"`
}

// BoothReport is what each cue poll tells the website about the booth.
type BoothReport struct {
	Event   string           `json:"event"`
	Enabled bool             `json:"enabled"`
	Talking bool             `json:"talking"`
	Aired   []BoothAiredLine `json:"aired"`
}

// BoothAiredLine is a line the booth has spoken (for the console's replay list).
type BoothAiredLine struct {
	ID         string `json:"id"`
	Kind       string `json:"kind"`
	Race       string `json:"race,omitempty"`
	Text       string `json:"text"`
	AtMs       int64  `json:"at_ms"`
	DurationMs int64  `json:"duration_ms"`
	Manual     bool   `json:"manual,omitempty"`
}

// Booth is fpv-race-pits' own commentary booth.
type Booth interface {
	// Report is the booth's state and what it said lately.
	Report(ctx context.Context) BoothReport
	IntroNextHeat(ctx context.Context) (string, error)
	WrapLastHeat(ctx context.Context) (string, error)
	Silence(ctx context.Context) int
	SayText(ctx context.Context, text string) error
}

// Relays are the native services websites' relays reach. The app sets them (SetRelays) so this package needn't
// import them; a nil member is unavailable.
type Relays struct {
	Marshal MarshalRelay
	Deck    DeckRelay
	Booth   Booth
}

// Transport carries one website's messages.
type Transport interface {
	// PostStatus reports the laptop's state (ErrWebsiteTooOld from a website without remote control).
	PostStatus(ctx context.Context, st RemoteStatus) error
	// Commands long-polls for the event's commands (wait ≤ 25 s; none is not an error).
	Commands(ctx context.Context, wait int, eventID string) ([]RemoteCommand, error)
	// Ack reports results.
	Ack(ctx context.Context, results []RemoteCommandResult) error
}

// Site is a website that may run race control here.
type Site struct {
	// Name keys its commands in the log ("cloud"); ids are only unique per website.
	Name string
	// Transport reaches the website; nil while it isn't set up here (unpaired or switched off).
	Transport func(ctx context.Context) Transport
	// ReportEvery is how often the status is reported (default 10 s).
	ReportEvery time.Duration
	// PollWait is the long-poll wait in seconds (default 25; negative = don't wait, for tests).
	PollWait int
}

const CmdSyncMeeting = "sync_meeting"

const CmdRenameRound = "rename_round"

const CmdSelectRace = "select_race"

const CmdStartRace = "start_race"

const CmdStopRace = "stop_race"

const CmdCancelStart = "cancel_start"

const CmdResetRace = "reset_race"

const CmdNextRace = "next_race"

const CmdPrevRace = "previous_race"

const CmdSeatPilot = "seat_pilot"

const CmdUnseatPilot = "unseat_pilot"

const

// fpv-race-pits extensions (a website that reads the capabilities can offer fpv-race-pits' review step): stage
// the cued heat (tune the timer, call the pilots), confirm a stopped heat's results, reopen confirmed results.
CmdStageRace = "stage_race"

const

// fpv-race-pits extensions (a website that reads the capabilities can offer fpv-race-pits' review step): stage
// the cued heat (tune the timer, call the pilots), confirm a stopped heat's results, reopen confirmed results.

CmdConfirmResults = "confirm_results"

const

// fpv-race-pits extensions (a website that reads the capabilities can offer fpv-race-pits' review step): stage
// the cued heat (tune the timer, call the pilots), confirm a stopped heat's results, reopen confirmed results.

CmdReopenResults = "reopen_results"

// Capabilities are what this fpv-race-pits can be asked to do from a website; reported with every status.
var Capabilities = []string{"remote-control", "meeting-plan", "race-control", "seat-pilot", "marshal-relay", "deck-relay", "booth-cues",
	"stage-race", "confirm-results"}

// RemoteRace is a heat as the status report describes it.
type RemoteRace struct {
	ID         string `json:"id"`
	ExternalID int    `json:"external_id,omitempty"`
	Name       string `json:"name"`
	State      string `json:"state"`
	RoundID    string `json:"round_id,omitempty"`
}

// RemoteStatus is the laptop's report (what can be driven, what runs).
type RemoteStatus struct {
	Reachable          bool        `json:"reachable"`
	API                bool        `json:"api"`
	MeetingSync        bool        `json:"meeting_sync"`
	CanWrite           bool        `json:"can_write"`
	RaceControlEnabled bool        `json:"race_control_enabled"`
	Version            string      `json:"version,omitempty"`
	APIVersion         int         `json:"api_version,omitempty"`
	EventID            string      `json:"event_id,omitempty"`
	EventName          string      `json:"event_name,omitempty"`
	Problem            string      `json:"problem,omitempty"`
	State              string      `json:"state,omitempty"` // none|ready|starting|running|finished
	CanStart           bool        `json:"can_start,omitempty"`
	ElapsedSeconds     float64     `json:"elapsed_seconds,omitempty"`
	CurrentRace        *RemoteRace `json:"current_race,omitempty"`
	NextRace           *RemoteRace `json:"next_race,omitempty"`
	AgentVersion       string      `json:"agent_version,omitempty"`
	CheckedAt          time.Time   `json:"checked_at"`
	Capabilities       []string    `json:"capabilities,omitempty"`
	Phase              string      `json:"phase,omitempty"` // fpv-race-pits' own race-control phase
}

// RemoteCommand is one queued instruction from a website.
type RemoteCommand struct {
	ID      int64           `json:"id"`
	Type    string          `json:"type"`
	EventID string          `json:"event_id"`
	Payload json.RawMessage `json:"payload,omitempty"`
}

// RemoteCommandResult is the laptop's report on one command.
type RemoteCommandResult struct {
	ID     int64           `json:"id"`
	OK     bool            `json:"ok"`
	Detail string          `json:"detail,omitempty"`
	Result json.RawMessage `json:"result,omitempty"`
}

// RacePayload addresses one heat: by the website's external id (a bracket race id) or by fpv-race-pits' own race
// id (wins when both are set).
type RacePayload struct {
	RaceExternalID int    `json:"race_external_id,omitempty"`
	RaceID         string `json:"race_id,omitempty"`
	Label          string `json:"label,omitempty"`
	VideoCheck     bool   `json:"video_check,omitempty"`
}

// SeatPayload seats a pilot (by name; added to the event when new) on a channel label ("R2", or a frequency
// "5584") in a heat, or takes them out.
type SeatPayload struct {
	RaceID  string `json:"race_id"`
	Pilot   string `json:"pilot"`
	Channel string `json:"channel,omitempty"`
	Label   string `json:"label,omitempty"`
}

// RenamePayload renames the round with this external id.
type RenamePayload struct {
	RoundExternalID int    `json:"round_external_id"`
	Name            string `json:"name"`
}

// SyncMeetingPayload carries a meeting plan.
type SyncMeetingPayload struct {
	Plan MeetingPlan `json:"plan"`
}

var
// ErrNotLinked: the website isn't set up here (unpaired, signed out or switched off).

// ErrWebsiteTooOld: the website has no remote control (it answered 404).
ErrWebsiteTooOld = errors.New("this website has no remote control yet")

var
// ErrNotLinked: the website isn't set up here (unpaired, signed out or switched off).

// ErrWebsiteTooOld: the website has no remote control (it answered 404).

// ErrNoActiveEvent: no event is open, so there is nothing to take commands for.
ErrNoActiveEvent = errors.New("no active event")

var
// ErrNotLinked: the website isn't set up here (unpaired, signed out or switched off).

// ErrWebsiteTooOld: the website has no remote control (it answered 404).

// ErrNoActiveEvent: no event is open, so there is nothing to take commands for.

// ErrRelayOff: the relay is switched off here, or this laptop can't answer it.
ErrRelayOff = errors.New("relay off")

// IsWebsiteTooOld reports the website answering 404 to a new endpoint.
func IsWebsiteTooOld(err error) bool { return errors.Is(err, ErrWebsiteTooOld) }

// SwitchesPatch changes some switches (nil = unchanged).
type SwitchesPatch struct {
	RemoteControl *bool `json:"remoteControl,omitempty"`
	ConfirmOnStop *bool `json:"confirmOnStop,omitempty"`
	MarshalRelay  *bool `json:"marshalRelay,omitempty"`
	DeckRelay     *bool `json:"deckRelay,omitempty"`
}
