package media

import "github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"

// PilotMatch is a candidate pilot for a file.
type PilotMatch struct {
	PilotID core.ID `json:"pilotId"`
	Name    string  `json:"name"`
	Score   float64 `json:"score"`
	Reason  string  `json:"reason"`
}
