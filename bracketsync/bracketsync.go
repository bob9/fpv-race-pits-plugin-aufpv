// Package bracketsync keeps one race bracket in step between AUFPV and the race
// laptops (dd-pits, fpv-race-pits) that run it, with results entered on either
// side. It holds only the rules; storage and HTTP live in the handlers.
//
// The model is a replicated log of per-race registers:
//
//   - The bracket's STRUCTURE (format, settings, seed order) is versioned by an
//     epoch. Reseeding or resetting a bracket bumps the epoch; operations
//     written against an older epoch are refused, and the writer rebases.
//
//   - Each bracket race (by its engine id, e.g. "W1-1") is a register holding
//     that race's placings, or nothing (not run). Every change is an Op with a
//     unique id (so a resend is harmless), a hybrid logical clock, the writer's
//     origin and the id of the op the writer last saw for that race (its
//     causal parent).
//
//   - The server orders ops (seq) and decides each one with Decide: an op
//     whose parent is the race's current head is a plain follow-on and wins; an
//     op whose parent is older was written without seeing the head, so the two
//     are concurrent: the later clock wins (origin breaks a tie) and the other
//     is kept as a visible conflict. Every replica that replays the log in seq
//     order with these rules ends with the same heads.
//
//   - The bracket state is a pure function of the structure and the heads:
//     replaying each head onto its race once that race's line-up is known,
//     repeating until nothing more applies. A head that no longer fits its race
//     (an earlier race changed under it) is reported as stale instead of being
//     forced in. fpv-race-pits does the replaying with its own engine
//     (POST /brackets/preview), so the bracket here is always drawn by the same
//     engine as the app's.
//
// AUFPV's server decides ops with the same rules; keep them identical.
package bracketsync

import (
	"errors"
	"fmt"
	"sort"
	"strings"
)

// Outcome is what the server decided for one op.
type Outcome string

const (
	// Applied: the op followed the race's head and is the new head.
	Applied Outcome = "applied"
	// Won: the op was concurrent with the head and won on clock; it is the new
	// head and ConflictWith names the op it displaced.
	Won Outcome = "won"
	// Lost: the op was concurrent with the head and lost on clock; the head is
	// unchanged and ConflictWith names it.
	Lost Outcome = "lost"
	// Duplicate: the op id was already recorded (a resend); nothing changed.
	Duplicate Outcome = "duplicate"
)

// Wins reports whether the outcome made the op its race's head.
func (o Outcome) Wins() bool { return o == Applied || o == Won }

// Op is one change to one race's register.
type Op struct {
	ID    string `json:"id"`
	Epoch int    `json:"epoch"`
	Race  string `json:"race"`
	// Placings are pilot keys in finishing order; empty clears the race (it
	// goes back to not run).
	Placings []string `json:"placings"`
	// HLC is a hybrid logical clock: wall milliseconds × 4096 + a counter, so
	// it orders by wall time and still increases within a millisecond.
	HLC    int64  `json:"hlc"`
	Origin string `json:"origin"`
	// Parent is the id of the op the writer last saw as this race's head (""
	// for a race the writer saw with no ops).
	Parent string `json:"parent,omitempty"`

	// Set by the server.
	Seq          int64   `json:"seq,omitempty"`
	Outcome      Outcome `json:"outcome,omitempty"`
	ConflictWith string  `json:"conflictWith,omitempty"`
}

// Clear reports whether the op un-runs its race.
func (o Op) Clear() bool { return len(o.Placings) == 0 }

// Errors Validate returns.
var (
	ErrStaleEpoch = errors.New("bracketsync: op is for an older bracket structure")
	ErrBadOp      = errors.New("bracketsync: malformed op")
)

// Validate checks an incoming op against the bracket's current epoch.
func Validate(op Op, epoch int) error {
	if op.ID == "" || len(op.ID) > 64 || op.Race == "" || len(op.Race) > 64 || op.HLC <= 0 || op.Origin == "" || len(op.Origin) > 96 {
		return ErrBadOp
	}
	seen := map[string]bool{}
	for _, p := range op.Placings {
		if p == "" || seen[p] {
			return ErrBadOp
		}
		seen[p] = true
	}
	if op.Epoch != epoch {
		return ErrStaleEpoch
	}
	return nil
}

