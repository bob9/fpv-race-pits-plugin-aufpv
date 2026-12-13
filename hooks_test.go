package main

import (
	"testing"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/imports"
)

// An app before 2.0.0-beta.309 refuses the MultiGP pilot IDs: the import is sent again without them.
func TestStripMultiGPIDs(t *testing.T) {
	in := imports.Staged{Source: "x", Pilots: []imports.StagedPilot{{Callsign: "Ace", MultiGPPilotID: "31337"}, {Callsign: "Blaze"}}}
	orig := in.Pilots
	if !stripMultiGPIDs(&in) || in.Pilots[0].MultiGPPilotID != "" || in.Pilots[0].Callsign != "Ace" || len(in.Pilots) != 2 {
		t.Fatalf("stripped = %+v", in.Pilots)
	}
	if orig[0].MultiGPPilotID != "31337" {
		t.Fatal("the caller's pilots were changed")
	}
	if stripMultiGPIDs(&in) {
		t.Fatal("nothing left to strip, but it said there was")
	}
}
