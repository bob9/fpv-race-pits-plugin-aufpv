package aufpv

// Send to a site: an event run offline, never linked, goes to a club on AUFPV
// afterwards. Pick a club this laptop may publish for, then one of its events (matched by date and name, suggested
// first) or Create it there (POST /dronedash/v2/events, by app_event_id: sending again updates, never duplicates).
// The event is then that club's: it is linked (its snapshot carries ClubEventID) and everything goes up — heats,
// laps, results, brackets — and from then on it syncs like any linked event.
//
//	GET  /events/{eventId}/send-to-site/aufpv?club=   the club's events, the likely match first
//	POST /events/{eventId}/send-to-site/aufpv         {club, siteEventId?}  attach (or create) and send everything

import (
	"context"
	"net/http"
	"sort"
	"strconv"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
)

// SiteEventMatch is one of the club's events, as a candidate for an app event.
type SiteEventMatch struct {
	ID         int    `json:"id"`
	Title      string `json:"title"`
	Status     string `json:"status,omitempty"`
	Date       string `json:"date,omitempty"`
	EndDate    string `json:"endDate,omitempty"`
	URL        string `json:"url,omitempty"`
	AppEventID string `json:"appEventId,omitempty"`
	// Suggested: the likely one (it is this event already, or the same date and a similar name).
	Suggested bool `json:"suggested"`
	// Same: this app event was already sent there.
	Same bool `json:"same"`
}

// SendMatches is GET /events/{eventId}/send-to-site/aufpv.
type SendMatches struct {
	Club     string           `json:"club"`
	ClubName string           `json:"clubName"`
	Events   []SiteEventMatch `json:"events"`
}

// SendResult is POST /events/{eventId}/send-to-site/aufpv.
type SendResult struct {
	Club        string `json:"club"`
	ClubName    string `json:"clubName"`
	SiteEventID int    `json:"siteEventId"`
	Title       string `json:"title"`
	URL         string `json:"url,omitempty"`
	Created     bool   `json:"created"`
	// Registration is whether pilots can register there now ("open" / "closed"; "" when AUFPV didn't say);
	// RegistrationNote says, in plain words, why it isn't open when that was asked.
	Registration     string `json:"registration,omitempty"`
	RegistrationNote string `json:"registrationNote,omitempty"`
}

// SendOptions are what Create it there may also set on the club's website.
type SendOptions struct {
	// OpenRegistration lets pilots register on the club's website (only for an event today or later: a past event
	// stays closed).
	OpenRegistration bool
	// MaxPilots is the event's pilot limit there (nil: AUFPV's default, 50).
	MaxPilots *int
}

func dayOf(ev core.Event) string {
	if !ev.Start.IsZero() {
		return ev.Start.Format("2006-01-02")
	}
	return ev.Created.Format("2006-01-02")
}

func similarName(a, b string) bool {
	norm := func(s string) string { return strings.Join(strings.Fields(strings.ToLower(s)), " ") }
	a, b = norm(a), norm(b)
	return a != "" && b != "" && (a == b || strings.Contains(a, b) || strings.Contains(b, a))
}

// SendMatches lists a club's events for sending an app event there, the likely match first.
func (s *Service) SendMatches(ctx context.Context, ev core.ID, club string) (SendMatches, error) {
	e, err := s.d.Store.GetEvent(ctx, ev)
	if err != nil {
		return SendMatches{}, err
	}
	cred, err := s.clubCredential(ctx, club)
	if err != nil {
		return SendMatches{}, err
	}
	list, err := s.clientFor(cred).SiteEvents(ctx)
	if err != nil {
		return SendMatches{}, err
	}
	out := SendMatches{Club: clubIDOf(cred.BaseURL), ClubName: cred.ClubName, Events: []SiteEventMatch{}}
	day := dayOf(e)
	for _, se := range list {
		m := SiteEventMatch{ID: se.ID, Title: se.Title, Status: se.Status, Date: se.Date, EndDate: se.EndDate, URL: se.URL, AppEventID: se.AppEventID,
			Same: se.AppEventID == ev.String()}
		m.Suggested = m.Same || (se.Date == day && (similarName(se.Title, e.Name) || se.AppEventID == ""))
		out.Events = append(out.Events, m)
	}
	sort.SliceStable(out.Events, func(i, j int) bool {
		a, b := out.Events[i], out.Events[j]
		if a.Same != b.Same {
			return a.Same
		}
		if a.Suggested != b.Suggested {
			return a.Suggested
		}
		return a.Date > b.Date
	})
	return out, nil
}

