package pilots

import "github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"

// createBody is PilotCreate / PilotPatch (only writable fields).
type createBody struct {
	ExternalID               *int      `json:"externalId,omitempty"`
	Name                     *string   `json:"name,omitempty"`
	FirstName                *string   `json:"firstName,omitempty"`
	LastName                 *string   `json:"lastName,omitempty"`
	SillyName                *string   `json:"sillyName,omitempty"`
	DiscordID                *string   `json:"discordId,omitempty"`
	Aircraft                 *string   `json:"aircraft,omitempty"`
	CatchPhrase              *string   `json:"catchPhrase,omitempty"`
	BestResult               *string   `json:"bestResult,omitempty"`
	TimingSensitivityPercent *int      `json:"timingSensitivityPercent,omitempty"`
	PracticePilot            *bool     `json:"practicePilot,omitempty"`
	VideoFlipped             *bool     `json:"videoFlipped,omitempty"`
	VideoMirrored            *bool     `json:"videoMirrored,omitempty"`
	VelocidroneUID           *string   `json:"velocidroneUid,omitempty"`
	Pronunciation            *string   `json:"pronunciation,omitempty"`
	ELRSUID                  *string   `json:"elrsUid,omitempty"`
	ClubID                   *core.ID  `json:"clubId,omitempty"`
	Country                  *string   `json:"country,omitempty"`
	Email                    *string   `json:"email,omitempty"`
	PreferredChannelID       *core.ID  `json:"preferredChannelId,omitempty"`
	VideoSystem              *string   `json:"videoSystem,omitempty"`
	Aliases                  *[]string `json:"aliases,omitempty"`

	// Pilot configuration (fpv-race-pits extensions).
	DateOfBirth        *string            `json:"dateOfBirth,omitempty"`
	PublicProfile      *bool              `json:"publicProfile,omitempty"`
	HasLowBand         *bool              `json:"hasLowBand,omitempty"`
	GogglesDirect      *bool              `json:"gogglesDirect,omitempty"`
	AllowedChannelIDs  *[]core.ID         `json:"allowedChannelIds,omitempty"`
	AutoLaps           *bool              `json:"autoLaps,omitempty"`
	HandicapMs         *int64             `json:"handicapMs,omitempty"`
	AllowTeasing       *bool              `json:"allowTeasing,omitempty"`
	UseBioInCommentary *bool              `json:"useBioInCommentary,omitempty"`
	CommentaryNotes    *string            `json:"commentaryNotes,omitempty"`
	Goggles            *goggleBody        `json:"goggles,omitempty"`
	Links              *map[string]string `json:"links,omitempty"`
	// BindPhrase is write-only: the server derives elrsUid from it.
	BindPhrase *string `json:"bindPhrase,omitempty"`
}

// goggleBody is a (partial) GoggleSettings.
type goggleBody struct {
	OSD           *bool   `json:"osd,omitempty"`
	DVRNaming     *bool   `json:"dvrNaming,omitempty"`
	SwitchChannel *bool   `json:"switchChannel,omitempty"`
	LayoutID      *string `json:"layoutId,omitempty"`
}

// CreateBody is the exported PilotCreate shape (registrations' newPilot).
type CreateBody = createBody
