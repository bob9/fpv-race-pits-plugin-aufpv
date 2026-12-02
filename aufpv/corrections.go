package aufpv

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/race"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// CorrectionAdd is LapCorrectionAdd as the API spells it.
type CorrectionAdd struct {
	AnchorDetectionID string `json:"anchorDetectionId"`
	OffsetMs          int64  `json:"offsetMs"`
}

// Correction is IncomingLapCorrection: an AUFPV-approved lap fix waiting for
// the race director here.
type Correction struct {
	ID         int64           `json:"id"`
	PlatformID string          `json:"platformId"`
	EventID    string          `json:"eventId"`
	RaceID     string          `json:"raceId"`
	PilotID    string          `json:"pilotId"`
	Pilot      string          `json:"pilot"`
	Invalidate []string        `json:"invalidate"`
	Add        []CorrectionAdd `json:"add"`
	Status     string          `json:"status"` // pending | applied | rejected | failed
	ReceivedAt time.Time       `json:"receivedAt"`
	Detail     *string         `json:"detail"`
	// Race is a readable label ("Open · Qualifying 1 · Heat 2"), Summary says
	// what the fix does.
	Race      string     `json:"race,omitempty"`
	Summary   string     `json:"summary,omitempty"`
	DecidedAt *time.Time `json:"decidedAt,omitempty"`
	Acked     bool       `json:"ackQueued"` // the reply to AUFPV is queued (or sent)
}

// Correction statuses.
const (
	CorrPending  = "pending"
	CorrApplied  = "applied"
	CorrRejected = "rejected"
	CorrFailed   = "failed"
)

func corrKey(id int64) string { return strconv.FormatInt(id, 10) }

// summarize says what a correction does in plain English.
func summarize(inv []string, add []CorrectionAdd) string { return summarizeIn(i18n.Source, inv, add) }

// summarizeIn says what a correction does, in lang.
func summarizeIn(lang string, inv []string, add []CorrectionAdd) string {
	n, m := len(inv), len(add)
	switch {
	case n > 0 && m > 0:
		return i18n.T(lang, "{crossings, plural, one {Remove # false crossing} other {Remove # false crossings}} and {laps, plural, one {add # missed lap} other {add # missed laps}}", "crossings", n, "laps", m)
	case n > 0:
		return i18n.T(lang, "{crossings, plural, one {Remove # false crossing} other {Remove # false crossings}}", "crossings", n)
	case m > 0:
		return i18n.T(lang, "{laps, plural, one {Add # missed lap} other {Add # missed laps}}", "laps", m)
	}
	return i18n.T(lang, "No change")
}

// in is c with its summary in lang.
func (c Correction) in(lang string) Correction {
	c.Summary = summarizeIn(lang, c.Invalidate, c.Add)
	return c
}

// receive stores newly delivered corrections (deduped by id) and re-acks
// ones already decided whose ack the cloud did not get.
func (s *Service) receive(ctx context.Context, lcs []LapCorrection) error {
	for _, lc := range lcs {
		cur, err := s.corrections.Get(ctx, corrKey(lc.ID))
		if err == nil {
			if cur.Status != CorrPending {
				// A redelivery: our ack was lost. Answer again, never re-apply.
				_ = s.queueAck(ctx, cur)
			}
			continue
		}
		if !errors.Is(err, store.ErrNotFound) {
			return err
		}
		c := Correction{ID: lc.ID, PlatformID: PlatformID, EventID: lc.EventID, RaceID: lc.RaceID, PilotID: lc.PilotID,
			Pilot: lc.Pilot, Invalidate: append([]string{}, lc.Invalidate...), Add: []CorrectionAdd{}, Status: CorrPending,
			ReceivedAt: s.now()}
		for _, a := range lc.Add {
			c.Add = append(c.Add, CorrectionAdd{AnchorDetectionID: a.AnchorDetectionID, OffsetMs: a.OffsetMs})
		}
		c.Summary = summarize(c.Invalidate, c.Add)
		c.Race = s.raceLabel(ctx, c.RaceID)
		if c.Pilot == "" {
			if id, err := parseID(c.PilotID); err == nil {
				if p, err := s.d.Store.GetPilot(ctx, id); err == nil {
					c.Pilot = p.Name
				}
			}
		}
		evIndex := ""
		if _, err := parseID(c.EventID); err == nil {
			evIndex = c.EventID
		}
		if err := s.corrections.Put(ctx, corrKey(c.ID), evIndex, c); err != nil {
			return err
		}
		s.d.Bus.PublishScoped("sync.lap-correction", bus.Scope{EventID: evIndex, RaceID: c.RaceID, PilotID: c.PilotID}, c)
	}
	return nil
}

