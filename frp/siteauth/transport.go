package siteauth

import (
	"bytes"
	"io"
	"net/http"
	"net/url"
	"strings"
)

// Transport adds a club's access token to a site's requests: it fills in the Authorization header (only when it
// carries the Placeholder, or always when Always is set), refreshes the token and retries once after
// 401 invalid_token, and records a 403 permission_revoked against the club. The response is returned as it came,
// so the caller still sees the refusal.
type Transport struct {
	Base     http.RoundTripper
	Session  *Session
	Resource string // the club's address
	// Always: every request to the club's own address gets the token (no placeholder needed). A request to any other
	// host (a picture or clip on a file server) never does.
	Always bool
}

func (t *Transport) base() http.RoundTripper {
	if t.Base != nil {
		return t.Base
	}
	return http.DefaultTransport
}

func (t *Transport) wants(r *http.Request) bool {
	if t.Always {
		u, err := url.Parse(t.Resource)
		return err == nil && u.Host != "" && strings.EqualFold(u.Host, r.URL.Host)
	}
	h := r.Header.Get("Authorization")
	return h == "Bearer "+Placeholder
}

// RoundTrip implements http.RoundTripper.
func (t *Transport) RoundTrip(r *http.Request) (*http.Response, error) {
	if t.Session == nil || !t.wants(r) {
		return t.base().RoundTrip(r)
	}
	ctx := r.Context()
	tok, err := t.Session.AccessToken(ctx, t.Resource)
	if err != nil {
		if r.Body != nil {
			_ = r.Body.Close()
		}
		return nil, err
	}
	resp, err := t.base().RoundTrip(withToken(r, tok))
	if err != nil {
		return nil, err
	}
	retry := resp.StatusCode == http.StatusUnauthorized
	if resp.StatusCode == http.StatusBadRequest {
		// A token for no club (choose_club): forget it and ask for this club's.
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
		_ = resp.Body.Close()
		resp.Body = io.NopCloser(bytes.NewReader(b))
		if e := ParseError(resp.StatusCode, b); e != nil && e.Code == CodeChooseClub {
			retry = true
		}
	}
	switch {
	case retry:
		// The token is unknown or expired on the site, or for no club: refresh (naming the club) and try once more
		// (when the body can be sent again).
		if r.Body != nil && r.GetBody == nil {
			return resp, nil
		}
		t.Session.Invalidate(ctx, t.Resource, tok)
		tok2, err := t.Session.AccessToken(ctx, t.Resource)
		if err != nil || tok2 == tok {
			return resp, nil
		}
		r2 := withToken(r, tok2)
		if r.GetBody != nil {
			body, err := r.GetBody()
			if err != nil {
				return resp, nil
			}
			r2.Body = body
		}
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 64<<10))
		_ = resp.Body.Close()
		return t.base().RoundTrip(r2)
	case resp.StatusCode == http.StatusForbidden:
		b, _ := io.ReadAll(io.LimitReader(resp.Body, 64<<10))
		_ = resp.Body.Close()
		resp.Body = io.NopCloser(bytes.NewReader(b))
		if e := ParseError(resp.StatusCode, b); e != nil {
			switch e.Code {
			case CodePermissionRevoked:
				t.Session.MarkRevoked(ctx, t.Resource, e.Message)
			case CodeTwoFactor:
				t.Session.MarkRevoked(ctx, t.Resource, TwoFactorText(t.Session.SiteName))
			}
		}
	}
	return resp, nil
}

func withToken(r *http.Request, tok string) *http.Request {
	r2 := r.Clone(r.Context())
	r2.Header.Set("Authorization", "Bearer "+tok)
	return r2
}

// RefusedFrom reads a site's refusal from a response body already read (nil = not one).
func RefusedFrom(status int, body string) *Error {
	if status != http.StatusForbidden && status != http.StatusUnauthorized {
		return nil
	}
	return ParseError(status, []byte(strings.TrimSpace(body)))
}
