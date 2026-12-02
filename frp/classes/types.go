package classes

import (
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// Class is the API RaceClass.
type Class struct {
	ID          core.ID        `json:"id"`
	Created     time.Time      `json:"created"`
	Modified    time.Time      `json:"modified"`
	ExternalID  int            `json:"externalId"`
	EventID     core.ID        `json:"eventId"`
	Name        string         `json:"name"`
	Description *string        `json:"description"`
	Order       int            `json:"order"`
	Color       *string        `json:"color"`
	Status      string         `json:"status"`
	StatusText  string         `json:"statusText"`
	Rules       map[string]any `json:"rules"`
	BracketIDs  []core.ID      `json:"bracketIds"`
	PilotCount  int            `json:"pilotCount"`
	MaxPilots   *int           `json:"maxPilots"`
	ThemeColor  *string        `json:"themeColor"`
}

// CreateBody is RaceClassCreate / RaceClassPatch.
type CreateBody struct {
	ExternalID  *int            `json:"externalId,omitempty"`
	Name        *string         `json:"name,omitempty"`
	Description *string         `json:"description,omitempty"`
	Order       *int            `json:"order,omitempty"`
	Color       *string         `json:"color,omitempty"`
	Rules       *map[string]any `json:"rules,omitempty"`
	MaxPilots   *int            `json:"maxPilots,omitempty"`
	ThemeColor  *string         `json:"themeColor,omitempty"`
}
