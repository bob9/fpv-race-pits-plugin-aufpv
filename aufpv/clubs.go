package aufpv

// Saved clubs. AUFPV's sign-in page lists every club the person manages; they pick one and this laptop gets a key
// for that club. Someone who runs events for several clubs signs in once per club ("Connect another club"): every
// key is kept here (linkState.Clubs) and one of them is live at a time: the club the open event belongs to.
// Results, remote control, lap corrections and brackets go to the live club; club events are listed from every
// saved club.
//
// An event belongs to a club (collection "aufpv-event-clubs") from the moment it is set up from that club's event,
// or else from its first push. It is never sent to another club: opening it makes its club live again, and a push
// queued while another club is live is skipped ("Not sent: this event belongs to …").

import (
	"context"
	"encoding/json"
	"errors"
	"slices"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// savedClub is one club's laptop key.
type savedClub struct {
	Credential
	LinkedAt *time.Time `json:"linkedAt,omitempty"`
}

// eventClub is the club an event belongs to.
type eventClub struct {
	EventID  string `json:"eventId"`
	Club     string `json:"club"` // clubIDOf the club's AUFPV address
	ClubName string `json:"clubName,omitempty"`
}

// ErrNoSuchClub: this laptop has no key for that club.
var ErrNoSuchClub = errors.New("this laptop isn’t connected to that club")

// clubIDOf is a club's id here: its AUFPV address's host ("riverside.example").
func clubIDOf(base string) string {
	return strings.ToLower(host(strings.TrimRight(strings.TrimSpace(base), "/")))
}

func (l *linkState) liveClubID() string {
	if !l.linked() {
		return ""
	}
	return clubIDOf(l.Credential.BaseURL)
}

// savedClub finds a saved club by id (-1, nil = none).
func (l *linkState) savedClub(id string) (int, *savedClub) {
	for i := range l.Clubs {
		if clubIDOf(l.Clubs[i].BaseURL) == id {
			return i, &l.Clubs[i]
		}
	}
	return -1, nil
}

// adoptLive keeps the laptop's own live key among the saved clubs (links made before clubs were saved).
func (l *linkState) adoptLive() {
	if !l.linked() || l.Inherited {
		return
	}
	if i, _ := l.savedClub(l.liveClubID()); i >= 0 {
		return
	}
	l.Clubs = append(l.Clubs, savedClub{Credential: *l.Credential, LinkedAt: l.LinkedAt})
}

// remember adds a club's key, or refreshes it when the club is already saved.
func (l *linkState) remember(c Credential, at time.Time) {
	sc := savedClub{Credential: c, LinkedAt: &at}
	if i, _ := l.savedClub(clubIDOf(c.BaseURL)); i >= 0 {
		l.Clubs[i] = sc
		return
	}
	l.Clubs = append(l.Clubs, sc)
}

// goLive makes a saved club the live one.
func (l *linkState) goLive(c savedClub) {
	cred := c.Credential
	l.Credential, l.LinkedAt, l.Inherited = &cred, c.LinkedAt, false
	l.Rejected, l.Offline, l.LastError, l.PartialOK, l.LastSyncAt = false, false, "", false, nil
}

// latestClub is the most recently connected saved club (nil = none).
func (l *linkState) latestClub() *savedClub {
	var out *savedClub
	for i := range l.Clubs {
		c := &l.Clubs[i]
		if out == nil || (c.LinkedAt != nil && (out.LinkedAt == nil || c.LinkedAt.After(*out.LinkedAt))) {
			out = c
		}
	}
	return out
}

// targets is every club events can come from: the live one first (the club website's connection too), then the
// other saved clubs by name.
func (l *linkState) targets() []savedClub {
	var out []savedClub
	live := l.liveClubID()
	if l.linked() {
		out = append(out, savedClub{Credential: *l.Credential, LinkedAt: l.LinkedAt})
	}
	rest := make([]savedClub, 0, len(l.Clubs))
	for _, c := range l.Clubs {
		if clubIDOf(c.BaseURL) != live {
			rest = append(rest, c)
		}
	}
	sort.SliceStable(rest, func(i, j int) bool { return strings.ToLower(rest[i].ClubName) < strings.ToLower(rest[j].ClubName) })
	return append(out, rest...)
}

func (s *Service) clientFor(c Credential) *Client {
	if c.Auth == AuthOAuth {
		// Signed in: the club's own access token on every request (signin.go).
		return &Client{Base: c.BaseURL, HTTP: s.oauthClient(c), Version: s.d.Version}
	}
	return &Client{Base: c.BaseURL, Token: c.Token, HTTP: s.opt.HTTP, Version: s.d.Version}
}

// clubClient is the client for a club ("" = the live club).
func (s *Service) clubClient(ctx context.Context, id string) (*Client, error) {
	st, err := s.load(ctx)
	if err != nil {
		return nil, err
	}
	id = strings.ToLower(strings.TrimSpace(id))
	if id == "" || id == st.liveClubID() {
		if c := s.client(st); c != nil {
			return c, nil
		}
		return nil, ErrNotLinked
	}
	if _, c := st.savedClub(id); c != nil {
		return s.clientFor(c.Credential), nil
	}
	return nil, ErrNoSuchClub
}

// ---- which club an event belongs to -------------------------------------------------------------------------

func (s *Service) eventClubOf(ctx context.Context, ev core.ID) (eventClub, bool) {
	if ev == core.NilID {
		return eventClub{}, false
	}
	c, err := s.eventClubs.Get(ctx, ev.String())
	return c, err == nil && c.Club != ""
}

func (s *Service) bindEvent(ctx context.Context, ev core.ID, c Credential) {
	if ev == core.NilID || c.BaseURL == "" {
		return
	}
	_ = s.eventClubs.Put(ctx, ev.String(), ev.String(), eventClub{EventID: ev.String(), Club: clubIDOf(c.BaseURL), ClubName: c.ClubName})
	s.kickLooks() // the event wears its club's look (clublooks.go)
}

// savedClubIDs is the saved clubs and the live one, as one string (to see a club come or go).
func savedClubIDs(l linkState) string {
	ids := make([]string, 0, len(l.Clubs)+1)
	for _, c := range l.targets() {
		ids = append(ids, clubIDOf(c.BaseURL))
	}
	sort.Strings(ids)
	return strings.Join(ids, " ")
}

// bindIfFree ties an event to a club unless it already belongs to one.
func (s *Service) bindIfFree(ctx context.Context, ev core.ID, c Credential) {
	if _, ok := s.eventClubOf(ctx, ev); !ok {
		s.bindEvent(ctx, ev, c)
	}
}

// elsewhere reports the club an event belongs to when that isn't the live club.
func (s *Service) elsewhere(ctx context.Context, ev core.ID, st linkState) (eventClub, bool) {
	ec, ok := s.eventClubOf(ctx, ev)
	if !ok || ec.Club == st.liveClubID() {
		return eventClub{}, false
	}
	return ec, true
}

// openEventClub is the club the open event belongs to ("" = none).
func (s *Service) openEventClub(ctx context.Context) (core.ID, eventClub) {
	a, err := store.GetActiveEvent(ctx, s.d.Store)
	if err != nil || a.EventID == core.NilID {
		return core.NilID, eventClub{}
	}
	ec, _ := s.eventClubOf(ctx, a.EventID)
	return a.EventID, ec
}

// followEvent makes the club an event belongs to live (when it is saved here and isn't live already).
func (s *Service) followEvent(ctx context.Context, ev core.ID) {
	ec, ok := s.eventClubOf(ctx, ev)
	if !ok {
		return
	}
	st, err := s.load(ctx)
	if err != nil || ec.Club == st.liveClubID() {
		return
	}
	if _, c := st.savedClub(ec.Club); c == nil {
		return
	}
	if err := s.SwitchClub(ctx, ec.Club); err != nil {
		s.log.Warn("aufpv: follow the open event's club", "club", ec.Club, "err", err)
	}
}

// activated reports an event.updated that made the event the open one.
func activated(data json.RawMessage) bool {
	var c dto.EntityChange
	return json.Unmarshal(data, &c) == nil && slices.Contains(c.ChangedFields, "active")
}

// settleClubs runs at start: events linked before clubs were saved belong to the club this laptop was linked to,
// and the open event's club is made live.
func (s *Service) settleClubs(ctx context.Context) {
	st, err := s.load(ctx)
	if err != nil || !st.linked() {
		return
	}
	if !st.ClubsSettled {
		cred := *st.Credential
		bind := func(id string) {
			if ev, err := parseID(id); err == nil {
				if _, err := s.d.Store.GetEvent(ctx, ev); err == nil {
					s.bindIfFree(ctx, ev, cred)
				}
			}
		}
		if links, err := s.links.List(ctx, ""); err == nil {
			for _, l := range links {
				if l.PlatformID == PlatformID {
					bind(l.EventID)
				}
			}
		}
		if ms, err := s.syncs.List(ctx, ""); err == nil {
			for _, m := range ms {
				bind(m.EventID)
			}
		}
		if items, err := s.queue.List(ctx, ""); err == nil {
			for _, it := range items {
				if it.EventID != nil && it.Kind != KindAck {
					bind(*it.EventID)
				}
			}
		}
		if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
			bind(a.EventID.String())
		}
		_, _ = s.update(ctx, func(st *linkState) error { st.ClubsSettled = true; return nil })
	}
	if ev, _ := s.openEventClub(ctx); ev != core.NilID {
		s.followEvent(ctx, ev)
	}
}

