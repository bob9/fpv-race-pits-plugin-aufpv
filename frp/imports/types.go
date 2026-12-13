package imports

import (
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/media"
)

// Override is a per-row decision.
type Override struct {
	Callsign string   `json:"callsign"`
	PilotID  *core.ID `json:"pilotId,omitempty"`
	Create   *bool    `json:"create,omitempty"`
	Skip     *bool    `json:"skip,omitempty"`
}

// CommitBody is ImportCommitRequest. Unset switches default to on.
type CommitBody struct {
	CreatePilots           *bool      `json:"createPilots,omitempty"`
	UpdatePhotos           *bool      `json:"updatePhotos,omitempty"`
	UpdateNames            *bool      `json:"updateNames,omitempty"`
	RegisterForEvent       *bool      `json:"registerForEvent,omitempty"`
	ClassID                *core.ID   `json:"classId,omitempty"`
	CreateRound1FromGroups *bool      `json:"createRound1FromGroups,omitempty"`
	ApplyChannels          *bool      `json:"applyChannels,omitempty"`
	KeepExternalIDs        *bool      `json:"keepExternalIds,omitempty"`
	EventIDs               []core.ID  `json:"eventIds,omitempty"`
	Overrides              []Override `json:"overrides,omitempty"`
}

// Match is an import row's match against the pilot database.
type Match struct {
	Kind      string   `json:"kind"` // exact | alias | external-id | fuzzy | ambiguous | none
	PilotID   *core.ID `json:"pilotId"`
	PilotName *string  `json:"pilotName"`
	Score     float64  `json:"score"`
}

// FieldChange is a field the commit would change on an existing pilot.
type FieldChange struct {
	Field string `json:"field"`
	From  string `json:"from"`
	To    string `json:"to"`
}

// PilotRow is a pilot found in an import.
type PilotRow struct {
	Callsign        string             `json:"callsign"`
	FirstName       string             `json:"firstName"`
	LastName        string             `json:"lastName"`
	AgeGroup        string             `json:"ageGroup"`
	Type            string             `json:"type"`
	ExternalPilotID *int               `json:"externalPilotId"`
	PhotoFound      bool               `json:"photoFound"`
	PhotoPreviewURL *string            `json:"photoPreviewUrl"`
	Match           Match              `json:"match"`
	Suggestions     []media.PilotMatch `json:"suggestions"`
	ProposedAction  string             `json:"proposedAction"` // link | create | skip
	VTXChannel      *string            `json:"vtxChannel"`
	ChannelID       *core.ID           `json:"channelId"`
	VideoSystem     *string            `json:"videoSystem"`
	SafetyCheck     *bool              `json:"safetyCheck"`
	VTXCheck        *bool              `json:"vtxCheck"`
	Group           *string            `json:"group"`
	Changes         []FieldChange      `json:"changes"`
}

// GroupPilot is a pilot in a group.
type GroupPilot struct {
	Callsign        string   `json:"callsign"`
	ExternalPilotID *int     `json:"externalPilotId"`
	Channel         *string  `json:"channel"`
	ChannelID       *core.ID `json:"channelId"`
}

// Group is a heat/session group with channels.
type Group struct {
	Name           string       `json:"name"`
	ExternalRaceID *int         `json:"externalRaceId"`
	Session        *string      `json:"session"`
	Pilots         []GroupPilot `json:"pilots"`
}

// EventRow is an event found in event files.
type EventRow struct {
	ID            core.ID    `json:"id"`
	Name          string     `json:"name"`
	Date          *time.Time `json:"date"`
	Pilots        int        `json:"pilots"`
	Races         int        `json:"races"`
	Selected      bool       `json:"selected"`
	ExistsLocally bool       `json:"existsLocally"`
}

// Warning is a problem found in the import.
type Warning struct {
	Code     string  `json:"code"`
	Message  string  `json:"message"`
	Callsign *string `json:"callsign"`
	Line     *int    `json:"line"`
}

// Counts are summary counts.
type Counts struct {
	Pilots  int `json:"pilots"`
	Matched int `json:"matched"`
	Fuzzy   int `json:"fuzzy"`
	New     int `json:"new"`
	Photos  int `json:"photos"`
	Groups  int `json:"groups"`
	Events  int `json:"events"`
}

// Result is what a commit did.
type Result struct {
	CreatedPilotIDs []core.ID `json:"createdPilotIds"`
	UpdatedPilotIDs []core.ID `json:"updatedPilotIds"`
	RegisteredCount int       `json:"registeredCount"`
	PhotosUpdated   int       `json:"photosUpdated"`
	RoundID         *core.ID  `json:"roundId"`
	RaceIDs         []core.ID `json:"raceIds"`
	EventIDs        []core.ID `json:"eventIds"`
	Warnings        []Warning `json:"warnings"`
}

