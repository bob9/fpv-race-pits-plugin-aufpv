package siteauth

import (
	"encoding/json"
	"errors"
	"net/url"
	"strings"
)

// ClientID is the timing app's id on both sites (a pre-registered public client: no secret).
const ClientID = "fpv-race-pits-app"

const ScopePublish = "timing:publish"

const ScopeEvents = "timing:events"

const ScopeControl = "timing:control"

const ScopeOffline = "offline_access"

// DefaultScope is what a sign-in asks for unless a feature needs more (race control, goggles).
const DefaultScope = ScopePublish + " " + ScopeEvents + " " + ScopeOffline

const CodeInvalidToken = "invalid_token"

const CodePermissionRevoked = "permission_revoked"

const CodeInsufficientScope = "insufficient_scope"

const CodeWrongSite = "wrong_site"

const CodeInvalidGrant = "invalid_grant"

const CodeInvalidTarget = "invalid_target"

const CodeAuthorizationPending = "authorization_pending"

const CodeSlowDown = "slow_down"

const CodeAccessDenied = "access_denied"

const CodeExpiredToken = "expired_token"

const

// CodeTwoFactor: the club requires two-step sign-in for officials, and this person hasn't turned it on.
CodeTwoFactor = "two_factor_required"

const

// CodeTwoFactor: the club requires two-step sign-in for officials, and this person hasn't turned it on.

// CodeChooseClub: a token for no club (a sign-in covering several) was used on a club's API: ask for the club's.
CodeChooseClub = "choose_club"

// Person is who signed in.
type Person struct {
	ID       string `json:"id,omitempty"`
	Name     string `json:"name"`
	Callsign string `json:"callsign,omitempty"`
}

// Error is a site's refusal: an OAuth error at the token endpoint, or a club site's answer to a request made with
// a token (401 invalid_token, 403 permission_revoked, insufficient_scope, wrong_site).
type Error struct {
	Status      int
	Code        string
	Description string
	Message     string // the site's own plain-words message ("You can't publish results for X any more …")
	Club        string
	Scope       string
}

// ParseError reads a site's error body (both sites' shapes: "error" or "code", "message", "club", "scope").
// It returns nil for a body that isn't one.
func ParseError(status int, body []byte) *Error {
	var w struct {
		Error       any    `json:"error"`
		Code        string `json:"code"`
		Description string `json:"error_description"`
		Message     string `json:"message"`
		Club        string `json:"club"`
		Scope       string `json:"scope"`
	}
	if json.Unmarshal(body, &w) != nil {
		return nil
	}
	e := &Error{Status: status, Code: w.Code, Description: w.Description, Message: w.Message, Club: w.Club, Scope: w.Scope}
	if s, ok := w.Error.(string); ok {
		if e.Code == "" || isOAuthCode(s) {
			e.Code = s
		} else if e.Message == "" {
			e.Message = s
		}
	}
	if e.Code == "" && e.Message == "" {
		return nil
	}
	return e
}

func isOAuthCode(s string) bool {
	switch s {
	case CodeInvalidToken, CodePermissionRevoked, CodeInsufficientScope, CodeWrongSite, CodeInvalidGrant, CodeInvalidTarget,
		CodeAuthorizationPending, CodeSlowDown, CodeAccessDenied, CodeExpiredToken, CodeTwoFactor, CodeChooseClub, "invalid_request", "invalid_client",
		"invalid_scope", "unauthorized_client", "unsupported_grant_type":
		return true
	}
	return false
}

// ErrSignedOut: this laptop isn't signed in to the site.
var ErrSignedOut = errors.New("not signed in")

// ErrSignInAgain: the site no longer accepts this laptop's sign-in (signed out on the website, revoked, or
// expired after 90 days unused): the person signs in again. Nothing waiting is lost.
var ErrSignInAgain = errors.New("sign in again")

// TwoFactorText is the plain words for two_factor_required.
func TwoFactorText(site string) string {
	if site == "" {
		site = "the website"
	}
	return "Your club needs two-step sign-in for officials — turn it on in your " + site + " account, then sign in again."
}

// About is what the sign-in screen says about a site, in the person's language: one line under its button and, for a
// site a plugin adds (AUFPV), how the plugin works and what it keeps in step, behind "How … works".
type About struct {
	Intro  string       `json:"intro,omitempty"`
	Title  string       `json:"title,omitempty"`
	Points []AboutPoint `json:"points,omitempty"`
}

// AboutPoint is one short heading and its plain-words text.
type AboutPoint struct {
	Title string `json:"title"`
	Text  string `json:"text"`
}

// Placeholder stands in for a signed-in club's token in code written for a fixed key (a station token, a laptop
// key): Transport puts the club's current access token in its place.
const Placeholder = "signed-in"

// SameResource compares two club addresses: scheme and host case-insensitively, a trailing slash ignored.
func SameResource(a, b string) bool {
	return NormResource(a) == NormResource(b) && NormResource(a) != ""
}

// NormResource is a club address in a comparable form.
func NormResource(s string) string {
	s = strings.TrimRight(strings.TrimSpace(s), "/")
	u, err := url.Parse(s)
	if err != nil || u.Host == "" {
		return strings.ToLower(s)
	}
	u.Scheme, u.Host = strings.ToLower(u.Scheme), strings.ToLower(u.Host)
	return u.String()
}