// ---- the clubs list, switching and disconnecting ------------------------------------------------------------

// ClubView is one club this laptop can send to (AUFPVClub in the API).
type ClubView struct {
	ID       string     `json:"id"`
	ClubName string     `json:"clubName"`
	SiteURL  string     `json:"siteUrl"`
	Live     bool       `json:"live"`
	Via      string     `json:"via"` // laptop | club-website
	LinkedAt *time.Time `json:"linkedAt,omitempty"`
}

// ClubList is every club this laptop is connected to (AUFPVClubs).
type ClubList struct {
	Clubs []ClubView `json:"clubs"`
	// OpenEventClub is the club the open event belongs to ("" = not tied to a club yet).
	OpenEventClub string `json:"openEventClub,omitempty"`
	OpenEventName string `json:"openEventName,omitempty"`
}

// Clubs lists the clubs this laptop is connected to, the live one first.
func (s *Service) Clubs(ctx context.Context) (ClubList, error) {
	st, err := s.load(ctx)
	if err != nil {
		return ClubList{}, err
	}
	live := st.liveClubID()
	out := ClubList{Clubs: []ClubView{}}
	for _, c := range st.targets() {
		id := clubIDOf(c.BaseURL)
		v := ClubView{ID: id, ClubName: c.ClubName, SiteURL: c.BaseURL, Live: id == live, Via: "laptop", LinkedAt: c.LinkedAt}
		if v.Live && st.Inherited {
			v.Via = "club-website"
		}
		if c.Auth == AuthOAuth {
			v.Via = "sign-in"
		}
		if v.ClubName == "" {
			v.ClubName = id
		}
		out.Clubs = append(out.Clubs, v)
	}
	if ev, ec := s.openEventClub(ctx); ev != core.NilID {
		out.OpenEventClub = ec.Club
		if e, err := s.d.Store.GetEvent(ctx, ev); err == nil {
			out.OpenEventName = e.Name
		}
	}
	return out, nil
}