// Preview is the API ImportPreview.
type Preview struct {
	ID               core.ID    `json:"id"`
	Source           string     `json:"source"`
	EventID          *core.ID   `json:"eventId"`
	Status           string     `json:"status"`
	FileName         string     `json:"fileName"`
	CreatedAt        time.Time  `json:"createdAt"`
	ExpiresAt        time.Time  `json:"expiresAt"`
	Counts           Counts     `json:"counts"`
	Pilots           []PilotRow `json:"pilots"`
	Groups           []Group    `json:"groups"`
	ChannelsDetected []core.ID  `json:"channelsDetected"`
	Events           []EventRow `json:"events"`
	Warnings         []Warning  `json:"warnings"`
	Result           *Result    `json:"result"`
}

// ChannelFromLabel resolves "R1", "F4", "L3", "E1", "Raceband 1", "5658" or
// "R1 (5658)" to a channel, preferring the event's own channels.
func ChannelFromLabel(label string, pool []core.Channel) (core.Channel, bool) {
	l := strings.TrimSpace(label)
	if l == "" {
		return core.Channel{}, false
	}
	if i := strings.IndexAny(l, "/("); i > 0 {
		l = strings.TrimSpace(l[:i])
	}
	up := strings.ToUpper(strings.ReplaceAll(l, " ", ""))
	if f, err := strconv.Atoi(up); err == nil {
		for _, c := range pool {
			if c.Frequency == f {
				return c, true
			}
		}
		for _, c := range core.AllChannels() {
			if c.Frequency == f && c.BandType() == core.BandTypeAnalogue {
				return c, true
			}
		}
		return core.Channel{}, false
	}
	for _, c := range pool {
		if strings.ToUpper(c.BandChannelText()) == up || strings.ToUpper(strings.ReplaceAll(c.ShortString(), " ", "")) == up {
			return c, true
		}
	}
	// Prefer analogue bands for bare labels like "R1".
	var fallback *core.Channel
	for _, c := range core.AllChannels() {
		if strings.ToUpper(c.BandChannelText()) == up || strings.ToUpper(strings.ReplaceAll(c.ShortString(), " ", "")) == up {
			if c.BandType() == core.BandTypeAnalogue {
				return c, true
			}
			if fallback == nil {
				cc := c
				fallback = &cc
			}
		}
	}
	if fallback != nil {
		// A digital channel on the same frequency as an event channel maps to it.
		for _, c := range pool {
			if c.Frequency == fallback.Frequency {
				return c, true
			}
		}
		return *fallback, true
	}
	return core.Channel{}, false
}

// StagedPilot is a pilot in a staged import.
type StagedPilot struct {
	Callsign        string `json:"callsign"`
	FirstName       string `json:"firstName,omitempty"`
	LastName        string `json:"lastName,omitempty"`
	AgeGroup        string `json:"ageGroup,omitempty"`
	Type            string `json:"type,omitempty"`
	ExternalPilotID *int   `json:"externalPilotId,omitempty"`
	// Channel is the pilot's VTX channel as the source wrote it ("R1", "F4", "5658").
	Channel     *string `json:"channel,omitempty"`
	SafetyCheck *bool   `json:"safetyCheck,omitempty"`
	VTXCheck    *bool   `json:"vtxCheck,omitempty"`
	// Group labels the pilot's heat in the preview ("Heat 2 · R3").
	Group *string `json:"group,omitempty"`
	// MultiGPPilotID is the pilot's MultiGP pilot ID (fpv-race-pits 2.0.0-beta.309 and later save it on a pilot that has
	// none; an older app refuses the field, so it's sent again without).
	MultiGPPilotID string `json:"multigpPilotId,omitempty"`
}

// StagedGroupPilot is a pilot's seat in a staged group.
type StagedGroupPilot struct {
	Callsign        string  `json:"callsign"`
	ExternalPilotID *int    `json:"externalPilotId,omitempty"`
	Channel         *string `json:"channel,omitempty"`
}

// StagedGroup is a heat (or session group) in a staged import.
type StagedGroup struct {
	Name           string             `json:"name"`
	ExternalRaceID *int               `json:"externalRaceId,omitempty"`
	Session        *string            `json:"session,omitempty"`
	Pilots         []StagedGroupPilot `json:"pilots"`
}

// Staged is an import parsed elsewhere.
type Staged struct {
	// Source is the import's kind, stored with what it creates ("aufpv-pilot-pack", "aufpv-csv", a plugin's own).
	Source   string        `json:"source"`
	FileName string        `json:"fileName,omitempty"`
	Pilots   []StagedPilot `json:"pilots"`
	Groups   []StagedGroup `json:"groups,omitempty"`
	// Photos are pilots' photos by callsign (JSON: base64).
	Photos   map[string][]byte `json:"photos,omitempty"`
	Warnings []Warning         `json:"warnings,omitempty"`
}
