package streamdeck

import "encoding/json"

// Job is one imported key for the venue laptop to carry out.
type Job struct {
	Kind     string          `json:"kind"`
	UUID     string          `json:"uuid"`
	Title    string          `json:"title,omitempty"`
	Settings json.RawMessage `json:"settings,omitempty"`
	Steps    []Step          `json:"steps,omitempty"`
}

// AgentStatus is what fpv-race-pits reports about what it can run.
type AgentStatus struct {
	OS        string `json:"os"`
	OBS       bool   `json:"obs"`        // an OBS connection is configured
	AllowOpen bool   `json:"allow_open"` // -deck-allow-open
}

// Step is one step of a multi action (a delay is UUID "delay").
type Step struct {
	UUID     string          `json:"uuid"`
	Name     string          `json:"name,omitempty"`
	Settings json.RawMessage `json:"settings,omitempty"`
	DelayMs  int             `json:"delay_ms,omitempty"`
}
