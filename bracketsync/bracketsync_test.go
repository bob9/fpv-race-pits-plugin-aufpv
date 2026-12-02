package bracketsync

import (
	"reflect"
	"testing"
)

func op(id, race, parent string, hlc int64, origin string, placings ...string) Op {
	return Op{ID: id, Epoch: 1, Race: race, Parent: parent, HLC: hlc, Origin: origin, Placings: placings}
}

func TestDecideFollowOnAndConcurrent(t *testing.T) {
	l := NewLog(1)
	a, _ := l.Add(op("a", "W1-1", "", 100, "laptop", "p1", "p2", "p3", "p4"))
	if a.Outcome != Applied {
		t.Fatalf("first op: %s", a.Outcome)
	}
	// The web saw a and corrects it: a follow-on wins even with an older clock.
	b, _ := l.Add(op("b", "W1-1", "a", 50, "web", "p2", "p1", "p3", "p4"))
	if b.Outcome != Applied {
		t.Fatalf("follow-on: %s", b.Outcome)
	}
	// The laptop, offline, also edited on top of a: concurrent with b.
	c, _ := l.Add(op("c", "W1-1", "a", 200, "laptop", "p3", "p1", "p2", "p4"))
	if c.Outcome != Won || c.ConflictWith != "b" {
		t.Fatalf("later concurrent op: %s %q", c.Outcome, c.ConflictWith)
	}
	// Another stale writer with an earlier clock loses and is kept as a conflict.
	d, _ := l.Add(op("d", "W1-1", "a", 150, "web", "p4", "p1", "p2", "p3"))
	if d.Outcome != Lost || d.ConflictWith != "c" {
		t.Fatalf("earlier concurrent op: %s %q", d.Outcome, d.ConflictWith)
	}
	if h, _ := l.Head("W1-1"); h.ID != "c" {
		t.Fatalf("head = %s, want c", h.ID)
	}
	if len(l.Conflicts) != 2 || l.Conflicts[0].ID != "b" || l.Conflicts[1].ID != "d" {
		t.Fatalf("conflicts = %+v", l.Conflicts)
	}
}

func TestDecideTieBreaksOnOrigin(t *testing.T) {
	l := NewLog(1)
	l.Add(op("a", "F", "", 100, "laptop:1", "x", "y"))
	got, _ := l.Add(op("b", "F", "", 100, "web", "y", "x"))
	if got.Outcome != Won { // "web" > "laptop:1"
		t.Fatalf("tie: %s", got.Outcome)
	}
}

func TestValidate(t *testing.T) {
	l := NewLog(2)
	if _, err := l.Add(op("a", "W1-1", "", 1, "x", "p1")); err != ErrStaleEpoch {
		t.Fatalf("old epoch: %v", err)
	}
	bad := op("a", "W1-1", "", 1, "x", "p1", "p1")
	bad.Epoch = 2
	if _, err := l.Add(bad); err != ErrBadOp {
		t.Fatalf("duplicate pilot: %v", err)
	}
}

// Every replica that replays the server's decided log ends with the same heads,
// whatever order the writers produced the ops in.
func TestReplicasConverge(t *testing.T) {
	server := NewLog(1)
	var decided []Op
	for _, o := range []Op{
		op("a", "W1-1", "", 10, "laptop", "p1", "p2"),
		op("b", "W1-2", "", 11, "web", "p3", "p4"),
		op("c", "W1-1", "", 12, "web", "p2", "p1"),    // didn't see a
		op("d", "W1-1", "a", 9, "laptop", "p1", "p2"), // saw a, not c
		op("e", "W1-2", "b", 13, "laptop"),            // clears W1-2
	} {
		got, err := server.Add(o)
		if err != nil {
			t.Fatal(err)
		}
		got.Seq = int64(len(decided) + 1)
		decided = append(decided, got)
	}
	laptop, web := NewLog(1), NewLog(1)
	for _, o := range decided {
		laptop.Replay(o)
		web.Replay(o)
	}
	if !reflect.DeepEqual(laptop.Placings(), server.Placings()) || !reflect.DeepEqual(web.Placings(), server.Placings()) {
		t.Fatalf("diverged: server %v laptop %v web %v", server.Placings(), laptop.Placings(), web.Placings())
	}
	want := map[string][]string{"W1-1": {"p2", "p1"}} // c won on clock; W1-2 cleared
	if !reflect.DeepEqual(server.Placings(), want) {
		t.Fatalf("placings = %v, want %v", server.Placings(), want)
	}
}

func TestCompareLineups(t *testing.T) {
	a := []Lineup{{"W1-1", []string{"a", "b"}}, {"W1-2", []string{"c", "d"}}}
	if d := CompareLineups(a, []Lineup{{"W1-2", []string{"d", "c"}}, {"W1-1", []string{"b", "a"}}}); d != "" {
		t.Fatalf("order within a race should not matter: %s", d)
	}
	if d := CompareLineups(a, []Lineup{{"W1-1", []string{"a", "b"}}}); d == "" {
		t.Fatal("missing race not reported")
	}
	if d := CompareLineups(a, []Lineup{{"W1-1", []string{"a", "c"}}, {"W1-2", []string{"b", "d"}}}); d == "" {
		t.Fatal("different pilots not reported")
	}
}
