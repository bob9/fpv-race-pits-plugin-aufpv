package aufpv

// One pilot per person (docs/plugins/aufpv-extraction.md, owner decisions 1 Dec): an app pilot is tied to the AUFPV
// person by their AUFPV pilot id — the pilot link "aufpv" (dto.PilotExtra.Links) and the meeting sync's own
// "aufpv-pilot-ids" — never by name. A club event's registrations, a club's members and a pronunciation change all
// find their pilot that way; a name is only a fallback for a registration without an id.

import (
	"context"
	"strconv"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
)

// PilotLinkKey is the pilot link holding a pilot's AUFPV pilot id.
const PilotLinkKey = "aufpv"

// PilotPatch is what AUFPV may change on an app pilot (nil = leave as it is).
type PilotPatch struct {
	FirstName          *string
	LastName           *string
	VideoSystem        *string
	GogglesDirect      *bool
	PreferredChannelID *core.ID
	Pronunciation      *string
	Links              map[string]string // merged into the pilot's links
}

// PilotBook is the app's pilots (the pilots feature), wired by the app. Nil: only the meeting sync's own links are
// known and no pilots are made from club members.
type PilotBook interface {
	All(ctx context.Context) ([]dto.Pilot, error)
	Get(ctx context.Context, id core.ID) (dto.Pilot, error)
	Create(ctx context.Context, p dto.Pilot) (dto.Pilot, error)
	Update(ctx context.Context, id core.ID, p PilotPatch) (dto.Pilot, error)
}

// AppPilotFor is the app pilot of an AUFPV person (ok false: none yet).
func (s *Service) AppPilotFor(ctx context.Context, aufpvID string) (core.ID, bool) {
	aufpvID = strings.TrimSpace(aufpvID)
	if aufpvID == "" || aufpvID == "0" {
		return core.NilID, false
	}
	if pp, err := s.pilotIDs.Get(ctx, "u"+aufpvID); err == nil {
		if id, err := parseID(pp.PilotID); err == nil {
			if _, err := s.d.Store.GetPilot(ctx, id); err == nil {
				return id, true
			}
		}
	}
	if s.Pilots == nil {
		return core.NilID, false
	}
	all, err := s.Pilots.All(ctx)
	if err != nil {
		return core.NilID, false
	}
	for _, p := range all {
		if strings.TrimSpace(p.Links[PilotLinkKey]) == aufpvID {
			return p.ID, true
		}
	}
	return core.NilID, false
}

// LinkPilot ties an app pilot to an AUFPV person (both places, so the meeting sync and everything else agree).
func (s *Service) LinkPilot(ctx context.Context, pilot core.ID, aufpvID string) {
	aufpvID = strings.TrimSpace(aufpvID)
	if pilot == core.NilID || aufpvID == "" || aufpvID == "0" {
		return
	}
	n, _ := strconv.Atoi(aufpvID)
	_ = s.pilotIDs.Put(ctx, "u"+aufpvID, "", platformPilot{PlatformID: n, PilotID: pilot.String()})
	if s.Pilots == nil {
		return
	}
	if p, err := s.Pilots.Get(ctx, pilot); err == nil && p.Links[PilotLinkKey] == aufpvID {
		return
	}
	if _, err := s.Pilots.Update(ctx, pilot, PilotPatch{Links: map[string]string{PilotLinkKey: aufpvID}}); err != nil {
		s.log.Debug("aufpv: link a pilot", "pilot", pilot, "err", err)
	}
}

// resolveRegistrations fills each registration's app pilot (by AUFPV pilot id).
func (s *Service) resolveRegistrations(ctx context.Context, regs []ClubRegistration) {
	for i := range regs {
		if id, ok := s.AppPilotFor(ctx, regs[i].PilotID); ok {
			regs[i].AppPilotID = id.String()
		}
	}
}

// linkEventRegistrations ties the event's pilots to the club event's registrations by AUFPV pilot id: a pilot already
// linked stays; a registration whose person has no pilot yet is matched to a pilot of this event with its callsign
// (the wizard just made them from the registrations) — never to a pilot outside the event.
func (s *Service) linkEventRegistrations(ctx context.Context, ev core.ID, regs []ClubRegistration) {
	if ev == core.NilID {
		return
	}
	byName, err := s.eventPilots(ctx, ev)
	if err != nil {
		return
	}
	for _, r := range regs {
		if r.PilotID == "" {
			continue
		}
		if _, ok := s.AppPilotFor(ctx, r.PilotID); ok {
			continue
		}
		if id, ok := byName[callsignKey(r.Name)]; ok {
			s.LinkPilot(ctx, id, r.PilotID)
		}
	}
}
