package aufpv

import (
	"context"
	"errors"
	"strconv"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/eventfile"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/race"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/specs"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// RaceSource returns a race, preferring race control's live copy.
type RaceSource func(ctx context.Context, id core.ID) (core.Race, error)

// SnapshotInput is what BuildSnapshot reads.
type SnapshotInput struct {
	Store *store.Store
	// Live returns the loaded race's live copy (nil = store only).
	Live RaceSource
	// LoadedRaceID is race control's loaded race (the cued heat), if any.
	LoadedRaceID core.ID
	Now          time.Time
}

// BuildSnapshot renders an event from the v2 store as the cloud's event-file-shaped
// snapshot: event header, its channels, every registered or seated pilot,
// rounds, races (laps, detections incl. split gates, seats) in running order,
// and confirmed results.
func BuildSnapshot(ctx context.Context, in SnapshotInput, eventID core.ID) (Snapshot, error) {
	st := in.Store
	ev, err := st.GetEvent(ctx, eventID)
	if err != nil {
		return Snapshot{}, err
	}
	rounds, err := st.ListRounds(ctx, eventID)
	if err != nil {
		return Snapshot{}, err
	}
	races, err := race.ScheduleOrder(ctx, st, eventID)
	if err != nil {
		return Snapshot{}, err
	}
	results, err := st.ListResults(ctx, eventID)
	if err != nil {
		return Snapshot{}, err
	}
	snap := Snapshot{Channels: []SnapChannel{}, Pilots: []SnapPilot{}, Rounds: []SnapRound{}, Races: []SnapRace{}, Results: []SnapResult{}}
	snap.Event = SnapEvent{ID: ev.ID.String(), Name: ev.Name, EventType: string(ev.Type), Start: FormatSnapTime(ev.Start),
		End: FormatSnapTime(ev.End), Laps: ev.Laps, PBLaps: ev.PBLaps, PackLimit: ev.PackLimit,
		PrimaryTimingSystemLocation: string(ev.PrimaryTimingLocation), Rounds: []string{}, Races: []string{},
		Channels: []string{}, ChannelColors: append([]string{}, ev.ChannelColors...)}
	// The event on the club website it was set up from: the website links the
	// results to it (its event page) without an admin doing it by hand.
	if links, err := store.NewCollection[EventLink](st, "event-platform-links").List(ctx, eventID.String()); err == nil {
		for _, l := range links {
			if l.PlatformID == PlatformID && l.ClubEventID != nil {
				if n, err := strconv.Atoi(*l.ClubEventID); err == nil && n > 0 {
					snap.Event.ClubEventID = n
				}
			}
		}
	}
	if snap.Event.PrimaryTimingSystemLocation == "" {
		snap.Event.PrimaryTimingSystemLocation = string(core.TimingEndOfLap)
	}
	for _, id := range ev.Channels {
		snap.Event.Channels = append(snap.Event.Channels, id.String())
		if c, ok := core.ChannelByID(id); ok {
			snap.Channels = append(snap.Channels, snapChannel(c))
		}
	}

	core.SortRounds(rounds)
	for _, rd := range rounds {
		snap.Event.Rounds = append(snap.Event.Rounds, rd.ID.String())
		snap.Rounds = append(snap.Rounds, SnapRound{ID: rd.ID.String(), Name: rd.Name, RoundNumber: rd.Number,
			EventType: string(rd.Type), RoundType: "Round", Valid: rd.Valid, Order: rd.Order})
	}

	pilotIDs := map[core.ID]bool{}
	var pilotOrder []core.ID
	addPilot := func(id core.ID) {
		if id != core.NilID && !pilotIDs[id] {
			pilotIDs[id] = true
			pilotOrder = append(pilotOrder, id)
		}
	}
	for _, pc := range ev.PilotChannels {
		addPilot(pc.PilotID)
		if pc.PilotID != core.NilID {
			snap.Event.PilotChannels = append(snap.Event.PilotChannels, SnapPilotChannel{ID: pc.PilotID.String(),
				Pilot: pc.PilotID.String(), Channel: pc.ChannelID.String()})
		}
	}
	loaded := in.LoadedRaceID
	var built []core.Race
	for _, r := range races {
		if in.Live != nil && loaded != core.NilID && r.ID == loaded {
			if live, err := in.Live(ctx, r.ID); err == nil {
				r = live
			}
		}
		for _, s := range r.Pilots {
			addPilot(s.PilotID)
		}
		snap.Event.Races = append(snap.Event.Races, r.ID.String())
		snap.Races = append(snap.Races, snapRace(r))
		built = append(built, r)
	}
	if seats, err := specs.SeatSpecs(ctx, st, eventID, built); err == nil {
		for _, sp := range seats {
			snap.Specs = append(snap.Specs, SnapSeatSpec{Race: sp.RaceID.String(), Pilot: sp.PilotID.String(), Spec: sp.Spec,
				ProSpec: sp.ProSpec, Verified: sp.Verified})
		}
	}
	if loaded != core.NilID {
		for _, r := range snap.Races {
			if r.ID == loaded.String() && ParseSnapTime(r.End).IsZero() {
				snap.SelectedRaceID = r.ID
			}
		}
	}

	for _, id := range pilotOrder {
		p, err := st.GetPilot(ctx, id)
		if errors.Is(err, store.ErrNotFound) {
			continue
		}
		if err != nil {
			return Snapshot{}, err
		}
		snap.Pilots = append(snap.Pilots, SnapPilot{ID: p.ID.String(), Name: p.Name, FirstName: p.FirstName, LastName: p.LastName,
			DiscordID: p.DiscordID, PracticePilot: p.PracticePilot, ExternalID: p.ExternalID})
	}
	for _, res := range results {
		rt := string(res.Type)
		if rt == "" {
			rt = string(core.ResultRace)
		}
		snap.Results = append(snap.Results, SnapResult{ID: res.ID.String(), Points: res.Points, Position: res.Position,
			Valid: res.Valid, Event: res.EventID.String(), Pilot: res.PilotID.String(), Race: res.RaceID.String(),
			Round: res.RoundID.String(), DNF: res.DNF, ResultType: rt})
	}
	if snap.HasRunningRace() && !in.Now.IsZero() {
		snap.CapturedAt = in.Now.UTC().Format(time.RFC3339Nano)
	}
	return snap, nil
}

func snapChannel(c core.Channel) SnapChannel {
	prefix := ""
	if c.Prefix != 0 {
		prefix = string(c.Prefix)
	}
	return SnapChannel{ID: c.ID.String(), Number: c.Number, Band: c.Band.String(), ShortBand: c.Band.ShortBand(),
		ChannelPrefix: prefix, Frequency: c.Frequency, DisplayName: c.Name()}
}

func snapRace(r core.Race) SnapRace {
	out := SnapRace{ID: r.ID.String(), Start: FormatSnapTime(r.Start), End: FormatSnapTime(r.End),
		TotalPausedTime: eventfile.FormatTimeSpan(r.TotalPausedTime), RaceNumber: r.Number, Round: r.RoundID.String(),
		TargetLaps: max(r.TargetLaps, 0), Valid: r.Valid, Event: r.EventID.String(), Bracket: string(r.Bracket),
		ExternalID: r.ExternalID, Laps: []SnapLap{}, Detections: []SnapDetection{}, PilotChannels: []SnapPilotChannel{}}
	if out.Bracket == "" {
		out.Bracket = "None"
	}
	// An aborted/cancelled heat is no longer "running" on the cloud.
	if st := r.EffectiveStatus(); (st == core.RaceCancelled || st == core.RaceAborted) && !r.Start.IsZero() && r.End.IsZero() {
		out.End = out.Start
	}
	for _, s := range r.Pilots {
		out.PilotChannels = append(out.PilotChannels, SnapPilotChannel{ID: s.PilotID.String(), Pilot: s.PilotID.String(), Channel: s.ChannelID.String()})
	}
	for _, d := range r.Detections {
		vt := string(d.ValidityType)
		if vt == "" {
			vt = string(core.ValidityAuto)
		}
		out.Detections = append(out.Detections, SnapDetection{ID: d.ID.String(), Channel: d.ChannelID.String(),
			Time: FormatSnapTime(d.Time), Pilot: d.PilotID.String(), LapNumber: d.LapNumber, Valid: d.Valid,
			ValidityType: vt, IsLapEnd: d.IsLapEnd, IsHoleshot: d.IsHoleshot(), TimingSystemIndex: d.TimerIndex,
			RaceSector: d.RaceSector()})
	}
	for _, l := range r.Laps {
		out.Laps = append(out.Laps, SnapLap{ID: l.ID.String(), Detection: l.DetectionID.String(),
			LengthSeconds: l.Length.Seconds(), LapNumber: l.Number, StartTime: FormatSnapTime(l.StartTime), EndTime: FormatSnapTime(l.EndTime)})
	}
	return out
}
