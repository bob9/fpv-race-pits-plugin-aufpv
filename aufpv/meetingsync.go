package aufpv

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/classes"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/events"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pilots"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/registrations"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/rounds"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/rounds/meta"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Meeting sync, both ways. A meeting set up on AUFPV is pulled in once
// ("Sync meeting from AUFPV": preview, then apply) and stays linked:
//
//   - AUFPV → field: the setup is long-polled; a newer copy is held as
//     "N changes from AUFPV" until the director reviews and applies it. An
//     apply never reshuffles a round that has a race under way or run.
//   - field → AUFPV: late entries, scratches and new or edited rounds are
//     sent through the offline-first queue (kind "meeting-setup") as
//     key-addressed changes on the version the laptop last agreed with. If
//     AUFPV moved on, changes to different things go through anyway; changes
//     to the same entrant or round stop and are shown to the director.
//
// Base is the setup this laptop has applied. The local state is read back
// into a setup (buildLocalDoc) and DiffSetup(Base, local) is what the field
// changed; DiffSetup(Base, Incoming) is what AUFPV changed. Apply walks a
// target one change at a time, saving after each, so it is idempotent and
// resumes after a crash or a lost connection.

// KindSetup is the queue kind for meeting setup changes.
const KindSetup = "meeting-setup"

// meetingLink is the persisted sync state of one local event (collection
// "aufpv-meeting-sync", id = local event id).
type meetingLink struct {
	EventID       string              `json:"eventId"`
	RemoteEventID int                 `json:"remoteEventId"`
	RemoteName    string              `json:"remoteName"`
	Base          SetupDoc            `json:"base"`
	Incoming      *SetupDoc           `json:"incoming,omitempty"`
	Target        *SetupDoc           `json:"target,omitempty"` // an apply in progress
	Entrants      map[string]string   `json:"entrants"`         // entrant key → pilot id
	Classes       map[string]string   `json:"classes"`          // class key → class id
	Rounds        map[string][]string `json:"rounds"`           // round key → local round ids
	Conflict      *MeetingConflict    `json:"conflict,omitempty"`
	ForceMine     bool                `json:"forceMine,omitempty"`
	Skipped       []string            `json:"skipped,omitempty"`
	LinkedAt      time.Time           `json:"linkedAt"`
	AppliedAt     *time.Time          `json:"appliedAt,omitempty"`
	CheckedAt     *time.Time          `json:"checkedAt,omitempty"`
	LastError     string              `json:"lastError,omitempty"`
}

// platformPilot remembers which local pilot an AUFPV member is (collection
// "aufpv-pilot-ids", id = "u<member id>"), across meetings.
type platformPilot struct {
	PlatformID int    `json:"platformId"`
	PilotID    string `json:"pilotId"`
}

// MeetingConflict is shown to the director in plain words.
type MeetingConflict struct {
	Message string    `json:"message"`
	Items   []string  `json:"items"`
	By      string    `json:"by,omitempty"`
	At      time.Time `json:"at"`
}

// MeetingChange is one change, described.
type MeetingChange struct {
	Op          string `json:"op"`
	Key         string `json:"key"`
	Description string `json:"description"`
	// Skipped: it touches a round with a race under way or run, so the
	// round stays as it is here.
	Skipped bool   `json:"skipped,omitempty"`
	Reason  string `json:"reason,omitempty"`
}

// MeetingIncoming is AUFPV's newer copy, waiting for review.
type MeetingIncoming struct {
	Version   int             `json:"version"`
	UpdatedBy string          `json:"updatedBy"`
	UpdatedAt time.Time       `json:"updatedAt"`
	Changes   []MeetingChange `json:"changes"`
}

// MeetingSyncState is the API MeetingSyncState.
type MeetingSyncState struct {
	EventID        core.ID          `json:"eventId"`
	RemoteEventID  int              `json:"remoteEventId"`
	RemoteName     string           `json:"remoteName"`
	Version        int              `json:"version"`
	Entrants       int              `json:"entrants"`
	Rounds         int              `json:"rounds"`
	LinkedAt       time.Time        `json:"linkedAt"`
	AppliedAt      *time.Time       `json:"appliedAt"`
	CheckedAt      *time.Time       `json:"checkedAt"`
	Applying       bool             `json:"applying"`
	Incoming       *MeetingIncoming `json:"incoming"`
	PendingChanges []MeetingChange  `json:"pendingChanges"`
	Conflict       *MeetingConflict `json:"conflict"`
	Skipped        []string         `json:"skipped"`
	LastError      *string          `json:"lastError"`
	Ready          MeetingReady     `json:"ready"`
}

// MeetingSetupListItem is a meeting AUFPV offers, with its local link.
type MeetingSetupListItem struct {
	RemoteEventID int      `json:"remoteEventId"`
	Name          string   `json:"name"`
	Date          string   `json:"date,omitempty"`
	Version       int      `json:"version"`
	Entrants      int      `json:"entrants"`
	Rounds        int      `json:"rounds"`
	Current       bool     `json:"current"`
	EventID       *core.ID `json:"eventId"`
	EventName     string   `json:"eventName,omitempty"`
	Club          string   `json:"club,omitempty"`
	Venue         string   `json:"venue,omitempty"`
	EndDate       string   `json:"endDate,omitempty"`
	Status        string   `json:"status,omitempty"`
}

// MeetingSetupList is the API MeetingSetupList: AUFPV's meetings, the one to
// preselect and the event open here.
type MeetingSetupList struct {
	Meetings []MeetingSetupListItem `json:"meetings"`
	// Suggested is the meeting to preselect: the one synced with the open
	// event, else AUFPV's current meeting, else the only one.
	Suggested *int `json:"suggested"`
	// ActiveEventID / ActiveEventName is the event open here;
	// ActiveRemoteEventID the AUFPV meeting it is synced with (null = none).
	ActiveEventID       *core.ID `json:"activeEventId"`
	ActiveEventName     string   `json:"activeEventName,omitempty"`
	ActiveRemoteEventID *int     `json:"activeRemoteEventId"`
	ActiveRemoteName    string   `json:"activeRemoteName,omitempty"`
	// Unsupported: the club's AUFPV has no meeting setup (it answers 404), so there is nothing to sync from.
	Unsupported bool `json:"unsupported,omitempty"`
}

// MeetingReady summarises what is ready to race after a sync.
type MeetingReady struct {
	Pilots          int      `json:"pilots"`
	Classes         int      `json:"classes"`
	TimeTrialRounds int      `json:"timeTrialRounds"`
	Rounds          int      `json:"rounds"`
	Heats           int      `json:"heats"`
	FirstRaceID     *core.ID `json:"firstRaceId"`
	FirstRace       string   `json:"firstRace,omitempty"`
	Summary         string   `json:"summary"`
}

// MeetingPreviewClass is a class the sync creates or links.
type MeetingPreviewClass struct {
	Name   string `json:"name"`
	Action string `json:"action"` // create | link
}

// MeetingPreviewPilot is an entrant and how it maps to a pilot here.
type MeetingPreviewPilot struct {
	Callsign  string `json:"callsign"`
	Class     string `json:"class"`
	Scratched bool   `json:"scratched"`
	Match     string `json:"match"` // platform-id | callsign | close | ambiguous | new
	PilotName string `json:"pilotName,omitempty"`
	// Video system and preferred channel (with its band and frequency).
	Video        string `json:"video,omitempty"`
	Channel      string `json:"channel,omitempty"`
	Band         string `json:"band,omitempty"`
	FrequencyMHz int    `json:"frequencyMHz,omitempty"`
}

// MeetingPreviewSeat is a pilot's seat in a pre-seeded heat.
type MeetingPreviewSeat struct {
	Pilot        string `json:"pilot"`
	Channel      string `json:"channel,omitempty"`
	FrequencyMHz int    `json:"frequencyMHz,omitempty"`
}

// MeetingPreviewHeat is a pre-seeded heat and who flies on which channel.
type MeetingPreviewHeat struct {
	Name  string               `json:"name"`
	Seats []MeetingPreviewSeat `json:"seats"`
}

// MeetingPreviewRound is a block of the round plan and what it makes here.
type MeetingPreviewRound struct {
	Name    string `json:"name"`
	Stage   string `json:"stage"`
	Class   string `json:"class"`
	Summary string `json:"summary"`
	Creates int    `json:"creates"`
	Heats   string `json:"heats"`
	// HeatList is every pre-seeded heat with its seats.
	HeatList []MeetingPreviewHeat `json:"heatList"`
}

// MeetingPreviewCounts summarises the pilots.
type MeetingPreviewCounts struct {
	Pilots       int `json:"pilots"`
	Scratched    int `json:"scratched"`
	ByPlatformID int `json:"byPlatformId"`
	ByCallsign   int `json:"byCallsign"`
	New          int `json:"new"`
	Rounds       int `json:"rounds"`
}

