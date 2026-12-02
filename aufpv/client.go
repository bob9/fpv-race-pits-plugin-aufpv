package aufpv

import (
	"bytes"
	"compress/gzip"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"runtime"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
)

// The AUFPV wire contract (AUFPV's venue-agent API):
//
//	browser  GET  {auth}/dronedash/pits/setup?state&challenge&callback&name   (sign in, choose club, approve)
//	         → 303 http://127.0.0.1:<port>/auth/callback?state&code
//	desktop  POST {auth}/dronedash/pits/setup/claim {code, verifier}            → {base_url, club_name, token, computer_name}
//	         POST {base}/dronedash/v2/ingest  gzip snapshot, If-None-Match "<sha256>" → 200 {ok,…} | 204 unchanged; X-DD-Partial: 1
//	         GET  {base}/dronedash/v2/lap-corrections?wait=25&event=<id>        → 200 {corrections:[…]} | 204
//	         POST {base}/dronedash/v2/lap-corrections/ack {results:[{id,ok,detail}]}
//	         GET  {base}/dronedash/meetings.json                                → {meetings:[{id,name,current}]}
//	         GET  {base}/dronedash/v2/agent-update?platform=<os-arch>           → 200 when the key is valid
//
// Every {base} call carries "Authorization: Bearer ddi_…".

// Credential is what a claim returns (and what is stored locally).
type Credential struct {
	BaseURL      string `json:"base_url"`
	ClubName     string `json:"club_name"`
	Token        string `json:"token"`
	ComputerName string `json:"computer_name"`
	// Auth is "oauth" for a club connected by signing in (signin.go): no key, its requests carry the club's
	// current access token for Resource (the club's address on AUFPV).
	Auth     string `json:"auth,omitempty"`
	Resource string `json:"resource,omitempty"`
}

// LapCorrection is an approved lap-timing fix from the AUFPV lap-review page.
type LapCorrection struct {
	ID         int64              `json:"id"`
	EventID    string             `json:"event_id"`
	RaceID     string             `json:"race_id"`
	PilotID    string             `json:"pilot_id"`
	Pilot      string             `json:"pilot"`
	Invalidate []string           `json:"invalidate,omitempty"`
	Add        []LapCorrectionAdd `json:"add,omitempty"`
}

// LapCorrectionAdd is a lap-line crossing OffsetMs after AnchorDetectionID.
type LapCorrectionAdd struct {
	AnchorDetectionID string `json:"anchor_detection_id"`
	OffsetMs          int64  `json:"offset_ms"`
}

// LapCorrectionsResponse is the long-poll body.
type LapCorrectionsResponse struct {
	Corrections []LapCorrection `json:"corrections"`
}

// LapCorrectionResult is the venue's report for one correction.
type LapCorrectionResult struct {
	ID     int64  `json:"id"`
	OK     bool   `json:"ok"`
	Detail string `json:"detail,omitempty"`
}

// LapCorrectionAck carries results back.
type LapCorrectionAck struct {
	Results []LapCorrectionResult `json:"results"`
}

// Meeting is one entry of /dronedash/meetings.json.
type Meeting struct {
	ID      int    `json:"id"`
	Name    string `json:"name"`
	Current bool   `json:"current,omitempty"`
}

// IngestResult describes an accepted push.
type IngestResult struct {
	Status    int  // 200 or 204
	PartialOK bool // the server advertised X-DD-Partial: 1
	Unchanged bool // 204: the server already had exactly this snapshot
}

// HTTPError is a non-2xx reply from AUFPV.
type HTTPError struct {
	Status int
	Body   string
}

func (e *HTTPError) Error() string {
	if e.Body != "" {
		return fmt.Sprintf("AUFPV replied %d: %s", e.Status, e.Body)
	}
	return fmt.Sprintf("AUFPV replied %d", e.Status)
}

// Permanent reports a reply that retrying won't fix (4xx except 408/429).
func (e *HTTPError) Permanent() bool {
	return e.Status >= 400 && e.Status < 500 && e.Status != http.StatusRequestTimeout && e.Status != http.StatusTooManyRequests
}

// Unauthorized reports a rejected laptop key.
func (e *HTTPError) Unauthorized() bool {
	return e.Status == http.StatusUnauthorized || e.Status == http.StatusForbidden
}

// IsUnauthorized reports whether err is a rejected-key reply.
func IsUnauthorized(err error) bool {
	var he *HTTPError
	return errors.As(err, &he) && he.Unauthorized()
}

// IsPermanent reports whether err will not go away by retrying.
func IsPermanent(err error) bool {
	var he *HTTPError
	return errors.As(err, &he) && he.Permanent()
}

