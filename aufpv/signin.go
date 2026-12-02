package aufpv

// Sign in with AUFPV (AUFPV's timing-app sign-in: OAuth 2.1 with PKCE): the person signs
// this laptop in on the national site with their own account and picks their clubs there (national and local in one
// consent, All my clubs ticked). Every club of the sign-in becomes a saved club here (clubs.go) whose requests carry
// that club's own access token (siteauth.Transport); everything else — the queue, the live club, club events, lap
// corrections, brackets — works exactly as with a club's laptop key, which stays as "Use a key instead".
//
// The sign-in is kept in AUFPV's own storage (collection "aufpv-signin"), never served. The club list follows the
// site's token answers: a club where the person gains the right appears, one where they lose it says so. A push
// refused with 403 permission_revoked keeps the queue ("You can't publish results for X any more — sign in again or
// ask a club admin") and goes after the next sign-in.

import (
	"context"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/siteauth"
)

// AuthOAuth marks a club connected by signing in (its Credential carries no key).
const AuthOAuth = "oauth"

// SignInSiteID is AUFPV's id on the sign-in screen.
const SignInSiteID = "aufpv"

// SignInDescription is what the app asks about "Sign in with AUFPV" (protocol 1.2 signin.describe): fpv-race-pits runs
// the sign-in itself (and keeps the grant), the plugin says where and how.
type SignInDescription struct {
	Base      string          `json:"base"`
	Scope     string          `json:"scope,omitempty"`
	About     *siteauth.About `json:"about,omitempty"`
	OtherWays string          `json:"otherWays,omitempty"`
}

// SignInDescribe answers signin.describe: AUFPV's national site (or the one this laptop was pointed at), the scope
// (race control and the goggles only when this laptop lets the website use them) and "How AUFPV works" in lang.
func (s *Service) SignInDescribe(ctx context.Context, lang string) SignInDescription {
	base := DefaultAuthBase
	if st, err := s.load(ctx); err == nil && st.AuthBase != "" {
		base = st.AuthBase
	}
	return SignInDescription{Base: base, Scope: s.signInScope(ctx), About: signInAbout(lang), OtherWays: "/settings/website"}
}

// SignInChanged follows the app's signin.changed: a new sign-in saves its clubs (and who signed in), a sign-out
// keeps what waits, any other change brings the clubs in step.
func (s *Service) SignInChanged(ctx context.Context, kind string, g *siteauth.Grant) {
	switch {
	case kind == "signedIn" && g != nil:
		s.adoptSignIn(ctx, *g)
	case kind == "signedOut":
		s.afterSignOut(ctx)
	default:
		s.followSignIn(ctx)
	}
}

// signInAbout is "Sign in with AUFPV"'s line on the sign-in screen and "How AUFPV works": what the plugin does and
// what it keeps in step (docs/user/getting-started/sign-in-to-your-club.md).
func signInAbout(lang string) *siteauth.About {
	return &siteauth.About{
		Intro: i18n.T(lang, "For clubs that run their events on AUFPV."),
		Title: i18n.T(lang, "How AUFPV works"),
		Points: []siteauth.AboutPoint{
			{Title: i18n.T(lang, "The AUFPV plugin"),
				Text: i18n.T(lang, "AUFPV comes into this app through its plugin (Settings → Plugins). Pick your club and sign in on its own website with your AUFPV account; you need to be allowed to publish results there. Turn the plugin off and AUFPV leaves the app; your events stay on this laptop.")},
			{Title: i18n.T(lang, "What comes to this laptop"),
				Text: i18n.T(lang, "Your club’s meetings with their pilots, classes, rounds and heats, and your members as pilots with their channel, video system and goggles. Members update between heats, never during one; changes to a meeting wait for you to review them. What you changed on this laptop is kept.")},
			{Title: i18n.T(lang, "What goes to AUFPV"),
				Text: i18n.T(lang, "Laps, results, brackets and video links, as you race. If your club also uses fpv-race-pits.com, each event has ticks for where its results go.")},
			{Title: i18n.T(lang, "No internet?"),
				Text: i18n.T(lang, "Racing never needs it. What should go up waits on this laptop and goes in order when the internet is back. Signing out loses nothing.")},
			{Title: i18n.T(lang, "Names said right"),
				Text: i18n.T(lang, "How a pilot’s name is said stays the same on AUFPV, fpv-race-pits.com and this app.")},
		},
	}
}