// MeetingPreview is the API MeetingSyncPreview: what an apply would do.
type MeetingPreview struct {
	RemoteEventID int                   `json:"remoteEventId"`
	Name          string                `json:"name"`
	Date          string                `json:"date,omitempty"`
	Version       int                   `json:"version"`
	EventID       *core.ID              `json:"eventId"`
	EventName     string                `json:"eventName"`
	Linked        bool                  `json:"linked"`
	Classes       []MeetingPreviewClass `json:"classes"`
	Pilots        []MeetingPreviewPilot `json:"pilots"`
	Rounds        []MeetingPreviewRound `json:"rounds"`
	Counts        MeetingPreviewCounts  `json:"counts"`
	Changes       []MeetingChange       `json:"changes"`
	Warnings      []string              `json:"warnings"`
}

// Meeting sync errors.
var (
	ErrMeetingNotLinked = errors.New("this event isn’t synced with an AUFPV meeting")
	ErrMeetingLinked    = errors.New("that AUFPV meeting is already synced with another event")
	ErrMeetingMoved     = errors.New("AUFPV changed the meeting again — review the new changes")
	ErrNothingIncoming  = errors.New("there are no changes from AUFPV to apply")
)

// setupConflictErr stops a queued push until the director decides.
type setupConflictErr struct{ msg string }

func (e *setupConflictErr) Error() string { return e.msg }

func keyID(id core.ID) string { return strings.ReplaceAll(id.String(), "-", "")[:10] }

func (s *Service) loadMeetingLink(ctx context.Context, ev core.ID) (meetingLink, error) {
	l, err := s.syncs.Get(ctx, ev.String())
	if errors.Is(err, store.ErrNotFound) {
		return meetingLink{}, ErrMeetingNotLinked
	}
	if l.Entrants == nil {
		l.Entrants = map[string]string{}
	}
	if l.Classes == nil {
		l.Classes = map[string]string{}
	}
	if l.Rounds == nil {
		l.Rounds = map[string][]string{}
	}
	return l, err
}

func (s *Service) saveMeetingLink(ctx context.Context, l meetingLink) error {
	return s.syncs.Put(ctx, l.EventID, l.EventID, l)
}

func (s *Service) linkForRemote(ctx context.Context, remote int) (meetingLink, bool) {
	all, err := s.syncs.List(ctx, "")
	if err != nil {
		return meetingLink{}, false
	}
	for _, l := range all {
		if l.RemoteEventID == remote {
			if l, err := s.loadMeetingLink(ctx, mustID(l.EventID)); err == nil {
				return l, true
			}
		}
	}
	return meetingLink{}, false
}

func mustID(s string) core.ID {
	id, _ := parseID(s)
	return id
}

func (s *Service) setupClient(ctx context.Context) (*Client, error) {
	st, err := s.load(ctx)
	if err != nil {
		return nil, err
	}
	c := s.client(st)
	if c == nil {
		return nil, ErrNotLinked
	}
	return c, nil
}

// MeetingSetups lists the meetings AUFPV offers, which one to preselect and
// the event open here.
func (s *Service) MeetingSetups(ctx context.Context) (MeetingSetupList, error) {
	c, err := s.setupClient(ctx)
	if err != nil {
		return MeetingSetupList{}, err
	}
	ms, err := c.MeetingSetups(ctx)
	var he *HTTPError
	if errors.As(err, &he) && he.Status == http.StatusNotFound {
		return MeetingSetupList{Meetings: []MeetingSetupListItem{}, Unsupported: true}, nil
	}
	if err != nil {
		return MeetingSetupList{}, err
	}
	out := MeetingSetupList{Meetings: make([]MeetingSetupListItem, 0, len(ms))}
	club := ""
	if st, err := s.load(ctx); err == nil && st.linked() {
		club = st.Credential.ClubName
	}
	if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
		if e, err := s.d.Store.GetEvent(ctx, a.EventID); err == nil {
			id := e.ID
			out.ActiveEventID, out.ActiveEventName = &id, e.Name
			if l, err := s.loadMeetingLink(ctx, id); err == nil {
				r := l.RemoteEventID
				out.ActiveRemoteEventID, out.ActiveRemoteName = &r, l.RemoteName
			}
		}
	}
	for _, m := range ms {
		it := MeetingSetupListItem{RemoteEventID: m.EventID, Name: m.Name, Date: m.Date, Version: m.Version, Entrants: m.Entrants, Rounds: m.Rounds, Current: m.Current,
			Club: m.Club, Venue: m.Venue, EndDate: m.EndDate, Status: m.Status}
		if it.Club == "" {
			it.Club = club
		}
		if l, ok := s.linkForRemote(ctx, m.EventID); ok {
			id := mustID(l.EventID)
			it.EventID = &id
			if e, err := s.d.Store.GetEvent(ctx, id); err == nil {
				it.EventName = e.Name
			}
		}
		out.Meetings = append(out.Meetings, it)
	}
	out.Suggested = suggestMeeting(out)
	return out, nil
}

// suggestMeeting: the meeting synced with the open event, else AUFPV's
// current meeting, else the only meeting.
func suggestMeeting(l MeetingSetupList) *int {
	pick := func(id int) *int { return &id }
	if l.ActiveRemoteEventID != nil {
		for _, m := range l.Meetings {
			if m.RemoteEventID == *l.ActiveRemoteEventID {
				return pick(m.RemoteEventID)
			}
		}
	}
	for _, m := range l.Meetings {
		if m.Current {
			return pick(m.RemoteEventID)
		}
	}
	if len(l.Meetings) == 1 {
		return pick(l.Meetings[0].RemoteEventID)
	}
	return nil
}

// ---- preview ---------------------------------------------------------------

// PreviewMeeting fetches a meeting and says what syncing it would do here.
// Nothing is changed. eventID (optional) is an existing event to sync into.
func (s *Service) PreviewMeeting(ctx context.Context, remote int, eventID *core.ID) (MeetingPreview, error) {
	c, err := s.setupClient(ctx)
	if err != nil {
		return MeetingPreview{}, err
	}
	doc, err := c.MeetingSetup(ctx, remote, "", 0)
	if err != nil {
		return MeetingPreview{}, err
	}
	lang := s.lang(ctx)
	pv := MeetingPreview{RemoteEventID: remote, Name: doc.Name, Date: doc.Date, Version: doc.Version, EventName: doc.Name,
		Classes: []MeetingPreviewClass{}, Pilots: []MeetingPreviewPilot{}, Rounds: []MeetingPreviewRound{}, Changes: []MeetingChange{}, Warnings: []string{}}
	l, linked := s.linkForRemote(ctx, remote)
	if linked {
		id := mustID(l.EventID)
		pv.EventID, pv.Linked = &id, true
		if e, err := s.d.Store.GetEvent(ctx, id); err == nil {
			pv.EventName = e.Name
		}
		pv.Changes = s.describeChanges(ctx, l, l.Base, doc)
	} else if eventID != nil {
		e, err := s.d.Store.GetEvent(ctx, *eventID)
		if err != nil {
			return MeetingPreview{}, err
		}
		if other, err := s.loadMeetingLink(ctx, *eventID); err == nil && other.RemoteEventID != remote {
			return MeetingPreview{}, fmt.Errorf("%w (“%s”)", ErrMeetingLinked, other.RemoteName)
		}
		pv.EventID, pv.EventName = eventID, e.Name
	}
	var local []classes.Class
	if pv.EventID != nil {
		local, _ = classes.New(s.d).List(ctx, *pv.EventID)
	}
	for _, cl := range doc.Classes {
		a := "create"
		if linked && l.Classes[cl.Key] != "" {
			a = "link"
		}
		for _, x := range local {
			if strings.EqualFold(strings.TrimSpace(x.Name), cl.Name) {
				a = "link"
			}
		}
		pv.Classes = append(pv.Classes, MeetingPreviewClass{Name: cl.Name, Action: a})
	}
	all, err := s.d.Store.ListPilots(ctx)
	if err != nil {
		return MeetingPreview{}, err
	}
	for _, e := range doc.Entrants {
		row := MeetingPreviewPilot{Callsign: e.Callsign, Class: doc.ClassName(e.Class), Scratched: e.Status == EntrantScratched,
			Video: e.Video, Channel: e.Channel}
		if c, ok := resolveChannel(core.Event{}, e.Channel); ok {
			row.Band, row.FrequencyMHz = c.Band.String(), c.Frequency
		}
		p, how := s.findPilot(ctx, l, e, all)
		switch how {
		case "platform-id", "linked":
			row.Match = "platform-id"
			pv.Counts.ByPlatformID++
		case "exact":
			row.Match = "callsign"
			pv.Counts.ByCallsign++
		case "fuzzy":
			row.Match = "close"
			pv.Counts.ByCallsign++
		case "ambiguous":
			row.Match = "ambiguous"
			pv.Counts.ByCallsign++
			pv.Warnings = append(pv.Warnings, i18n.T(lang, "More than one pilot here is called “{callsign}” — the first is used; check it after syncing.", "callsign", e.Callsign))
		default:
			row.Match = "new"
			pv.Counts.New++
		}
		if p != nil {
			row.PilotName = p.Name
		}
		if row.Scratched {
			pv.Counts.Scratched++
		}
		pv.Pilots = append(pv.Pilots, row)
	}
	pv.Counts.Pilots = len(doc.Entrants)
	for _, r := range doc.Rounds {
		n := 1
		if r.Format.Kind == FormatTimeTrial && r.Format.Attempts > 1 {
			n = r.Format.Attempts
		}
		heats := i18n.T(lang, "drawn from the entrants here")
		switch {
		case len(r.Heats) > 0:
			heats = i18n.T(lang, "{count, plural, one {# pre-seeded heat} other {# pre-seeded heats}}", "count", len(r.Heats))
		case r.Format.Kind == FormatFinal:
			heats = i18n.T(lang, "built when qualifying is done")
		}
		rp := MeetingPreviewRound{Name: r.Name, Stage: r.Stage, Class: doc.ClassName(r.Class), Summary: FormatSummaryIn(lang, r.Format), Creates: n, Heats: heats,
			HeatList: []MeetingPreviewHeat{}}
		for i, h := range r.Heats {
			ph := MeetingPreviewHeat{Name: i18n.T(lang, "Heat {n}", "n", i+1), Seats: []MeetingPreviewSeat{}}
			for _, seat := range h.Seats {
				ps := MeetingPreviewSeat{Pilot: entrantName(doc, seat.Entrant), Channel: seat.Channel}
				if c, ok := resolveChannel(core.Event{}, seat.Channel); ok {
					ps.FrequencyMHz = c.Frequency
				}
				ph.Seats = append(ph.Seats, ps)
			}
			rp.HeatList = append(rp.HeatList, ph)
		}
		pv.Rounds = append(pv.Rounds, rp)
		pv.Counts.Rounds += n
	}
	return pv, nil
}

