package aufpv

import (
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
)

// Meeting setup: a club sets a meeting up once on AUFPV (classes, entrants,
// the round plan, optionally pre-seeded heats) and fpv-race-pits pulls it in. The
// wire contract (AUFPV's meeting setup):
//
//	GET   {base}/dronedash/v2/meeting-setups                     → {meetings:[SetupMeeting]}
//	GET   {base}/dronedash/v2/meeting-setups/{id}?wait=25        If-None-Match "v<n>" → 200 SetupDoc + ETag "v<n>" | 304
//	PATCH {base}/dronedash/v2/meeting-setups/{id}                If-Match "v<n>", {changes:[SetupChange], device}
//	                                                             → 200 SetupDoc | 412 {error:"conflict", message, current:SetupDoc}
//
// Both sides change the setup with the same key-addressed operations, so a
// change made in the field and one made on the website only collide when
// they touch the same entrant, class or round.

// Setup round stages and format kinds.
const (
	StagePractice   = "practice"
	StageTimeTrial  = "time_trial"
	StageQualifying = "qualifying"
	StageFinal      = "final"

	FormatPractice  = "practice"
	FormatTimeTrial = "time_trial"
	FormatRace      = "race"
	FormatFinal     = "final"

	EntrantEntered   = "entered"
	EntrantScratched = "scratched"
)

// SetupMeeting is one entry of the meeting-setups list.
type SetupMeeting struct {
	EventID  int    `json:"event_id"`
	Name     string `json:"name"`
	Date     string `json:"date,omitempty"`
	Version  int    `json:"version"`
	Entrants int    `json:"entrants"`
	Rounds   int    `json:"rounds"`
	// Current marks the meeting the club has open now (preselected).
	Current bool `json:"current,omitempty"`
	// Optional (newer AUFPV): the club, venue, last day and state.
	Club    string `json:"club,omitempty"`
	Venue   string `json:"venue,omitempty"`
	EndDate string `json:"end_date,omitempty"`
	Status  string `json:"status,omitempty"` // draft | open | closed | finished
}

// SetupClass is a racing class at the meeting.
type SetupClass struct {
	Key  string `json:"key"`
	Name string `json:"name"`
}

// SetupEntrant is a pilot entered in the meeting.
type SetupEntrant struct {
	Key            string `json:"key"`
	PilotID        int    `json:"pilot_id,omitempty"` // AUFPV member id (0 = a guest or a late entry)
	RegistrationID int    `json:"registration_id,omitempty"`
	Callsign       string `json:"callsign"`
	Class          string `json:"class,omitempty"`   // class key
	Video          string `json:"video,omitempty"`   // Analog | HDZero | DJI | Walksnail …
	Channel        string `json:"channel,omitempty"` // preferred channel label, e.g. R1
	Status         string `json:"status"`            // entered | scratched
	Source         string `json:"source,omitempty"`  // registration | web | field
}

// SetupFormat is how a round is run.
type SetupFormat struct {
	Kind string `json:"kind"` // practice | time_trial | race | final
	// WindowMs is the flying window (time trial / practice), Laps the lap
	// count (time trial in laps mode, race).
	WindowMs int64 `json:"window_ms,omitempty"`
	Laps     int   `json:"laps,omitempty"`
	// Attempts is the repeat count of a time trial: one round per attempt.
	Attempts int `json:"attempts,omitempty"`
	// CountBest is the best-of rule: how many attempts count (0 = all).
	CountBest       int    `json:"count_best,omitempty"`
	Metric          string `json:"metric,omitempty"` // best-lap | best-consecutive | most-laps-in-time | fastest-race-time
	ConsecutiveLaps int    `json:"consecutive_laps,omitempty"`
	PilotsPerHeat   int    `json:"pilots_per_heat,omitempty"`
	// FixedPattern keeps the same heats every attempt.
	FixedPattern bool   `json:"fixed_pattern,omitempty"`
	Seeding      string `json:"seeding,omitempty"` // race: qualifying-rank | random | registration | minimise-repeats
	Bracket      string `json:"bracket,omitempty"` // final: double-elimination | single-elimination | chase-the-ace | mains
	Size         int    `json:"size,omitempty"`    // final: pilots in the bracket
}

// SetupSeat is a pilot's seat in a pre-seeded heat.
type SetupSeat struct {
	Entrant string `json:"entrant"`
	Channel string `json:"channel,omitempty"`
}