// SendToClub attaches an app event to a club's event on AUFPV (siteEventID 0: create it there, by app id) and sends
// everything. Sending again updates the same event there.
func (s *Service) SendToClub(ctx context.Context, ev core.ID, club string, siteEventID int, opt ...SendOptions) (SendResult, error) {
	var o SendOptions
	if len(opt) > 0 {
		o = opt[0]
	}
	e, err := s.d.Store.GetEvent(ctx, ev)
	if err != nil {
		return SendResult{}, err
	}
	cred, err := s.clubCredential(ctx, club)
	if err != nil {
		return SendResult{}, err
	}
	c := s.clientFor(cred)
	out := SendResult{Club: clubIDOf(cred.BaseURL), ClubName: cred.ClubName, SiteEventID: siteEventID, Title: e.Name}
	if siteEventID == 0 {
		// Already sent there? Use that one (by app id); else create it.
		if list, err := c.SiteEvents(ctx); err == nil {
			for _, se := range list {
				if se.AppEventID == ev.String() {
					out.SiteEventID, out.URL = se.ID, se.URL
				}
			}
		}
		in := eventIn(ev, e)
		open := o.OpenRegistration && !s.pastEvent(e)
		if open {
			in.Registration = "open"
		}
		in.MaxPilots = o.MaxPilots
		created, err := c.CreateEvent(ctx, in) // 201 new, 200 the same one updated
		if err != nil {
			return SendResult{}, err
		}
		out.SiteEventID, out.URL, out.Created, out.Registration = created.ID, created.URL, created.Created, created.Registration
		if open && created.Registration != "open" {
			out.RegistrationNote = i18n.T(s.clubLang(ctx), "Pilots can’t register on AUFPV yet: open registration on the event’s page there.")
			if created.RegistrationNote != "" {
				out.RegistrationNote = i18n.T(s.clubLang(ctx), "Pilots can’t register on AUFPV yet: you can’t open registration for this club’s events. Ask a club admin, or open it on the event’s page there.")
			}
		}
	}
	if out.SiteEventID <= 0 {
		return SendResult{}, httpx.Conflict("no-site-event", "AUFPV didn't say which event it is. Try again.")
	}
	if _, err := s.SetClubEvent(ctx, ev, strconv.Itoa(out.SiteEventID), e.Name, out.Club); err != nil {
		return SendResult{}, err
	}
	if err := s.ChooseResults(ctx, ev.String(), true); err != nil {
		return SendResult{}, err
	}
	// Everything goes up now (and syncs both ways from here).
	if _, err := s.Enqueue(ctx, KindSnapshot, ev, core.NilID, nil); err != nil {
		return SendResult{}, err
	}
	s.poke()
	return out, nil
}

func mountSendToSite(r *httpx.Router, h *handlers) {
	r.Handle("GET /events/{eventId}/send-to-site/aufpv", h.g(func(w http.ResponseWriter, req *http.Request) error {
		ev, err := h.eventFromPath(req)
		if err != nil {
			return err
		}
		out, err := h.s.SendMatches(req.Context(), ev, req.URL.Query().Get("club"))
		if err != nil {
			return clubEventsError(err)
		}
		httpx.OK(w, out)
		return nil
	}))
	r.Handle("POST /events/{eventId}/send-to-site/aufpv", h.g(func(w http.ResponseWriter, req *http.Request) error {
		ev, err := h.eventFromPath(req)
		if err != nil {
			return err
		}
		var b struct {
			Club             string `json:"club"`
			SiteEventID      int    `json:"siteEventId"`
			OpenRegistration bool   `json:"openRegistration"`
			MaxPilots        *int   `json:"maxPilots"`
		}
		if err := httpx.Decode(req, &b); err != nil {
			return err
		}
		if b.MaxPilots != nil && (*b.MaxPilots < 1 || *b.MaxPilots > 1000) {
			var is httpx.Issues
			is.Add("/maxPilots", "must be between 1 and 1000")
			return is.Err()
		}
		out, err := h.s.SendToClub(req.Context(), ev, b.Club, b.SiteEventID, SendOptions{OpenRegistration: b.OpenRegistration, MaxPilots: b.MaxPilots})
		if err != nil {
			if signInRequired(err) {
				return httpx.Conflict("sign-in-required", "Sign in with AUFPV to create an event there (a club key can only send to an event that is already there).")
			}
			if msg, ok := refusal(err); ok {
				return httpx.Forbidden(msg)
			}
			return clubEventsError(err)
		}
		httpx.OK(w, out)
		return nil
	}))
}