func entrantName(doc SetupDoc, key string) string {
	for _, e := range doc.Entrants {
		if e.Key == key {
			return e.Callsign
		}
	}
	return key
}

// findPilot resolves an entrant to a local pilot: the sync's own link, then
// the AUFPV member id, then the callsign. nil = a new pilot.
func (s *Service) findPilot(ctx context.Context, l meetingLink, e SetupEntrant, all []core.Pilot) (*core.Pilot, string) {
	byID := func(id string) *core.Pilot {
		pid, err := parseID(id)
		if err != nil {
			return nil
		}
		// Followed through merges: an entrant linked to a pilot merged here since is that pilot now.
		if p, ok := pilots.New(s.d).Resolve(ctx, pid); ok {
			pid = p.ID
		}
		for i := range all {
			if all[i].ID == pid {
				return &all[i]
			}
		}
		return nil
	}
	if id := l.Entrants[e.Key]; id != "" {
		if p := byID(id); p != nil {
			return p, "linked"
		}
	}
	if e.PilotID > 0 {
		if pp, err := s.pilotIDs.Get(ctx, "u"+strconv.Itoa(e.PilotID)); err == nil {
			if p := byID(pp.PilotID); p != nil {
				return p, "platform-id"
			}
		}
	}
	m := matchPilot(all, e.Callsign, 0)
	if m.PilotID == nil {
		return nil, "none"
	}
	return byID(m.PilotID.String()), m.Kind
}

// ---- apply ------------------------------------------------------------------

// ApplyMeeting syncs an AUFPV meeting into this laptop: on first use it
// creates (or links) the event, then makes the classes, pilots, entries and
// rounds. Already synced, it brings in AUFPV's latest copy. Safe to repeat:
// it resumes a sync that was cut off.
func (s *Service) ApplyMeeting(ctx context.Context, remote int, eventID *core.ID) (MeetingSyncState, error) {
	c, err := s.setupClient(ctx)
	if err != nil {
		return MeetingSyncState{}, err
	}
	doc, err := c.MeetingSetup(ctx, remote, "", 0)
	if err != nil {
		return MeetingSyncState{}, err
	}
	s.setupMu.Lock()
	defer s.setupMu.Unlock()
	l, linked := s.linkForRemote(ctx, remote)
	if !linked {
		var ev core.ID
		if eventID != nil {
			if _, err := s.d.Store.GetEvent(ctx, *eventID); err != nil {
				return MeetingSyncState{}, err
			}
			if other, err := s.loadMeetingLink(ctx, *eventID); err == nil && other.RemoteEventID != remote {
				return MeetingSyncState{}, fmt.Errorf("%w (“%s”)", ErrMeetingLinked, other.RemoteName)
			}
			ev = *eventID
		} else {
			open := true // syncing a meeting opens its event, as the sync screen expects
			b := events.CreateBody{Name: doc.Name, Type: core.EventRace, Activate: &open}
			if t, err := time.ParseInLocation("2006-01-02", doc.Date, time.Local); err == nil && doc.Date != "" {
				t = t.Add(9 * time.Hour)
				b.Start = &t
			}
			created, err := events.New(s.d).Create(ctx, b)
			if err != nil {
				return MeetingSyncState{}, fmt.Errorf("create the event: %w", err)
			}
			ev = created.ID
		}
		l = meetingLink{EventID: ev.String(), RemoteEventID: remote, RemoteName: doc.Name, LinkedAt: s.now(),
			Base:     SetupDoc{EventID: doc.EventID, Name: doc.Name, Date: doc.Date, Classes: []SetupClass{}, Entrants: []SetupEntrant{}, Rounds: []SetupRound{}},
			Entrants: map[string]string{}, Classes: map[string]string{}, Rounds: map[string][]string{}}
	}
	l.RemoteName = doc.Name
	l.Target, l.Incoming, l.Conflict = &doc, nil, nil
	if err := s.saveMeetingLink(ctx, l); err != nil {
		return MeetingSyncState{}, err
	}
	if err := s.applyTarget(ctx, &l); err != nil {
		return s.meetingState(ctx, l), err
	}
	return s.meetingState(ctx, l), nil
}

// ApplyIncoming applies AUFPV's pending changes (version must match what the
// director reviewed).
func (s *Service) ApplyIncoming(ctx context.Context, ev core.ID, version int) (MeetingSyncState, error) {
	s.setupMu.Lock()
	defer s.setupMu.Unlock()
	l, err := s.loadMeetingLink(ctx, ev)
	if err != nil {
		return MeetingSyncState{}, err
	}
	if l.Target == nil {
		if l.Incoming == nil {
			return s.meetingState(ctx, l), ErrNothingIncoming
		}
		if version != 0 && l.Incoming.Version != version {
			return s.meetingState(ctx, l), ErrMeetingMoved
		}
		l.Target, l.Incoming = l.Incoming, nil
	}
	l.Conflict, l.ForceMine = nil, false
	if err := s.saveMeetingLink(ctx, l); err != nil {
		return MeetingSyncState{}, err
	}
	err = s.applyTarget(ctx, &l)
	st := s.meetingState(ctx, l)
	if err == nil {
		s.retrySetupPush(ctx, ev)
	}
	return st, err
}

// applyTarget walks Base towards Target one change at a time.
func (s *Service) applyTarget(ctx context.Context, l *meetingLink) error {
	if l.Target == nil {
		return nil
	}
	ev := mustID(l.EventID)
	var notes []string
	for guard := 0; guard < 5000; guard++ {
		ops := DiffSetup(l.Base, *l.Target)
		if len(ops) == 0 {
			t := *l.Target
			l.Base, l.Target = t, nil
			now := s.now()
			l.AppliedAt, l.LastError, l.Skipped = &now, "", notes
			if err := s.saveMeetingLink(ctx, *l); err != nil {
				return err
			}
			s.publishMeeting(ctx, *l)
			return nil
		}
		op := ops[0]
		note, err := s.applyLocal(ctx, ev, l, op)
		if err != nil {
			l.LastError = DescribeChangeIn(s.lang(ctx), op, *l.Target) + ": " + i18n.Localize(s.lang(ctx), err)
			_ = s.saveMeetingLink(ctx, *l)
			s.publishMeeting(ctx, *l)
			return fmt.Errorf("%s: %w", DescribeChange(op, *l.Target), err)
		}
		if note != "" {
			notes = append(notes, note)
		}
		next, err := ApplySetupChanges(l.Base, []SetupChange{op})
		if err != nil {
			return err
		}
		l.Base = next
		if err := s.saveMeetingLink(ctx, *l); err != nil {
			return err
		}
	}
	return errors.New("the meeting setup didn’t settle")
}

// raceUntouchable: a race on the line, running, run or cancelled is never
// changed by a sync.
func raceUntouchable(rc core.Race) bool {
	return rc.Started() || rc.EffectiveStatus() != core.RaceScheduled
}

func (s *Service) localRounds(ctx context.Context, ev core.ID, ids []string) []core.Round {
	rs, _ := s.d.Store.ListRounds(ctx, ev)
	want := map[string]int{}
	for i, id := range ids {
		want[id] = i
	}
	out := make([]core.Round, len(ids))
	n := 0
	for _, r := range rs {
		if i, ok := want[r.ID.String()]; ok {
			out[i] = r
			n++
		}
	}
	keep := out[:0]
	for _, r := range out {
		if r.ID != core.NilID {
			keep = append(keep, r)
		}
	}
	return keep
}