// later reports whether a is later than b on (clock, origin).
func later(a, b Op) bool {
	if a.HLC != b.HLC {
		return a.HLC > b.HLC
	}
	return a.Origin > b.Origin
}

// Decide settles op against its race's current head (nil when the race has no
// ops in this epoch). It returns the outcome and the conflicting op id.
func Decide(head *Op, op Op) (Outcome, string) {
	if head == nil {
		// Nothing to follow or conflict with. (A parent that names an op from an
		// earlier epoch, or one this server never saw, is treated the same.)
		return Applied, ""
	}
	if op.Parent == head.ID {
		return Applied, ""
	}
	if later(op, *head) {
		return Won, head.ID
	}
	return Lost, head.ID
}

// Log replays decided ops (in seq order) into per-race heads.
type Log struct {
	Epoch int
	Heads map[string]Op
	// Conflicts are the ops that lost, newest last, for the conflict notice.
	Conflicts []Op
}

// NewLog starts an empty log for an epoch.
func NewLog(epoch int) *Log { return &Log{Epoch: epoch, Heads: map[string]Op{}} }

// Add decides op against the log (server side) and records it. It returns the
// op with Outcome/ConflictWith filled in. Ops for another epoch are refused.
func (l *Log) Add(op Op) (Op, error) {
	if err := Validate(op, l.Epoch); err != nil {
		return op, err
	}
	var head *Op
	if h, ok := l.Heads[op.Race]; ok {
		head = &h
	}
	op.Outcome, op.ConflictWith = Decide(head, op)
	l.record(op)
	return op, nil
}

// Replay records an op the server already decided (client side, from the
// feed). Ops from other epochs are ignored.
func (l *Log) Replay(op Op) {
	if op.Epoch != l.Epoch {
		return
	}
	l.record(op)
}

func (l *Log) record(op Op) {
	switch {
	case op.Outcome.Wins():
		if op.Outcome == Won {
			if prev, ok := l.Heads[op.Race]; ok {
				prev.Outcome, prev.ConflictWith = Lost, op.ID
				l.Conflicts = append(l.Conflicts, prev)
			}
		}
		l.Heads[op.Race] = op
	case op.Outcome == Lost:
		l.Conflicts = append(l.Conflicts, op)
	}
}

// Head returns a race's head, if any.
func (l *Log) Head(race string) (Op, bool) {
	h, ok := l.Heads[race]
	return h, ok
}

// Placings returns the winning placings per race (cleared races omitted).
func (l *Log) Placings() map[string][]string {
	out := map[string][]string{}
	for race, h := range l.Heads {
		if !h.Clear() {
			out[race] = append([]string(nil), h.Placings...)
		}
	}
	return out
}

// Lineup is one race of a drawn bracket: its id and the pilots known to be in
// it (blank seats omitted). Used to check two engines draw the same bracket.
type Lineup struct {
	Race   string   `json:"race"`
	Pilots []string `json:"pilots"`
}

// CompareLineups explains the first difference between two drawings of the
// same bracket, or returns "" when they agree. Pilot order within a race is
// ignored (seats are a channel matter); missing races on either side count.
func CompareLineups(want, got []Lineup) string {
	index := func(ls []Lineup) map[string][]string {
		m := make(map[string][]string, len(ls))
		for _, l := range ls {
			ps := append([]string(nil), l.Pilots...)
			sort.Strings(ps)
			m[l.Race] = ps
		}
		return m
	}
	w, g := index(want), index(got)
	keys := make([]string, 0, len(w))
	for k := range w {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		gp, ok := g[k]
		if !ok {
			return fmt.Sprintf("race %s is missing on AUFPV", k)
		}
		if strings.Join(gp, "\x00") != strings.Join(w[k], "\x00") {
			return fmt.Sprintf("race %s has different pilots (%s here, %s on AUFPV)", k, strings.Join(w[k], ", "), strings.Join(gp, ", "))
		}
	}
	for k := range g {
		if _, ok := w[k]; !ok {
			return fmt.Sprintf("AUFPV has an extra race %s", k)
		}
	}
	return ""
}
