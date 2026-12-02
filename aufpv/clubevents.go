package aufpv

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Club events: the events a club runs on its own website (riverside.example, any
// club on the platform), with the pilots registered for them. Different from
// meetings (the results the laptop pushes): a club event is what pilots sign
// up for; a meeting appears once the laptop sends results.
//
//	GET {base}/dronedash/v2/events                          → {club, events:[…]}  (the key's own club; upcoming)
//	GET {base}/dronedash/v2/events/{id}/registrations       → {registrations:[…]}
//	GET {base}/dronedash/v2/events/{id}/pilot-pack          → zip (the club's trackside pack)

// ClubEvent is one event on the linked club's website.
type ClubEvent struct {
	ID         string     `json:"id"`
	Name       string     `json:"name"`
	Start      *time.Time `json:"start,omitempty"`
	End        *time.Time `json:"end,omitempty"`
	TimeZone   string     `json:"timeZone,omitempty"`
	Location   string     `json:"location,omitempty"`
	Address    string     `json:"address,omitempty"`
	Registered int        `json:"registered"`
	Capacity   *int       `json:"capacity,omitempty"`
	Status     string     `json:"status,omitempty"`
	URL        string     `json:"url,omitempty"`
	// LinkedEventID is the local event already set up from it (none = not yet).
	LinkedEventID *string `json:"linkedEventId,omitempty"`
	// AppEventID is set when a timing app made or attached it (Send to a site): the same event may be on another site.
	AppEventID string `json:"appEventId,omitempty"`
}

// ClubEvents is the list for the linked club.
type ClubEvents struct {
	Club   string      `json:"club"`
	Site   string      `json:"site"`
	Events []ClubEvent `json:"events"`
}

// ClubRegistration is one pilot registered for a club event.
type ClubRegistration struct {
	ID      string `json:"id,omitempty"`
	PilotID string `json:"pilotId,omitempty"`
	// AppPilotID is this app's pilot of that AUFPV person (matched by AUFPV pilot id, never by name; "" = none yet).
	AppPilotID string `json:"appPilotId,omitempty"`
	Name       string `json:"name"`
	Class      string `json:"class,omitempty"`
	Channel    string `json:"channel,omitempty"`
	PhotoURL   string `json:"photoUrl,omitempty"`
	Status     string `json:"status,omitempty"`
	CheckedIn  bool   `json:"checkedIn,omitempty"`
	// Profile is the pilot's public profile on the website (bio, quad, club, highlights…), nil when private.
	Profile map[string]any `json:"profile,omitempty"`
}

// ErrClubEventsUnsupported: the club's website predates the club events routes.
var ErrClubEventsUnsupported = errors.New("this club website can't list its events for the app yet")

// wireClubEvent accepts the platform's field names (and a few likely spellings).
type wireClubEvent struct {
	ID         json.RawMessage `json:"id"`
	Name       string          `json:"name"`
	Title      string          `json:"title"`
	Start      string          `json:"start"`
	StartsAt   string          `json:"starts_at"`
	End        string          `json:"end"`
	EndsAt     string          `json:"ends_at"`
	TimeZone   string          `json:"timezone"`
	TimeZone2  string          `json:"time_zone"`
	Location   json.RawMessage `json:"location"`
	Venue      string          `json:"venue"`
	Address    string          `json:"address"`
	Registered *int            `json:"registered"`
	RegCount   *int            `json:"registered_count"`
	RegCount2  *int            `json:"registrations"`
	Capacity   *int            `json:"capacity"`
	MaxPilots  *int            `json:"max_pilots"`
	Status     string          `json:"status"`
	URL        string          `json:"url"`
	PublicURL  string          `json:"public_url"`
	AppEventID string          `json:"app_event_id"`
}

func firstNonEmpty(v ...string) string {
	for _, s := range v {
		if s = strings.TrimSpace(s); s != "" {
			return s
		}
	}
	return ""
}

func firstInt(v ...*int) *int {
	for _, p := range v {
		if p != nil {
			return p
		}
	}
	return nil
}

func parseWhen(s string) *time.Time {
	s = strings.TrimSpace(s)
	if s == "" {
		return nil
	}
	for _, f := range []string{time.RFC3339Nano, time.RFC3339, "2006-01-02T15:04:05", "2006-01-02 15:04:05", "2006-01-02"} {
		if t, err := time.Parse(f, s); err == nil {
			return &t
		}
	}
	return nil
}

func rawID(b json.RawMessage) string {
	s := strings.TrimSpace(string(b))
	if uq, err := strconv.Unquote(s); err == nil {
		return uq
	}
	if s == "null" {
		return ""
	}
	return s
}

func (w wireClubEvent) event() ClubEvent {
	// location is {name, address} (or a plain string on other sites).
	var loc struct {
		Name    string `json:"name"`
		Address string `json:"address"`
	}
	if len(w.Location) > 0 && string(w.Location) != "null" {
		if err := json.Unmarshal(w.Location, &loc); err != nil {
			var plain string
			if json.Unmarshal(w.Location, &plain) == nil {
				loc.Name = plain
			}
		}
	}
	reg := firstInt(w.Registered, w.RegCount, w.RegCount2)
	n := 0
	if reg != nil {
		n = *reg
	}
	return ClubEvent{ID: rawID(w.ID), Name: firstNonEmpty(w.Name, w.Title), Start: parseWhen(firstNonEmpty(w.Start, w.StartsAt)),
		End: parseWhen(firstNonEmpty(w.End, w.EndsAt)), TimeZone: firstNonEmpty(w.TimeZone, w.TimeZone2),
		Location: firstNonEmpty(loc.Name, w.Venue), Address: firstNonEmpty(loc.Address, w.Address), Registered: n, Capacity: firstInt(w.Capacity, w.MaxPilots),
		Status: w.Status, URL: firstNonEmpty(w.URL, w.PublicURL), AppEventID: strings.TrimSpace(w.AppEventID)}
}

// ClubEvents lists the linked club's upcoming events.
func (c *Client) ClubEvents(ctx context.Context) (ClubEvents, error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/events", nil)
	if err != nil {
		return ClubEvents{}, err
	}
	req.Header.Set("Accept", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return ClubEvents{}, err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound {
		return ClubEvents{}, ErrClubEventsUnsupported
	}
	if resp.StatusCode != http.StatusOK {
		return ClubEvents{}, replyError(resp)
	}
	if ct := resp.Header.Get("Content-Type"); ct != "" && !strings.Contains(ct, "json") {
		return ClubEvents{}, ErrClubEventsUnsupported
	}
	var w struct {
		Club struct {
			Name string `json:"name"`
		} `json:"club"`
		Events []wireClubEvent `json:"events"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&w); err != nil {
		return ClubEvents{}, fmt.Errorf("decode club events: %w", err)
	}
	out := ClubEvents{Club: w.Club.Name, Site: c.Base, Events: make([]ClubEvent, 0, len(w.Events))}
	for _, e := range w.Events {
		if ev := e.event(); ev.ID != "" {
			out.Events = append(out.Events, ev)
		}
	}
	return out, nil
}

// ClubEventRegistrations lists the pilots registered for one club event.
func (c *Client) ClubEventRegistrations(ctx context.Context, id string) ([]ClubRegistration, error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/events/"+url.PathEscape(id)+"/registrations", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, replyError(resp)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return nil, err
	}
	return decodeRegistrations(body)
}

// decodeRegistrations reads the website's registrations (a few likely field spellings).
func decodeRegistrations(body []byte) ([]ClubRegistration, error) {
	var w struct {
		Registrations []map[string]any `json:"registrations"`
		Pilots        []map[string]any `json:"pilots"`
	}
	if err := json.Unmarshal(body, &w); err != nil {
		return nil, fmt.Errorf("decode registrations: %w", err)
	}
	if len(w.Registrations) == 0 {
		w.Registrations = w.Pilots
	}
	str := func(m map[string]any, keys ...string) string {
		for _, k := range keys {
			switch v := m[k].(type) {
			case string:
				if strings.TrimSpace(v) != "" {
					return strings.TrimSpace(v)
				}
			case float64:
				return strconv.FormatFloat(v, 'f', -1, 64)
			}
		}
		return ""
	}
	out := make([]ClubRegistration, 0, len(w.Registrations))
	for _, m := range w.Registrations {
		prof, _ := m["profile"].(map[string]any)
		// The pilot's notes for commentators (pronunciation, "don't roast me") come even for a private profile.
		if card, ok := m["commentary"].(map[string]any); ok {
			if prof == nil {
				prof = map[string]any{}
			} else {
				cp := make(map[string]any, len(prof)+4)
				for k, v := range prof {
					cp[k] = v
				}
				prof = cp
			}
			for _, k := range []string{"pronunciation", "note", "no_roast", "accent"} {
				if v, ok := card[k]; ok {
					prof["card_"+k] = v
				}
			}
		}
		in, _ := m["checked_in"].(bool)
		if !in {
			in, _ = m["checkedIn"].(bool)
		}
		if wd, _ := m["withdrawn"].(bool); wd {
			continue
		}
		r := ClubRegistration{ID: str(m, "registration_id", "id"), PilotID: str(m, "pilot_id", "pilotId"),
			Name:  str(m, "callsign", "display_name", "name", "pilot_name"),
			Class: str(m, "class", "class_name", "category", "skill_level"), Channel: str(m, "vtx_channel", "channel", "preferred_channel", "frequency"),
			PhotoURL: str(m, "photo_url", "photoUrl", "avatar_url"), Status: str(m, "status"), CheckedIn: in}
		r.Profile = prof
		if r.Name != "" {
			out = append(out, r)
		}
	}
	return out, nil
}

// ListClubEvents is the linked club's upcoming events, each marked with the
// local event already set up from it.
func (s *Service) ListClubEvents(ctx context.Context) (ClubEvents, error) {
	st, err := s.load(ctx)
	if err != nil {
		return ClubEvents{}, err
	}
	c := s.client(st)
	if c == nil {
		return ClubEvents{}, ErrNotLinked
	}
	out, err := c.ClubEvents(ctx)
	if err != nil {
		return ClubEvents{}, err
	}
	if out.Club == "" {
		out.Club = st.Credential.ClubName
	}
	live := st.liveClubID()
	markLinked(out.Events, live, s.clubEventLinks(ctx, live))
	return out, nil
}

// ListClubEventRegistrations is one club event's registered pilots (club "" = the live club).
func (s *Service) ListClubEventRegistrations(ctx context.Context, id, club string) ([]ClubRegistration, error) {
	c, err := s.clubClient(ctx, club)
	if err != nil {
		return nil, err
	}
	regs, err := c.ClubEventRegistrations(ctx, id)
	if err == nil {
		s.rememberProfiles(regs)
		s.resolveRegistrations(ctx, regs)
	}
	return regs, err
}

// SetClubEvent records which club event a local event was set up from, keeping
// its meeting link (results) as it is. club (a connected club's id, "" = the
// live club) is the club the event belongs to from now on; when the event is the
// open one, that club goes live.
func (s *Service) SetClubEvent(ctx context.Context, ev core.ID, clubEventID, name, club string) (EventLink, error) {
	club = strings.ToLower(strings.TrimSpace(club))
	var cred Credential
	if club != "" || strings.TrimSpace(clubEventID) != "" {
		c, err := s.clubCredential(ctx, club)
		if err != nil && club != "" {
			return EventLink{}, err
		}
		cred = c
	}
	l := EventLink{PlatformID: PlatformID, AutoPush: true, Visible: true}
	if links, err := s.EventLinks(ctx, ev); err == nil {
		for _, x := range links {
			if x.PlatformID == PlatformID {
				l = x
			}
		}
	}
	id := strings.TrimSpace(clubEventID)
	if id == "" {
		l.ClubEventID, l.ClubEventName = nil, ""
	} else {
		l.ClubEventID, l.ClubEventName = &id, strings.TrimSpace(name)
	}
	l.EventID, l.UpdatedAt = ev.String(), s.now()
	if err := s.links.Put(ctx, linkKey(ev, PlatformID), ev.String(), l); err != nil {
		return EventLink{}, err
	}
	switch {
	case club != "":
		s.bindEvent(ctx, ev, cred) // chosen: the event is this club's
		if open, _ := s.openEventClub(ctx); open == ev {
			s.followEvent(ctx, ev)
		}
	case cred.BaseURL != "":
		s.bindIfFree(ctx, ev, cred)
	}
	return l, nil
}

func clubEventsError(err error) error {
	switch {
	case errors.Is(err, ErrNoSuchClub):
		return httpx.Conflict("no-such-club", "This laptop isn’t connected to that club. Connect it under Get an event from your club website.")
	case errors.Is(err, ErrNotLinked):
		return httpx.Conflict("not-linked", "Sign in to your club’s website first (Settings → Website & sharing → Connect).")
	case errors.Is(err, ErrClubEventsUnsupported):
		return httpx.Conflict("club-events-unsupported", "Your club’s website can’t share its events with the app yet. Download the pilot pack from the event’s admin page and drop it on Pilots → Import instead.")
	}
	return upstream(err)
}

// WaitClubRegistrations long-polls one club event's registrations: it returns
// as soon as they differ from version (a pilot registered, withdrew or
// changed), or unchanged after about wait seconds. An older website without
// long-polling answers at once; the caller paces those.
func (c *Client) WaitClubRegistrations(ctx context.Context, id, version string, wait int) (regs []ClubRegistration, newVersion string, changed bool, err error) {
	q := url.Values{}
	if wait > 0 {
		q.Set("wait", strconv.Itoa(wait))
	}
	path := "/dronedash/v2/events/" + url.PathEscape(id) + "/registrations"
	if len(q) > 0 {
		path += "?" + q.Encode()
	}
	req, err := c.newRequest(ctx, http.MethodGet, path, nil)
	if err != nil {
		return nil, version, false, err
	}
	req.Header.Set("Accept", "application/json")
	if version != "" {
		req.Header.Set("If-None-Match", version)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, version, false, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNotModified, http.StatusNoContent:
		return nil, version, false, nil
	case http.StatusNotFound:
		return nil, version, false, ErrClubEventsUnsupported
	case http.StatusOK:
	default:
		return nil, version, false, replyError(resp)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return nil, version, false, err
	}
	newVersion = resp.Header.Get("ETag")
	if newVersion == "" {
		newVersion = fmt.Sprintf("len:%d:%x", len(body), fnv32(body))
	}
	if newVersion == version {
		return nil, version, false, nil
	}
	regs, err = decodeRegistrations(body)
	return regs, newVersion, true, err
}

func fnv32(b []byte) uint32 {
	h := uint32(2166136261)
	for _, c := range b {
		h ^= uint32(c)
		h *= 16777619
	}
	return h
}

// ClubSyncEvent is published on "sync.club-registrations" when pilots who
// registered on the club website were brought into the event.
type ClubSyncEvent struct {
	EventID string   `json:"eventId"`
	Added   []string `json:"added"`
	ToCheck []string `json:"toCheck,omitempty"`
	// Rounds are rounds set up on the website that were created here.
	Rounds []string `json:"rounds,omitempty"`
}

// clubRegistrationsLoop keeps the active event's pilots in step with its club
// event: it waits on the website's registrations and, the moment they change,
// brings the new pilots in (OnClubRegistrations).
func (s *Service) clubRegistrationsLoop(ctx context.Context) {
	versions := map[string]string{}
	backoff := 2 * time.Second
	sleep := func(d time.Duration) bool {
		select {
		case <-ctx.Done():
			return false
		case <-time.After(d):
			return true
		}
	}
	for ctx.Err() == nil {
		st, err := s.load(ctx)
		c := s.client(st)
		ev, clubID := s.activeClubEvent(ctx)
		if err != nil || c == nil || !st.Enabled || clubID == "" || s.OnClubRegistrations == nil {
			if !sleep(5 * time.Second) {
				return
			}
			continue
		}
		key := ev.String() + ":" + clubID
		start := time.Now()
		regs, ver, changed, err := c.WaitClubRegistrations(ctx, clubID, versions[key], 25)
		if err != nil {
			if ctx.Err() != nil {
				return
			}
			if errors.Is(err, ErrClubEventsUnsupported) {
				backoff = time.Minute
			}
			if !sleep(backoff) {
				return
			}
			if backoff *= 2; backoff > time.Minute {
				backoff = time.Minute
			}
			continue
		}
		backoff = 2 * time.Second
		if changed {
			s.rememberProfiles(regs)
			added, toCheck, err := s.OnClubRegistrations(ctx, ev)
			// The event's pilots are those people: tie each to its AUFPV pilot id (one pilot per person).
			s.linkEventRegistrations(ctx, ev, regs)
			var rounds []string
			if err == nil {
				// Then any round set up (or a bracket round filled in) on the website since.
				rounds, err = s.SyncClubRounds(ctx, ev)
			}
			if err == nil {
				versions[key] = ver
				if len(added) > 0 || len(toCheck) > 0 || len(rounds) > 0 {
					s.d.Bus.Publish("sync.club-registrations", ClubSyncEvent{EventID: ev.String(), Added: added, ToCheck: toCheck, Rounds: rounds})
				}
			} else if s.d.Logger != nil {
				s.d.Logger.Warn("club registrations sync", "component", "aufpv", "err", err)
			}
		}
		// A website that answers at once (no long-poll yet): check about every 20 s, not continuously.
		if time.Since(start) < 2*time.Second && !sleep(20*time.Second) {
			return
		}
	}
}

// activeClubEvent is the active event and the club event it was set up from.
func (s *Service) activeClubEvent(ctx context.Context) (core.ID, string) {
	a, err := store.GetActiveEvent(ctx, s.d.Store)
	if err != nil || a.EventID == core.NilID {
		return core.NilID, ""
	}
	links, err := s.EventLinks(ctx, a.EventID)
	if err != nil {
		return core.NilID, ""
	}
	for _, l := range links {
		if l.PlatformID == PlatformID && l.ClubEventID != nil && *l.ClubEventID != "" {
			return a.EventID, *l.ClubEventID
		}
	}
	return core.NilID, ""
}

// ClubRound is a round set up on the website for the event (time trials or a
// bracket round), with its heats and seats. Ids are the website's own
// (FPVTrackside ExternalIDs): kept on the heats, so finished bracket heats
// route back into the website's bracket through the results push.
type ClubRound struct {
	ID        int64      `json:"id"`
	Name      string     `json:"name"`
	Kind      string     `json:"kind"`
	BracketID *int64     `json:"bracket_id"`
	Order     int        `json:"order"`
	Laps      *int       `json:"target_laps"`
	Heats     []ClubHeat `json:"heats"`
}

// ClubHeat is one heat of a ClubRound.
type ClubHeat struct {
	ID       int64      `json:"id"`
	Name     string     `json:"name"`
	Order    int        `json:"order"`
	Complete bool       `json:"complete"`
	Seats    []ClubSeat `json:"seats"`
}

// ClubSeat is one seat (an empty callsign is a seat not decided yet).
type ClubSeat struct {
	Seat           int    `json:"seat"`
	Callsign       string `json:"callsign"`
	Channel        string `json:"channel"`
	BracketPilotID *int64 `json:"bracket_pilot_id"`
}

// ClubEventRounds is the rounds and heats set up on the website for a club event.
func (c *Client) ClubEventRounds(ctx context.Context, id string) ([]ClubRound, error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/events/"+url.PathEscape(id)+"/registrations", nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, replyError(resp)
	}
	var w struct {
		Rounds []ClubRound `json:"rounds"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 8<<20)).Decode(&w); err != nil {
		return nil, fmt.Errorf("decode rounds: %w", err)
	}
	return w.Rounds, nil
}

// SyncClubRounds creates here every round set up on the website for the
// event's club event that isn't here yet (matched by the website's heat ids).
// A round is made once its seats are known (a bracket's later rounds arrive
// as the website advances pilots); rounds already here are never changed.
func (s *Service) SyncClubRounds(ctx context.Context, eventID core.ID) ([]string, error) {
	st, err := s.load(ctx)
	if err != nil {
		return nil, err
	}
	c := s.client(st)
	if c == nil {
		return nil, ErrNotLinked
	}
	clubID := ""
	if links, err := s.EventLinks(ctx, eventID); err == nil {
		for _, l := range links {
			if l.PlatformID == PlatformID && l.ClubEventID != nil {
				clubID = *l.ClubEventID
			}
		}
	}
	if clubID == "" {
		return nil, nil
	}
	rounds, err := c.ClubEventRounds(ctx, clubID)
	if err != nil {
		return nil, err
	}
	races, err := s.d.Store.ListRaces(ctx, eventID)
	if err != nil {
		return nil, err
	}
	have := map[int]bool{}
	for _, r := range races {
		if r.ExternalID != 0 {
			have[r.ExternalID] = true
		}
	}
	var made []string
	for _, rd := range rounds {
		pr := PasteRound{RoundName: strings.TrimSpace(rd.Name)}
		known, seated := false, false
		for _, h := range rd.Heats {
			if have[int(h.ID)] {
				known = true
				break
			}
			race := PasteRace{ExternalRaceID: int(h.ID), Pilots: []PastePilot{}}
			for _, seat := range h.Seats {
				p := PastePilot{Name: strings.TrimSpace(seat.Callsign), Channel: strings.TrimSpace(seat.Channel)}
				if seat.BracketPilotID != nil {
					p.ExternalPilotID = int(*seat.BracketPilotID)
				}
				if p.Name != "" {
					seated = true
				}
				race.Pilots = append(race.Pilots, p)
			}
			pr.Races = append(pr.Races, race)
		}
		if known || !seated || len(pr.Races) == 0 {
			continue
		}
		pv, err := PreviewPasteRound(ctx, s.d.Store, eventID, pr, s.now())
		if err != nil {
			return made, err
		}
		if _, err := CommitPasteRound(ctx, s.d, pv, pr, ImportCommitRequest{}); err != nil {
			return made, err
		}
		made = append(made, pr.RoundName)
		for _, r := range pr.Races {
			have[r.ExternalRaceID] = true
		}
	}
	return made, nil
}

// clientNow is the linked client (nil when not linked).
func (s *Service) clientNow(ctx context.Context) *Client {
	st, err := s.load(ctx)
	if err != nil {
		return nil
	}
	return s.client(st)
}

// rememberProfiles keeps the website profiles of registered pilots, by callsign.
func (s *Service) rememberProfiles(regs []ClubRegistration) {
	s.profMu.Lock()
	defer s.profMu.Unlock()
	if s.profiles == nil {
		s.profiles = map[string]map[string]any{}
	}
	for _, r := range regs {
		if r.Profile != nil {
			s.profiles[strings.ToLower(strings.TrimSpace(r.Name))] = r.Profile
		}
	}
}

// PilotFacts is what the website's profile says about a pilot, as short lines for the commentator
// ("" = nothing known). Matched by callsign.
// AllPilotFacts is PilotFacts for every pilot this service knows details of (registrations' website profiles and club
// members' commentary cards), by callsign; pilots with nothing to say are left out.
func (s *Service) AllPilotFacts() map[string]string {
	s.profMu.Lock()
	names := make([]string, 0, len(s.profiles)+len(s.commentary))
	for k := range s.profiles {
		names = append(names, k)
	}
	for k := range s.commentary {
		names = append(names, k)
	}
	s.profMu.Unlock()
	out := map[string]string{}
	for _, n := range names {
		if _, done := out[n]; done {
			continue
		}
		if f := s.PilotFacts(n); f != "" {
			out[n] = f
		}
	}
	return out
}

func (s *Service) PilotFacts(name string) string {
	s.profMu.Lock()
	p := s.profiles[strings.ToLower(strings.TrimSpace(name))]
	card := s.commentary[callsignKey(name)]
	s.profMu.Unlock()
	// A club member's commentary details (members.go): only what the pilot made public or agreed to.
	if card != nil {
		merged := map[string]any{}
		for k, v := range p {
			merged[k] = v
		}
		for k, v := range card {
			switch k {
			case "pronunciation", "note", "no_roast", "accent":
				merged["card_"+k] = v
			default:
				if _, has := merged[k]; !has {
					merged[k] = v
				}
			}
		}
		p = merged
	}
	if p == nil {
		return ""
	}
	str := func(keys ...string) string {
		for _, k := range keys {
			if v, ok := p[k].(string); ok && strings.TrimSpace(v) != "" {
				return strings.TrimSpace(v)
			}
		}
		return ""
	}
	list := func(k string) []string {
		var out []string
		if a, ok := p[k].([]any); ok {
			for _, v := range a {
				switch x := v.(type) {
				case string:
					out = append(out, x)
				case map[string]any:
					if n, ok := x["name"].(string); ok {
						out = append(out, n)
					} else if n, ok := x["text"].(string); ok {
						out = append(out, n)
					}
				}
			}
		}
		return out
	}
	var parts []string
	add := func(label, v string) {
		if v != "" {
			parts = append(parts, label+": "+v)
		}
	}
	add("say their name", str("card_pronunciation", "pronunciation"))
	add("their note for commentators", str("card_note"))
	add("nickname", str("nickname"))
	add("pronouns", str("pronouns")) // only when the pilot set them; otherwise their name or "they"
	add("catchphrase", str("catchphrase"))
	if ff := list("fun_facts"); len(ff) > 0 {
		if len(ff) > 3 {
			ff = ff[:3]
		}
		add("fun facts", strings.Join(ff, "; "))
	}
	if nr, _ := p["card_no_roast"].(bool); nr {
		parts = append(parts, "asked not to be joked about: keep it respectful")
	}
	add("tagline", str("tagline"))
	add("from", str("hometown", "location", "state"))
	if c, ok := p["club"].(map[string]any); ok {
		if n, ok := c["name"].(string); ok {
			add("club", n)
		}
	} else {
		add("club", str("club"))
	}
	if q, ok := p["quad"].(map[string]any); ok {
		var q2 []string
		for _, k := range []string{"name", "frame", "motors", "camera", "vtx"} {
			if v, ok := q[k].(string); ok && v != "" {
				q2 = append(q2, v)
			}
		}
		add("quad", strings.Join(q2, ", "))
	} else {
		add("quad", str("quad"))
	}
	add("real name", str("real_name"))
	if y, ok := p["years_flying"].(float64); ok && y > 0 {
		add("flying", fmt.Sprintf("%.0f years", y))
	}
	if sp := list("sponsors"); len(sp) > 0 {
		add("sponsors", strings.Join(sp, ", "))
	}
	if h := list("highlights"); len(h) > 0 {
		if len(h) > 3 {
			h = h[:3]
		}
		add("highlights", strings.Join(h, "; "))
	}
	bio := str("bio", "intro")
	if len(bio) > 300 {
		bio = bio[:300] + "…"
	}
	add("bio", bio)
	return strings.Join(parts, " · ")
}