// SetupHeat is a pre-seeded heat.
type SetupHeat struct {
	ID    int         `json:"id,omitempty"`
	Seats []SetupSeat `json:"seats"`
}

// SetupRound is one block of the round plan (a time trial with N attempts
// is one block that becomes N rounds).
type SetupRound struct {
	Key    string      `json:"key"`
	ID     int         `json:"id,omitempty"`
	Stage  string      `json:"stage"`
	Class  string      `json:"class,omitempty"`
	Name   string      `json:"name"`
	Format SetupFormat `json:"format"`
	Heats  []SetupHeat `json:"heats,omitempty"`
}

// SetupChangeLog is an attributed change.
type SetupChangeLog struct {
	Version int       `json:"version"`
	At      time.Time `json:"at"`
	Source  string    `json:"source"` // web | field | registrations
	Actor   string    `json:"actor,omitempty"`
	Summary string    `json:"summary"`
}

// SetupDoc is a meeting's whole setup.
type SetupDoc struct {
	EventID   int              `json:"event_id"`
	Name      string           `json:"name"`
	Date      string           `json:"date,omitempty"`
	Version   int              `json:"version"`
	UpdatedAt time.Time        `json:"updated_at"`
	UpdatedBy string           `json:"updated_by,omitempty"`
	Classes   []SetupClass     `json:"classes"`
	Entrants  []SetupEntrant   `json:"entrants"`
	Rounds    []SetupRound     `json:"rounds"`
	NextID    int              `json:"next_id,omitempty"`
	Changes   []SetupChangeLog `json:"changes,omitempty"`
}

// SetupChange is one key-addressed change.
type SetupChange struct {
	Op      string        `json:"op"`
	Key     string        `json:"key,omitempty"`
	After   *string       `json:"after,omitempty"` // add_round: key of the round before it ("" = first)
	Class   *SetupClass   `json:"class,omitempty"`
	Entrant *SetupEntrant `json:"entrant,omitempty"`
	Round   *SetupRound   `json:"round,omitempty"`
	Heats   []SetupHeat   `json:"heats,omitempty"`
}

// Change ops.
const (
	OpAddClass       = "add_class"
	OpUpdateClass    = "update_class"
	OpAddEntrant     = "add_entrant"
	OpUpdateEntrant  = "update_entrant"
	OpScratchEntrant = "scratch_entrant"
	OpRestoreEntrant = "restore_entrant"
	OpAddRound       = "add_round"
	OpUpdateRound    = "update_round"
	OpRemoveRound    = "remove_round"
	OpSetHeats       = "set_heats"
)

// SetupPatch is the PATCH body.
type SetupPatch struct {
	Changes []SetupChange `json:"changes"`
	Device  string        `json:"device,omitempty"`
}

// SetupConflict is the 412 body.
type SetupConflict struct {
	Error   string   `json:"error"`
	Message string   `json:"message"`
	Current SetupDoc `json:"current"`
}

// ETag is the setup version as an entity tag.
func (d SetupDoc) ETag() string { return fmt.Sprintf(`"v%d"`, d.Version) }

// Clone deep-copies a doc (JSON round trip keeps it simple and exact).
func (d SetupDoc) Clone() SetupDoc {
	b, _ := json.Marshal(d)
	var out SetupDoc
	_ = json.Unmarshal(b, &out)
	if out.Classes == nil {
		out.Classes = []SetupClass{}
	}
	if out.Entrants == nil {
		out.Entrants = []SetupEntrant{}
	}
	if out.Rounds == nil {
		out.Rounds = []SetupRound{}
	}
	return out
}

func (d *SetupDoc) class(key string) int {
	for i, c := range d.Classes {
		if c.Key == key {
			return i
		}
	}
	return -1
}

func (d *SetupDoc) entrant(key string) int {
	for i, e := range d.Entrants {
		if e.Key == key {
			return i
		}
	}
	return -1
}

func (d *SetupDoc) round(key string) int {
	for i, r := range d.Rounds {
		if r.Key == key {
			return i
		}
	}
	return -1
}

// Entrant returns the entrant with key.
func (d SetupDoc) Entrant(key string) (SetupEntrant, bool) {
	if i := d.entrant(key); i >= 0 {
		return d.Entrants[i], true
	}
	return SetupEntrant{}, false
}

// Round returns the round with key.
func (d SetupDoc) Round(key string) (SetupRound, bool) {
	if i := d.round(key); i >= 0 {
		return d.Rounds[i], true
	}
	return SetupRound{}, false
}

