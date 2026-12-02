package fakeaufpv

import "strings"

// RaceSummary is what the website holds for one race after every snapshot so
// far: its external id (0 = made on the laptop), valid laps and pilots seated.
type RaceSummary struct {
	ID         string `json:"id"`
	ExternalID int    `json:"externalId"`
	Laps       int    `json:"laps"`
	Pilots     int    `json:"pilots"`
	Ended      bool   `json:"ended"`
}

// RaceSummaries folds every ingested snapshot (partials upsert) into one row
// per race — GET /fake/races, for the cross-system tests.
func (s *Server) RaceSummaries() []RaceSummary {
	byID := map[string]*RaceSummary{}
	var order []string
	for _, in := range s.Ingests() {
		for _, rc := range in.Snapshot.Races {
			row, ok := byID[rc.ID]
			if !ok {
				row = &RaceSummary{ID: rc.ID}
				byID[rc.ID] = row
				order = append(order, rc.ID)
			}
			laps := 0
			for _, l := range rc.Laps {
				if l.Detection != "" {
					laps++
				}
			}
			row.ExternalID, row.Laps, row.Pilots = rc.ExternalID, laps, len(rc.PilotChannels)
			row.Ended = rc.End != "" && !strings.HasPrefix(rc.End, "0001-")
		}
	}
	out := make([]RaceSummary, 0, len(order))
	for _, id := range order {
		out = append(out, *byID[id])
	}
	return out
}
