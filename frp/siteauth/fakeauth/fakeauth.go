// Package fakeauth is a stand-in for a club site's sign-in server (AUFPV's or fpv-race-pits.com's) for tests and
// the demo:
// metadata, the browser sign-in with PKCE S256 and a loopback redirect, the device code, per-club tokens chained
// from one rotating refresh token (24-hour grace for the previous one, any other reuse revokes the sign-in),
// revocation, and the resource side's checks (invalid_token, permission_revoked, wrong_site).
package fakeauth

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

// Flavours: how the site advertises the client.
const (
	AUFPV = "aufpv"         // timing_client_ids
	FRP   = "fpv-race-pits" // first_party_clients
)

// Club is a club the person may sign the laptop in to.
type Club struct {
	ID         string
	Name       string
	Resource   string
	National   bool
	CanPublish bool
}

type grant struct {
	id        int
	clubs     []string // resources ("" = all of Clubs that can publish)
	all       bool
	scope     string
	laptop    string
	deviceID  string
	current   string
	previous  string
	prevAt    time.Time
	revoked   bool
	refreshes int
}

type access struct {
	grant    *grant
	resource string
	expires  time.Time
}

type authReq struct {
	redirect, challenge, scope, state, laptop string
	used                                      bool
	grant                                     *grant
}

type deviceReq struct {
	userCode, scope, laptop string
	resource                string   // a club's own-site sign-in: only that club
	several                 []string // several clubs named: the national page with them ticked
	approved, denied, used  bool
	grant                   *grant
	lastPoll                time.Time
	interval                int
}

// Server is the fake sign-in server.
type Server struct {
	*httptest.Server
	Flavour  string
	ClientID string
	// Person is who signs in.
	PersonName string
	// Offer: the metadata lists the client (false: the site doesn't sign the app in yet).
	Offer bool
	// Deny: the person presses Cancel on the consent screen.
	Deny bool
	// TwoFactor are clubs (by resource) that require two-step sign-in for officials, which this person lacks.
	TwoFactor map[string]bool
	// ListSites: the site lists the places to sign in (AUFPV's /oauth/timing/sites, advertised in the metadata): the
	// national club first, then the others, each at its resource.
	ListSites bool
	// AccessTTL is how long access tokens last (default 1 hour).
	AccessTTL time.Duration
	// Now is the clock (default time.Now).
	Now func() time.Time

	mu       sync.Mutex
	clubs    []Club
	ticked   []string // the clubs ticked on consent (nil = All my clubs)
	codes    map[string]*authReq
	devices  map[string]*deviceReq // by device code
	refresh  map[string]*grant
	tokens   map[string]*access
	grants   []*grant
	inFlight atomic.Int32
	// Parallel counts refreshes that overlapped another (the app must never refresh in parallel).
	Parallel atomic.Int32
	// Refreshes counts refresh grants; Exchanges code and device exchanges.
	Refreshes   atomic.Int32
	Exchanges   atomic.Int32
	Revocations atomic.Int32
	// LastResources are the clubs (resource values) the last browser sign-in named.
	LastResources []string
	// NoClubTokens counts tokens issued for no club; ChooseClub counts their use on a club's API (400 choose_club).
	NoClubTokens atomic.Int32
	ChooseClub   atomic.Int32
	// LastAuthorize is the last authorization request's query.
	LastAuthorize url.Values
	// LastDevice is the last device authorization form.
	LastDevice url.Values
	// LastAuthorizeHost is the address the last browser sign-in was opened on (a club host's, or the site's own).
	LastAuthorizeHost string
}

// New starts a fake sign-in server with the person's clubs.
func New(flavour string, clubs ...Club) *Server {
	f := &Server{Flavour: flavour, ClientID: "fpv-race-pits-app", PersonName: "Sam", Offer: true, clubs: clubs,
		codes: map[string]*authReq{}, devices: map[string]*deviceReq{}, refresh: map[string]*grant{}, tokens: map[string]*access{}}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /.well-known/oauth-authorization-server", f.metadata)
	mux.HandleFunc("GET /oauth/authorize", f.authorize)
	mux.HandleFunc("POST /oauth/token", f.token)
	mux.HandleFunc("POST /oauth/device", f.device)
	mux.HandleFunc("POST /oauth/revoke", f.revoke)
	mux.HandleFunc("GET /oauth/timing/sites", f.sites)
	f.Server = httptest.NewServer(mux)
	return f
}