// SwitchClub makes a saved club the live one.
func (s *Service) SwitchClub(ctx context.Context, id string) error {
	id = strings.ToLower(strings.TrimSpace(id))
	switched := false
	if _, err := s.update(ctx, func(st *linkState) error {
		_, c := st.savedClub(id)
		if c == nil {
			return ErrNoSuchClub
		}
		if st.linked() && !st.Inherited && st.liveClubID() == id && st.Credential.Token == c.Token {
			return nil
		}
		st.goLive(*c)
		switched = true
		return nil
	}); err != nil {
		return err
	}
	if switched {
		s.afterSwitch(ctx)
	}
	return nil
}

// afterSwitch starts afresh with the new live club.
func (s *Service) afterSwitch(ctx context.Context) {
	s.mu.Lock()
	s.lastFull, s.lastSig = map[core.ID]time.Time{}, map[core.ID]string{}
	s.mu.Unlock()
	if st, err := s.load(ctx); err == nil && st.linked() {
		s.log.Info("aufpv: live club", "club", st.Credential.ClubName, "site", host(st.Credential.BaseURL))
		if st.Enabled && st.AutoPush {
			s.queueActiveEvent(ctx, KindSnapshot)
		}
	}
	s.kickRemoteStatus()
	s.publishStatus(ctx)
}

// RemoveClub forgets a club's key. When it was the live club, the most recently connected other club takes over
// (none left: this laptop is unlinked and drops what it hadn't sent). Events stay tied to the club, so connecting
// it again carries on.
func (s *Service) RemoveClub(ctx context.Context, id string) error {
	id = strings.ToLower(strings.TrimSpace(id))
	switched, dropped := false, false
	if _, err := s.update(ctx, func(st *linkState) error {
		i, _ := st.savedClub(id)
		liveHere := st.linked() && st.liveClubID() == id
		if i < 0 && !liveHere {
			return ErrNoSuchClub
		}
		if i >= 0 {
			st.Clubs = slices.Delete(st.Clubs, i, i+1)
		}
		if !liveHere {
			return nil
		}
		if st.Inherited {
			st.DeclinedSite = true // the club website's connection: not taken again until Connect is pressed
		}
		if n := st.latestClub(); n != nil {
			st.goLive(*n)
			switched = true
			return nil
		}
		st.Credential, st.LinkedAt, st.Inherited = nil, nil, false
		st.LastError, st.Rejected, st.Offline, st.PartialOK = "", false, false, false
		st.DeclinedSite = true
		dropped = true
		return nil
	}); err != nil {
		return err
	}
	switch {
	case switched:
		s.afterSwitch(ctx)
	case dropped:
		s.dropUnsent(ctx)
	}
	s.publishStatus(ctx)
	return nil
}