// Client talks to one AUFPV club site with a laptop key.
type Client struct {
	Base    string // club site, e.g. https://riverside.aufpv.org.au
	Token   string // ddi_… laptop key
	HTTP    *http.Client
	Version string // reported as X-DD-Agent-Version
}

func (c *Client) http() *http.Client {
	if c.HTTP != nil {
		return c.HTTP
	}
	return http.DefaultClient
}

func (c *Client) newRequest(ctx context.Context, method, path string, body io.Reader) (*http.Request, error) {
	req, err := http.NewRequestWithContext(ctx, method, strings.TrimRight(c.Base, "/")+path, body)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+c.Token)
	req.Header.Set("User-Agent", "fpv-race-pits/"+c.Version)
	req.Header.Set("X-DD-Agent-Version", c.Version)
	return req, nil
}

func replyError(resp *http.Response) error {
	b, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
	return &HTTPError{Status: resp.StatusCode, Body: strings.TrimSpace(string(b))}
}

// EncodeSnapshot marshals and gzips a snapshot, returning the gzip body, the
// uncompressed size and the If-None-Match hash (sha256 of the uncompressed
// JSON — the cloud verifies it against the inflated body).
func EncodeSnapshot(s Snapshot) (gz []byte, rawSize int, hash string, err error) {
	raw, err := json.Marshal(s)
	if err != nil {
		return nil, 0, "", err
	}
	sum := sha256.Sum256(raw)
	var buf bytes.Buffer
	zw, _ := gzip.NewWriterLevel(&buf, gzip.BestSpeed)
	if _, err := zw.Write(raw); err != nil {
		return nil, 0, "", err
	}
	if err := zw.Close(); err != nil {
		return nil, 0, "", err
	}
	return buf.Bytes(), len(raw), hex.EncodeToString(sum[:]), nil
}

// Ingest POSTs a gzip-encoded snapshot body (from EncodeSnapshot).
func (c *Client) Ingest(ctx context.Context, gz []byte, hash string) (IngestResult, error) {
	req, err := c.newRequest(ctx, http.MethodPost, "/dronedash/v2/ingest", bytes.NewReader(gz))
	if err != nil {
		return IngestResult{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Content-Encoding", "gzip")
	if hash != "" {
		req.Header.Set("If-None-Match", `"`+hash+`"`)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return IngestResult{}, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return IngestResult{}, replyError(resp)
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 8192))
	return IngestResult{Status: resp.StatusCode, PartialOK: resp.Header.Get("X-DD-Partial") == "1",
		Unchanged: resp.StatusCode == http.StatusNoContent}, nil
}

// LapCorrections long-polls for approved corrections (wait seconds, max 25),
// limited to event when set. nil, nil means none arrived.
func (c *Client) LapCorrections(ctx context.Context, wait int, event string) ([]LapCorrection, error) {
	q := url.Values{"wait": {strconv.Itoa(wait)}}
	if event != "" {
		q.Set("event", event)
	}
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/lap-corrections?"+q.Encode(), nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNoContent:
		return nil, nil
	case http.StatusOK:
	default:
		return nil, replyError(resp)
	}
	var lr LapCorrectionsResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&lr); err != nil {
		return nil, fmt.Errorf("decode lap corrections: %w", err)
	}
	return lr.Corrections, nil
}

// Ack reports applied/failed corrections.
func (c *Client) Ack(ctx context.Context, results []LapCorrectionResult) error {
	body, _ := json.Marshal(LapCorrectionAck{Results: results})
	req, err := c.newRequest(ctx, http.MethodPost, "/dronedash/v2/lap-corrections/ack", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return replyError(resp)
	}
	return nil
}