func (s *Service) raceLabel(ctx context.Context, raceID string) string {
	id, err := parseID(raceID)
	if err != nil {
		return ""
	}
	r, err := s.d.Store.GetRace(ctx, id)
	if err != nil {
		return ""
	}
	rounds, _ := s.d.Store.ListRounds(ctx, r.EventID)
	for _, rd := range rounds {
		if rd.ID == r.RoundID {
			name := rd.Name
			if name == "" {
				name = fmt.Sprintf("Round %d", rd.Number)
			}
			return fmt.Sprintf("%s · Heat %d", name, r.Number)
		}
	}
	return fmt.Sprintf("Heat %d", r.Number)
}

// PollOnce long-polls AUFPV once (wait seconds) for corrections to the
// active event and stores what arrives.
func (s *Service) PollOnce(ctx context.Context, wait int) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	c := s.client(st)
	if c == nil {
		return ErrNotLinked
	}
	event := ""
	if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
		event = a.EventID.String()
	}
	lcs, err := c.LapCorrections(ctx, wait, event)
	if err != nil {
		if IsUnauthorized(err) {
			msg := "AUFPV refused this computer’s laptop key. Sign in again."
			_, _ = s.update(ctx, func(st *linkState) error { st.Rejected, st.LastError = true, msg; return nil })
		}
		return err
	}
	return s.receive(ctx, lcs)
}

// Corrections lists received corrections (newest first), optionally by status.
func (s *Service) Corrections(ctx context.Context, status string) ([]Correction, error) {
	all, err := s.corrections.List(ctx, "")
	if err != nil {
		return nil, err
	}
	out := make([]Correction, 0, len(all))
	for _, c := range all {
		if status == "" || c.Status == status {
			out = append(out, c)
		}
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].ReceivedAt.After(out[j].ReceivedAt) })
	return out, nil
}

// ErrNotPending is returned when deciding a correction twice.
var ErrNotPending = errors.New("this correction was already decided")

// CorrectionError is a correction that could not be applied.
type CorrectionError struct{ Detail string }

func (e *CorrectionError) Error() string { return e.Detail }

// Apply makes the correction through the race engine (invalidating false
// crossings, adding missed lap-line passes at anchor + offset) and acks it.
// When it cannot be applied it is marked failed and AUFPV is told why.
func (s *Service) Apply(ctx context.Context, id int64) (Correction, error) {
	c, err := s.corrections.Get(ctx, corrKey(id))
	if err != nil {
		return Correction{}, err
	}
	if c.Status != CorrPending {
		return c, ErrNotPending
	}
	applyErr := s.applyToRace(ctx, c)
	now := s.now()
	out, err := s.corrections.Update(ctx, corrKey(id), func(cur *Correction) error {
		if cur.Status != CorrPending {
			return ErrNotPending
		}
		cur.DecidedAt = &now
		if applyErr != nil {
			d := applyErr.Error()
			cur.Status, cur.Detail = CorrFailed, &d
		} else {
			cur.Status, cur.Detail = CorrApplied, nil
		}
		return nil
	})
	if err != nil {
		return Correction{}, err
	}
	out = s.queueAck(ctx, out)
	s.d.Bus.PublishScoped("sync.lap-correction", bus.Scope{EventID: out.EventID, RaceID: out.RaceID, PilotID: out.PilotID}, out)
	if applyErr != nil {
		return out, &CorrectionError{Detail: applyErr.Error()}
	}
	return out, nil
}

