package aufpv

import (
	"context"
	"errors"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"net/http"
	"strconv"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
)

// The AUFPV integration is a built-in plugin (aufpvplugin): turning the
// plugin off pauses everything here — no pushes, no long-polls, no remote
// control — and the AUFPV endpoints answer "turned off". The link, the
// queue and the meeting links are kept, so turning it back on carries on.

// ErrInactive means the AUFPV platform plugin is turned off.
var ErrInactive = errors.New("the AUFPV platform plugin is turned off (Settings → Plugins)")

// SetActive turns the integration's API on or off (background work follows
// Start / the context passed to it).
func (s *Service) SetActive(on bool) { s.inactive.Store(!on) }

// Active reports whether the AUFPV platform plugin is on.
func (s *Service) Active() bool { return !s.inactive.Load() }

func inactiveProblem() error {
	p := httpx.Conflict("plugin-off", "The AUFPV platform plugin is turned off. Turn it on in Settings → Plugins.")
	p.Title = i18n.Mark("AUFPV is turned off")
	return p
}

// g wraps an AUFPV handler so it answers 409 while the plugin is off.
func (h *handlers) g(f func(http.ResponseWriter, *http.Request) error) http.Handler {
	return httpx.H(func(w http.ResponseWriter, r *http.Request) error {
		if !h.s.Active() {
			return inactiveProblem()
		}
		return inRequestLanguage(f)(w, r)
	})
}

// OverlayContext is what AUFPV's OBS overlay addresses need: the club site
// they are served from (the overlays pick the club from the address) and
// the AUFPV meeting a local event is synced or published to (0 = none: the
// overlays then follow the club's current meeting).
func (s *Service) OverlayContext(ctx context.Context, ev core.ID) (site string, remote int) {
	if st, err := s.load(ctx); err == nil && st.linked() {
		site = strings.TrimRight(st.Credential.BaseURL, "/")
	}
	if ev == core.NilID {
		return site, 0
	}
	if l, err := s.loadMeetingLink(ctx, ev); err == nil && l.RemoteEventID > 0 {
		return site, l.RemoteEventID
	}
	if links, err := s.EventLinks(ctx, ev); err == nil {
		for _, l := range links {
			if l.PlatformID == PlatformID && l.RemoteEventID != nil {
				if n, err := strconv.Atoi(*l.RemoteEventID); err == nil && n > 0 {
					return site, n
				}
			}
		}
	}
	return site, 0
}

// Linked reports whether this computer is signed in to AUFPV.
func (s *Service) Linked(ctx context.Context) bool {
	st, err := s.load(ctx)
	return err == nil && st.linked()
}

// InUse says whether AUFPV is used on this computer: signed in, or clubs connected. An optional plugin (see
// aufpvplugin), it stays installed where an older build had it and it is in use; elsewhere it is taken out.
func (s *Service) InUse(ctx context.Context) bool {
	st, err := s.load(ctx)
	if err != nil {
		return true // can't tell: keep it rather than take away someone's link
	}
	return st.linked() || len(st.Clubs) > 0
}

// Resume sends what waited (offline mode off, see internal/netmode): every waiting update at once — not after the
// back-off its failed tries earned while offline mode was on — then the polls on their next turn.
func (s *Service) Resume() {
	ctx := context.Background()
	if items, err := s.queue.List(ctx, ""); err == nil {
		for _, it := range items {
			if it.Status == StatusPending && it.NextAttemptAt != nil {
				_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
					q.NextAttemptAt = nil
					return nil
				})
			}
		}
	}
	_, _ = s.update(ctx, func(st *linkState) error { st.Offline = false; return nil })
	s.poke()
	s.kickClips()
}
