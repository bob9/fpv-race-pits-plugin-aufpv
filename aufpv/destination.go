package aufpv

// AUFPV as a "Results go to" destination (docs/plugins/aufpv-extraction.md, owner decision 1 Dec): one tick per
// connected destination on an event, shown when two or more are connected. The tick is the event's AUFPV link's
// "publish automatically" (EventLink.AutoPush), so the AUFPV page's own switch and the tick never disagree. Unticked:
// nothing of the event goes to AUFPV. Laptop first: a laptop signed in (or keyed) to AUFPV posts the event itself and
// tells the club website so (one sender), which never forwards it.

import (
	"context"
	"errors"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// DestinationKey is AUFPV's results destination key (the same key the AUFPV plugin declares, so the per-event choice
// carries over when the plugin takes over from the built-in).
const DestinationKey = "au.org.aufpv.platform/aufpv"

// DestinationConnected: the plugin is on and this laptop can send to AUFPV.
func (s *Service) DestinationConnected(ctx context.Context) bool { return s.Active() && s.Linked(ctx) }

// DestinationLabel names the destination for an event: "Riverside FPV · AUFPV" (the event's club, else the live one).
func (s *Service) DestinationLabel(ctx context.Context, eventID string) string {
	name := ""
	if ev, err := parseID(eventID); err == nil {
		if ec, ok := s.eventClubOf(ctx, ev); ok {
			name = ec.ClubName
		}
	}
	if name == "" {
		if st, err := s.load(ctx); err == nil && st.linked() {
			name = st.Credential.ClubName
		}
	}
	if strings.TrimSpace(name) == "" {
		return "AUFPV"
	}
	return name + " · AUFPV"
}

// ResultsChosen reports whether an event's results go to AUFPV (its link's "publish automatically"; no link: yes).
func (s *Service) ResultsChosen(ctx context.Context, eventID string) bool {
	ev, err := parseID(eventID)
	if err != nil {
		return false
	}
	links, err := s.EventLinks(ctx, ev)
	if err != nil {
		return true
	}
	for _, l := range links {
		if l.PlatformID == PlatformID {
			return l.AutoPush
		}
	}
	return true
}

// ChooseResults sends (or stops sending) an event's results to AUFPV.
func (s *Service) ChooseResults(ctx context.Context, eventID string, on bool) error {
	ev, err := parseID(eventID)
	if err != nil {
		return err
	}
	l := EventLink{PlatformID: PlatformID, AutoPush: on, Visible: true}
	if links, err := s.EventLinks(ctx, ev); err == nil {
		for _, x := range links {
			if x.PlatformID == PlatformID {
				l = x
				l.AutoPush = on
			}
		}
	}
	if _, err := s.SetEventLink(ctx, ev, l); err != nil {
		return err
	}
	if on {
		if a, err := s.activeEvent(ctx); err == nil && a == ev {
			s.queueActiveEvent(ctx, KindSnapshot)
		}
	}
	return nil
}

func (s *Service) activeEvent(ctx context.Context) (core.ID, error) {
	ev, _ := s.openEventClub(ctx)
	return ev, nil
}

// ClubEventOf is the AUFPV club event an event was set up from ("" = none): its pilots are that competition's
// registrations, so another site's copy of it is results only.
func (s *Service) ClubEventOf(ctx context.Context, ev core.ID) string {
	links, err := s.EventLinks(ctx, ev)
	if err != nil {
		return ""
	}
	for _, l := range links {
		if l.PlatformID == PlatformID && l.ClubEventID != nil {
			return *l.ClubEventID
		}
	}
	return ""
}

// SendNow sends the event's results and laps to AUFPV again, now (Send now on the event's sync details): the whole
// event as one snapshot. queued: it waits (no internet, or AUFPV busy) and goes by itself; msg says why.
func (s *Service) SendNow(ctx context.Context, eventID string) (queued bool, msg string, err error) {
	ev, err := parseID(eventID)
	if err != nil {
		return false, "", err
	}
	it, err := s.Enqueue(ctx, KindSnapshot, ev, core.NilID, nil)
	if err != nil {
		return false, "Couldn’t queue it: " + err.Error(), err
	}
	s.Flush(ctx)
	items, err := s.queue.List(ctx, "")
	if err != nil {
		return true, "", nil
	}
	for _, q := range items {
		if q.ID != it.ID {
			continue
		}
		last := ""
		if q.LastError != nil {
			last = *q.LastError
		}
		switch q.Status {
		case StatusPending, StatusSending:
			if last == "" {
				last = "It goes by itself when the internet is back."
			}
			return true, last, nil
		case StatusFailed:
			if last == "" {
				last = "AUFPV didn’t take it."
			}
			return false, last, errSendFailed
		}
	}
	return false, "", nil
}

var errSendFailed = errors.New("AUFPV didn’t take it")
