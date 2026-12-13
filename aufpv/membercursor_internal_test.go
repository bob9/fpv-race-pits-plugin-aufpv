package aufpv

import "testing"

// A members pull made before members brought MultiGP pilot IDs starts the next one from the beginning, once: members
// whose AUFPV profile hasn't changed would otherwise never bring theirs.
func TestOlderMembersPullStartsOver(t *testing.T) {
	old := memberCursor{Since: "2026-12-12T09:00:00Z"} // left by 1.1.1 / beta.308
	if got := old.pullSince(); got != "" {
		t.Fatalf("an older pull's cursor: since %q, want a full pull", got)
	}
	cur := memberCursor{Since: "2026-12-13T09:00:00Z", Feed: memberFeedVersion}
	if got := cur.pullSince(); got != cur.Since {
		t.Fatalf("a current cursor: since %q, want %q", got, cur.Since)
	}
	if (memberCursor{}).pullSince() != "" {
		t.Fatal("no cursor: want a full pull")
	}
}