// roundsStarted reports whether any race of these rounds is on the line or run.
func (s *Service) roundsStarted(ctx context.Context, ev core.ID, rds []core.Round) (string, bool) {
	races, _ := s.d.Store.ListRaces(ctx, ev)
	in := map[core.ID]string{}
	for _, r := range rds {
		in[r.ID] = r.Name
	}
	for _, rc := range races {
		if name, ok := in[rc.RoundID]; ok && raceUntouchable(rc) {
			return name, true
		}
	}
	return "", false
}

func videoLocal(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case "hdzero":
		return "hdzero"
	case "dji", "dji-o3", "o3":
		return "dji-o3"
	case "dji-o4", "o4":
		return "dji-o4"
	case "dji-v1", "v1", "dji fpv":
		return "dji-v1"
	case "walksnail", "avatar":
		return "walksnail"
	case "", "analog", "analogue":
		return "analog"
	}
	return "other"
}

func videoRemote(local, base string) string {
	if videoLocal(base) == local {
		return base
	}
	switch local {
	case "hdzero":
		return "HDZero"
	case "dji-o3", "dji-o4", "dji-v1":
		return "DJI"
	case "walksnail":
		return "Walksnail"
	case "analog":
		return "Analog"
	}
	return "Other"
}

func (s *Service) channelFor(ev core.Event, label string) *core.ID {
	if c, ok := resolveChannel(ev, label); ok {
		id := c.ID
		return &id
	}
	return nil
}

// applyLocal makes one change here. A note says what was left alone.
func (s *Service) applyLocal(ctx context.Context, ev core.ID, l *meetingLink, op SetupChange) (string, error) {
	e, err := s.d.Store.GetEvent(ctx, ev)
	if err != nil {
		return "", err
	}
	switch op.Op {
	case OpAddClass, OpUpdateClass:
		return "", s.syncClass(ctx, ev, l, *op.Class)
	case OpAddEntrant, OpUpdateEntrant:
		return s.syncEntrant(ctx, e, l, *op.Entrant, op.Op == OpAddEntrant)
	case OpScratchEntrant, OpRestoreEntrant:
		return s.setEntryStatus(ctx, ev, l, op.Key, op.Op == OpScratchEntrant)
	case OpAddRound:
		return s.addRound(ctx, e, l, *op.Round)
	case OpUpdateRound:
		return s.updateRound(ctx, e, l, *op.Round)
	case OpRemoveRound:
		return s.removeRound(ctx, ev, l, op.Key)
	case OpSetHeats:
		r, ok := l.Target.Round(op.Key)
		if !ok {
			r, _ = l.Base.Round(op.Key)
		}
		r.Heats = op.Heats
		return s.setHeats(ctx, e, l, r)
	}
	return "", nil
}

func (s *Service) syncClass(ctx context.Context, ev core.ID, l *meetingLink, cl SetupClass) error {
	cs := classes.New(s.d)
	if id := l.Classes[cl.Key]; id != "" {
		if cur, err := cs.Get(ctx, mustID(id)); err == nil && cur.EventID == ev {
			if cur.Name != cl.Name {
				return cs.Rename(ctx, cur.ID, cl.Name)
			}
			return nil
		}
	}
	list, err := cs.List(ctx, ev)
	if err != nil {
		return err
	}
	for _, x := range list {
		if strings.EqualFold(strings.TrimSpace(x.Name), cl.Name) {
			l.Classes[cl.Key] = x.ID.String()
			return nil
		}
	}
	name := cl.Name
	created, err := cs.Create(ctx, ev, classes.CreateBody{Name: &name})
	if err != nil {
		return err
	}
	l.Classes[cl.Key] = created.ID.String()
	return nil
}

func (s *Service) registrationFor(ctx context.Context, ev, pilot core.ID) (*registrations.Registration, error) {
	list, err := registrations.New(s.d).List(ctx, ev)
	if err != nil {
		return nil, err
	}
	for i := range list {
		if list[i].PilotID == pilot {
			return &list[i], nil
		}
	}
	return nil, nil
}

func (s *Service) syncEntrant(ctx context.Context, e core.Event, l *meetingLink, en SetupEntrant, add bool) (string, error) {
	all, err := s.d.Store.ListPilots(ctx)
	if err != nil {
		return "", err
	}
	p, how := s.findPilot(ctx, *l, en, all)
	note := ""
	if p == nil {
		created, err := pilots.New(s.d).Create(ctx, dto.Pilot{Name: en.Callsign})
		if err != nil {
			return "", fmt.Errorf("add pilot %s: %w", en.Callsign, err)
		}
		cp, err := s.d.Store.GetPilot(ctx, created.ID)
		if err != nil {
			return "", err
		}
		p = &cp
	} else if how == "ambiguous" {
		note = i18n.T(s.lang(ctx), "More than one pilot is called “{callsign}” — linked to one of them; check it.", "callsign", en.Callsign)
	}
	l.Entrants[en.Key] = p.ID.String()
	if en.PilotID > 0 {
		if err := s.pilotIDs.Put(ctx, "u"+strconv.Itoa(en.PilotID), "", platformPilot{PlatformID: en.PilotID, PilotID: p.ID.String()}); err != nil {
			return "", err
		}
	}
	var classIDs []core.ID
	if id := l.Classes[en.Class]; id != "" {
		classIDs = []core.ID{mustID(id)}
	}
	video := videoLocal(en.Video)
	ch := s.channelFor(e, en.Channel)
	regs := registrations.New(s.d)
	cur, err := s.registrationFor(ctx, e.ID, p.ID)
	if err != nil {
		return "", err
	}
	if cur == nil {
		b := registrations.Body{PilotID: &p.ID, Source: "aufpv", VideoSystem: &video}
		if classIDs != nil {
			b.ClassIDs = &classIDs
		}
		if ch != nil {
			b.ChannelID = ch
		}
		if en.Status == EntrantScratched {
			st := "withdrawn"
			b.Status = &st
		}
		if _, err := regs.Create(ctx, e.ID, b); err != nil {
			return "", fmt.Errorf("enter %s: %w", en.Callsign, err)
		}
		return note, nil
	}
	_, err = regs.Edit(ctx, cur.ID, func(rg *registrations.Registration) {
		if classIDs != nil {
			rg.ClassIDs = classIDs
		}
		rg.VideoSystem = video
		if ch != nil {
			rg.ChannelID = ch
		}
		if add && en.Status == EntrantEntered && rg.Status == "withdrawn" {
			rg.Status = "registered"
		}
		if add && en.Status == EntrantScratched {
			rg.Status = "withdrawn"
		}
	})
	return note, err
}

func (s *Service) setEntryStatus(ctx context.Context, ev core.ID, l *meetingLink, key string, scratch bool) (string, error) {
	id := l.Entrants[key]
	if id == "" {
		return "", nil
	}
	cur, err := s.registrationFor(ctx, ev, mustID(id))
	if err != nil || cur == nil {
		return "", err
	}
	_, err = registrations.New(s.d).Edit(ctx, cur.ID, func(rg *registrations.Registration) {
		switch {
		case scratch:
			rg.Status = "withdrawn"
		case rg.Status == "withdrawn" || rg.Status == "no-show":
			rg.Status = "registered"
		}
	})
	return "", err
}

// stageKind maps a setup stage to a fpv-race-pits stage kind and round type.
func stageKind(r SetupRound) (string, core.EventType) {
	switch r.Stage {
	case StagePractice:
		return meta.KindPractice, core.EventPractice
	case StageFinal:
		return meta.KindFinal, core.EventRace
	case StageTimeTrial:
		return meta.KindQualifying, core.EventTimeTrial
	}
	if r.Format.Kind == FormatTimeTrial {
		return meta.KindQualifying, core.EventTimeTrial
	}
	return meta.KindQualifying, core.EventRace
}

func (s *Service) heatSeats(e core.Event, l *meetingLink, h SetupHeat) []rounds.RacePilotInput {
	var out []rounds.RacePilotInput
	for i, seat := range h.Seats {
		id := l.Entrants[seat.Entrant]
		if id == "" {
			continue
		}
		in := rounds.RacePilotInput{PilotID: mustID(id), Lane: i + 1}
		if ch := s.channelFor(e, seat.Channel); ch != nil {
			in.ChannelID = *ch
		}
		out = append(out, in)
	}
	return out
}

// TimeTrialRequestFor maps a time-trial block of the plan to the time-trial
// generator (the same guided setup the director uses here).
func TimeTrialRequestFor(r SetupRound) rounds.TimeTrialRequest {
	f := r.Format
	b := rounds.TimeTrialRequest{Name: r.Name, Metric: f.Metric, ConsecutiveLaps: f.ConsecutiveLaps, CountBest: f.CountBest,
		PilotsPerHeat: f.PilotsPerHeat, Rounds: f.Attempts}
	if b.Rounds < 1 {
		b.Rounds = 1
	}
	if f.Laps > 0 {
		b.Mode, b.Laps = rounds.TimeTrialLaps, f.Laps
	} else {
		b.Mode, b.WindowMs = rounds.TimeTrialWindow, f.WindowMs
	}
	same := f.FixedPattern
	b.SamePattern = &same
	if b.CountBest > b.Rounds {
		b.CountBest = b.Rounds
	}
	return b
}

