package brackets

import (
	"errors"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/raceformat"
)

// KindAce is the persisted engine kind of a format wrapped by AceFormat.
const KindAce raceformat.FormatKind = "ace"

// SyncInfo is one bracket as an external sync sees it. Placings and Races are
// filled for every locked bracket, whether or not the website runs its engine
// (one that doesn't can still be sent as an explicit bracket, as the club
// website's lanes, or get its results only).
//
// Its JSON (GET /brackets/{bracketId}/sync-info) names Cfg "config", in
// raceformat.Config's own field names.
type SyncInfo struct {
	ID       core.ID `json:"id"`
	EventID  core.ID `json:"eventId"`
	ClassID  core.ID `json:"classId"`
	Name     string  `json:"name"`
	FormatID string  `json:"formatId"`
	// Locked is false for a draft: nothing runs yet, so nothing is sent.
	Locked bool `json:"locked"`
	// FormatName is the format's name ("Double elimination"), FormatID's when it has none.
	FormatName string `json:"formatName"`
	// Kind and Cfg build the engine; Cfg.PilotNames are the seeded pilots' ids,
	// seed 1 first, which are also the pilot keys on the wire.
	Kind raceformat.FormatKind `json:"kind"`
	Cfg  raceformat.Config     `json:"config"`
	// Withdrawn is how many pilots withdrew (which reshapes the bracket here).
	Withdrawn int `json:"withdrawn"`
	// Placings are the finishing orders of the races run (bracket race key →
	// pilot ids, winner first).
	Placings map[string][]string `json:"placings"`
	// Races maps each bracket race key to the heat that runs it here.
	Races map[string]core.ID `json:"races"`
	// Modified is when the bracket last changed here (when its results did).
	Modified time.Time `json:"modified"`
}

// ImportKinds are the engines a bracket made elsewhere can be taken in with (ImportLocked; FormatFor shows them).
var ImportKinds = map[raceformat.FormatKind]bool{
	raceformat.KindElimination: true, raceformat.KindLadder: true, raceformat.KindMains: true,
	raceformat.KindQualifier: true, raceformat.KindMainsProgression: true,
}

// IsNotFound reports a bracket that no longer exists.
func IsNotFound(err error) bool {
	var p *httpx.Problem
	return frp.IsNotFound(err) || errors.As(err, &p) && p.Status == 404
}