// ClubHost starts a club's own site, as AUFPV's club sites run it: its sign-in page signs the laptop in for that club
// only (its address is the club's resource; give it to the club with SetClubs), and sends the browser back with the
// national site's issuer; the national site (f) still issues the tokens. Closed with f's cleanup by the caller.
func (f *Server) ClubHost() *httptest.Server {
	var host *httptest.Server
	mux := http.NewServeMux()
	mux.HandleFunc("GET /oauth/authorize", func(w http.ResponseWriter, r *http.Request) { f.authorizeOn(w, r, host.URL) })
	host = httptest.NewServer(mux)
	return host
}

func (f *Server) sites(w http.ResponseWriter, r *http.Request) {
	if !f.ListSites {
		http.NotFound(w, r)
		return
	}
	f.mu.Lock()
	var national, clubs []map[string]any
	for _, c := range f.clubs {
		var id any = c.ID
		if c.National {
			id = nil
		}
		row := map[string]any{"id": id, "name": c.Name, "national": c.National, "url": strings.TrimRight(c.Resource, "/")}
		if c.National {
			national = append(national, row)
		} else {
			clubs = append(clubs, row)
		}
	}
	f.mu.Unlock()
	writeJSON(w, 200, map[string]any{"sites": append(national, clubs...)})
}

func (f *Server) now() time.Time {
	if f.Now != nil {
		return f.Now()
	}
	return time.Now()
}

func secret(prefix string) string {
	b := make([]byte, 18)
	_, _ = rand.Read(b)
	return prefix + hex.EncodeToString(b)
}

func (f *Server) prefix(kind string) string {
	if f.Flavour == AUFPV {
		return map[string]string{"access": "ta_", "refresh": "tr_"}[kind]
	}
	return map[string]string{"access": "frp_tat_", "refresh": "frp_trt_"}[kind]
}

// SetClubs replaces the person's clubs (a permission gained or lost).
func (f *Server) SetClubs(clubs ...Club) {
	f.mu.Lock()
	f.clubs = clubs
	f.mu.Unlock()
}

// Tick makes the next consent cover only these clubs (by resource); nil = All my clubs.
func (f *Server) Tick(resources ...string) {
	f.mu.Lock()
	f.ticked = resources
	f.mu.Unlock()
}

// RevokePublish takes the publish right for a club away from the person.
func (f *Server) RevokePublish(resource string) {
	f.mu.Lock()
	defer f.mu.Unlock()
	for i := range f.clubs {
		if same(f.clubs[i].Resource, resource) {
			f.clubs[i].CanPublish = false
		}
	}
}

// ExpireAccess makes every access token unknown (the next use gets 401 invalid_token).
func (f *Server) ExpireAccess() {
	f.mu.Lock()
	f.tokens = map[string]*access{}
	f.mu.Unlock()
}

// Grants is how many sign-ins were made and how many are revoked.
func (f *Server) Grants() (made, revoked int) {
	f.mu.Lock()
	defer f.mu.Unlock()
	for _, g := range f.grants {
		made++
		if g.revoked {
			revoked++
		}
	}
	return
}

func same(a, b string) bool {
	return strings.EqualFold(strings.TrimRight(a, "/"), strings.TrimRight(b, "/"))
}