// ClassName returns a class's name ("" when unknown).
func (d SetupDoc) ClassName(key string) string {
	if i := d.class(key); i >= 0 {
		return d.Classes[i].Name
	}
	return ""
}

// ErrSetupChange is a change that can't be applied.
var ErrSetupChange = errors.New("invalid setup change")

func changeErr(format string, a ...any) error {
	return fmt.Errorf("%w: %s", ErrSetupChange, fmt.Sprintf(format, a...))
}

// ApplySetupChanges applies changes in order and returns the new doc (the
// version is not touched). It mirrors the platform's own apply so fpv-race-pits can
// keep its copy in step without a round trip.
func ApplySetupChanges(d SetupDoc, changes []SetupChange) (SetupDoc, error) {
	out := d.Clone()
	for i, c := range changes {
		if err := applyOne(&out, c); err != nil {
			return d, fmt.Errorf("change %d (%s): %w", i+1, c.Op, err)
		}
	}
	return out, nil
}

func (d *SetupDoc) nextID() int {
	if d.NextID <= 0 {
		d.NextID = 1
		for _, r := range d.Rounds {
			if r.ID >= d.NextID {
				d.NextID = r.ID + 1
			}
			for _, h := range r.Heats {
				if h.ID >= d.NextID {
					d.NextID = h.ID + 1
				}
			}
		}
	}
	id := d.NextID
	d.NextID++
	return id
}

func applyOne(d *SetupDoc, c SetupChange) error {
	switch c.Op {
	case OpAddClass, OpUpdateClass:
		if c.Class == nil || strings.TrimSpace(c.Class.Key) == "" || strings.TrimSpace(c.Class.Name) == "" {
			return changeErr("a class needs a key and a name")
		}
		cl := SetupClass{Key: strings.TrimSpace(c.Class.Key), Name: strings.TrimSpace(c.Class.Name)}
		if i := d.class(cl.Key); i >= 0 {
			d.Classes[i] = cl
			return nil
		}
		if c.Op == OpUpdateClass {
			return changeErr("no class %q", cl.Key)
		}
		d.Classes = append(d.Classes, cl)
	case OpAddEntrant, OpUpdateEntrant:
		if c.Entrant == nil {
			return changeErr("missing entrant")
		}
		e := *c.Entrant
		if e.Key == "" {
			e.Key = c.Key
		}
		e.Callsign = strings.TrimSpace(e.Callsign)
		if e.Key == "" || e.Callsign == "" {
			return changeErr("an entrant needs a key and a callsign")
		}
		if e.Class != "" && d.class(e.Class) < 0 {
			return changeErr("entrant %s: no class %q", e.Callsign, e.Class)
		}
		i := d.entrant(e.Key)
		if i < 0 {
			if c.Op == OpUpdateEntrant {
				return changeErr("no entrant %q", e.Key)
			}
			if e.Status == "" {
				e.Status = EntrantEntered
			}
			d.Entrants = append(d.Entrants, e)
			return nil
		}
		// An update never changes the entry status (scratch/restore do).
		e.Status = d.Entrants[i].Status
		if e.Source == "" {
			e.Source = d.Entrants[i].Source
		}
		if e.RegistrationID == 0 {
			e.RegistrationID = d.Entrants[i].RegistrationID
		}
		d.Entrants[i] = e
	case OpScratchEntrant, OpRestoreEntrant:
		i := d.entrant(c.Key)
		if i < 0 {
			return changeErr("no entrant %q", c.Key)
		}
		d.Entrants[i].Status = EntrantEntered
		if c.Op == OpScratchEntrant {
			d.Entrants[i].Status = EntrantScratched
		}
	case OpAddRound, OpUpdateRound:
		if c.Round == nil {
			return changeErr("missing round")
		}
		r := *c.Round
		if r.Key == "" {
			r.Key = c.Key
		}
		if err := validRound(d, r); err != nil {
			return err
		}
		i := d.round(r.Key)
		if i >= 0 {
			// update_round keeps the round's id and heats (set_heats changes those).
			r.ID, r.Heats = d.Rounds[i].ID, d.Rounds[i].Heats
			d.Rounds[i] = r
			return nil
		}
		if c.Op == OpUpdateRound {
			return changeErr("no round %q", r.Key)
		}
		if r.ID == 0 {
			r.ID = d.nextID()
		}
		for j := range r.Heats {
			if r.Heats[j].ID == 0 {
				r.Heats[j].ID = d.nextID()
			}
		}
		pos := len(d.Rounds)
		if c.After != nil {
			if *c.After == "" {
				pos = 0
			} else if j := d.round(*c.After); j >= 0 {
				pos = j + 1
			}
		}
		d.Rounds = append(d.Rounds, SetupRound{})
		copy(d.Rounds[pos+1:], d.Rounds[pos:])
		d.Rounds[pos] = r
	case OpRemoveRound:
		i := d.round(c.Key)
		if i < 0 {
			return nil // already gone
		}
		d.Rounds = append(d.Rounds[:i], d.Rounds[i+1:]...)
	case OpSetHeats:
		i := d.round(c.Key)
		if i < 0 {
			return changeErr("no round %q", c.Key)
		}
		heats := append([]SetupHeat{}, c.Heats...)
		if err := validHeats(d, d.Rounds[i].Format, heats); err != nil {
			return err
		}
		for j := range heats {
			if heats[j].ID == 0 {
				heats[j].ID = d.nextID()
			}
		}
		d.Rounds[i].Heats = heats
	default:
		return changeErr("unknown change %q", c.Op)
	}
	return nil
}

