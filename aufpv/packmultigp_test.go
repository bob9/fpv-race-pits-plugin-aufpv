package aufpv_test

import (
	"archive/zip"
	"bytes"
	"testing"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// AUFPV's pilots.csv carries each pilot's MultiGP pilot ID (from their AUFPV profile): it goes to the app with the
// pilot, so the app can register them in the club's MultiGP race. A pack without the column still reads.
func TestPilotPackBringsMultiGPPilotIDs(t *testing.T) {
	r := newRig(t)
	pack := func(csv string) []byte {
		var buf bytes.Buffer
		zw := zip.NewWriter(&buf)
		w, _ := zw.Create("pilots-paste-list.txt")
		_, _ = w.Write([]byte("Ace\nBlaze\nJunk\n"))
		w, _ = zw.Create("pilots.csv")
		_, _ = w.Write([]byte(csv))
		_ = zw.Close()
		return buf.Bytes()
	}
	in, err := r.s.ParsePilotPack(r.ctx, core.NewID(), pack("Callsign,First Name,Last Name,MultiGP Pilot ID\nAce,Ann,Ace,31337\nBlaze,,,\nJunk,,,not-an-id\n"), "aufpv-pilot-pack", "pack.zip")
	if err != nil {
		t.Fatal(err)
	}
	got := map[string]string{}
	for _, p := range in.Pilots {
		got[p.Callsign] = p.MultiGPPilotID
	}
	if len(in.Pilots) != 3 || got["Ace"] != "31337" || got["Blaze"] != "" || got["Junk"] != "" {
		t.Fatalf("pilots = %+v", in.Pilots)
	}
	in, err = r.s.ParsePilotPack(r.ctx, core.NewID(), pack("Callsign,First Name,Last Name\nAce,Ann,Ace\n"), "aufpv-pilot-pack", "old.zip")
	if err != nil || len(in.Pilots) != 3 || in.Pilots[0].MultiGPPilotID != "" || in.Pilots[0].FirstName != "Ann" {
		t.Fatalf("old pack = %+v %v", in.Pilots, err)
	}
}