func (s *Service) applyToRace(ctx context.Context, c Correction) error {
	raceID, err := parseID(c.RaceID)
	if err != nil {
		return errors.New("the correction names a race this computer doesn’t have")
	}
	pilotID, err := parseID(c.PilotID)
	if err != nil {
		return errors.New("the correction names a pilot this computer doesn’t have")
	}
	r, err := s.d.Race.Race(ctx, raceID)
	if err != nil {
		if errors.Is(err, store.ErrNotFound) {
			return errors.New("that heat isn’t on this computer any more")
		}
		return err
	}
	if r.Seat(pilotID) == nil {
		return errors.New("the pilot isn’t in that heat")
	}
	dets := map[string]core.Detection{}
	for _, d := range r.Detections {
		dets[d.ID.String()] = d
	}
	// Check everything first so a correction is applied whole or not at all.
	var inv []core.ID
	for _, id := range c.Invalidate {
		d, ok := dets[id]
		if !ok {
			return fmt.Errorf("crossing %s isn’t in this heat", shortID(id))
		}
		if d.PilotID != pilotID {
			return fmt.Errorf("crossing %s belongs to another pilot", shortID(id))
		}
		inv = append(inv, d.ID)
	}
	type addAt struct{ at time.Time }
	var adds []addAt
	for _, a := range c.Add {
		d, ok := dets[a.AnchorDetectionID]
		if !ok {
			return fmt.Errorf("crossing %s isn’t in this heat", shortID(a.AnchorDetectionID))
		}
		adds = append(adds, addAt{at: d.Time.Add(time.Duration(a.OffsetMs) * time.Millisecond)})
	}
	for _, id := range inv {
		if d := dets[id.String()]; !d.Valid && d.ValidityType != core.ValidityAuto {
			continue // already removed by hand
		}
		if _, err := s.d.Race.RemoveDetection(ctx, id); err != nil {
			return fmt.Errorf("couldn’t remove a crossing: %w", err)
		}
	}
	for _, a := range adds {
		if _, err := s.d.Race.AddDetection(ctx, raceID, core.Detection{PilotID: pilotID, Time: a.at, IsLapEnd: true, Valid: true,
			ValidityType: core.ValidityManualOverride, Source: "platform", TimerType: "AUFPV", Note: "AUFPV lap review"}); err != nil {
			if errors.Is(err, race.ErrNotInRace) {
				return errors.New("the pilot isn’t in that heat")
			}
			return fmt.Errorf("couldn’t add the missed lap: %w", err)
		}
	}
	return nil
}

func shortID(id string) string {
	if len(id) > 8 {
		return id[:8]
	}
	return id
}

// Reject declines a correction and tells AUFPV why.
func (s *Service) Reject(ctx context.Context, id int64, reason string) (Correction, error) {
	now := s.now()
	reason = strings.TrimSpace(reason)
	// AUFPV is told why, so the reason is in the club's language (read before the store's transaction).
	lang := s.clubLang(ctx)
	out, err := s.corrections.Update(ctx, corrKey(id), func(cur *Correction) error {
		if cur.Status != CorrPending {
			return ErrNotPending
		}
		d := i18n.T(lang, "Rejected by the race director")
		if reason != "" {
			d = i18n.T(lang, "Rejected by the race director: {reason}", "reason", reason)
		}
		cur.Status, cur.Detail, cur.DecidedAt = CorrRejected, &d, &now
		return nil
	})
	if err != nil {
		if errors.Is(err, ErrNotPending) {
			cur, _ := s.corrections.Get(ctx, corrKey(id))
			return cur, err
		}
		return out, err
	}
	out = s.queueAck(ctx, out)
	s.d.Bus.PublishScoped("sync.lap-correction", bus.Scope{EventID: out.EventID, RaceID: out.RaceID, PilotID: out.PilotID}, out)
	return out, nil
}

func (s *Service) queueAck(ctx context.Context, c Correction) Correction {
	res := LapCorrectionResult{ID: c.ID, OK: c.Status == CorrApplied}
	if c.Detail != nil {
		res.Detail = *c.Detail
		if len(res.Detail) > 255 {
			res.Detail = res.Detail[:255]
		}
	}
	payload, _ := json.Marshal([]LapCorrectionResult{res})
	ev, _ := parseID(c.EventID)
	if _, err := s.Enqueue(ctx, KindAck, ev, core.NilID, payload); err != nil {
		s.log.Warn("aufpv: queue ack", "err", err)
		return c
	}
	if out, err := s.corrections.Update(ctx, corrKey(c.ID), func(cur *Correction) error { cur.Acked = true; return nil }); err == nil {
		return out
	}
	return c
}