var (
	setupStages  = map[string]bool{StagePractice: true, StageTimeTrial: true, StageQualifying: true, StageFinal: true}
	setupKinds   = map[string]bool{FormatPractice: true, FormatTimeTrial: true, FormatRace: true, FormatFinal: true}
	setupMetrics = map[string]bool{"": true, "best-lap": true, "best-consecutive": true, "most-laps-in-time": true, "fastest-race-time": true}
)

func validRound(d *SetupDoc, r SetupRound) error {
	if strings.TrimSpace(r.Key) == "" || strings.TrimSpace(r.Name) == "" {
		return changeErr("a round needs a key and a name")
	}
	if !setupStages[r.Stage] {
		return changeErr("round %s: unknown stage %q", r.Name, r.Stage)
	}
	if !setupKinds[r.Format.Kind] {
		return changeErr("round %s: unknown format %q", r.Name, r.Format.Kind)
	}
	if r.Class != "" && d.class(r.Class) < 0 {
		return changeErr("round %s: no class %q", r.Name, r.Class)
	}
	f := r.Format
	switch {
	case f.PilotsPerHeat < 0 || f.PilotsPerHeat > 16:
		return changeErr("round %s: pilots per heat must be 1–16", r.Name)
	case f.Attempts < 0 || f.Attempts > 20:
		return changeErr("round %s: attempts must be 1–20", r.Name)
	case f.WindowMs < 0 || f.WindowMs > 60*60*1000:
		return changeErr("round %s: the window must be under an hour", r.Name)
	case f.Laps < 0 || f.Laps > 200:
		return changeErr("round %s: laps must be 0–200", r.Name)
	case f.CountBest < 0 || (f.Attempts > 0 && f.CountBest > f.Attempts):
		return changeErr("round %s: best-of can't be more than the attempts", r.Name)
	case !setupMetrics[f.Metric]:
		return changeErr("round %s: unknown best-of rule %q", r.Name, f.Metric)
	}
	return validHeats(d, f, r.Heats)
}

func validHeats(d *SetupDoc, f SetupFormat, heats []SetupHeat) error {
	for i, h := range heats {
		seen := map[string]bool{}
		chans := map[string]bool{}
		for _, s := range h.Seats {
			if d.entrant(s.Entrant) < 0 {
				return changeErr("heat %d: no entrant %q", i+1, s.Entrant)
			}
			if seen[s.Entrant] {
				return changeErr("heat %d: a pilot is in it twice", i+1)
			}
			ch := strings.ToUpper(strings.TrimSpace(s.Channel))
			if ch != "" && chans[ch] {
				return changeErr("heat %d: two pilots on %s", i+1, ch)
			}
			seen[s.Entrant], chans[ch] = true, true
		}
		if len(h.Seats) > 16 {
			return changeErr("heat %d has more than 16 pilots", i+1)
		}
	}
	return nil
}