func (s *Service) addRound(ctx context.Context, e core.Event, l *meetingLink, r SetupRound) (string, error) {
	if len(l.Rounds[r.Key]) > 0 && len(s.localRounds(ctx, e.ID, l.Rounds[r.Key])) > 0 {
		return s.updateRound(ctx, e, l, r)
	}
	rs := rounds.New(s.d)
	var classID *core.ID
	if id := l.Classes[r.Class]; id != "" {
		cid := mustID(id)
		classID = &cid
	}
	var ids []string
	if r.Format.Kind == FormatTimeTrial || r.Stage == StageTimeTrial {
		b := TimeTrialRequestFor(r)
		b.ClassID = classID
		b.Lang = s.lang(ctx)
		for _, h := range firstHeats(r) {
			if seats := s.heatSeats(e, l, h); len(seats) > 0 {
				b.Heats = append(b.Heats, seats)
			}
		}
		res, err := rs.CreateTimeTrials(ctx, e.ID, b)
		if err != nil {
			return "", err
		}
		for _, rv := range res.Created {
			ids = append(ids, rv.ID.String())
		}
	} else {
		kind, typ := stageKind(r)
		name := r.Name
		rb := rounds.RoundBody{Name: &name, Type: &typ, StageKind: &kind, Settings: roundSettings(r.Format)}
		if classID != nil {
			rb.ClassID = classID
		}
		rd, err := rs.CreateRound(ctx, e.ID, rb)
		if err != nil {
			return "", err
		}
		ids = append(ids, rd.ID.String())
		l.Rounds[r.Key] = ids
		if note, err := s.fillHeats(ctx, e, l, rd, r); err != nil {
			return note, err
		}
	}
	l.Rounds[r.Key] = ids
	if r.ID > 0 {
		ext := r.ID
		for _, rd := range s.localRounds(ctx, e.ID, ids) {
			_ = rs.UpdateRound(ctx, rd.ID, rounds.RoundBody{ExternalID: &ext})
		}
	}
	if r.Format.Kind == FormatFinal && len(r.Heats) == 0 {
		return r.Name + ": build the bracket here once qualifying is done.", nil
	}
	return "", nil
}

func firstHeats(r SetupRound) []SetupHeat { return r.Heats }

func roundSettings(f SetupFormat) *rounds.RoundSettingsBody {
	st := &rounds.RoundSettingsBody{}
	if f.PilotsPerHeat > 0 {
		n := f.PilotsPerHeat
		st.HeatSize = &n
	}
	laps := int(f.Laps)
	st.TargetLaps = &laps
	w := f.WindowMs
	st.TimeLimitMs = &w
	if f.Seeding != "" {
		o := map[string]string{"qualifying-rank": "current-rank", "random": "random", "registration": "registration", "minimise-repeats": "minimise-repeats"}[f.Seeding]
		if o != "" {
			st.Ordering = &o
		}
	}
	return st
}

// fillHeats gives a (non time trial) round its pre-seeded heats, or draws
// them from the entrants for practice and qualifying races.
func (s *Service) fillHeats(ctx context.Context, e core.Event, l *meetingLink, rd core.Round, r SetupRound) (string, error) {
	rs := rounds.New(s.d)
	if len(r.Heats) > 0 {
		for i, h := range r.Heats {
			seats := s.heatSeats(e, l, h)
			num := i + 1
			rid := rd.ID
			body := rounds.RaceBody{RoundID: &rid, Number: &num, Pilots: &seats}
			if _, err := rs.CreateRace(ctx, e.ID, body); err != nil {
				return "", fmt.Errorf("%s heat %d: %w", r.Name, i+1, err)
			}
		}
		return "", nil
	}
	if r.Format.Kind == FormatFinal {
		return "", nil
	}
	g := rounds.GenerateRequest{Lang: s.lang(ctx)}
	if r.Format.PilotsPerHeat > 0 {
		n := r.Format.PilotsPerHeat
		g.HeatSize = &n
	}
	switch r.Format.Seeding {
	case "random":
		g.Method, g.SeedFrom = rounds.MethodRandom, "random"
	case "registration":
		g.Method, g.SeedFrom = rounds.MethodRankedBlocks, "registration"
	case "qualifying-rank":
		g.Method, g.SeedFrom = rounds.MethodSeeded, "qualifying-rank"
	default:
		g.Method, g.SeedFrom = rounds.MethodMinimiseRepeats, "registration"
	}
	if _, err := rs.GenerateHeatsFor(ctx, rd, g); err != nil {
		// No entrants in the class yet: leave the round empty.
		return r.Name + ": no heats yet (" + err.Error() + ")", nil
	}
	return "", nil
}

func (s *Service) updateRound(ctx context.Context, e core.Event, l *meetingLink, r SetupRound) (string, error) {
	rds := s.localRounds(ctx, e.ID, l.Rounds[r.Key])
	if len(rds) == 0 {
		return s.addRound(ctx, e, l, r)
	}
	if name, started := s.roundsStarted(ctx, e.ID, rds); started {
		return fmt.Sprintf("%s has races on the line or run — left as it is here.", name), nil
	}
	rs := rounds.New(s.d)
	kind, typ := stageKind(r)
	isTT := typ == core.EventTimeTrial
	// A time trial block keeps one round per attempt.
	if isTT {
		want := r.Format.Attempts
		if want < 1 {
			want = 1
		}
		for len(rds) > want {
			last := rds[len(rds)-1]
			if races, err := rs.RoundRaces(ctx, last); err == nil {
				if err := rs.DeleteRaces(ctx, races); err != nil {
					return "", err
				}
			}
			if err := rs.DeleteRoundIfEmpty(ctx, last); err != nil {
				return "", err
			}
			rds = rds[:len(rds)-1]
		}
		if len(rds) < want {
			b := TimeTrialRequestFor(r)
			b.Rounds = want - len(rds)
			if b.CountBest > b.Rounds {
				b.CountBest = 0
			}
			if id := l.Classes[r.Class]; id != "" {
				cid := mustID(id)
				b.ClassID = &cid
			}
			no := false
			b.GenerateHeats = &no
			b.Lang = s.lang(ctx)
			b.Name = r.Name + " +"
			res, err := rs.CreateTimeTrials(ctx, e.ID, b)
			if err != nil {
				return "", err
			}
			for _, rv := range res.Created {
				rd, err := rs.FindRound(ctx, rv.ID)
				if err == nil {
					rds = append(rds, rd)
					fixed := rounds.MethodFixed
					_, _ = rs.GenerateHeatsFor(ctx, rd, rounds.GenerateRequest{Method: fixed, Lang: s.lang(ctx)})
				}
			}
		}
	}
	ids := make([]string, 0, len(rds))
	for i, rd := range rds {
		name := r.Name
		if isTT {
			name = fmt.Sprintf("%s %d", r.Name, i+1)
		}
		// One PATCH: name, type, stage kind, class, AUFPV id and settings (0 laps or time limit = unset); the app gives
		// the round's unflown heats the new laps / window and tells everyone.
		b := rounds.RoundBody{Name: &name, Type: &typ, StageKind: &kind, Settings: roundSettings(r.Format)}
		if r.ID > 0 {
			ext := r.ID
			b.ExternalID = &ext
		}
		if id := l.Classes[r.Class]; id != "" {
			cid := mustID(id)
			b.ClassID = &cid
		}
		if err := rs.UpdateRound(ctx, rd.ID, b); err != nil {
			return "", err
		}
		ids = append(ids, rd.ID.String())
	}
	l.Rounds[r.Key] = ids
	if isTT && r.Class != "" {
		if id := l.Classes[r.Class]; id != "" {
			b := TimeTrialRequestFor(r)
			cid := mustID(id)
			b.ClassID = &cid
			_ = rs.SaveTimeTrialRanking(ctx, e.ID, cid, b)
		}
	}
	return "", nil
}

func (s *Service) removeRound(ctx context.Context, ev core.ID, l *meetingLink, key string) (string, error) {
	rds := s.localRounds(ctx, ev, l.Rounds[key])
	if name, started := s.roundsStarted(ctx, ev, rds); started {
		return fmt.Sprintf("%s has races on the line or run — kept here.", name), nil
	}
	rs := rounds.New(s.d)
	for _, rd := range rds {
		if races, err := rs.RoundRaces(ctx, rd); err == nil {
			if err := rs.DeleteRaces(ctx, races); err != nil {
				return "", err
			}
		}
		if err := rs.DeleteRoundIfEmpty(ctx, rd); err != nil {
			return "", err
		}
	}
	delete(l.Rounds, key)
	return "", nil
}

