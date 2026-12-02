package aufpv

// Past race days on AUFPV for the club history (internal/clubhistory): each connected AUFPV club lists its events that
// are over (GET /dronedash/v2/events?include=past: the 50 most recent) and gives one's results
// (GET /dronedash/v2/events/{id}/results: the public results page's rows). An AUFPV without the results endpoint says
// so in plain words.

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/clubhistory"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
)

// HistoryPage is how many past events are shown at a time.
const HistoryPage = 20

// EventResultsOut is GET /dronedash/v2/events/{id}/results.
type EventResultsOut struct {
	Event struct {
		ID         int    `json:"id"`
		Title      string `json:"title"`
		Date       string `json:"date"`
		EndDate    string `json:"end_date"`
		URL        string `json:"url"`
		ResultsURL string `json:"results_url"`
	} `json:"event"`
	Results []EventResultRow `json:"results"`
}

// EventResultRow is one pilot's result.
type EventResultRow struct {
	Class        string   `json:"class"`
	Bracket      string   `json:"bracket"`
	Championship string   `json:"championship"`
	PilotID      *int     `json:"pilot_id"`
	PilotName    string   `json:"pilot_name"`
	Callsign     string   `json:"callsign"`
	Position     int      `json:"position"`
	Laps         int      `json:"laps"`
	BestLapMs    *int64   `json:"best_lap_ms"`
	TotalTimeMs  *int64   `json:"total_time_ms"`
	DNF          bool     `json:"dnf"`
	DNS          bool     `json:"dns"`
	QualPosition *int     `json:"qual_position"`
	Points       *float64 `json:"points"`
	AvatarURL    string   `json:"avatar_url"`
}

// EventResults is one event's results.
func (c *Client) EventResults(ctx context.Context, id string) (EventResultsOut, error) {
	var out EventResultsOut
	err := c.getJSON(ctx, "/dronedash/v2/events/"+url.PathEscape(id)+"/results", &out)
	return out, err
}

// HistorySource is AUFPV's past race days.
type HistorySource struct{ S *Service }

var _ clubhistory.Source = HistorySource{}

// ID implements clubhistory.Source.
func (HistorySource) ID() string { return SignInSiteID }

// Name implements clubhistory.Source.
func (HistorySource) Name() string { return "AUFPV" }

// Active implements clubhistory.Source: only with the AUFPV plugin installed and on.
func (h HistorySource) Active(context.Context) bool { return h.S.Active() }

// Clubs implements clubhistory.Source.
func (h HistorySource) Clubs(ctx context.Context) ([]clubhistory.Club, error) {
	cl, err := h.S.Clubs(ctx)
	if err != nil {
		return nil, err
	}
	out := []clubhistory.Club{}
	for _, c := range cl.Clubs {
		out = append(out, clubhistory.Club{Key: c.ID, Name: c.ClubName, Address: strings.TrimRight(c.SiteURL, "/"), Live: c.Live})
	}
	return out, nil
}

func (h HistorySource) client(ctx context.Context, key string) (*Client, error) {
	cl, err := h.S.Clubs(ctx)
	if err != nil {
		return nil, err
	}
	for _, c := range cl.Clubs {
		if c.ID == key {
			return h.S.clubClient(ctx, key)
		}
	}
	return nil, clubhistory.ErrNoSuchClub
}

// pastDay is an event's last day, for "is it over".
func pastDay(e SiteEvent) string {
	if e.EndDate != "" {
		return e.EndDate
	}
	return e.Date
}

// Past implements clubhistory.Source: the club's events that ended before today, newest first.
func (h HistorySource) Past(ctx context.Context, clubKey string, offset int) ([]clubhistory.PastEvent, bool, error) {
	c, err := h.client(ctx, clubKey)
	if err != nil {
		return nil, false, err
	}
	all, err := c.SiteEvents(ctx)
	if err != nil {
		return nil, false, err
	}
	today := time.Now().In(brisbaneTZ()).Format("2006-01-02")
	var past []SiteEvent
	for _, e := range all {
		if d := pastDay(e); d != "" && d < today && e.Status != "cancelled" {
			past = append(past, e)
		}
	}
	sort.SliceStable(past, func(i, j int) bool { return past[i].Date > past[j].Date })
	if offset >= len(past) {
		return []clubhistory.PastEvent{}, false, nil
	}
	end := offset + HistoryPage
	if end > len(past) {
		end = len(past)
	}
	out := make([]clubhistory.PastEvent, 0, end-offset)
	for _, e := range past[offset:end] {
		out = append(out, clubhistory.PastEvent{ID: strconv.Itoa(e.ID), Title: e.Title, Date: e.Date, EndDate: e.EndDate, Classes: []string{},
			Pilots: e.Results, Results: e.Results > 0, URL: e.URL})
	}
	return out, end < len(past), nil
}