// DiffSetup returns the changes that turn a into b, in an order that applies
// cleanly (classes, entrants, then rounds). Entrants are never removed, only
// scratched; round order changes are not carried.
func DiffSetup(a, b SetupDoc) []SetupChange {
	var out []SetupChange
	for _, c := range b.Classes {
		i := a.class(c.Key)
		cl := c
		switch {
		case i < 0:
			out = append(out, SetupChange{Op: OpAddClass, Key: c.Key, Class: &cl})
		case a.Classes[i].Name != c.Name:
			out = append(out, SetupChange{Op: OpUpdateClass, Key: c.Key, Class: &cl})
		}
	}
	for _, e := range b.Entrants {
		i := a.entrant(e.Key)
		en := e
		if i < 0 {
			out = append(out, SetupChange{Op: OpAddEntrant, Key: e.Key, Entrant: &en})
			continue
		}
		old := a.Entrants[i]
		if entrantFields(old) != entrantFields(e) {
			out = append(out, SetupChange{Op: OpUpdateEntrant, Key: e.Key, Entrant: &en})
		}
		if old.Status != e.Status {
			op := OpRestoreEntrant
			if e.Status == EntrantScratched {
				op = OpScratchEntrant
			}
			out = append(out, SetupChange{Op: op, Key: e.Key})
		}
	}
	prev := ""
	for _, r := range b.Rounds {
		i := a.round(r.Key)
		rd := r
		if i < 0 {
			after := prev
			out = append(out, SetupChange{Op: OpAddRound, Key: r.Key, After: &after, Round: &rd})
		} else {
			old := a.Rounds[i]
			if roundFields(old) != roundFields(r) {
				out = append(out, SetupChange{Op: OpUpdateRound, Key: r.Key, Round: &rd})
			}
			if heatsSig(old.Heats) != heatsSig(r.Heats) {
				out = append(out, SetupChange{Op: OpSetHeats, Key: r.Key, Heats: append([]SetupHeat{}, r.Heats...)})
			}
		}
		prev = r.Key
	}
	for _, r := range a.Rounds {
		if b.round(r.Key) < 0 {
			out = append(out, SetupChange{Op: OpRemoveRound, Key: r.Key})
		}
	}
	return out
}

func entrantFields(e SetupEntrant) string {
	return strings.Join([]string{e.Callsign, e.Class, e.Video, strings.ToUpper(e.Channel), fmt.Sprint(e.PilotID)}, "\x00")
}

func roundFields(r SetupRound) string {
	b, _ := json.Marshal(struct {
		Stage, Class, Name string
		Format             SetupFormat
	}{r.Stage, r.Class, r.Name, r.Format})
	return string(b)
}

func heatsSig(hs []SetupHeat) string {
	var parts []string
	for _, h := range hs {
		var seats []string
		for _, s := range h.Seats {
			seats = append(seats, s.Entrant+"@"+strings.ToUpper(s.Channel))
		}
		parts = append(parts, strings.Join(seats, ","))
	}
	return strings.Join(parts, "|")
}

// ChangeKeys is the set of things a list of changes touches ("entrant:u31",
// "round:p4", "class:open") — two lists only conflict when these overlap.
func ChangeKeys(cs []SetupChange) map[string]bool {
	out := map[string]bool{}
	for _, c := range cs {
		switch c.Op {
		case OpAddClass, OpUpdateClass:
			out["class:"+c.Key] = true
		case OpAddEntrant, OpUpdateEntrant, OpScratchEntrant, OpRestoreEntrant:
			out["entrant:"+c.Key] = true
		default:
			out["round:"+c.Key] = true
		}
	}
	return out
}

// Overlap lists keys present in both sets, sorted.
func Overlap(a, b map[string]bool) []string {
	var out []string
	for k := range a {
		if b[k] {
			out = append(out, k)
		}
	}
	sort.Strings(out)
	return out
}

// DescribeChange says what a change does, in plain words.
func DescribeChange(c SetupChange, d SetupDoc) string { return DescribeChangeIn(i18n.Source, c, d) }