func (s *Service) setHeats(ctx context.Context, e core.Event, l *meetingLink, r SetupRound) (string, error) {
	rds := s.localRounds(ctx, e.ID, l.Rounds[r.Key])
	if len(rds) == 0 {
		return "", nil
	}
	if name, started := s.roundsStarted(ctx, e.ID, rds); started {
		return fmt.Sprintf("%s has races on the line or run — its heats stay as they are here.", name), nil
	}
	rs := rounds.New(s.d)
	targets := rds[:1]
	if r.Format.Kind != FormatTimeTrial || r.Format.FixedPattern {
		targets = rds
	}
	for _, rd := range targets {
		races, err := rs.RoundRaces(ctx, rd)
		if err != nil {
			return "", err
		}
		if err := rs.DeleteRaces(ctx, races); err != nil {
			return "", err
		}
		for i, h := range r.Heats {
			seats := s.heatSeats(e, l, h)
			num, rid := i+1, rd.ID
			body := rounds.RaceBody{RoundID: &rid, Number: &num, Pilots: &seats}
			if r.Format.Laps > 0 {
				laps := r.Format.Laps
				body.TargetLaps = &laps
			}
			if r.Format.WindowMs > 0 {
				w := r.Format.WindowMs
				body.TimeLimitMs = &w
			}
			if _, err := rs.CreateRace(ctx, e.ID, body); err != nil {
				return "", fmt.Errorf("%s heat %d: %w", rd.Name, i+1, err)
			}
		}
	}
	return "", nil
}

// ---- local → AUFPV ------------------------------------------------------------

// buildLocalDoc reads the event back into a setup on top of Base.
func (s *Service) buildLocalDoc(ctx context.Context, l meetingLink) (SetupDoc, error) {
	ev := mustID(l.EventID)
	e, err := s.d.Store.GetEvent(ctx, ev)
	if err != nil {
		return SetupDoc{}, err
	}
	d := l.Base.Clone()
	classKey := map[string]string{}
	for k, id := range l.Classes {
		classKey[id] = k
	}
	if list, err := classes.New(s.d).List(ctx, ev); err == nil {
		for _, c := range list {
			if classKey[c.ID.String()] != "" {
				continue
			}
			k := "f-" + keyID(c.ID)
			classKey[c.ID.String()] = k
			if d.class(k) < 0 {
				d.Classes = append(d.Classes, SetupClass{Key: k, Name: c.Name})
			}
		}
	}
	pilotKey := map[string]string{}
	for k, id := range l.Entrants {
		pilotKey[id] = k
	}
	regs, err := registrations.New(s.d).List(ctx, ev)
	if err != nil {
		return SetupDoc{}, err
	}
	seen := map[string]bool{}
	for _, rg := range regs {
		key := pilotKey[rg.PilotID.String()]
		if key == "" {
			key = "f-" + keyID(rg.PilotID)
			pilotKey[rg.PilotID.String()] = key
		}
		seen[key] = true
		i := d.entrant(key)
		if i < 0 {
			name := ""
			if p, err := s.d.Store.GetPilot(ctx, rg.PilotID); err == nil {
				name = p.Name
			}
			if name == "" {
				continue
			}
			d.Entrants = append(d.Entrants, SetupEntrant{Key: key, Callsign: name, Status: EntrantEntered, Source: "field"})
			i = len(d.Entrants) - 1
		}
		en := &d.Entrants[i]
		if len(rg.ClassIDs) > 0 {
			if k := classKey[rg.ClassIDs[0].String()]; k != "" {
				in := false
				for _, c := range rg.ClassIDs {
					if classKey[c.String()] == en.Class {
						in = true
					}
				}
				if !in {
					en.Class = k
				}
			}
		}
		en.Video = videoRemote(rg.VideoSystem, en.Video)
		if rg.ChannelID != nil {
			if c, ok := core.ChannelByID(*rg.ChannelID); ok {
				lbl := c.BandChannelText()
				if !strings.EqualFold(lbl, en.Channel) {
					if cur, ok := resolveChannel(e, en.Channel); !ok || cur.ID != c.ID {
						en.Channel = lbl
					}
				}
			}
		}
		en.Status = EntrantEntered
		if rg.Status == "withdrawn" || rg.Status == "no-show" {
			en.Status = EntrantScratched
		}
	}
	for i := range d.Entrants {
		if !seen[d.Entrants[i].Key] {
			d.Entrants[i].Status = EntrantScratched
		}
	}

	// Rounds.
	all, err := s.d.Store.ListRounds(ctx, ev)
	if err != nil {
		return SetupDoc{}, err
	}
	meta.SortRounds(all)
	races, _ := s.d.Store.ListRaces(ctx, ev)
	byRound := map[core.ID][]core.Race{}
	for _, rc := range races {
		byRound[rc.RoundID] = append(byRound[rc.RoundID], rc)
	}
	for k := range byRound {
		sort.Slice(byRound[k], func(i, j int) bool { return byRound[k][i].Number < byRound[k][j].Number })
	}
	settings, _ := meta.EventRounds(ctx, s.d.Store, ev)
	stages, _ := meta.StagesByID(ctx, s.d.Store, ev)
	exists := map[string]core.Round{}
	for _, rd := range all {
		exists[rd.ID.String()] = rd
	}
	mapped := map[string]bool{}
	heatsOf := func(rd core.Round) []SetupHeat {
		var hs []SetupHeat
		for _, rc := range byRound[rd.ID] {
			h := SetupHeat{Seats: []SetupSeat{}}
			for _, p := range rc.Pilots {
				k := pilotKey[p.PilotID.String()]
				if k == "" || d.entrant(k) < 0 {
					continue
				}
				lbl := ""
				if c, ok := core.ChannelByID(p.ChannelID); ok {
					lbl = c.BandChannelText()
				}
				h.Seats = append(h.Seats, SetupSeat{Entrant: k, Channel: lbl})
			}
			hs = append(hs, h)
		}
		return hs
	}
	overlay := func(f SetupFormat, rd core.Round, n int) SetupFormat {
		m := settings[rd.ID]
		if m.HeatSize > 0 {
			f.PilotsPerHeat = m.HeatSize
		}
		f.Laps, f.WindowMs = 0, 0
		// No lap target (a time trial on the clock is -1 here) is 0 laps on the club platform, as it always was.
		if m.TargetLaps != nil && *m.TargetLaps > 0 {
			f.Laps = *m.TargetLaps
		}
		if m.TimeLimitMs != nil {
			f.WindowMs = *m.TimeLimitMs
		}
		if f.Kind == FormatTimeTrial {
			f.Attempts = n
			if f.CountBest > n {
				f.CountBest = n
			}
		}
		return f
	}
	kept := d.Rounds[:0]
	for _, r := range d.Rounds {
		var rds []core.Round
		for _, id := range l.Rounds[r.Key] {
			if rd, ok := exists[id]; ok {
				rds = append(rds, rd)
				mapped[id] = true
			}
		}
		if len(rds) == 0 {
			if len(l.Rounds[r.Key]) == 0 && r.Format.Kind == FormatFinal {
				kept = append(kept, r) // not made here yet
			}
			continue // deleted here
		}
		sort.SliceStable(rds, func(i, j int) bool { return rds[i].Order < rds[j].Order })
		r.Format = overlay(r.Format, rds[0], len(rds))
		if r.Format.Kind != FormatTimeTrial && rds[0].Name != "" {
			r.Name = rds[0].Name
		}
		if k := classKey[rds[0].ClassID.String()]; rds[0].ClassID != core.NilID && k != "" {
			r.Class = k
		}
		if len(byRound[rds[0].ID]) > 0 || len(r.Heats) > 0 {
			r.Heats = heatsOf(rds[0])
		}
		kept = append(kept, r)
	}
	d.Rounds = kept
	for _, rd := range all {
		if mapped[rd.ID.String()] {
			continue
		}
		kind := meta.RoundKind(rd, stages, settings[rd.ID])
		r := SetupRound{Key: "f-" + keyID(rd.ID), Name: dto.RoundName(rd), Class: classKey[rd.ClassID.String()]}
		switch {
		case kind == meta.KindPractice:
			r.Stage, r.Format.Kind = StagePractice, FormatPractice
		case meta.IsFinalsKind(kind):
			r.Stage, r.Format.Kind = StageFinal, FormatFinal
		case rd.Type == core.EventTimeTrial:
			r.Stage, r.Format.Kind = StageTimeTrial, FormatTimeTrial
		default:
			r.Stage, r.Format.Kind = StageQualifying, FormatRace
		}
		r.Format = overlay(r.Format, rd, 1)
		if r.Format.Kind == FormatTimeTrial {
			r.Format.FixedPattern = true
		}
		r.Heats = heatsOf(rd)
		d.Rounds = append(d.Rounds, r)
	}
	return d, nil
}

// localChanges is what the field changed since Base.
func (s *Service) localChanges(ctx context.Context, l meetingLink) ([]SetupChange, SetupDoc, error) {
	local, err := s.buildLocalDoc(ctx, l)
	if err != nil {
		return nil, SetupDoc{}, err
	}
	return DiffSetup(l.Base, local), local, nil
}

