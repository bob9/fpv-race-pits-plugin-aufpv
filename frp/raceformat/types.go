package raceformat

// FormatKind is the discriminator persisted on race_brackets.format.
type FormatKind string

const
// KindElimination is the legacy single/double elimination engine with a
// grand-final or chase-the-ace finals. Default for existing rows.
KindElimination FormatKind = "elimination"

const
// KindElimination is the legacy single/double elimination engine with a
// grand-final or chase-the-ace finals. Default for existing rows.

// KindLadder is the MultiGP-style seeded ladder (added in PR 2).
KindLadder FormatKind = "ladder"

const
// KindElimination is the legacy single/double elimination engine with a
// grand-final or chase-the-ace finals. Default for existing rows.

// KindLadder is the MultiGP-style seeded ladder (added in PR 2).

// KindMains is the points-based A/B/C mains format (added in PR 3).
KindMains FormatKind = "mains"

const
// KindElimination is the legacy single/double elimination engine with a
// grand-final or chase-the-ace finals. Default for existing rows.

// KindLadder is the MultiGP-style seeded ladder (added in PR 2).

// KindMains is the points-based A/B/C mains format (added in PR 3).

// KindQualifier is the "Double Elimination — Top 4 Advance" qualifier: a
// double-elim that ends in a 4-pilot final and outputs a ranked top-4 that
// qualify onward (no single champion). Backed by internal/platform/qualbracket.
KindQualifier FormatKind = "qualifier"

const
// KindElimination is the legacy single/double elimination engine with a
// grand-final or chase-the-ace finals. Default for existing rows.

// KindLadder is the MultiGP-style seeded ladder (added in PR 2).

// KindMains is the points-based A/B/C mains format (added in PR 3).

// KindQualifier is the "Double Elimination — Top 4 Advance" qualifier: a
// double-elim that ends in a 4-pilot final and outputs a ranked top-4 that
// qualify onward (no single champion). Backed by internal/platform/qualbracket.

// KindMainsProgression is a bump-up stack of qualifiers: one "Top 4 Advance"
// bracket per Main (A = championship … lowest letter); the top finishers of
// each main bump up into the next. Backed by internal/platform/mainsbracket.
KindMainsProgression FormatKind = "mainsprogression"

// MainsDivision is a named group of mains scored as one competition. The first
// main listed is the division's top main, whose winner is the division champion.
type MainsDivision struct {
	Name  string   `json:"name"`
	Mains []string `json:"mains"`
	// Skills optionally records the skill levels this division was filtered to at
	// creation (e.g. ["Pro"] or ["Intermediate","Novice"]). It's informational —
	// the setup form does the skill-based pilot distribution and submits the
	// resulting rosters; this is kept so the division can show its skill tag.
	// Empty = no skill filter was applied.
	Skills []string `json:"skills,omitempty"`
	// ClassID optionally links the division to a championship class whose
	// season-long pilot roster (championship_class_pilots) drove the pilot
	// distribution at creation. Like Skills it is informational here — the setup
	// form distributes and submits the resulting rosters — but the finalise flow
	// uses it to pre-select the matching championship + class for the division's
	// results. 0 = no class link.
	ClassID int `json:"classId,omitempty"`
}

// Config is the superset of setup parameters across every format. Each format
// reads only the fields it needs: elimination uses the EliminationType/Finals…
// fields, ladder reuses PilotsPerRace/PilotsToAdvance, mains uses the Mains…
// fields. Format-specific params are decoded from race_brackets.format_config.
type Config struct {
	PilotCount int
	PilotNames []string // qualifying order — seed 1 first

	// Elimination + ladder.
	EliminationType string
	PilotsPerRace   int
	PilotsToAdvance int
	FinalsFormat    string
	AceWinsRequired int

	// Mains (decoded from format_config).
	Mains       []string
	Rounds      int
	Direction   string
	PointsTable map[int]int
	DropWorst   int
	// MainsRosters is an optional explicit pilot→main assignment from the setup
	// form's drag-drop. When empty, pilots are chunked into mains by seed.
	MainsRosters map[string][]string
	// MainsDivisions optionally groups the mains into independent competitions.
	// Empty = single competition over all mains.
	MainsDivisions []MainsDivision

	// Qualifier: run the 4-pilot final as a chase-the-ace mini-series.
	QualifierCTA bool
	// QualifierPhotoSeed selects the 16-pilot round-1 seeding (true = photo's
	// exact layout, false/default = MultiGP snake). Ignored for other sizes.
	QualifierPhotoSeed bool

	// Mains progression (a stack of qualifiers). PilotsPerMain is each main's
	// running size; BumpUp is how many of each main's finishers move up into the
	// next. Reuses QualifierCTA/AceWinsRequired/QualifierPhotoSeed per main.
	PilotsPerMain int
	BumpUp        int
	// CTAMains selects which mains run their 4-pilot final as chase-the-ace (when
	// QualifierCTA is on). Empty = the A Main only; ["*"] = every main.
	CTAMains []string

	// Regulation bracket (KindRegulation): the sheet ("fai-single",
	// "fai-double", "multigp-double") and its round-one seeding ("snake", the
	// default, or "rulebook"). Reuses QualifierCTA/AceWinsRequired for a chase
	// the ace final.
	Plan    string `json:",omitempty"`
	Seeding string `json:",omitempty"`
}

// KindRegulation is a regulation bracket: FAI single or double elimination
// (16, 32 or 64 seats) or MultiGP's 16-pilot double elimination, run race for
// race as the published sheet has it. Backed by the qualbracket interpreter
// with the sheet as its spec.
const KindRegulation FormatKind = "regulation"
