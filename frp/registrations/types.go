package registrations

import (
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pilots"
)

// LeftHeat is a heat a pilot was taken out of because they left its class:
// enough to show it ("Qualifying 1 · Heat 2") and to put them back (undo).
type LeftHeat struct {
	RaceID     core.ID `json:"raceId"`
	RoundID    core.ID `json:"roundId"`
	ClassID    core.ID `json:"classId"`
	RaceNumber int     `json:"raceNumber"`
	RoundName  string  `json:"roundName"`
	ChannelID  core.ID `json:"channelId"`
	Lane       int     `json:"lane"`
}

// Registration is the API Registration.
type Registration struct {
	ID                  core.ID           `json:"id"`
	Created             time.Time         `json:"created"`
	Modified            time.Time         `json:"modified"`
	ExternalID          int               `json:"externalId"`
	EventID             core.ID           `json:"eventId"`
	PilotID             core.ID           `json:"pilotId"`
	Pilot               *dto.PilotSummary `json:"pilot,omitempty"`
	ClassIDs            []core.ID         `json:"classIds"`
	Status              string            `json:"status"`
	Present             bool              `json:"present"`
	CheckedInAt         *time.Time        `json:"checkedInAt"`
	CheckedInBy         *string           `json:"checkedInBy"`
	ChannelID           *core.ID          `json:"channelId"`
	PreferredChannelIDs []core.ID         `json:"preferredChannelIds"`
	FixedChannel        bool              `json:"fixedChannel"`
	VideoSystem         string            `json:"videoSystem"`
	BandType            *string           `json:"bandType"`
	Frequency           *int              `json:"frequency"`
	RaceNumber          *int              `json:"raceNumber"`
	Seed                *int              `json:"seed"`
	Notes               string            `json:"notes"`
	Paid                bool              `json:"paid"`
	SafetyCheck         bool              `json:"safetyCheck"`
	VTXCheck            bool              `json:"vtxCheck"`
	AgeGroup            string            `json:"ageGroup"`
	// Level is how fast the pilot flies here: "pro", "intermediate", "beginner" or "" (not set).
	// Heats built "by level" keep pilots of a level together.
	Level        string `json:"level"`
	Source       string `json:"source"`
	Interference []any  `json:"interference"`
	// GogglesDirect (read only, from the pilot): they plug their goggles
	// straight into the capture card (a true 16:9 picture).
	GogglesDirect bool `json:"gogglesDirect"`
	// HasLowBand (read only, from the pilot): their gear can tune low band
	// (L1–L8), so pickers can offer it.
	HasLowBand bool `json:"hasLowBand"`
	// LeftHeats (PATCH reply only): the heats still to fly that the pilot was
	// taken out of because the change took them out of those heats' class.
	LeftHeats []LeftHeat `json:"leftHeats,omitempty"`

	unknownPilot bool // Pilot is the "Unknown pilot" stand-in
}

// Body is RegistrationCreate / RegistrationPatch.
type Body struct {
	ExternalID          *int               `json:"externalId,omitempty"`
	PilotID             *core.ID           `json:"pilotId,omitempty"`
	ClassIDs            *[]core.ID         `json:"classIds,omitempty"`
	Status              *string            `json:"status,omitempty"`
	Present             *bool              `json:"present,omitempty"`
	ChannelID           *core.ID           `json:"channelId,omitempty"`
	PreferredChannelIDs *[]core.ID         `json:"preferredChannelIds,omitempty"`
	FixedChannel        *bool              `json:"fixedChannel,omitempty"`
	VideoSystem         *string            `json:"videoSystem,omitempty"`
	RaceNumber          *int               `json:"raceNumber,omitempty"`
	Seed                *int               `json:"seed,omitempty"`
	Notes               *string            `json:"notes,omitempty"`
	Paid                *bool              `json:"paid,omitempty"`
	SafetyCheck         *bool              `json:"safetyCheck,omitempty"`
	VTXCheck            *bool              `json:"vtxCheck,omitempty"`
	AgeGroup            *string            `json:"ageGroup,omitempty"`
	Level               *string            `json:"level,omitempty"`
	NewPilot            *pilots.CreateBody `json:"newPilot,omitempty"`
	Source              string             `json:"-"`
}