// queueSetupIfChanged queues a push when the field changed the meeting.
func (s *Service) queueSetupIfChanged(ctx context.Context, ev core.ID) {
	s.setupMu.Lock()
	l, err := s.loadMeetingLink(ctx, ev)
	if err != nil || l.Target != nil {
		s.setupMu.Unlock()
		return
	}
	ops, _, err := s.localChanges(ctx, l)
	s.setupMu.Unlock()
	if err != nil || len(ops) == 0 {
		return
	}
	if _, err := s.Enqueue(ctx, KindSetup, ev, core.NilID, nil); err != nil {
		s.log.Warn("aufpv: queue meeting setup", "err", err)
	}
	s.publishMeetingID(ctx, ev)
}

// QueueMeetingSync queues a push of the field's setup changes for ev now
// (normally the bus watcher does this, debounced).
func (s *Service) QueueMeetingSync(ctx context.Context, ev core.ID) { s.queueSetupIfChanged(ctx, ev) }

// retrySetupPush re-queues a push that waited on the director.
func (s *Service) retrySetupPush(ctx context.Context, ev core.ID) {
	items, _ := s.queue.List(ctx, "")
	for _, it := range items {
		if it.Kind == KindSetup && it.EventID != nil && *it.EventID == ev.String() && it.Status == StatusFailed {
			_ = s.queue.Delete(ctx, it.ID)
		}
	}
	go s.queueSetupIfChanged(context.WithoutCancel(ctx), ev)
}

// sendSetup sends the field's changes for one event.
func (s *Service) sendSetup(ctx context.Context, c *Client, it QueueItem) (int64, bool, error) {
	if it.EventID == nil {
		return 0, true, nil
	}
	ev, err := parseID(*it.EventID)
	if err != nil {
		return 0, true, nil
	}
	s.setupMu.Lock()
	defer s.setupMu.Unlock()
	for attempt := 0; attempt < 3; attempt++ {
		l, err := s.loadMeetingLink(ctx, ev)
		if err != nil {
			return 0, true, nil // no longer synced: nothing to send
		}
		if l.Target != nil {
			return 0, false, errors.New("an AUFPV sync is still being applied here")
		}
		ops, _, err := s.localChanges(ctx, l)
		if err != nil {
			return 0, false, err
		}
		if len(ops) == 0 {
			return 0, true, nil
		}
		ifMatch := l.Base.ETag()
		if l.Incoming != nil {
			remote := DiffSetup(l.Base, *l.Incoming)
			if both := Overlap(ChangeKeys(ops), ChangeKeys(remote)); len(both) > 0 && !l.ForceMine {
				msg := s.conflict(ctx, &l, both)
				return 0, false, &setupConflictErr{msg: msg}
			}
			ifMatch = l.Incoming.ETag()
		}
		st, _ := s.load(ctx)
		device := s.opt.Hostname()
		if st.Credential != nil && st.Credential.ComputerName != "" {
			device = st.Credential.ComputerName
		}
		doc, err := c.PatchMeetingSetup(ctx, l.RemoteEventID, ifMatch, SetupPatch{Changes: ops, Device: device})
		var cf *SetupConflictError
		if errors.As(err, &cf) {
			cur := cf.Current
			if cur.Version > l.Base.Version {
				l.Incoming = &cur
			}
			if err := s.saveMeetingLink(ctx, l); err != nil {
				return 0, false, err
			}
			continue // check for overlap against AUFPV's copy, then try again
		}
		if err != nil {
			return 0, false, err
		}
		for _, op := range ops {
			if !strings.HasPrefix(op.Key, "f-") {
				continue
			}
			switch op.Op {
			case OpAddEntrant:
				for id, k := range s.reverseEntrants(ctx, l) {
					if k == op.Key {
						l.Entrants[op.Key] = id
					}
				}
			case OpAddClass:
				if list, err := classes.New(s.d).List(ctx, ev); err == nil {
					for _, c := range list {
						if "f-"+keyID(c.ID) == op.Key {
							l.Classes[op.Key] = c.ID.String()
						}
					}
				}
			case OpAddRound:
				if rs, err := s.d.Store.ListRounds(ctx, ev); err == nil {
					for _, rd := range rs {
						if "f-"+keyID(rd.ID) == op.Key {
							l.Rounds[op.Key] = []string{rd.ID.String()}
						}
					}
				}
			}
		}
		if l.Incoming == nil || l.Incoming.Version < doc.Version && len(DiffSetup(mustApply(l.Base, ops), doc)) == 0 {
			l.Base, l.Incoming = doc, nil
		} else {
			// AUFPV's own changes still wait for review: they are still the website's, even though
			// our PATCH stamped the latest version "from the field laptop".
			next := doc
			if l.Incoming != nil {
				next.UpdatedBy, next.UpdatedAt = l.Incoming.UpdatedBy, l.Incoming.UpdatedAt
			}
			l.Base, l.Incoming = mustApply(l.Base, ops), &next
		}
		l.Conflict, l.ForceMine = nil, false
		now := s.now()
		l.CheckedAt = &now
		if err := s.saveMeetingLink(ctx, l); err != nil {
			return 0, false, err
		}
		s.publishMeeting(ctx, l)
		return int64(len(ops)), false, nil
	}
	return 0, false, errors.New("AUFPV kept changing the meeting — try again in a moment")
}

func mustApply(d SetupDoc, ops []SetupChange) SetupDoc {
	out, err := ApplySetupChanges(d, ops)
	if err != nil {
		return d
	}
	return out
}

// reverseEntrants maps pilot id → entrant key for registrations here,
// including late entries ("f-…").
func (s *Service) reverseEntrants(ctx context.Context, l meetingLink) map[string]string {
	out := map[string]string{}
	for k, id := range l.Entrants {
		out[id] = k
	}
	if regs, err := registrations.New(s.d).List(ctx, mustID(l.EventID)); err == nil {
		for _, rg := range regs {
			if out[rg.PilotID.String()] == "" {
				out[rg.PilotID.String()] = "f-" + keyID(rg.PilotID)
			}
		}
	}
	return out
}

func (s *Service) conflict(ctx context.Context, l *meetingLink, keys []string) string {
	var items []string
	for _, k := range keys {
		kind, key, _ := strings.Cut(k, ":")
		switch kind {
		case "entrant":
			if e, ok := l.Base.Entrant(key); ok {
				items = append(items, e.Callsign+"’s entry")
			} else if l.Incoming != nil {
				if e, ok := l.Incoming.Entrant(key); ok {
					items = append(items, e.Callsign+"’s entry")
				}
			}
		case "round":
			if r, ok := l.Base.Round(key); ok {
				items = append(items, r.Name)
			} else if l.Incoming != nil {
				if r, ok := l.Incoming.Round(key); ok {
					items = append(items, r.Name)
				}
			}
		case "class":
			items = append(items, "class "+l.Base.ClassName(key))
		}
	}
	by := ""
	if l.Incoming != nil {
		by = l.Incoming.UpdatedBy
	}
	msg := "AUFPV changed " + strings.Join(items, ", ") + " too"
	if by != "" {
		msg += " (" + by + ")"
	}
	msg += ". Choose whose version to keep."
	l.Conflict = &MeetingConflict{Message: msg, Items: items, By: by, At: s.now()}
	_ = s.saveMeetingLink(ctx, *l)
	s.publishMeeting(ctx, *l)
	return msg
}

// ResolveConflict settles a clash: keep "mine" (send the field's changes over
// AUFPV's) or "aufpv" (apply AUFPV's copy here; other field changes still go up).
func (s *Service) ResolveConflict(ctx context.Context, ev core.ID, keep string) (MeetingSyncState, error) {
	switch keep {
	case "aufpv":
		return s.ApplyIncoming(ctx, ev, 0)
	case "mine":
		s.setupMu.Lock()
		l, err := s.loadMeetingLink(ctx, ev)
		if err != nil {
			s.setupMu.Unlock()
			return MeetingSyncState{}, err
		}
		l.ForceMine, l.Conflict = true, nil
		err = s.saveMeetingLink(ctx, l)
		s.setupMu.Unlock()
		if err != nil {
			return MeetingSyncState{}, err
		}
		s.retrySetupPush(ctx, ev)
		return s.meetingState(ctx, l), nil
	}
	return MeetingSyncState{}, fmt.Errorf("keep must be mine or aufpv")
}

// CheckMeeting asks AUFPV for its latest copy now (wait = long-poll seconds).
func (s *Service) CheckMeeting(ctx context.Context, ev core.ID, wait int) (MeetingSyncState, error) {
	c, err := s.setupClient(ctx)
	if err != nil {
		return MeetingSyncState{}, err
	}
	l, err := s.loadMeetingLink(ctx, ev)
	if err != nil {
		return MeetingSyncState{}, err
	}
	known := l.Base
	if l.Incoming != nil {
		known = *l.Incoming
	}
	doc, err := c.MeetingSetup(ctx, l.RemoteEventID, known.ETag(), wait)
	s.setupMu.Lock()
	defer s.setupMu.Unlock()
	l, lerr := s.loadMeetingLink(ctx, ev)
	if lerr != nil {
		return MeetingSyncState{}, lerr
	}
	now := s.now()
	l.CheckedAt = &now
	switch {
	case errors.Is(err, ErrSetupNotModified):
	case err != nil:
		return s.meetingState(ctx, l), err
	case doc.Version > l.Base.Version && (l.Incoming == nil || doc.Version > l.Incoming.Version):
		if len(DiffSetup(l.Base, doc)) == 0 {
			l.Base, l.Incoming = doc, nil
		} else {
			l.Incoming = &doc
		}
	}
	if err := s.saveMeetingLink(ctx, l); err != nil {
		return MeetingSyncState{}, err
	}
	s.publishMeeting(ctx, l)
	return s.meetingState(ctx, l), nil
}