func (f *Server) metadata(w http.ResponseWriter, r *http.Request) {
	m := map[string]any{"issuer": f.URL, "authorization_endpoint": f.URL + "/oauth/authorize", "token_endpoint": f.URL + "/oauth/token",
		"device_authorization_endpoint": f.URL + "/oauth/device", "revocation_endpoint": f.URL + "/oauth/revoke",
		"code_challenge_methods_supported": []string{"S256"}}
	if f.Offer {
		if f.Flavour == AUFPV {
			m["timing_client_ids"] = []string{f.ClientID}
			if f.ListSites {
				m["timing_sites_endpoint"] = f.URL + "/oauth/timing/sites"
			}
		} else {
			m["first_party_clients"] = []map[string]any{{"client_id": f.ClientID}}
		}
	}
	writeJSON(w, 200, m)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func oauthErr(w http.ResponseWriter, status int, code, desc string) {
	writeJSON(w, status, map[string]string{"error": code, "error_description": desc})
}

// redirectOK is both sites' rule: http://127.0.0.1:{port}/oauth/callback or http://[::1]:{port}/oauth/callback.
func redirectOK(raw string) bool {
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "http" || u.Path != "/oauth/callback" || u.RawQuery != "" || u.Fragment != "" {
		return false
	}
	ip := net.ParseIP(u.Hostname())
	return ip != nil && ip.IsLoopback() && u.Port() != ""
}

func (f *Server) authorize(w http.ResponseWriter, r *http.Request) { f.authorizeOn(w, r, "") }

// authorizeOn is the sign-in page on the site itself (clubHost "") or on a club's own site (for that club only).
func (f *Server) authorizeOn(w http.ResponseWriter, r *http.Request, clubHost string) {
	q := r.URL.Query()
	f.mu.Lock()
	f.LastAuthorize = q
	f.LastAuthorizeHost = f.URL
	if clubHost != "" {
		f.LastAuthorizeHost = clubHost
	}
	f.mu.Unlock()
	if q.Get("client_id") != f.ClientID || !redirectOK(q.Get("redirect_uri")) {
		http.Error(w, "This sign-in link isn't valid", http.StatusBadRequest)
		return
	}
	back := func(v url.Values) {
		u, _ := url.Parse(q.Get("redirect_uri"))
		v.Set("state", q.Get("state"))
		v.Set("iss", f.URL)
		u.RawQuery = v.Encode()
		http.Redirect(w, r, u.String(), http.StatusSeeOther)
	}
	ch, err := base64.RawURLEncoding.DecodeString(q.Get("code_challenge"))
	if q.Get("response_type") != "code" || q.Get("code_challenge_method") != "S256" || err != nil || len(ch) != 32 {
		back(url.Values{"error": {"invalid_request"}, "error_description": {"PKCE with S256 is required"}})
		return
	}
	if f.Deny {
		back(url.Values{"error": {"access_denied"}})
		return
	}
	if res := q.Get("resource"); res != "" && clubHost != "" && !same(res, clubHost) {
		back(url.Values{"error": {"invalid_target"}, "error_description": {"sign in for this club on its own site"}})
		return
	}
	f.mu.Lock()
	f.LastResources = append([]string(nil), q["resource"]...)
	f.mu.Unlock()
	laptop := q.Get("laptop_name")
	if laptop == "" {
		laptop = q.Get("device_name")
	}
	var g *grant
	if clubHost != "" {
		g = f.newClubGrant(q.Get("scope"), laptop, q.Get("device_id"), clubHost)
	} else {
		// As AUFPV: clubs named on the national page start ticked; the person keeps those ticks (unless Tick says).
		g = f.newGrant(q.Get("scope"), laptop, q.Get("device_id"), q["resource"]...)
	}
	code := secret("code_")
	f.mu.Lock()
	f.codes[code] = &authReq{redirect: q.Get("redirect_uri"), challenge: q.Get("code_challenge"), scope: g.scope, state: q.Get("state"), grant: g}
	f.mu.Unlock()
	back(url.Values{"code": {code}})
}

func (f *Server) newGrant(scope, laptop, deviceID string, named ...string) *grant {
	if strings.TrimSpace(scope) == "" {
		scope = "timing:publish timing:events offline_access"
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	ticked := f.ticked
	if ticked == nil && len(named) > 0 {
		for _, n := range named {
			for _, c := range f.clubs {
				if same(c.Resource, n) && c.CanPublish {
					ticked = append(ticked, c.Resource)
				}
			}
		}
		if ticked == nil {
			ticked = []string{} // named clubs, none publishable: nothing ticked
		}
	}
	g := &grant{id: len(f.grants) + 1, scope: scope, laptop: laptop, deviceID: deviceID, all: ticked == nil, clubs: append([]string(nil), ticked...)}
	f.grants = append(f.grants, g)
	return g
}

// newClubGrant is a sign-in made on a club's own site: that club only.
func (f *Server) newClubGrant(scope, laptop, deviceID, resource string) *grant {
	if strings.TrimSpace(scope) == "" {
		scope = "timing:publish timing:events offline_access"
	}
	f.mu.Lock()
	defer f.mu.Unlock()
	g := &grant{id: len(f.grants) + 1, scope: scope, laptop: laptop, deviceID: deviceID, clubs: []string{resource}}
	f.grants = append(f.grants, g)
	return g
}

// grantClubs is the clubs a grant covers now (an all-clubs grant: where the person can publish).
func (f *Server) grantClubs(g *grant) []Club {
	var out []Club
	for _, c := range f.clubs {
		if g.all {
			if c.CanPublish {
				out = append(out, c)
			}
			continue
		}
		for _, t := range g.clubs {
			if same(t, c.Resource) {
				out = append(out, c)
			}
		}
	}
	return out
}

func (f *Server) clubJSON(c Club) map[string]any {
	var id any = c.ID
	if c.National {
		id = nil
	}
	return map[string]any{"id": id, "name": c.Name, "national": c.National, "resource": c.Resource, "base_url": c.Resource, "can_publish": c.CanPublish}
}

// issue mints a club's access token and (rotate) the next refresh token. Called with f.mu held. exchange: a code or
// device exchange (fpv-race-pits.com answers one without a resource, for a sign-in covering several clubs, with a
// token for no club: club null).
func (f *Server) issue(w http.ResponseWriter, g *grant, resource string, rotate bool, exchange ...bool) {
	clubs := f.grantClubs(g)
	if len(clubs) == 0 {
		oauthErr(w, 400, "invalid_target", "You can't publish results for any club on this site any more — sign in again or ask a club admin.")
		return
	}
	if f.Flavour == FRP && len(exchange) > 0 && exchange[0] && resource == "" && len(clubs) > 1 {
		f.issueNoClub(w, g, clubs, rotate)
		return
	}
	club := clubs[0]
	if resource != "" {
		found := false
		for _, c := range clubs {
			if same(c.Resource, resource) {
				club, found = c, true
			}
		}
		if !found {
			oauthErr(w, 400, "invalid_target", "this sign-in doesn't cover that club")
			return
		}
	}
	if f.Flavour == FRP && !club.CanPublish {
		writeJSON(w, 403, map[string]string{"error": "permission_revoked", "code": "permission_revoked", "club": club.Name,
			"message": "You can't publish results for " + club.Name + " any more — ask a club admin."})
		return
	}
	ttl := f.AccessTTL
	if ttl == 0 {
		ttl = time.Hour
	}
	tok := secret(f.prefix("access"))
	f.tokens[tok] = &access{grant: g, resource: club.Resource, expires: f.now().Add(ttl)}
	out := map[string]any{"access_token": tok, "token_type": "Bearer", "expires_in": int(ttl.Seconds()), "scope": g.scope,
		"resource": club.Resource, "club_name": club.Name, "club": f.clubJSON(club), "laptop_name": g.laptop}
	list := []map[string]any{}
	for _, c := range clubs {
		list = append(list, f.clubJSON(c))
	}
	out["clubs"] = list
	if f.Flavour == FRP {
		out["person"] = map[string]any{"id": "usr_1", "name": f.PersonName}
		out["all_clubs"] = g.all
	}
	if rotate && strings.Contains(g.scope, "offline_access") {
		rt := secret(f.prefix("refresh"))
		f.refresh[rt] = g
		g.current = rt
		out["refresh_token"] = rt
		out["refresh_token_expires_in"] = 7776000
	}
	writeJSON(w, 200, out)
}

// issueNoClub is fpv-race-pits.com's answer to a first sign-in covering several clubs: a token for no club (the sync
// API answers it 400 choose_club), the refresh token and the clubs.
func (f *Server) issueNoClub(w http.ResponseWriter, g *grant, clubs []Club, rotate bool) {
	tok := secret(f.prefix("access"))
	f.tokens[tok] = &access{grant: g, resource: "", expires: f.now().Add(time.Hour)}
	list := []map[string]any{}
	for _, c := range clubs {
		list = append(list, f.clubJSON(c))
	}
	out := map[string]any{"access_token": tok, "token_type": "Bearer", "expires_in": 3600, "scope": g.scope, "club": nil, "clubs": list,
		"all_clubs": g.all, "person": map[string]any{"id": "usr_1", "name": f.PersonName}, "laptop_name": g.laptop}
	if rotate && strings.Contains(g.scope, "offline_access") {
		rt := secret(f.prefix("refresh"))
		f.refresh[rt] = g
		g.current = rt
		out["refresh_token"] = rt
		out["refresh_token_expires_in"] = 7776000
	}
	f.NoClubTokens.Add(1)
	writeJSON(w, 200, out)
}

func (f *Server) token(w http.ResponseWriter, r *http.Request) {
	_ = r.ParseForm()
	if r.PostForm.Get("client_id") != f.ClientID {
		oauthErr(w, 401, "invalid_client", "")
		return
	}
	if len(r.PostForm["resource"]) > 1 {
		oauthErr(w, 400, "invalid_target", "ask for one club (resource) per request")
		return
	}
	resource := r.PostForm.Get("resource")
	switch r.PostForm.Get("grant_type") {
	case "authorization_code":
		f.Exchanges.Add(1)
		f.mu.Lock()
		defer f.mu.Unlock()
		a := f.codes[r.PostForm.Get("code")]
		if a == nil {
			oauthErr(w, 400, "invalid_grant", "")
			return
		}
		if a.used {
			a.grant.revoked = true
			oauthErr(w, 400, "invalid_grant", "")
			return
		}
		v := r.PostForm.Get("code_verifier")
		sum := sha256.Sum256([]byte(v))
		if a.redirect != r.PostForm.Get("redirect_uri") || base64.RawURLEncoding.EncodeToString(sum[:]) != a.challenge || len(v) < 43 {
			oauthErr(w, 400, "invalid_grant", "")
			return
		}
		a.used = true
		f.issue(w, a.grant, resource, true, true)
	case "urn:ietf:params:oauth:grant-type:device_code":
		f.mu.Lock()
		defer f.mu.Unlock()
		d := f.devices[r.PostForm.Get("device_code")]
		switch {
		case d == nil:
			oauthErr(w, 400, "invalid_grant", "")
		case d.used:
			if d.grant != nil {
				d.grant.revoked = true
			}
			oauthErr(w, 400, "invalid_grant", "")
		case d.denied:
			oauthErr(w, 400, "access_denied", "")
		case !d.approved:
			code := "authorization_pending"
			if !d.lastPoll.IsZero() && f.now().Sub(d.lastPoll) < 50*time.Millisecond {
				code = "slow_down"
			}
			d.lastPoll = f.now()
			oauthErr(w, 400, code, "")
		default:
			d.used = true
			f.Exchanges.Add(1)
			f.issue(w, d.grant, resource, true, true)
		}
	case "refresh_token":
		f.Refreshes.Add(1)
		if f.inFlight.Add(1) > 1 {
			f.Parallel.Add(1)
		}
		defer f.inFlight.Add(-1)
		time.Sleep(5 * time.Millisecond) // long enough for two refreshes sent at once to overlap
		f.mu.Lock()
		defer f.mu.Unlock()
		presented := r.PostForm.Get("refresh_token")
		g := f.refresh[presented]
		if g == nil || g.revoked {
			oauthErr(w, 400, "invalid_grant", "")
			return
		}
		switch {
		case presented == g.current:
			g.previous, g.prevAt = g.current, f.now()
		case presented == g.previous && f.now().Sub(g.prevAt) < 24*time.Hour:
		default:
			g.revoked = true // a replay: the whole sign-in is revoked
			oauthErr(w, 400, "invalid_grant", "refresh token reuse detected")
			return
		}
		if resource == "" && len(f.grantClubs(g)) > 1 {
			// As the website after its security fixes: a refresh must name its club when the sign-in covers several.
			oauthErr(w, 400, "invalid_target", "name the club (resource) this token is for")
			return
		}
		g.refreshes++
		f.issue(w, g, resource, true)
	default:
		oauthErr(w, 400, "unsupported_grant_type", "")
	}
}

func (f *Server) device(w http.ResponseWriter, r *http.Request) {
	_ = r.ParseForm()
	f.mu.Lock()
	f.LastDevice = r.PostForm
	f.mu.Unlock()
	if r.PostForm.Get("client_id") != f.ClientID {
		oauthErr(w, 401, "invalid_client", "")
		return
	}
	laptop := r.PostForm.Get("laptop_name")
	if laptop == "" {
		laptop = r.PostForm.Get("device_name")
	}
	resource := r.PostForm.Get("resource")
	several := r.PostForm["resource"]
	if len(several) > 1 {
		resource = "" // several clubs: the national page, with them ticked
	} else {
		several = nil
	}
	if resource != "" {
		f.mu.Lock()
		known := false
		for _, c := range f.clubs {
			known = known || (!c.National && same(c.Resource, resource))
		}
		f.mu.Unlock()
		if !known {
			oauthErr(w, 400, "invalid_target", "no such club")
			return
		}
	}
	dc := secret("dc_")
	uc := strings.ToUpper(hex.EncodeToString([]byte(dc[len(dc)-4:])))
	uc = uc[:4] + "-" + uc[4:8]
	f.mu.Lock()
	f.devices[dc] = &deviceReq{userCode: uc, scope: r.PostForm.Get("scope"), laptop: laptop, interval: 5, resource: resource, several: several}
	f.mu.Unlock()
	verify := f.URL + "/device"
	if f.Flavour == FRP {
		verify = f.URL + "/app-link"
	}
	if resource != "" {
		verify = strings.TrimRight(resource, "/") + "/device"
	}
	complete := verify + "?code=" + uc
	if len(several) > 0 {
		complete += "&" + url.Values{"resource": several}.Encode()
	}
	writeJSON(w, 200, map[string]any{"device_code": dc, "user_code": uc, "verification_uri": verify,
		"verification_uri_complete": complete, "expires_in": 600, "interval": 5})
}

// ApproveDevice is the person typing the code on another device and pressing Allow (deny: Cancel).
func (f *Server) ApproveDevice(userCode string, deny bool) bool {
	f.mu.Lock()
	var d *deviceReq
	for _, x := range f.devices {
		if x.userCode == userCode {
			d = x
		}
	}
	f.mu.Unlock()
	if d == nil {
		return false
	}
	if deny {
		f.mu.Lock()
		d.denied = true
		f.mu.Unlock()
		return true
	}
	var g *grant
	if d.resource != "" {
		g = f.newClubGrant(d.scope, d.laptop, "", d.resource)
	} else {
		g = f.newGrant(d.scope, d.laptop, "", d.several...)
	}
	f.mu.Lock()
	d.approved, d.grant = true, g
	f.mu.Unlock()
	return true
}

func (f *Server) revoke(w http.ResponseWriter, r *http.Request) {
	_ = r.ParseForm()
	f.Revocations.Add(1)
	f.mu.Lock()
	defer f.mu.Unlock()
	t := r.PostForm.Get("token")
	if g := f.refresh[t]; g != nil {
		g.revoked = true
	}
	delete(f.tokens, t)
	w.WriteHeader(200)
}

// Refusal is what a club site answers a request made with a token it won't take.
type Refusal struct {
	Status int
	Body   map[string]string
}

// Write sends the refusal.
func (r *Refusal) Write(w http.ResponseWriter) {
	if r.Status == http.StatusUnauthorized {
		w.Header().Set("WWW-Authenticate", `Bearer error="invalid_token"`)
	}
	writeJSON(w, r.Status, r.Body)
}

// Check is the resource side: the token must be live, for this club (resource), and the person must still publish
// there. ok false: the refusal to send. club "" skips the club check.
func (f *Server) Check(r *http.Request, club string) (resource string, refusal *Refusal) {
	h := r.Header.Get("Authorization")
	tok := strings.TrimPrefix(h, "Bearer ")
	f.mu.Lock()
	defer f.mu.Unlock()
	a := f.tokens[tok]
	if a == nil || f.now().After(a.expires) {
		body := map[string]string{"error": "invalid_token"}
		if f.Flavour == FRP {
			body = map[string]string{"code": "invalid_token", "error": "invalid token"}
		}
		return "", &Refusal{Status: 401, Body: body}
	}
	if a.resource == "" {
		f.ChooseClub.Add(1)
		return "", &Refusal{Status: 400, Body: map[string]string{"error": "choose_club", "code": "choose_club",
			"message": "This token is for no club: ask for one club's token (resource)."}}
	}
	var c *Club
	for i := range f.clubs {
		if same(f.clubs[i].Resource, a.resource) {
			c = &f.clubs[i]
		}
	}
	if a.grant.revoked || c == nil || !c.CanPublish {
		name := a.resource
		if c != nil {
			name = c.Name
		}
		return "", &Refusal{Status: 403, Body: map[string]string{"error": "permission_revoked", "code": "permission_revoked", "club": name,
			"message": fmt.Sprintf("You can't publish results for %s any more — sign in again or ask a club admin.", name)}}
	}
	if f.TwoFactor[a.resource] || f.TwoFactor[strings.TrimRight(a.resource, "/")] {
		return "", &Refusal{Status: 403, Body: map[string]string{"error": "two_factor_required", "code": "two_factor_required", "club": c.Name,
			"message": "Turn on two-step sign-in."}}
	}
	if club != "" && !same(club, a.resource) {
		return "", &Refusal{Status: 403, Body: map[string]string{"error": "wrong_site", "code": "wrong_site", "club": c.Name, "message": "This sign-in is for " + c.Name + "."}}
	}
	return a.resource, nil
}

// IsToken reports whether the Authorization header carries one of this server's access tokens.
func (f *Server) IsToken(r *http.Request) bool {
	tok := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	return strings.HasPrefix(tok, f.prefix("access"))
}

// FollowAuthorize is the person's browser: it opens the sign-in address and follows the site's redirect back to
// the laptop's loopback address. It returns the status of the last page.
func FollowAuthorize(authorizeURL string) (int, error) {
	resp, err := http.Get(authorizeURL)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	return resp.StatusCode, nil
}
