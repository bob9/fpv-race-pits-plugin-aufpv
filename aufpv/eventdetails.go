package aufpv

// Event details follow to AUFPV.
//
// An event this app made on an AUFPV club (Create it there, or New event for the club) keeps its title, dates, times,
// description and venue in step there: 5 s after the last edit here the details are re-sent by the app's event id
// (POST /dronedash/v2/events updates the same event, never a copy), through the upload queue, so without internet they
// wait here and go when it's back. An event the club made on AUFPV (one this app only set up from it) is left as the
// club made it: AUFPV's event must carry this app's event id.

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
)

// KindEventDetails is a queued "send the event's details" (title, dates, times, description, venue).
const KindEventDetails = "event-details"

// detailFields are the event fields AUFPV keeps (dto.EntityChange.ChangedFields of an event update).
var detailFields = map[string]bool{"name": true, "start": true, "end": true, "description": true, "location": true, "timeZone": true}

// detailsChanged reports an event update that changed something AUFPV shows.
func detailsChanged(data json.RawMessage) bool {
	var c dto.EntityChange
	if json.Unmarshal(data, &c) != nil || c.Kind != "event" {
		return false
	}
	for _, f := range c.ChangedFields {
		if detailFields[f] {
			return true
		}
	}
	return false
}

// splitVenue splits the event's location ("Bill Brown Sports Reserve, 411 Roghan Rd, Fitzgibbon QLD 4018") into the
// venue's name and its address.
func splitVenue(location string) (venue, address string) {
	location = strings.Join(strings.Fields(location), " ")
	if location == "" {
		return "", ""
	}
	venue, address, _ = strings.Cut(location, ",")
	return strings.TrimSpace(venue), strings.TrimSpace(address)
}

// clockOf is a time of day as AUFPV writes it ("9:00 AM"), in the event's time zone; "" at midnight (no time set).
func clockOf(t time.Time, tz string) string {
	if t.IsZero() {
		return ""
	}
	if loc, err := time.LoadLocation(tz); tz != "" && err == nil {
		t = t.In(loc)
	}
	if t.Hour() == 0 && t.Minute() == 0 {
		return ""
	}
	return t.Format("3:04 PM")
}

// eventIn is the app event as AUFPV's event: title, dates, times, description and venue, by the app's event id.
func eventIn(ev core.ID, e core.Event) CreateEventIn {
	in := CreateEventIn{AppEventID: ev.String(), Title: e.Name, Date: dayOf(e)}
	if !e.End.IsZero() && e.End.Format("2006-01-02") != in.Date {
		in.EndDate = e.End.Format("2006-01-02")
	}
	if d := strings.TrimSpace(e.Description); d != "" {
		in.Description = &d
	}
	in.StartTime = clockOf(e.Start, e.TimeZone)
	if !e.End.IsZero() && e.End.After(e.Start) {
		in.EndTime = clockOf(e.End, e.TimeZone)
	}
	in.Venue, in.Address = splitVenue(e.Location)
	return in
}

// pastEvent reports an event whose day is before today (where it is): pilots can't register for it any more.
func (s *Service) pastEvent(e core.Event) bool {
	day := e.Start
	if !e.End.IsZero() && e.End.After(day) {
		day = e.End
	}
	if day.IsZero() {
		return false
	}
	loc := time.Local
	if l, err := time.LoadLocation(e.TimeZone); e.TimeZone != "" && err == nil {
		loc = l
	}
	return day.In(loc).Format("2006-01-02") < s.now().In(loc).Format("2006-01-02")
}

// observeDetails notes an event whose details changed: sent 5 s after the last change (one send for a burst of edits).
func (s *Service) observeDetails(ctx context.Context, ev core.ID) {
	if s.clubEventOf(ctx, ev) == 0 {
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	s.detailsDirty[ev] = true
	if s.detailsTimer != nil {
		s.detailsTimer.Stop()
	}
	s.detailsTimer = s.clk.AfterFunc(s.opt.DetailsDebounce, func() { s.flushDetails(ctx) })
}

func (s *Service) flushDetails(ctx context.Context) {
	s.mu.Lock()
	dirty := s.detailsDirty
	s.detailsDirty, s.detailsTimer = map[core.ID]bool{}, nil
	s.mu.Unlock()
	for ev := range dirty {
		if _, err := s.Enqueue(ctx, KindEventDetails, ev, core.NilID, nil); err != nil {
			s.log.Warn("aufpv: queue event details", "err", err)
		}
	}
}

// sendEventDetails re-sends the event's details to its AUFPV event, when AUFPV's event is this app's (it carries the
// app's event id). nothing: there was nothing to send (not linked, or the club's own event).
func (s *Service) sendEventDetails(ctx context.Context, c *Client, it QueueItem) (size int64, nothing bool, err error) {
	if it.EventID == nil {
		return 0, true, nil
	}
	ev, err := parseID(*it.EventID)
	if err != nil {
		return 0, true, nil
	}
	e, err := s.d.Store.GetEvent(ctx, ev)
	if err != nil {
		return 0, true, nil // deleted here since: nothing to send
	}
	site := s.clubEventOf(ctx, ev)
	if site == 0 {
		return 0, true, nil
	}
	list, err := c.SiteEvents(ctx)
	if err != nil {
		return 0, false, err
	}
	ours := false
	for _, se := range list {
		if se.ID == site && se.AppEventID == ev.String() {
			ours = true
		}
	}
	if !ours {
		return 0, true, nil // the club's own event on AUFPV: its details stay as the club set them
	}
	in := eventIn(ev, e)
	b, _ := json.Marshal(in)
	if _, err := c.CreateEvent(ctx, in); err != nil { // the same app event id: AUFPV updates it
		return 0, false, err
	}
	return int64(len(b)), false, nil
}