// UnlinkMeeting stops syncing an event (nothing here is deleted).
func (s *Service) UnlinkMeeting(ctx context.Context, ev core.ID) error {
	s.setupMu.Lock()
	defer s.setupMu.Unlock()
	if _, err := s.loadMeetingLink(ctx, ev); err != nil {
		return err
	}
	if err := s.syncs.Delete(ctx, ev.String()); err != nil {
		return err
	}
	items, _ := s.queue.List(ctx, "")
	for _, it := range items {
		if it.Kind == KindSetup && it.EventID != nil && *it.EventID == ev.String() && it.Status != StatusSent {
			_ = s.queue.Delete(ctx, it.ID)
		}
	}
	s.d.Bus.PublishScoped("sync.meeting-setup", bus.Scope{EventID: ev.String()}, map[string]any{"eventId": ev, "linked": false})
	return nil
}

// MeetingState returns an event's sync state.
func (s *Service) MeetingState(ctx context.Context, ev core.ID) (MeetingSyncState, error) {
	l, err := s.loadMeetingLink(ctx, ev)
	if err != nil {
		return MeetingSyncState{}, err
	}
	return s.meetingState(ctx, l), nil
}

func (s *Service) meetingState(ctx context.Context, l meetingLink) MeetingSyncState {
	st := MeetingSyncState{EventID: mustID(l.EventID), RemoteEventID: l.RemoteEventID, RemoteName: l.RemoteName, Version: l.Base.Version,
		Rounds: len(l.Base.Rounds), LinkedAt: l.LinkedAt, AppliedAt: l.AppliedAt, CheckedAt: l.CheckedAt, Applying: l.Target != nil,
		Conflict: l.Conflict, Skipped: l.Skipped, PendingChanges: []MeetingChange{}}
	if st.Skipped == nil {
		st.Skipped = []string{}
	}
	for _, e := range l.Base.Entrants {
		if e.Status == EntrantEntered {
			st.Entrants++
		}
	}
	if l.LastError != "" {
		e := l.LastError
		st.LastError = &e
	}
	if l.Incoming != nil {
		st.Incoming = &MeetingIncoming{Version: l.Incoming.Version, UpdatedBy: l.Incoming.UpdatedBy, UpdatedAt: l.Incoming.UpdatedAt,
			Changes: s.describeChanges(ctx, l, l.Base, *l.Incoming)}
	}
	st.Ready = s.ready(ctx, l)
	if l.Target == nil {
		if ops, local, err := s.localChanges(ctx, l); err == nil {
			for _, op := range ops {
				st.PendingChanges = append(st.PendingChanges, MeetingChange{Op: op.Op, Key: op.Key, Description: DescribeChangeIn(s.lang(ctx), op, local)})
			}
		}
	}
	return st
}

// describeChanges lists AUFPV's changes, marking those a started round blocks.
func (s *Service) describeChanges(ctx context.Context, l meetingLink, from, to SetupDoc) []MeetingChange {
	out := []MeetingChange{}
	ev := mustID(l.EventID)
	lang := s.lang(ctx)
	for _, op := range DiffSetup(from, to) {
		mc := MeetingChange{Op: op.Op, Key: op.Key, Description: DescribeChangeIn(lang, op, to)}
		if op.Op == OpUpdateRound || op.Op == OpRemoveRound || op.Op == OpSetHeats {
			if name, started := s.roundsStarted(ctx, ev, s.localRounds(ctx, ev, l.Rounds[op.Key])); started {
				mc.Skipped, mc.Reason = true, i18n.T(lang, "{round} has races on the line or run, so it stays as it is here.", "round", name)
			}
		}
		out = append(out, mc)
	}
	return out
}

func (s *Service) publishMeeting(ctx context.Context, l meetingLink) {
	st := s.meetingState(ctx, l)
	s.d.Bus.PublishScoped("sync.meeting-setup", bus.Scope{EventID: l.EventID}, st)
}

func (s *Service) publishMeetingID(ctx context.Context, ev core.ID) {
	if l, err := s.loadMeetingLink(ctx, ev); err == nil {
		s.publishMeeting(ctx, l)
	}
}

func (s *Service) hasMeetingLink(ctx context.Context, ev core.ID) bool {
	_, err := s.syncs.Get(ctx, ev.String())
	return err == nil
}

// setupPollLoop long-polls AUFPV for setup changes of every synced meeting
// and resumes an interrupted apply.
func (s *Service) setupPollLoop(ctx context.Context) {
	backoff := time.Second
	for ctx.Err() == nil {
		changed := s.linkChanged()
		st, err := s.load(ctx)
		links, _ := s.syncs.List(ctx, "")
		if err != nil || !st.linked() || !st.Enabled || st.Rejected || len(links) == 0 {
			select {
			case <-ctx.Done():
				return
			case <-changed:
			case <-time.After(30 * time.Second):
			}
			continue
		}
		wait := s.opt.PollWait
		if len(links) > 1 {
			wait = 0
		}
		failed := false
		for _, l := range links {
			ev := mustID(l.EventID)
			if l.Target != nil {
				s.setupMu.Lock()
				if cur, err := s.loadMeetingLink(ctx, ev); err == nil {
					_ = s.applyTarget(ctx, &cur)
				}
				s.setupMu.Unlock()
			}
			pctx, cancel := context.WithCancel(ctx)
			go func() {
				select {
				case <-changed:
					cancel()
				case <-pctx.Done():
				}
			}()
			_, err := s.CheckMeeting(pctx, ev, wait)
			cancel()
			if err != nil && ctx.Err() == nil {
				failed = true
			}
		}
		if !failed {
			backoff = time.Second
			if wait == 0 {
				select {
				case <-ctx.Done():
					return
				case <-changed:
				case <-time.After(20 * time.Second):
				}
			}
			continue
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-time.After(backoff):
		}
		if backoff *= 2; backoff > 30*time.Second {
			backoff = 30 * time.Second
		}
	}
}

// setupTopic reports bus topics that can change a synced meeting's setup.
func setupTopic(topic string) bool {
	for _, p := range []string{"registration.", "event.", "pilot.", "round", "heat."} {
		if strings.HasPrefix(topic, p) {
			return true
		}
	}
	return false
}

// ready counts what the event has to race with: entered pilots, classes,
// time-trial rounds, rounds and heats, and the first heat race control runs.
func (s *Service) ready(ctx context.Context, l meetingLink) MeetingReady {
	ev := mustID(l.EventID)
	var r MeetingReady
	if regs, err := registrations.New(s.d).List(ctx, ev); err == nil {
		for _, rg := range regs {
			if rg.Status != "withdrawn" && rg.Status != "no-show" {
				r.Pilots++
			}
		}
	}
	if cl, err := classes.New(s.d).List(ctx, ev); err == nil {
		r.Classes = len(cl)
	}
	rds, _ := s.d.Store.ListRounds(ctx, ev)
	meta.SortRounds(rds)
	races, _ := s.d.Store.ListRaces(ctx, ev)
	byRound := map[core.ID][]core.Race{}
	for _, rc := range races {
		byRound[rc.RoundID] = append(byRound[rc.RoundID], rc)
	}
	for _, rd := range rds {
		r.Rounds++
		if rd.Type == core.EventTimeTrial {
			r.TimeTrialRounds++
		}
		list := byRound[rd.ID]
		sort.Slice(list, func(i, j int) bool { return list[i].Number < list[j].Number })
		r.Heats += len(list)
		for _, rc := range list {
			if r.FirstRaceID == nil && !raceUntouchable(rc) && len(rc.Pilots) > 0 {
				id := rc.ID
				r.FirstRaceID, r.FirstRace = &id, fmt.Sprintf("%s · Heat %d", dto.RoundName(rd), rc.Number)
			}
		}
	}
	lang := s.lang(ctx)
	parts := []string{i18n.T(lang, "{count, plural, one {# pilot} other {# pilots}}", "count", r.Pilots)}
	if r.TimeTrialRounds > 0 {
		parts = append(parts, i18n.T(lang, "{count, plural, one {# time-trial round} other {# time-trial rounds}}", "count", r.TimeTrialRounds))
	}
	if other := r.Rounds - r.TimeTrialRounds; other > 0 {
		parts = append(parts, i18n.T(lang, "{count, plural, one {# other round} other {# other rounds}}", "count", other))
	}
	parts = append(parts, i18n.T(lang, "{count, plural, one {# heat} other {# heats}}", "count", r.Heats))
	r.Summary = i18n.T(lang, "Ready to race: {summary}", "summary", strings.Join(parts, " · "))
	return r
}