// Meetings lists the club's meetings.
func (c *Client) Meetings(ctx context.Context) ([]Meeting, error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/meetings.json", nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, replyError(resp)
	}
	var out struct {
		Meetings []Meeting `json:"meetings"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&out); err != nil {
		return nil, fmt.Errorf("decode meetings: %w", err)
	}
	return out.Meetings, nil
}

// Check verifies the laptop key (the v1 desktop's checkCredential).
// Who is whose key it is, as AUFPV answers GET /dronedash/v2/whoami: the club's name and its own address.
type Who struct {
	ClubName string `json:"club_name"`
	BaseURL  string `json:"base_url"`
	// With a sign-in (not a key): who, whether they may publish here now, and how ("key" | "oauth").
	Person     *WhoPerson `json:"person,omitempty"`
	CanPublish *bool      `json:"can_publish,omitempty"`
	Auth       string     `json:"auth,omitempty"`
	LaptopName string     `json:"laptop_name,omitempty"`
	Scope      string     `json:"scope,omitempty"`
}

// WhoPerson is the signed-in person.
type WhoPerson struct {
	ID       json.RawMessage `json:"id"`
	Name     string          `json:"name"`
	Callsign string          `json:"callsign"`
}

func (p *WhoPerson) idString() string { return strings.Trim(string(p.ID), `"`) }

// WhoAmI asks AUFPV whose key this is. ok is false when this AUFPV doesn't answer it (an older one); a refused key
// is an *HTTPError (IsUnauthorized).
func (c *Client) WhoAmI(ctx context.Context) (Who, bool, error) {
	var w Who
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/whoami", nil)
	if err != nil {
		return w, false, err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return w, false, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusOK:
	case http.StatusNotFound, http.StatusMethodNotAllowed:
		return w, false, nil
	default:
		return w, false, replyError(resp)
	}
	if json.NewDecoder(io.LimitReader(resp.Body, 64<<10)).Decode(&w) != nil {
		return Who{}, false, nil
	}
	w.ClubName = strings.TrimSpace(w.ClubName)
	return w, true, nil
}

func (c *Client) Check(ctx context.Context) error {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/agent-update?platform="+runtime.GOOS+"-"+runtime.GOARCH, nil)
	if err != nil {
		return err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return replyError(resp)
	}
	return nil
}

// Claim exchanges the browser handoff code (and the PKCE verifier only this
// machine knows) for the laptop key.
func Claim(ctx context.Context, hc *http.Client, authBase, code, verifier string) (Credential, error) {
	if hc == nil {
		hc = http.DefaultClient
	}
	body, _ := json.Marshal(map[string]string{"code": code, "verifier": verifier})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, strings.TrimRight(authBase, "/")+"/dronedash/pits/setup/claim", bytes.NewReader(body))
	if err != nil {
		return Credential{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := hc.Do(req)
	if err != nil {
		return Credential{}, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return Credential{}, replyError(resp)
	}
	var c Credential
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4096)).Decode(&c); err != nil {
		return Credential{}, fmt.Errorf("decode claim: %w", err)
	}
	if err := ValidCredential(c); err != nil {
		return Credential{}, err
	}
	return c, nil
}

// ValidCredential checks a claimed/entered credential like the v1 desktop.
func ValidCredential(c Credential) error {
	base, err := NormalizeBase(c.BaseURL)
	if err != nil || base != strings.TrimRight(c.BaseURL, "/") {
		return i18n.Errorf("AUFPV returned an invalid club address")
	}
	if len(c.Token) < 16 || len(c.Token) > 512 || strings.ContainsAny(c.Token, "\r\n\x00 ") {
		return i18n.Errorf("AUFPV returned an invalid laptop key")
	}
	return nil
}

// NormalizeBase validates a site address: HTTPS without a path (plain HTTP is
// allowed only for loopback, i.e. a local test server).
func NormalizeBase(raw string) (string, error) {
	u, err := url.Parse(strings.TrimSpace(raw))
	if err != nil || u.Hostname() == "" || u.User != nil || (u.Path != "" && u.Path != "/") || u.RawQuery != "" || u.Fragment != "" ||
		strings.ContainsAny(u.Host, " \\\r\n\t") {
		return "", i18n.Errorf("enter an HTTPS website address without a page path")
	}
	switch u.Scheme {
	case "https":
	case "http":
		if !isLoopbackHost(u.Hostname()) {
			return "", i18n.Errorf("the AUFPV address must use HTTPS")
		}
	default:
		return "", i18n.Errorf("enter an HTTPS website address without a page path")
	}
	u.Path = ""
	return u.String(), nil
}

func isLoopbackHost(h string) bool {
	if h == "localhost" {
		return true
	}
	ip := net.ParseIP(h)
	return ip != nil && ip.IsLoopback()
}

// Secret returns 32 random bytes as hex (state / verifier / tokens).
func Secret() string {
	var b [32]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b[:])
}

// Digest is the PKCE challenge: hex sha256 of the verifier.
func Digest(v string) string {
	sum := sha256.Sum256([]byte(v))
	return hex.EncodeToString(sum[:])
}

// AuthorizeURL is where the browser signs in (the v1 desktop's login target).
func AuthorizeURL(authBase, state, verifier, callback, name string) string {
	return strings.TrimRight(authBase, "/") + "/dronedash/pits/setup?" + url.Values{"state": {state},
		"challenge": {Digest(verifier)}, "callback": {callback}, "name": {name}}.Encode()
}

// defaultHTTP is the client for AUFPV calls: generous for a slow venue
// uplink, never following redirects (an auth redirect is a failure).
func defaultHTTP(timeout time.Duration) *http.Client {
	return &http.Client{Timeout: timeout, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
}