// SignInGrant is the Sign in with AUFPV on this laptop (nil: signed out).
func (s *Service) SignInGrant(ctx context.Context) (*siteauth.Grant, error) {
	return s.signInSession().Grant(ctx)
}

func (s *Service) signInSession() *siteauth.Session {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.signin == nil {
		s.signin = siteauth.NewSession(s.d.Host, SignInSiteID, "AUFPV")
	}
	return s.signin
}

// signInScope asks for race control and the goggles only when this laptop lets the website use them.
func (s *Service) signInScope(ctx context.Context) string {
	scope := siteauth.DefaultScope
	if s.sc != nil && s.sc.Switches(ctx).RemoteControl {
		scope += " " + siteauth.ScopeControl
	}
	return scope
}

// clubCredential is how a signed-in club is saved.
func signedInCredential(c siteauth.Club, laptop string) Credential {
	base := strings.TrimRight(firstNonEmpty(c.BaseURL, c.Resource), "/")
	return Credential{BaseURL: base, ClubName: c.Name, ComputerName: laptop, Auth: AuthOAuth, Resource: c.Resource}
}

// adoptSignIn saves every club of a new sign-in and makes one live: the open event's club, else the live one if it
// is among them, else the first local club that may publish (else the national one).
func (s *Service) adoptSignIn(ctx context.Context, g siteauth.Grant) {
	// Who signed in (the token answer doesn't say; whoami does).
	if len(g.Clubs) > 0 {
		wctx, cancel := context.WithTimeout(ctx, 15*time.Second)
		if who, ok, err := s.clientFor(signedInCredential(g.Clubs[0], g.LaptopName)).WhoAmI(wctx); err == nil && ok && who.Person != nil {
			if sess := s.signInSession(); sess != nil {
				sess.SetPerson(ctx, siteauth.Person{ID: who.Person.idString(), Name: firstNonEmpty(who.Person.Name, who.Person.Callsign), Callsign: who.Person.Callsign})
			}
		}
		cancel()
	}
	s.syncSignedInClubs(ctx, g)
	st, err := s.load(ctx)
	if err != nil {
		return
	}
	var pick *siteauth.Club
	_, open := s.openEventClub(ctx)
	for i := range g.Clubs {
		c := g.Clubs[i]
		id := clubIDOf(firstNonEmpty(c.BaseURL, c.Resource))
		switch {
		case open.Club != "" && id == open.Club:
			pick = &c
		case pick == nil && st.linked() && id == st.liveClubID():
			pick = &c
		}
	}
	if pick == nil {
		for i := range g.Clubs {
			if c := g.Clubs[i]; c.CanPublish && !c.National {
				pick = &c
				break
			}
		}
	}
	if pick == nil && len(g.Clubs) > 0 {
		pick = &g.Clubs[0]
	}
	if pick == nil {
		return
	}
	// Going live clears a refusal and gives the waiting items another go (storeCredential).
	if _, err := s.storeCredential(ctx, signedInCredential(*pick, g.LaptopName), false); err != nil {
		s.log.Warn("aufpv: after signing in", "err", err)
	}
	s.poke()
}

// syncSignedInClubs makes the saved signed-in clubs the sign-in's clubs (keys stay as they are).
func (s *Service) syncSignedInClubs(ctx context.Context, g siteauth.Grant) {
	now := s.now()
	_, _ = s.update(ctx, func(st *linkState) error {
		kept := st.Clubs[:0]
		for _, c := range st.Clubs {
			if c.Auth != AuthOAuth {
				kept = append(kept, c)
				continue
			}
			if _, ok := g.Club(c.Resource); ok {
				kept = append(kept, c)
			}
		}
		st.Clubs = kept
		for _, c := range g.Clubs {
			cred := signedInCredential(c, g.LaptopName)
			if i, cur := st.savedClub(clubIDOf(cred.BaseURL)); i >= 0 {
				if cur.Auth == AuthOAuth || cur.Token == "" {
					cur.Credential = cred
				}
				continue
			}
			st.Clubs = append(st.Clubs, savedClub{Credential: cred, LinkedAt: &now})
		}
		return nil
	})
}

