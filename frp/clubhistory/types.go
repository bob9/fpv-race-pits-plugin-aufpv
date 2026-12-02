package clubhistory

import (
	"context"
	"errors"
	"time"
)

var ErrNoSuchClub = errors.New("no such club")

// Club is one club a site lets this laptop read.
type Club struct {
	Key     string `json:"key"` // the site's key for it (stable; used in the URLs)
	Name    string `json:"name"`
	Address string `json:"address,omitempty"` // the club's website (https://riverside.example)
	Live    bool   `json:"live,omitempty"`    // the club this laptop publishes to on that site
}

// PastEvent is one race day that is over.
type PastEvent struct {
	ID       string     `json:"id"` // the site's id for it
	Title    string     `json:"title"`
	Date     string     `json:"date"`              // YYYY-MM-DD (first day)
	EndDate  string     `json:"endDate,omitempty"` // YYYY-MM-DD (last day)
	StartsAt *time.Time `json:"startsAt,omitempty"`
	Classes  []string   `json:"classes"`
	Heats    int        `json:"heats"`  // heats raced (0 = unknown or none)
	Pilots   int        `json:"pilots"` // pilots with a result
	// Results: the site has results for it (else there is nothing to keep yet).
	Results bool   `json:"results"`
	URL     string `json:"url,omitempty"` // its page on the website
	// Saved: when its results were kept on this laptop (nil = not kept); SavedID opens them.
	Saved   *time.Time `json:"saved,omitempty"`
	SavedID string     `json:"savedId,omitempty"`
}

// Pilot is one pilot in a race day's results.
type Pilot struct {
	ID       string `json:"id"` // the site's id for the pilot (rows and entries refer to it)
	Callsign string `json:"callsign"`
	Name     string `json:"name,omitempty"`
	Country  string `json:"country,omitempty"`
	PhotoURL string `json:"photoUrl,omitempty"`
	// LocalPilotID is this laptop's pilot of that person, matched by the site's pilot id ("" = none).
	LocalPilotID string `json:"localPilotId,omitempty"`
}

// Standing is one class's (or bracket's) final places.
type Standing struct {
	Class string `json:"class"`
	// Group narrows it: a bracket or championship ("A Main", "2026 Series") — "" for the class as a whole.
	Group  string `json:"group,omitempty"`
	Status string `json:"status,omitempty"` // provisional | final, when the site says
	Rows   []Row  `json:"rows"`
}

// Row is one pilot's place.
type Row struct {
	PilotID    string   `json:"pilotId"`
	Position   int      `json:"position"` // 0 = no place (DNS, or not ranked)
	Laps       int      `json:"laps"`
	BestLapMs  int64    `json:"bestLapMs,omitempty"`
	Best3Ms    int64    `json:"best3Ms,omitempty"`
	TotalMs    int64    `json:"totalMs,omitempty"`
	Heats      int      `json:"heats,omitempty"`
	FastestLap bool     `json:"fastestLap,omitempty"`
	Points     *float64 `json:"points,omitempty"`
	DNF        bool     `json:"dnf,omitempty"`
	DNS        bool     `json:"dns,omitempty"`
	Qual       string   `json:"qual,omitempty"` // the qualifying value as the site shows it
}

// Round is one round with its heats (sites that keep heats: fpv-race-pits.com).
type Round struct {
	Name  string `json:"name"`
	Class string `json:"class,omitempty"`
	Heats []Heat `json:"heats"`
}

// Heat is one heat and how each pilot did.
type Heat struct {
	Number     int        `json:"number"`
	Bracket    string     `json:"bracket,omitempty"`
	Status     string     `json:"status,omitempty"`
	StartedAt  *time.Time `json:"startedAt,omitempty"`
	TargetLaps int        `json:"targetLaps,omitempty"`
	Entries    []Entry    `json:"entries"`
}

// Entry is one pilot in a heat.
type Entry struct {
	PilotID   string  `json:"pilotId"`
	Channel   string  `json:"channel,omitempty"`
	Position  int     `json:"position"`
	Points    int     `json:"points,omitempty"`
	Laps      int     `json:"laps"`
	TotalMs   int64   `json:"totalMs,omitempty"`
	BestLapMs int64   `json:"bestLapMs,omitempty"`
	LapTimes  []int64 `json:"lapTimes"`
}

// Results is a past race day's results as a site gives them (and as they are kept here).
type Results struct {
	ID        string     `json:"id"` // kept here under this id (the same race day always gets the same id)
	Site      string     `json:"site"`
	SiteName  string     `json:"siteName"`
	ClubKey   string     `json:"clubKey"`
	ClubName  string     `json:"clubName"`
	Address   string     `json:"address,omitempty"`
	Event     PastEvent  `json:"event"`
	Pilots    []Pilot    `json:"pilots"`
	Standings []Standing `json:"standings"`
	Rounds    []Round    `json:"rounds"`
	SavedAt   time.Time  `json:"savedAt"`
}

// Source is one website's past race days.
type Source interface {
	// ID and Name: "fpv-race-pits" / "fpv-race-pits.com", "aufpv" / "AUFPV".
	ID() string
	Name() string
	// Active: offered here now (AUFPV: its plugin is installed and on).
	Active(ctx context.Context) bool
	// Clubs this laptop can read there.
	Clubs(ctx context.Context) ([]Club, error)
	// Past lists a club's race days that are over, newest first, from offset; more = there are older ones.
	Past(ctx context.Context, clubKey string, offset int) (events []PastEvent, more bool, err error)
	// Results is one race day's results, its pilots matched to this laptop's (LocalPilotID) by the site's pilot id.
	Results(ctx context.Context, clubKey, eventID string) (Results, error)
}