// Results implements clubhistory.Source.
func (h HistorySource) Results(ctx context.Context, clubKey, eventID string) (clubhistory.Results, error) {
	c, err := h.client(ctx, clubKey)
	if err != nil {
		return clubhistory.Results{}, err
	}
	in, err := c.EventResults(ctx, eventID)
	if err != nil {
		var he *HTTPError
		if errors.As(err, &he) && (he.Status == http.StatusNotFound || he.Status == http.StatusMethodNotAllowed) {
			return clubhistory.Results{}, httpx.Conflict("history-not-offered", "AUFPV doesn't share that event's results with the app yet.")
		}
		return clubhistory.Results{}, err
	}
	var club clubhistory.Club
	if list, err := h.Clubs(ctx); err == nil {
		for _, x := range list {
			if x.Key == clubKey {
				club = x
			}
		}
	}
	out := clubhistory.Results{ClubName: club.Name, Address: club.Address, Pilots: []clubhistory.Pilot{}, Standings: []clubhistory.Standing{}, Rounds: []clubhistory.Round{},
		Event: clubhistory.PastEvent{ID: strconv.Itoa(in.Event.ID), Title: in.Event.Title, Date: in.Event.Date, EndDate: in.Event.EndDate, Classes: []string{},
			Results: len(in.Results) > 0, URL: firstNonEmpty(in.Event.ResultsURL, in.Event.URL)}}
	pilots := map[string]bool{}
	classes := map[string]bool{}
	var cur *clubhistory.Standing
	for _, r := range in.Results {
		pid := pilotKey(r)
		if !pilots[pid] {
			pilots[pid] = true
			p := clubhistory.Pilot{ID: pid, Callsign: firstNonEmpty(r.Callsign, r.PilotName), Name: r.PilotName, PhotoURL: r.AvatarURL}
			if r.PilotID != nil {
				if id, ok := h.S.AppPilotFor(ctx, strconv.Itoa(*r.PilotID)); ok {
					p.LocalPilotID = id.String()
				}
			}
			out.Pilots = append(out.Pilots, p)
		}
		group := strings.TrimSpace(strings.Join(nonEmpty(r.Championship, r.Bracket), " · "))
		if cur == nil || cur.Class != r.Class || cur.Group != group {
			out.Standings = append(out.Standings, clubhistory.Standing{Class: r.Class, Group: group, Rows: []clubhistory.Row{}})
			cur = &out.Standings[len(out.Standings)-1]
		}
		if !classes[r.Class] && r.Class != "" {
			classes[r.Class] = true
			out.Event.Classes = append(out.Event.Classes, r.Class)
		}
		row := clubhistory.Row{PilotID: pid, Position: r.Position, Laps: r.Laps, Points: r.Points, DNF: r.DNF, DNS: r.DNS}
		if r.BestLapMs != nil {
			row.BestLapMs = *r.BestLapMs
		}
		if r.TotalTimeMs != nil {
			row.TotalMs = *r.TotalTimeMs
		}
		if r.QualPosition != nil && *r.QualPosition > 0 {
			row.Qual = "Qualified " + ordinal(*r.QualPosition)
		}
		cur.Rows = append(cur.Rows, row)
	}
	out.Event.Pilots = len(out.Pilots)
	return out, nil
}

// pilotKey is a result's pilot: their AUFPV id, or their name for a guest without an account.
func pilotKey(r EventResultRow) string {
	if r.PilotID != nil && *r.PilotID > 0 {
		return "u" + strconv.Itoa(*r.PilotID)
	}
	return "guest:" + strings.ToLower(strings.TrimSpace(firstNonEmpty(r.PilotName, r.Callsign)))
}

func nonEmpty(v ...string) []string {
	var out []string
	for _, s := range v {
		if strings.TrimSpace(s) != "" {
			out = append(out, strings.TrimSpace(s))
		}
	}
	return out
}

func ordinal(n int) string {
	suffix := "th"
	switch {
	case n%100 >= 11 && n%100 <= 13:
	case n%10 == 1:
		suffix = "st"
	case n%10 == 2:
		suffix = "nd"
	case n%10 == 3:
		suffix = "rd"
	}
	return strconv.Itoa(n) + suffix
}

var (
	brisbaneOnce sync.Once
	brisbaneLoc  *time.Location
)

// brisbaneTZ is AUFPV's own time zone (its event dates are Brisbane days).
func brisbaneTZ() *time.Location {
	brisbaneOnce.Do(func() {
		if l, err := time.LoadLocation("Australia/Brisbane"); err == nil {
			brisbaneLoc = l
		} else {
			brisbaneLoc = time.FixedZone("AEST", 10*3600)
		}
	})
	return brisbaneLoc
}