// followSignIn follows the sign-in after it changed (a refresh brought a new club list, the site refused a club).
func (s *Service) followSignIn(ctx context.Context) {
	sess := s.signInSession()
	if sess == nil {
		return
	}
	g, err := sess.Grant(ctx)
	if err != nil || g == nil {
		return
	}
	if g.SignInAgain == "" && len(g.Clubs) > 0 {
		s.syncSignedInClubs(ctx, *g)
	}
	s.publishStatus(ctx)
}

// afterSignOut forgets the signed-in clubs. Unlike Disconnect, what waits to be sent stays: it goes after the next
// sign-in (or with a club key).
func (s *Service) afterSignOut(ctx context.Context) {
	switched := false
	_, _ = s.update(ctx, func(st *linkState) error {
		kept := st.Clubs[:0]
		for _, c := range st.Clubs {
			if c.Auth != AuthOAuth {
				kept = append(kept, c)
			}
		}
		st.Clubs = kept
		if st.Credential != nil && st.Credential.Auth == AuthOAuth {
			if n := st.latestClub(); n != nil {
				st.goLive(*n)
				switched = true
				return nil
			}
			st.Credential, st.LinkedAt, st.Inherited = nil, nil, false
			st.LastError, st.Rejected, st.Offline, st.PartialOK = "", false, false, false
		}
		return nil
	})
	if switched {
		s.afterSwitch(ctx)
	}
	s.publishStatus(ctx)
}

// oauthClient is the HTTP client for a signed-in club: every request carries that club's current access token.
func (s *Service) oauthClient(c Credential) *http.Client {
	sess := s.signInSession()
	base := s.opt.HTTP
	if base == nil {
		base = defaultHTTP(30 * time.Second)
	}
	if sess == nil {
		return base
	}
	hc := *base
	hc.Transport = &siteauth.Transport{Base: base.Transport, Session: sess, Resource: firstNonEmpty(c.Resource, c.BaseURL), Always: true}
	return &hc
}

// refusal is a signed-in club's refusal of a push: permission_revoked (with the site's message), or the sign-in
// itself is gone (sign in again).
func refusal(err error) (string, bool) {
	if errors.Is(err, siteauth.ErrSignInAgain) || errors.Is(err, siteauth.ErrSignedOut) {
		return "AUFPV signed this laptop out. Sign in again: nothing waiting is lost.", true
	}
	var he *HTTPError
	if errors.As(err, &he) && (he.Status == http.StatusForbidden || he.Status == http.StatusUnauthorized) {
		if e := siteauth.ParseError(he.Status, []byte(he.Body)); e != nil {
			switch e.Code {
			case siteauth.CodePermissionRevoked:
				msg := e.Message
				if msg == "" {
					msg = "You can't publish results for " + firstNonEmpty(e.Club, "this club") + " any more — sign in again or ask a club admin."
				}
				return msg, true
			case siteauth.CodeTwoFactor:
				return siteauth.TwoFactorText("AUFPV"), true
			case siteauth.CodeInsufficientScope:
				return "AUFPV needs you to sign in again to allow this.", true
			case siteauth.CodeWrongSite:
				return firstNonEmpty(e.Message, "This sign-in is for another club."), true
			}
		}
	}
	return "", false
}

// SignedIn reports whether this laptop is signed in with AUFPV (not only connected with club keys).
func (s *Service) SignedIn(ctx context.Context) bool {
	sess := s.signInSession()
	return sess != nil && sess.SignedIn(ctx)
}

// eventSignedIn reports whether an event's club is a signed-in one (its pushes come from a person).
func (s *Service) clubSignedIn(ctx context.Context, ev core.ID) bool {
	ec, ok := s.eventClubOf(ctx, ev)
	if !ok {
		return false
	}
	st, err := s.load(ctx)
	if err != nil {
		return false
	}
	_, c := st.savedClub(ec.Club)
	return c != nil && c.Auth == AuthOAuth
}

// isRefusal reports a signed-in club's refusal (refusal).
func isRefusal(err error) bool { _, ok := refusal(err); return ok }

// liveSignedIn reports whether the live club is a signed-in one.
func (s *Service) liveSignedIn(ctx context.Context) bool {
	st, err := s.load(ctx)
	return err == nil && st.linked() && st.Credential.Auth == AuthOAuth
}