// DescribeChangeIn is DescribeChange in lang. Class, pilot and round names are the meeting's own.
func DescribeChangeIn(lang string, c SetupChange, d SetupDoc) string {
	name := func(key string) string {
		if e, ok := d.Entrant(key); ok {
			return e.Callsign
		}
		return key
	}
	rname := func(key string) string {
		if r, ok := d.Round(key); ok {
			return r.Name
		}
		return i18n.T(lang, "a round")
	}
	switch c.Op {
	case OpAddClass:
		return i18n.T(lang, "New class {class}", "class", c.Class.Name)
	case OpUpdateClass:
		return i18n.T(lang, "Class renamed to {class}", "class", c.Class.Name)
	case OpAddEntrant:
		cl := d.ClassName(c.Entrant.Class)
		scratched := c.Entrant.Status == EntrantScratched
		switch {
		case cl != "" && scratched:
			return i18n.T(lang, "New entry: {pilot} ({class}) — scratched", "pilot", c.Entrant.Callsign, "class", cl)
		case cl != "":
			return i18n.T(lang, "New entry: {pilot} ({class})", "pilot", c.Entrant.Callsign, "class", cl)
		case scratched:
			return i18n.T(lang, "New entry: {pilot} — scratched", "pilot", c.Entrant.Callsign)
		}
		return i18n.T(lang, "New entry: {pilot}", "pilot", c.Entrant.Callsign)
	case OpUpdateEntrant:
		return i18n.T(lang, "{pilot}’s entry changed", "pilot", c.Entrant.Callsign)
	case OpScratchEntrant:
		return i18n.T(lang, "{pilot} scratched", "pilot", name(c.Key))
	case OpRestoreEntrant:
		return i18n.T(lang, "{pilot} back in", "pilot", name(c.Key))
	case OpAddRound:
		return i18n.T(lang, "New round: {round} · {format}", "round", c.Round.Name, "format", FormatSummaryIn(lang, c.Round.Format))
	case OpUpdateRound:
		return i18n.T(lang, "{round} changed: {format}", "round", c.Round.Name, "format", FormatSummaryIn(lang, c.Round.Format))
	case OpRemoveRound:
		return i18n.T(lang, "{round} removed", "round", rname(c.Key))
	case OpSetHeats:
		return i18n.T(lang, "{round}: heats set ({count, plural, one {# heat} other {# heats}})", "round", rname(c.Key), "count", len(c.Heats))
	}
	return c.Op
}

// FormatSummary is a short description of a round format.
func FormatSummary(f SetupFormat) string { return FormatSummaryIn(i18n.Source, f) }

// FormatSummaryIn is FormatSummary in lang.
func FormatSummaryIn(lang string, f SetupFormat) string {
	laps := func(n int) string { return i18n.T(lang, "{count, plural, one {# lap} other {# laps}}", "count", n) }
	var parts []string
	switch f.Kind {
	case FormatTimeTrial:
		n := f.Attempts
		if n < 1 {
			n = 1
		}
		parts = append(parts, i18n.T(lang, "Time trial ×{n}", "n", n))
		if f.Laps > 0 {
			parts = append(parts, laps(f.Laps))
		} else if f.WindowMs > 0 {
			parts = append(parts, i18n.T(lang, "{time} window", "time", clockText(f.WindowMs)))
		}
		switch f.Metric {
		case "best-lap":
			parts = append(parts, i18n.T(lang, "best lap"))
		case "best-consecutive", "":
			c := f.ConsecutiveLaps
			if c < 1 {
				c = 3
			}
			parts = append(parts, i18n.T(lang, "best {n} consecutive", "n", c))
		case "most-laps-in-time":
			parts = append(parts, i18n.T(lang, "most laps"))
		case "fastest-race-time":
			parts = append(parts, i18n.T(lang, "fastest time"))
		}
		if f.CountBest > 0 && f.CountBest < n {
			parts = append(parts, i18n.T(lang, "best {count} of {total} count", "count", f.CountBest, "total", n))
		}
		if f.FixedPattern {
			parts = append(parts, i18n.T(lang, "same heats each round"))
		}
	case FormatRace:
		parts = append(parts, i18n.T(lang, "Race"))
		if f.Laps > 0 {
			parts = append(parts, laps(f.Laps))
		}
	case FormatFinal:
		parts = append(parts, i18n.T(lang, "Finals"))
		if f.Bracket != "" {
			parts = append(parts, strings.ReplaceAll(f.Bracket, "-", " "))
		}
		if f.Size > 0 {
			parts = append(parts, i18n.T(lang, "{count, plural, one {# pilot} other {# pilots}}", "count", f.Size))
		}
	default:
		parts = append(parts, i18n.T(lang, "Practice"))
		if f.WindowMs > 0 {
			parts = append(parts, clockText(f.WindowMs))
		}
	}
	if f.PilotsPerHeat > 0 {
		parts = append(parts, i18n.T(lang, "{n} per heat", "n", f.PilotsPerHeat))
	}
	return strings.Join(parts, " · ")
}

func clockText(ms int64) string {
	s := ms / 1000
	return fmt.Sprintf("%d:%02d", s/60, s%60)
}
