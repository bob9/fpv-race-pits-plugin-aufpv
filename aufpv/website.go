package aufpv

import (
	"context"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// The club website's AUFPV connection.
//
// An AUFPV club is a normal fpv-race-pits club with one setting on: "Also
// send our results to AUFPV", connected once on the club website. A laptop
// paired with that website needs no AUFPV setup of its own: it takes the
// website's connection (Inherit), and for every meeting it obeys the
// website's push flag, so results are posted by exactly one of the two:
//
//	push "website": the website posts this meeting's results to AUFPV; the
//	                laptop sends nothing for it (its queue marks them "sent by
//	                your club website").
//	push "app":     the laptop posts as it always has; the website holds back.
//
// Lap corrections, meeting setup reads, pilot packs (photos) and remote
// control keep working through the inherited key either way.

// SiteLink is what the paired club website says about its AUFPV connection.
type SiteLink struct {
	Connected bool   `json:"connected"`
	BaseURL   string `json:"baseUrl,omitempty"`
	ClubName  string `json:"clubName,omitempty"`
	// LaptopKey is a laptop key (ddi_…) the website holds for this station.
	LaptopKey string `json:"laptopKey,omitempty"`
	// Push is who posts results by default: website | app ("" = app).
	Push string `json:"push,omitempty"`
	// Meetings override Push per AUFPV meeting.
	Meetings []SiteMeeting `json:"meetings,omitempty"`
}

// SiteMeeting is one meeting's push flag.
type SiteMeeting struct {
	MeetingID string `json:"meetingId"`
	Push      string `json:"push"`
}

// Push values.
const (
	PushWebsite = "website"
	PushApp     = "app"
)

// pushFor is who posts a meeting ("" meeting = the default).
func (l *SiteLink) pushFor(meeting string) string {
	if l == nil || !l.Connected {
		return PushApp
	}
	for _, m := range l.Meetings {
		if meeting != "" && m.MeetingID == meeting && m.Push != "" {
			return m.Push
		}
	}
	if l.Push == PushWebsite {
		return PushWebsite
	}
	return PushApp
}

// siteEvery is how often the website's connection is re-read.
const siteEvery = 2 * time.Minute

// siteLink is the website's AUFPV connection (cached; nil when the laptop
// isn't paired or the website has none).
func (s *Service) siteLink(ctx context.Context) *SiteLink {
	if s.Website == nil {
		return nil
	}
	s.mu.Lock()
	if !s.siteAt.IsZero() && s.now().Sub(s.siteAt) < siteEvery {
		l := s.site
		s.mu.Unlock()
		return l
	}
	s.mu.Unlock()
	l, err := s.Website(ctx)
	if err != nil {
		s.log.Debug("aufpv: the club website's connection couldn't be read", "err", err)
		s.mu.Lock()
		l = s.site // keep the last answer while the website is out of reach
		s.siteAt = s.now()
		s.mu.Unlock()
		return l
	}
	if l != nil && !l.Connected {
		l = nil
	}
	s.mu.Lock()
	s.site, s.siteAt = l, s.now()
	s.mu.Unlock()
	return l
}

// forgetSite drops the cached answer (Connect pressed, pairing changed).
func (s *Service) forgetSite() {
	s.mu.Lock()
	s.siteAt = time.Time{}
	s.mu.Unlock()
}

// Inherit takes the club website's AUFPV connection when this laptop has
// none of its own, and lets an inherited one go when the website drops it.
// It reports whether the laptop is linked through the website.
func (s *Service) Inherit(ctx context.Context) (bool, error) {
	l := s.siteLink(ctx)
	st, err := s.load(ctx)
	if err != nil {
		return false, err
	}
	if l == nil || l.LaptopKey == "" {
		if st.Inherited && st.linked() && s.Website != nil {
			// The website no longer has (or shares) an AUFPV connection.
			if l2, err := s.website(ctx); err == nil && (l2 == nil || !l2.Connected || l2.LaptopKey == "") {
				return false, s.dropInherited(ctx)
			}
		}
		return false, nil
	}
	if (st.linked() && !st.Inherited) || st.DeclinedSite {
		return false, nil // the laptop's own sign-in stays; or the operator unlinked it here
	}
	base, err := NormalizeBase(l.BaseURL)
	if err != nil {
		return false, err
	}
	if st.linked() && st.Credential.BaseURL == base && st.Credential.Token == l.LaptopKey {
		return true, nil
	}
	cred := Credential{BaseURL: base, Token: strings.TrimSpace(l.LaptopKey), ClubName: l.ClubName, ComputerName: s.opt.Hostname()}
	if cred.ClubName == "" {
		cred.ClubName = host(base)
	}
	if err := ValidCredential(cred); err != nil {
		return false, err
	}
	if _, err := s.storeCredential(ctx, cred, true); err != nil {
		return false, err
	}
	if _, err := s.update(ctx, func(st *linkState) error { st.Enabled = true; return nil }); err != nil {
		return false, err
	}
	s.log.Info("aufpv: linked through the club website", "site", host(base))
	s.publishStatus(ctx)
	return true, nil
}

// website reads the website's answer now (no cache).
func (s *Service) website(ctx context.Context) (*SiteLink, error) {
	s.forgetSite()
	l, err := s.Website(ctx)
	if err == nil {
		s.mu.Lock()
		s.site, s.siteAt = l, s.now()
		if l != nil && !l.Connected {
			s.site = nil
		}
		s.mu.Unlock()
	}
	return l, err
}

// meetingOf is the AUFPV meeting a local event publishes to ("" = its own).
func (s *Service) meetingOf(ctx context.Context, ev core.ID) string {
	if l, err := s.links.Get(ctx, linkKey(ev, PlatformID)); err == nil && l.RemoteEventID != nil && *l.RemoteEventID != "" {
		return *l.RemoteEventID
	}
	if m, err := s.syncs.Get(ctx, ev.String()); err == nil && m.RemoteEventID > 0 {
		return strconv.Itoa(m.RemoteEventID)
	}
	return ""
}

// WebsitePushes reports that the club website posts this event's meeting
// to AUFPV, so the laptop must not.
func (s *Service) WebsitePushes(ctx context.Context, ev core.ID) bool {
	return s.pushesWith(ctx, s.siteLink(ctx), ev)
}

func (s *Service) pushesWith(ctx context.Context, l *SiteLink, ev core.ID) bool {
	if l == nil {
		return false
	}
	// Laptop first (owner decision 1 Dec): signed in to AUFPV itself, the laptop posts the event and the website
	// (told so by "integrations") never forwards it.
	if s.clubSignedIn(ctx, ev) || s.SignedIn(ctx) && s.liveSignedIn(ctx) {
		return false
	}
	if s.OnClubSite != nil && !s.OnClubSite(ctx, ev) {
		return false // kept off the club website: it can't forward what it never gets
	}
	return l.pushFor(s.meetingOf(ctx, ev)) == PushWebsite
}

// cachedSite is the last answer, never waiting on the network (status views).
func (s *Service) cachedSite() *SiteLink {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.site
}

// siteLoop keeps the inherited connection in step with the website.
func (s *Service) siteLoop(ctx context.Context) {
	if s.Website == nil {
		return
	}
	t := time.NewTicker(5 * time.Minute)
	defer t.Stop()
	for {
		if _, err := s.Inherit(ctx); err != nil {
			s.log.Debug("aufpv: inherit from the club website", "err", err)
		}
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		}
	}
}

// Pushing reports that this laptop's AUFPV plugin posts the active event's results now (on, linked,
// publishing, and not left to the club website). The club website is told ("integrations": ["aufpv"]) and
// holds back its own push.
func (s *Service) Pushing(ctx context.Context) bool {
	if !s.Active() {
		return false
	}
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled || st.Rejected {
		return false
	}
	a, err := store.GetActiveEvent(ctx, s.d.Store)
	if err != nil || a.EventID == core.NilID {
		return false
	}
	return s.shouldPush(ctx, a.EventID) && (st.AutoPush || s.hasLink(ctx, a.EventID))
}

func (s *Service) hasLink(ctx context.Context, ev core.ID) bool {
	_, err := s.links.Get(ctx, linkKey(ev, PlatformID))
	return err == nil
}

// dropInherited lets go of the club website's AUFPV connection: a club connected from this laptop takes over,
// else the laptop is unlinked.
func (s *Service) dropInherited(ctx context.Context) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	if n := st.latestClub(); n != nil {
		return s.SwitchClub(ctx, clubIDOf(n.BaseURL))
	}
	return s.Unlink(ctx)
}
