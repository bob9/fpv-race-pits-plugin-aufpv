package siteauth

// The sign-in's Session as the plugin sees it: fpv-race-pits runs the sign-in and keeps the grant and the clubs'
// tokens (protocol 1.2 sign-in sites, "signin.*"); the plugin asks it for what it needs, never holding a refresh
// token.

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/rpc"
)

// Club is one club of a sign-in. Resource is its address (what AccessToken takes).
type Club struct {
	ID         string `json:"id,omitempty"`
	Name       string `json:"name"`
	National   bool   `json:"national,omitempty"`
	Resource   string `json:"resource"`
	BaseURL    string `json:"baseUrl,omitempty"`
	Slug       string `json:"slug,omitempty"`
	Role       string `json:"role,omitempty"`
	CanPublish bool   `json:"canPublish"`
}

// Grant is a sign-in as fpv-race-pits hands it to the plugin (without its tokens).
type Grant struct {
	Site             string            `json:"site"`
	Issuer           string            `json:"issuer"`
	RefreshExpiresAt *time.Time        `json:"refreshExpiresAt,omitempty"`
	Scope            string            `json:"scope,omitempty"`
	Person           *Person           `json:"person,omitempty"`
	LaptopName       string            `json:"laptopName,omitempty"`
	AllClubs         *bool             `json:"allClubs,omitempty"`
	Clubs            []Club            `json:"clubs"`
	Revoked          map[string]string `json:"revoked,omitempty"`
	SignInAgain      string            `json:"signInAgain,omitempty"`
	SignedInAt       time.Time         `json:"signedInAt"`
	UpdatedAt        time.Time         `json:"updatedAt"`
}

// Club is the sign-in's club at resource (its address), when the sign-in covers it.
func (g *Grant) Club(resource string) (Club, bool) {
	for _, c := range g.Clubs {
		if SameResource(c.Resource, resource) {
			return c, true
		}
	}
	return Club{}, false
}

// Protocol error codes for a sign-in (protocol 1.2).
const (
	codeSignedOut   = -32011
	codeSignInAgain = -32012
)

// Session is one sign-in site's session.
type Session struct {
	h        frp.Host
	Site     string
	SiteName string // shown in the app's words about it ("AUFPV")
}

// NewSession is the session of site over h.
func NewSession(h frp.Host, site, name string) *Session {
	return &Session{h: h, Site: site, SiteName: name}
}

func (s *Session) call(ctx context.Context, method string, params, out any) error {
	err := s.h.Call(ctx, method, params, out)
	switch rpc.ErrorCode(err) {
	case codeSignedOut:
		return fmt.Errorf("%w: %v", ErrSignedOut, err)
	case codeSignInAgain:
		return fmt.Errorf("%w: %v", ErrSignInAgain, err)
	}
	return err
}

// Grant is the sign-in (nil when signed out).
func (s *Session) Grant(ctx context.Context) (*Grant, error) {
	var g *Grant
	if err := s.call(ctx, "signin.grant", map[string]any{"site": s.Site}, &g); err != nil {
		if errors.Is(err, ErrSignedOut) {
			return nil, nil
		}
		return nil, err
	}
	return g, nil
}

// SignedIn reports a stored sign-in.
func (s *Session) SignedIn(ctx context.Context) bool {
	g, err := s.Grant(ctx)
	return err == nil && g != nil
}

// AccessToken is a club's access token ("" resource: the sign-in's first club).
func (s *Session) AccessToken(ctx context.Context, resource string) (string, error) {
	var out struct {
		Token string `json:"token"`
	}
	err := s.call(ctx, "signin.token", map[string]any{"site": s.Site, "resource": resource}, &out)
	return out.Token, err
}

// Invalidate forgets a token the club refused, so the next AccessToken is a fresh one.
func (s *Session) Invalidate(ctx context.Context, resource, token string) {
	_ = s.call(ctx, "signin.token", map[string]any{"site": s.Site, "resource": resource, "invalidate": token}, nil)
}

// RefreshClubs asks the site again which clubs the sign-in covers.
func (s *Session) RefreshClubs(ctx context.Context) error {
	return s.call(ctx, "signin.refreshClubs", map[string]any{"site": s.Site}, nil)
}

// MarkRevoked records that a club refused this laptop, with the site's words.
func (s *Session) MarkRevoked(ctx context.Context, resource, message string) {
	_ = s.call(ctx, "signin.markRevoked", map[string]any{"site": s.Site, "resource": resource, "message": message}, nil)
}

// ClearRevoked forgets a club's refusal (it accepted this laptop again).
func (s *Session) ClearRevoked(ctx context.Context, resource string) {
	_ = s.call(ctx, "signin.clearRevoked", map[string]any{"site": s.Site, "resource": resource}, nil)
}

// SetPerson records who signed in.
func (s *Session) SetPerson(ctx context.Context, p Person) {
	_ = s.call(ctx, "signin.setPerson", map[string]any{"site": s.Site, "person": p}, nil)
}

// SignOut signs this laptop out of the site.
func (s *Session) SignOut(ctx context.Context) error {
	return s.call(ctx, "signin.signOut", map[string]any{"site": s.Site}, nil)
}