// dropUnsent drops what wasn't sent and forgets what was last sent (unlinked).
func (s *Service) dropUnsent(ctx context.Context) {
	if items, err := s.queue.List(ctx, ""); err == nil {
		for _, it := range items {
			if it.Status != StatusSent {
				_ = s.queue.Delete(ctx, it.ID)
			}
		}
	}
	s.mu.Lock()
	s.lastFull, s.lastSig = map[core.ID]time.Time{}, map[core.ID]string{}
	s.mu.Unlock()
}

// ---- club events from every club ----------------------------------------------------------------------------

// ClubEventsGroup is one club's upcoming events.
type ClubEventsGroup struct {
	ClubID string      `json:"clubId"`
	Club   string      `json:"club"`
	Site   string      `json:"site"`
	Live   bool        `json:"live"`
	Events []ClubEvent `json:"events"`
	// Error says why this club's events couldn't be read (the others still show).
	Error string `json:"error,omitempty"`
}

// AllClubEvents is the upcoming events of every club this laptop is connected to.
type AllClubEvents struct {
	Clubs []ClubEventsGroup `json:"clubs"`
}

// clubEventLinks maps club id + club event id to the local event set up from it. Links made before events were
// tied to clubs belong to the live club.
func (s *Service) clubEventLinks(ctx context.Context, live string) map[string]string {
	out := map[string]string{}
	all, err := s.links.List(ctx, "")
	if err != nil {
		return out
	}
	for _, l := range all {
		if l.PlatformID != PlatformID || l.ClubEventID == nil || *l.ClubEventID == "" {
			continue
		}
		id, err := parseID(l.EventID)
		if err != nil {
			continue
		}
		if _, err := s.d.Store.GetEvent(ctx, id); err != nil {
			continue
		}
		club := live
		if ec, ok := s.eventClubOf(ctx, id); ok {
			club = ec.Club
		}
		out[club+"\x00"+*l.ClubEventID] = l.EventID
	}
	return out
}

func markLinked(events []ClubEvent, club string, linked map[string]string) {
	for i := range events {
		if id, ok := linked[club+"\x00"+events[i].ID]; ok {
			events[i].LinkedEventID = &id
		}
	}
}

// clubEventsProblem is why a club's events couldn't be read, in plain words.
func clubEventsProblem(lang, site string, err error) string {
	switch {
	case errors.Is(err, ErrClubEventsUnsupported):
		return i18n.T(lang, "This club’s website can’t share its events with the app yet.")
	case IsUnauthorized(err):
		return i18n.T(lang, "AUFPV refused this laptop’s key for this club. Disconnect it and connect it again.")
	}
	return i18n.T(lang, "Couldn’t reach {site}.", "site", host(site))
}

// ListAllClubEvents reads every connected club's upcoming events at once. A club that can't be reached shows its
// error; the others still list.
func (s *Service) ListAllClubEvents(ctx context.Context) (AllClubEvents, error) {
	st, err := s.load(ctx)
	if err != nil {
		return AllClubEvents{}, err
	}
	targets := st.targets()
	if len(targets) == 0 {
		return AllClubEvents{}, ErrNotLinked
	}
	live := st.liveClubID()
	linked := s.clubEventLinks(ctx, live)
	lang := s.lang(ctx)
	out := AllClubEvents{Clubs: make([]ClubEventsGroup, len(targets))}
	var wg sync.WaitGroup
	for i, c := range targets {
		wg.Add(1)
		go func(i int, c savedClub) {
			defer wg.Done()
			id := clubIDOf(c.BaseURL)
			g := ClubEventsGroup{ClubID: id, Club: c.ClubName, Site: c.BaseURL, Live: id == live, Events: []ClubEvent{}}
			cctx, cancel := context.WithTimeout(ctx, 20*time.Second)
			defer cancel()
			evs, err := s.clientFor(c.Credential).ClubEvents(cctx)
			if err != nil {
				g.Error = clubEventsProblem(lang, c.BaseURL, err)
			} else {
				if evs.Club != "" {
					g.Club = evs.Club
				}
				g.Events = evs.Events
				markLinked(g.Events, id, linked)
			}
			if g.Club == "" {
				g.Club = id
			}
			out.Clubs[i] = g
		}(i, c)
	}
	wg.Wait()
	return out, nil
}

// clubCredential is a connected club's key ("" = the live club's).
func (s *Service) clubCredential(ctx context.Context, id string) (Credential, error) {
	st, err := s.load(ctx)
	if err != nil {
		return Credential{}, err
	}
	id = strings.ToLower(strings.TrimSpace(id))
	if id == "" || id == st.liveClubID() {
		if !st.linked() {
			return Credential{}, ErrNotLinked
		}
		return *st.Credential, nil
	}
	if _, c := st.savedClub(id); c != nil {
		return c.Credential, nil
	}
	return Credential{}, ErrNoSuchClub
}
