// Package aufpv links fpv-race-pits to the AUFPV platform (optional; everything
// works unlinked). It ports fpv-race-pits v1's venue agent and desktop sign-in:
//
//   - Sign in: browser PKCE handoff (/dronedash/pits/setup → 127.0.0.1
//     callback → claim) gives a ddi_ laptop key, stored locally and never
//     returned by the API.
//   - Push: changes on the bus (race.*, results, pilots, rounds…) are
//     debounced into an offline-first queue of snapshot pushes (gzip,
//     If-None-Match/204, current-race partials while a heat runs). Failed
//     sends back off and retry in order until the connection returns.
//   - Back-channel: lap corrections approved on the AUFPV lap-review page are
//     long-polled, held for the race director, applied through the race
//     engine and acked.
//   - Paste Round: an AUFPV bracket round (JSON with ExternalIDs) becomes a
//     round of heats here, so results route back to the bracket.
//
// Endpoints are the /platforms family of api/openapi.yaml.
package aufpv

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"sort"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/clock"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pronounce"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/siteauth"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/sitecontrol"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
	"github.com/google/uuid"
)

// parseID parses a GUID string.
func parseID(s string) (core.ID, error) { return uuid.Parse(s) }

// PlatformID is the built-in AUFPV platform's id.
const PlatformID = "aufpv"

// DefaultAuthBase is where desktop sign-in happens.
const DefaultAuthBase = "https://aufpv.org.au"

// Queue item kinds and statuses (API enums).
const (
	KindSnapshot = "snapshot"
	KindPartial  = "partial"
	KindResults  = "results"
	KindAck      = "lap-correction-ack"

	StatusPending = "pending"
	StatusSending = "sending"
	StatusFailed  = "failed"
	StatusSent    = "sent"
)

// Options tune the service (tests shrink the timings).
type Options struct {
	HTTP            *http.Client
	Debounce        time.Duration // quiet time before a change is queued (default 1s)
	DetailsDebounce time.Duration // quiet time before an event's changed details go to AUFPV (default 5s)
	PartialDebounce time.Duration // while a heat runs (default 300ms)
	Heartbeat       time.Duration // full push of the active event while linked (default 60s)
	FullInterval    time.Duration // partials fall back to a full after this (default 30s)
	PollWait        int           // lap-correction long-poll seconds (default 25)
	MaxBackoff      time.Duration // retry ceiling (default 60s)
	KeepSent        int           // sent items kept for the queue view (default 50)
	LinkTTL         time.Duration // how long a started sign-in stays valid (default 10m)
	RemoteEvery     time.Duration // remote-control status report interval (default 10s)
	BracketPoll     time.Duration // how often synced brackets read AUFPV's changes (default 5s)
	ClipEvery       time.Duration // how often the open event's Up Now clips are checked (default 1m)
	WatchRetry      time.Duration // video links AUFPV can't take yet try again after this (default 5m; watchlinks.go)
	Hostname        func() string // the computer name shown on AUFPV
	// SiteControl carries out the website's race control commands and relays (nil: one of its own).
	SiteControl *sitecontrol.Service
	// Loopback has the app hand out the browser's return address and the sign-in's state (protocol 1.2
	// auth.loopback), so the app's own /auth/callback page brings the code back (auth.callback → ClaimLink). Nil: this
	// service makes them itself.
	Loopback func(ctx context.Context, label string, port int) (callbackURL, state string, err error)
}

func (o *Options) defaults() {
	if o.HTTP == nil {
		o.HTTP = defaultHTTP(30 * time.Second)
	}
	if o.Debounce == 0 {
		o.Debounce = time.Second
	}
	if o.PartialDebounce == 0 {
		o.PartialDebounce = 300 * time.Millisecond
	}
	if o.DetailsDebounce == 0 {
		o.DetailsDebounce = 5 * time.Second
	}
	if o.Heartbeat == 0 {
		o.Heartbeat = time.Minute
	}
	if o.FullInterval == 0 {
		o.FullInterval = 30 * time.Second
	}
	if o.PollWait == 0 {
		o.PollWait = 25
	}
	if o.MaxBackoff == 0 {
		o.MaxBackoff = time.Minute
	}
	if o.KeepSent == 0 {
		o.KeepSent = 50
	}
	if o.LinkTTL == 0 {
		o.LinkTTL = 10 * time.Minute
	}
	if o.RemoteEvery == 0 {
		o.RemoteEvery = 10 * time.Second
	}
	if o.BracketPoll == 0 {
		o.BracketPoll = 5 * time.Second
	}
	if o.ClipEvery == 0 {
		o.ClipEvery = time.Minute
	}
	if o.WatchRetry == 0 {
		o.WatchRetry = 5 * time.Minute
	}
	if o.Hostname == nil {
		o.Hostname = func() string {
			n, _ := os.Hostname()
			n = strings.TrimSpace(n)
			if n == "" {
				n = "Timing computer"
			}
			if len(n) > 128 {
				n = n[:128]
			}
			return n
		}
	}
}

// linkState is the persisted link (collection "platforms", doc "aufpv").
type linkState struct {
	Enabled    bool        `json:"enabled"`
	AutoPush   bool        `json:"autoPush"`
	AuthBase   string      `json:"authBase,omitempty"`
	Credential *Credential `json:"credential,omitempty"`
	LinkedAt   *time.Time  `json:"linkedAt,omitempty"`
	LastSyncAt *time.Time  `json:"lastSyncAt,omitempty"`
	LastError  string      `json:"lastError,omitempty"`
	Rejected   bool        `json:"rejected,omitempty"` // the laptop key was refused
	Offline    bool        `json:"offline,omitempty"`
	PartialOK  bool        `json:"partialOk,omitempty"`
	// What the website may do on this laptop (nil = allowed): run race
	// control and push rounds and heats, edit runs from its marshal page,
	// press imported Stream Deck keys. Up to beta.218 only: the switches are laptop-wide now (sitecontrol, which
	// copied them once); they stay here so going back a version finds them.
	RemoteControl *bool `json:"remoteControl,omitempty"`
	MarshalRelay  *bool `json:"marshalRelay,omitempty"`
	DeckRelay     *bool `json:"deckRelay,omitempty"`
	// ConfirmOnStop: results of a heat stopped from the website are
	// confirmed at once (nil = yes).
	ConfirmOnStop *bool `json:"confirmOnStop,omitempty"`
	// Inherited: the link is the club website's AUFPV connection
	// (website.go); DeclinedSite: the operator unlinked it on this laptop,
	// so it isn't taken again until they press Connect.
	Inherited    bool `json:"inherited,omitempty"`
	DeclinedSite bool `json:"declinedSite,omitempty"`
	// Clubs is every club this laptop has a key for (clubs.go); Credential is the live one's. ClubsSettled: events
	// linked before clubs were saved have been tied to the club the laptop was linked to.
	Clubs        []savedClub `json:"clubs,omitempty"`
	ClubsSettled bool        `json:"clubsSettled,omitempty"`
}

func (l linkState) linked() bool {
	return l.Credential != nil && (l.Credential.Token != "" || l.Credential.Auth == AuthOAuth)
}

// QueueItem is a queued outbound sync (SyncQueueItem + bookkeeping).
type QueueItem struct {
	ID            string          `json:"id"`
	Kind          string          `json:"kind"`
	EventID       *string         `json:"eventId"`
	RaceID        *string         `json:"raceId"`
	CreatedAt     time.Time       `json:"createdAt"`
	UpdatedAt     time.Time       `json:"updatedAt"`
	Attempts      int             `json:"attempts"`
	LastError     *string         `json:"lastError"`
	Status        string          `json:"status"`
	SizeBytes     int64           `json:"sizeBytes"`
	NextAttemptAt *time.Time      `json:"nextAttemptAt,omitempty"`
	SentAt        *time.Time      `json:"sentAt,omitempty"`
	Unchanged     bool            `json:"unchanged,omitempty"` // AUFPV already had it (204)
	Description   string          `json:"description,omitempty"`
	Payload       json.RawMessage `json:"payload,omitempty"` // ack results; never sent to clients
	// Waiting: a pending item AUFPV can't take yet, not a connection problem: "aufpv" (the site is older than this
	// plugin) or "meeting" (the meeting's results aren't there yet). It isn't counted as waiting to send.
	Waiting string `json:"waiting,omitempty"`
}

// view drops internal fields.
func (q QueueItem) view() QueueItem { q.Payload = nil; return q }

// viewIn is view with the item's words in lang: its description, and the errors fpv-race-pits writes itself (an
// error AUFPV sent is shown as it came).
func (q QueueItem) viewIn(lang string) QueueItem {
	q = q.view()
	if lang == i18n.Source {
		return q
	}
	q.Description = describeIn(lang, q.Kind, q.Description)
	if q.LastError != nil {
		e := i18n.Sprintf(lang, *q.LastError)
		q.LastError = &e
	}
	return q
}

type pendingLogin struct {
	verifier string
	expires  time.Time
}

// Service is the AUFPV platform link.
type Service struct {
	d    deps.Deps
	opt  Options
	log  *slog.Logger
	clk  clock.Clock
	ctx  context.Context // background context set by Start
	stop context.CancelFunc

	state       *store.Collection[linkState]
	queue       *store.Collection[QueueItem]
	corrections *store.Collection[Correction]
	links       *store.Collection[EventLink]
	eventClubs  *store.Collection[eventClub] // the club each event belongs to (clubs.go)
	// Website profiles of registered pilots, by lower-case callsign (PilotFacts).
	profMu   sync.Mutex
	profiles map[string]map[string]any
	imports  *store.Collection[pasteImport]
	syncs    *store.Collection[meetingLink]
	pilotIDs *store.Collection[platformPilot]
	sc       *sitecontrol.Service // race control from websites (remotecontrol.go, relays.go)

	mu             sync.Mutex
	logins         map[string]pendingLogin
	dirty          map[core.ID]string
	bracketDirty   map[core.ID]core.ID // bracket id → its event (bracketpush.go)
	watch          watchState          // the meetings' video links (watchlinks.go)
	detailsDirty   map[core.ID]bool    // events whose details changed here (eventdetails.go)
	detailsTimer   clock.Timer
	bracketImports map[core.ID][]BracketImport
	debounce       clock.Timer
	wake           clock.Timer
	wakeAt         time.Time
	heartbeat      clock.Timer
	lastFull       map[core.ID]time.Time
	lastSig        map[core.ID]string
	linkGen        chan struct{} // closed when the link changes (poller wake-up)

	kick   chan struct{}
	sendMu sync.Mutex

	inactive atomic.Bool // the AUFPV platform plugin is turned off

	// Website reads the paired club website's AUFPV connection (website.go);
	// nil = no club website feature. site/siteAt cache its answer.
	Website func(ctx context.Context) (*SiteLink, error)
	// OnClubSite reports that an event is published to the paired club website (its laps go there), so the website
	// can forward it to AUFPV. Nil = every event. An event kept off the club website is posted by the laptop itself.
	OnClubSite func(ctx context.Context, ev core.ID) bool
	// OnClubRegistrations brings pilots who registered on the club website into
	// the event (the app wires it to the pilot pack import); it returns who was
	// added and who needs the race director to choose.
	OnClubRegistrations func(ctx context.Context, eventID core.ID) (added, toCheck []string, err error)
	// Pilots is the app's pilots (pilotlinks.go, members.go); nil = no pilots are made from club members.
	Pilots PilotBook
	// Photos keeps pilots' photos (members.go: a member's AUFPV photo when the pilot has none); nil = not brought in.
	Photos PhotoStore
	// Racing reports a heat on the line or running: club members are refreshed only between heats (members.go).
	Racing func() bool
	// Pronounce is the laptop's pronunciation hub (members' pronunciations go through it); nil = not kept.
	Pronounce     *pronounce.Hub
	members       *store.Collection[memberRecord]
	memberCursors *store.Collection[memberCursor]
	membersMu     sync.Mutex
	// commentary is each club member's commentary details by callsign (members.go; PilotFacts reads them).
	commentary map[string]map[string]any
	// Importer is the app's imports (packimport.go): pilot packs become staged imports; nil = not running.
	Importer Importer
	// Brackets is the bracket service (bracketpush.go); nil = brackets aren't synced.
	Brackets BracketSource
	// Clips keeps pilots' Up Now clips (upnow.go); nil = clips aren't brought from AUFPV.
	Clips    ClipStore
	clipTags map[string]string // club + event → the clip list's ETag
	clipKick chan struct{}
	site     *SiteLink
	siteAt   time.Time

	signin *siteauth.Session // "Sign in with AUFPV": fpv-race-pits runs it, this asks it for the clubs' tokens (signin.go)

	setupMu    sync.Mutex       // meeting sync: one apply or push at a time
	setupDirty map[core.ID]bool // events whose setup changed here (debounced)

	// Remote control (remotecontrol.go) and the website relays
	// (relays.go): what was last reported and how the website answered.
	remoteMu      sync.Mutex
	remoteKick    chan struct{}
	remoteLast    RemoteStatus
	remoteLastAt  time.Time
	remoteWebsite string
	remoteErr     string
	marshalView   RelayView
	deckView      RelayView

	goggles gogglesState // the goggle (ELRS) sync (elrssync.go)

	looks looks // each club's look, sent to fpv-race-pits (clublooks.go)
}

// New builds the service (no background work until Start).
func New(d deps.Deps, opt Options) *Service {
	opt.defaults()
	log := d.Logger
	if log == nil {
		log = slog.Default()
	}
	s := &Service{d: d, opt: opt, log: log.With("component", "aufpv"), clk: d.Clock, ctx: context.Background(),
		state:         store.NewCollection[linkState](d.Store, "platforms"),
		queue:         store.NewCollection[QueueItem](d.Store, QueueCollection),
		corrections:   store.NewCollection[Correction](d.Store, "platform-lap-corrections"),
		links:         store.NewCollection[EventLink](d.Store, "event-platform-links"),
		eventClubs:    store.NewCollection[eventClub](d.Store, "aufpv-event-clubs"),
		members:       store.NewCollection[memberRecord](d.Store, "aufpv-members"),
		memberCursors: store.NewCollection[memberCursor](d.Store, "aufpv-member-cursors"),
		imports:       store.NewCollection[pasteImport](d.Store, "paste-round-imports"),
		syncs:         store.NewCollection[meetingLink](d.Store, "aufpv-meeting-sync"),
		pilotIDs:      store.NewCollection[platformPilot](d.Store, "aufpv-pilot-ids"),
		remoteKick:    make(chan struct{}, 1),
		clipTags:      map[string]string{}, clipKick: make(chan struct{}, 1),
		setupDirty: map[core.ID]bool{}, detailsDirty: map[core.ID]bool{},
		logins: map[string]pendingLogin{}, dirty: map[core.ID]string{}, lastFull: map[core.ID]time.Time{},
		lastSig: map[core.ID]string{}, linkGen: make(chan struct{}), kick: make(chan struct{}, 1)}
	// (The built-in moved its queue out of the shared "sync-queue" here once; the plugin adopts the moved queue.)
	s.sc = opt.SiteControl
	if s.sc == nil {
		s.sc = sitecontrol.New(d.Host)
	}
	// A command ran or a switch changed: report to the website now, and the Website & sharing page updates.
	s.sc.OnChange(func() {
		s.kickRemoteStatus()
		s.publishRemote()
	})
	return s
}

func (s *Service) now() time.Time { return s.clk.Now().UTC() }

func defaultState() linkState {
	return linkState{Enabled: true, AutoPush: true, AuthBase: DefaultAuthBase}
}

func (s *Service) load(ctx context.Context) (linkState, error) {
	st, err := s.state.Get(ctx, PlatformID)
	if errors.Is(err, store.ErrNotFound) {
		return defaultState(), nil
	}
	if err != nil {
		return linkState{}, err
	}
	if st.AuthBase == "" {
		st.AuthBase = DefaultAuthBase
	}
	st.adoptLive()
	return st, nil
}

// update atomically changes the persisted state (creating it on first use)
// and publishes sync.status.
func (s *Service) update(ctx context.Context, fn func(st *linkState) error) (linkState, error) {
	s.mu.Lock()
	cur, err := s.load(ctx)
	if err != nil {
		s.mu.Unlock()
		return linkState{}, err
	}
	before := cur
	if err := fn(&cur); err != nil {
		s.mu.Unlock()
		return linkState{}, err
	}
	if err := s.state.Put(ctx, PlatformID, "", cur); err != nil {
		s.mu.Unlock()
		return linkState{}, err
	}
	linkChanged := before.linked() != cur.linked() || (cur.linked() && (before.Credential.Token != cur.Credential.Token || before.Credential.BaseURL != cur.Credential.BaseURL)) ||
		before.Enabled != cur.Enabled
	if linkChanged || savedClubIDs(before) != savedClubIDs(cur) {
		defer s.kickLooks() // a club connected or disconnected: its look (clublooks.go)
	}
	if linkChanged {
		close(s.linkGen)
		s.linkGen = make(chan struct{})
	}
	s.mu.Unlock()
	s.publishStatus(ctx)
	return cur, nil
}

func (s *Service) client(st linkState) *Client {
	if !st.linked() {
		return nil
	}
	return s.clientFor(*st.Credential)
}

// ---- status ---------------------------------------------------------------

// Account is PlatformAccount.
type Account struct {
	DisplayName string     `json:"displayName"`
	ClubName    string     `json:"clubName"`
	SiteURL     *string    `json:"siteUrl"`
	LinkedAt    *time.Time `json:"linkedAt,omitempty"`
}

// Status is PlatformStatus.
type Status struct {
	State       string     `json:"state"`
	LastSyncAt  *time.Time `json:"lastSyncAt"`
	QueueLength int        `json:"queueLength"`
	LastError   *string    `json:"lastError"`
	Summary     string     `json:"summary"`
	Failed      int        `json:"failed"`
}

// Platform is the API Platform.
type Platform struct {
	ID             string         `json:"id"`
	Name           string         `json:"name"`
	Kind           string         `json:"kind"`
	PluginID       *string        `json:"pluginId"`
	Enabled        bool           `json:"enabled"`
	Linked         bool           `json:"linked"`
	Account        *Account       `json:"account"`
	Status         Status         `json:"status"`
	Capabilities   []string       `json:"capabilities"`
	Settings       map[string]any `json:"settings"`
	SettingsSchema map[string]any `json:"settingsSchema"`
	// LinkPending is true while a browser sign-in is waiting to be claimed.
	LinkPending bool `json:"linkPending"`
	// Via: laptop (this computer's own sign-in) or club-website (the paired
	// club website's AUFPV connection, nothing to set up here).
	Via string `json:"via,omitempty"`
	// WebsiteAvailable: the club website has an AUFPV connection to use.
	WebsiteAvailable bool `json:"websiteAvailable"`
	// WebsitePushes: the club website posts the current event's results to
	// AUFPV, so this laptop doesn't (one source per meeting).
	WebsitePushes bool `json:"websitePushes"`
	// Clubs is how many clubs this laptop is connected to (GET /platforms/aufpv/clubs lists them).
	Clubs int `json:"clubs"`
	// Connected is the club a sign-in just connected (the claim's answer only): it may not be the live club
	// when the open event belongs to another one.
	Connected *Account `json:"connected,omitempty"`
	// VideoLinks is the open event's ▶ Watch links on AUFPV (watchlinks.go); nil when it has none.
	VideoLinks *WatchLinksStatus `json:"videoLinks,omitempty"`
}

// settingsSchema is the settings form, its titles in lang.
func settingsSchema(lang string) map[string]any {
	return map[string]any{
		"type": "object",
		"properties": map[string]any{
			"authUrl":       map[string]any{"type": "string", "format": "uri", "title": i18n.T(lang, "AUFPV sign-in address")},
			"autoPush":      map[string]any{"type": "boolean", "title": i18n.T(lang, "Publish changes automatically"), "default": true},
			"siteUrl":       map[string]any{"type": "string", "format": "uri", "title": i18n.T(lang, "Club site (with a laptop key)"), "writeOnly": true},
			"laptopKey":     map[string]any{"type": "string", "title": i18n.T(lang, "Laptop key ({prefix})", "prefix", "ddi_…"), "writeOnly": true},
			"remoteControl": map[string]any{"type": "boolean", "title": i18n.T(lang, "Let the website run race control and push heats"), "default": true},
			"marshalRelay":  map[string]any{"type": "boolean", "title": i18n.T(lang, "Let the website's marshal page edit runs"), "default": true},
			"deckRelay":     map[string]any{"type": "boolean", "title": i18n.T(lang, "Let imported Stream Deck keys run on this laptop"), "default": true},
			"confirmOnStop": map[string]any{"type": "boolean", "title": i18n.T(lang, "Confirm results when the website stops a heat"), "default": true},
		},
	}
}

func host(raw string) string {
	if u, err := url.Parse(raw); err == nil && u.Host != "" {
		return u.Host
	}
	return raw
}

// liveOn is the linked status line: "Linked · live on club.org · synced 2 min ago".
func liveOn(lang, host string, ago *time.Duration) string {
	if ago == nil {
		return i18n.T(lang, "Linked · live on {host}", "host", host)
	}
	d := *ago
	switch {
	case d < 5*time.Second:
		return i18n.T(lang, "Linked · live on {host} · synced just now", "host", host)
	case d < time.Minute:
		return i18n.T(lang, "Linked · live on {host} · synced {n} s ago", "host", host, "n", int(d/time.Second))
	case d < time.Hour:
		return i18n.T(lang, "Linked · live on {host} · synced {n} min ago", "host", host, "n", int(d/time.Minute))
	case d < 48*time.Hour:
		return i18n.T(lang, "Linked · live on {host} · synced {n} h ago", "host", host, "n", int(d/time.Hour))
	default:
		return i18n.T(lang, "Linked · live on {host} · synced {n} days ago", "host", host, "n", int(d/(24*time.Hour)))
	}
}

func plural(n int, one, many string) string {
	if n == 1 {
		return "1 " + one
	}
	return strconv.Itoa(n) + " " + many
}

// Platform renders the platform for the API, its words in the reader's language (s.lang).
func (s *Service) Platform(ctx context.Context) (Platform, error) {
	lang := s.lang(ctx)
	st, err := s.load(ctx)
	if err != nil {
		return Platform{}, err
	}
	items, err := s.queue.List(ctx, "")
	if err != nil {
		return Platform{}, err
	}
	waiting, failed, sending := 0, 0, false
	for _, it := range items {
		if it.Status == StatusPending && it.Waiting != "" {
			continue // AUFPV can't take it yet (video links): not waiting on this laptop's connection
		}
		switch it.Status {
		case StatusPending:
			waiting++
		case StatusSending:
			waiting++
			sending = true
		case StatusFailed:
			failed++
		}
	}
	s.mu.Lock()
	pending := false
	for _, l := range s.logins {
		if s.now().Before(l.expires) {
			pending = true
		}
	}
	s.mu.Unlock()
	sw := s.sc.Switches(ctx)
	p := Platform{ID: PlatformID, Name: "AUFPV", Kind: "aufpv", Enabled: st.Enabled, Linked: st.linked(), LinkPending: pending,
		Capabilities: append([]string{"push", "lap-corrections", "brackets", "meeting-setup"}, sitecontrol.Capabilities...),
		Settings: map[string]any{"authUrl": st.AuthBase, "autoPush": st.AutoPush, "remoteControl": sw.RemoteControl,
			"marshalRelay": sw.MarshalRelay, "deckRelay": sw.DeckRelay, "confirmOnStop": sw.ConfirmOnStop},
		SettingsSchema: settingsSchema(lang)}
	status := Status{LastSyncAt: st.LastSyncAt, QueueLength: waiting, Failed: failed}
	if st.LastError != "" {
		e := i18n.Sprintf(lang, st.LastError)
		status.LastError = &e
	}
	switch {
	case !st.linked():
		status.State, status.Summary = "unlinked", i18n.T(lang, "Not linked · sign in to publish to your club page")
	case st.Rejected && st.Credential.Auth == AuthOAuth && st.LastError != "":
		status.State, status.Summary = "error", i18n.Sprintf(lang, st.LastError)
	case st.Rejected:
		status.State, status.Summary = "error", i18n.T(lang, "AUFPV refused this computer’s laptop key · sign in again")
	case !st.Enabled:
		status.State, status.Summary = "linked", i18n.T(lang, "Linked · publishing paused")
	case st.Offline:
		status.State = "offline"
		status.Summary = i18n.T(lang, "{count, plural, one {Offline · # update waits for the connection} other {Offline · # updates wait for the connection}}", "count", waiting)
	case sending || waiting > 0:
		status.State, status.Summary = "syncing", i18n.T(lang, "{count, plural, one {Linked · sending # update} other {Linked · sending # updates}}", "count", waiting)
	default:
		status.State = "linked"
		var ago *time.Duration
		if st.LastSyncAt != nil {
			d := s.now().Sub(*st.LastSyncAt)
			ago = &d
		}
		status.Summary = liveOn(lang, host(st.Credential.BaseURL), ago)
	}
	if st.linked() {
		p.Via = "laptop"
		if st.Inherited {
			p.Via = "club-website"
		}
		if st.Credential.Auth == AuthOAuth {
			p.Via = "sign-in"
		}
	}
	if l := s.cachedSite(); l != nil {
		p.WebsiteAvailable = l.LaptopKey != ""
		if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
			p.WebsitePushes = s.pushesWith(ctx, l, a.EventID)
		} else {
			p.WebsitePushes = l.pushFor("") == PushWebsite
		}
	}
	if p.WebsitePushes && st.linked() && (status.State == "linked" || status.State == "syncing") {
		status.State = "linked"
		status.Summary = i18n.T(lang, "Sent via your club website: this laptop sends nothing to AUFPV for this meeting")
	} else if st.Inherited && status.State == "linked" {
		status.Summary = strings.Replace(status.Summary, i18n.T(lang, "Linked"), i18n.T(lang, "Linked through your club website"), 1)
	}
	p.Clubs = len(st.targets())
	if st.linked() {
		site := st.Credential.BaseURL
		p.Account = &Account{DisplayName: st.Credential.ComputerName, ClubName: st.Credential.ClubName, SiteURL: &site, LinkedAt: st.LinkedAt}
	}
	p.Status = status
	if st.linked() {
		if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
			if vl := s.WatchLinksStatus(ctx, a.EventID); vl.State != "" {
				p.VideoLinks = &vl
			}
		}
	}
	return p, nil
}

// SyncStatusEvent is the sync.status payload.
type SyncStatusEvent struct {
	PlatformID string `json:"platformId"`
	Status     Status `json:"status"`
	Linked     bool   `json:"linked"`
}

func (s *Service) publishStatus(ctx context.Context) {
	p, err := s.Platform(ctx)
	if err != nil {
		return
	}
	s.d.Bus.Publish("sync.status", SyncStatusEvent{PlatformID: PlatformID, Status: p.Status, Linked: p.Linked})
}

// ---- sign-in --------------------------------------------------------------

// OAuthStart is the API OAuthStart.
type OAuthStart struct {
	AuthorizeURL string    `json:"authorizeUrl"`
	State        string    `json:"state"`
	ExpiresAt    time.Time `json:"expiresAt"`
	PollURL      string    `json:"pollUrl"`
	UserCode     *string   `json:"userCode"`
	CallbackURL  string    `json:"callbackUrl"`
	// Linked: connected at once through the club website (no sign-in tab needed).
	Linked bool   `json:"linked,omitempty"`
	Via    string `json:"via,omitempty"`
}

// StartLink begins a browser sign-in. callbackPort is the port this app is
// reached on from the browser (AUFPV only redirects to 127.0.0.1).
func (s *Service) StartLink(ctx context.Context, callbackPort int) (OAuthStart, error) {
	st, err := s.load(ctx)
	if err != nil {
		return OAuthStart{}, err
	}
	state, verifier := Secret(), Secret()
	exp := s.now().Add(s.opt.LinkTTL)
	callback := fmt.Sprintf("http://127.0.0.1:%d/auth/callback", callbackPort)
	if s.opt.Loopback != nil {
		cb, st, err := s.opt.Loopback(ctx, "AUFPV", callbackPort)
		if err != nil {
			return OAuthStart{}, err
		}
		callback, state = cb, st
	}
	s.mu.Lock()
	for k, l := range s.logins {
		if s.now().After(l.expires) {
			delete(s.logins, k)
		}
	}
	s.logins[state] = pendingLogin{verifier: verifier, expires: exp}
	s.mu.Unlock()
	s.publishStatus(ctx)
	return OAuthStart{AuthorizeURL: AuthorizeURL(st.AuthBase, state, verifier, callback, s.opt.Hostname()), State: state,
		ExpiresAt: exp, PollURL: "/api/v1/platforms/" + PlatformID, CallbackURL: callback}, nil
}

// Claim errors.
var (
	ErrLinkExpired  = errors.New("this sign-in expired or was already used")
	ErrClaimRefused = errors.New("AUFPV refused the sign-in")
	ErrNotLinked    = errors.New("not linked to AUFPV")
)

// ClaimLink finishes a sign-in: it exchanges code (from the callback) and the
// stored verifier for the laptop key and saves it. It returns the club connected.
func (s *Service) ClaimLink(ctx context.Context, state, code string) (Account, error) {
	s.mu.Lock()
	login, ok := s.logins[state]
	if ok {
		delete(s.logins, state) // single use, whatever happens next
	}
	s.mu.Unlock()
	if !ok || s.now().After(login.expires) {
		s.publishStatus(ctx)
		return Account{}, ErrLinkExpired
	}
	st, err := s.load(ctx)
	if err != nil {
		return Account{}, err
	}
	cred, err := Claim(ctx, s.opt.HTTP, st.AuthBase, code, login.verifier)
	if err != nil {
		s.publishStatus(ctx)
		var he *HTTPError
		if errors.As(err, &he) && he.Status < 500 {
			return Account{}, fmt.Errorf("%w: %s", ErrClaimRefused, he.Body)
		}
		return Account{}, err
	}
	if err := s.saveCredential(ctx, cred); err != nil {
		return Account{}, err
	}
	site := strings.TrimRight(cred.BaseURL, "/")
	now := s.now()
	return Account{DisplayName: cred.ComputerName, ClubName: cred.ClubName, SiteURL: &site, LinkedAt: &now}, nil
}

func (s *Service) saveCredential(ctx context.Context, cred Credential) error {
	_, err := s.storeCredential(ctx, cred, false)
	return err
}

// storeCredential saves a key. A laptop's own key is kept among the saved clubs and goes live, unless the open
// event belongs to the club that is live now (connecting another club then just adds it). inherited: the club
// website's AUFPV connection (website.go), live but not saved. It reports whether the key went live.
func (s *Service) storeCredential(ctx context.Context, cred Credential, inherited bool) (bool, error) {
	cred.BaseURL = strings.TrimRight(cred.BaseURL, "/")
	now := s.now()
	_, open := s.openEventClub(ctx)
	live := false
	if _, err := s.update(ctx, func(st *linkState) error {
		if !inherited {
			st.remember(cred, now)
			if open.Club != "" && open.Club != clubIDOf(cred.BaseURL) && st.linked() && !st.Inherited && st.liveClubID() == open.Club {
				return nil // the open event's club stays live
			}
		}
		st.Credential, st.LinkedAt = &cred, &now
		st.Inherited, st.DeclinedSite = inherited, false
		st.Rejected, st.Offline, st.LastError, st.PartialOK, st.LastSyncAt = false, false, "", false, nil
		live = true
		return nil
	}); err != nil {
		return false, err
	}
	if !live {
		return false, nil
	}
	s.mu.Lock()
	s.lastFull, s.lastSig = map[core.ID]time.Time{}, map[core.ID]string{}
	s.mu.Unlock()
	// Failed items that were refused with the old key get another go.
	items, _ := s.queue.List(ctx, "")
	for _, it := range items {
		if it.Status == StatusFailed {
			_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
				q.Status, q.NextAttemptAt, q.LastError = StatusPending, nil, nil
				return nil
			})
		}
	}
	s.queueActiveEvent(ctx, KindSnapshot)
	return true, nil
}

// LinkWithKey links with an existing laptop key (v1 "use an existing key").
func (s *Service) LinkWithKey(ctx context.Context, site, key string) error {
	if strings.TrimSpace(site) == "" {
		site = DefaultAuthBase // the AUFPV platform: AUFPV knows the club by its key
		if st, err := s.load(ctx); err == nil && st.AuthBase != "" {
			site = st.AuthBase
		}
	}
	base, err := NormalizeBase(site)
	if err != nil {
		return err
	}
	cred := Credential{BaseURL: base, Token: strings.TrimSpace(key), ClubName: host(base), ComputerName: s.opt.Hostname()}
	if err := ValidCredential(cred); err != nil {
		return err
	}
	c := &Client{Base: base, Token: cred.Token, HTTP: s.opt.HTTP, Version: s.d.Version}
	who, named, err := c.WhoAmI(ctx)
	if err != nil {
		return err
	}
	if named {
		if who.ClubName != "" {
			cred.ClubName = who.ClubName
		}
		if b, err := NormalizeBase(who.BaseURL); err == nil && who.BaseURL != "" {
			cred.BaseURL, c.Base = b, b // the club's own AUFPV address
		}
	}
	if err := c.Check(ctx); err != nil {
		return err
	}
	return s.saveCredential(ctx, cred)
}

// Unlink forgets every club's laptop key and drops unsent work (the club
// administrator can revoke the key on AUFPV). RemoveClub forgets one club.
func (s *Service) Unlink(ctx context.Context) error {
	if _, err := s.update(ctx, func(st *linkState) error {
		st.Credential, st.LinkedAt, st.LastError, st.Rejected, st.Offline, st.PartialOK = nil, nil, "", false, false, false
		st.Inherited, st.Clubs = false, nil
		return nil
	}); err != nil {
		return err
	}
	s.dropUnsent(ctx)
	s.publishStatus(ctx)
	return nil
}

// SetAuthBase points sign-in at another AUFPV address (tests, the demo).
func (s *Service) SetAuthBase(ctx context.Context, base string) error {
	b, err := NormalizeBase(base)
	if err != nil {
		return err
	}
	_, err = s.update(ctx, func(st *linkState) error { st.AuthBase = b; return nil })
	return err
}

// ---- queue ----------------------------------------------------------------

// QueueCollection holds AUFPV's outbound queue. Up to beta.218 AUFPV kept it in "sync-queue", which the club
// website's upstream (serversync) also uses: each side then sent, dropped and counted the other's items.
const QueueCollection = "aufpv-sync-queue"

// sharedQueue is the collection AUFPV used to share with the club website's upstream.
const sharedQueue = "sync-queue"

func strp(s string) *string { return &s }

// Enqueue adds (or coalesces into) a queued push and wakes the sender. A
// pending full push of an event absorbs partials of the same event.
func (s *Service) Enqueue(ctx context.Context, kind string, eventID, raceID core.ID, payload json.RawMessage) (QueueItem, error) {
	items, err := s.queue.List(ctx, "")
	if err != nil {
		return QueueItem{}, err
	}
	ev, rc := "", ""
	if eventID != core.NilID {
		ev = eventID.String()
	}
	if raceID != core.NilID {
		rc = raceID.String()
	}
	match := func(q QueueItem) bool {
		return q.Status == StatusPending && q.EventID != nil && *q.EventID == ev && (q.RaceID == nil) == (rc == "") &&
			(rc == "" || *q.RaceID == rc)
	}
	now := s.now()
	if kind != KindAck {
		for _, q := range items {
			if !match(q) {
				continue
			}
			if q.Kind == kind || (kind == KindPartial && (q.Kind == KindSnapshot || q.Kind == KindResults)) {
				out, err := s.queue.Update(ctx, q.ID, func(q *QueueItem) error { q.UpdatedAt = now; return nil })
				s.poke()
				return out, err
			}
		}
		if kind == KindSnapshot || kind == KindResults {
			for _, q := range items {
				if match(q) && q.Kind == KindPartial {
					_ = s.queue.Delete(ctx, q.ID)
				}
			}
		}
	}
	it := QueueItem{ID: core.NewID().String(), Kind: kind, CreatedAt: now, UpdatedAt: now, Status: StatusPending, Payload: payload}
	if ev != "" {
		it.EventID = strp(ev)
	}
	if rc != "" {
		it.RaceID = strp(rc)
	}
	it.Description = s.describe(ctx, it)
	if err := s.queue.Put(ctx, it.ID, "", it); err != nil {
		return QueueItem{}, err
	}
	s.publishStatus(ctx)
	s.poke()
	return it, nil
}

func (s *Service) describe(ctx context.Context, it QueueItem) string {
	name := ""
	if it.EventID != nil {
		if id, err := parseID(*it.EventID); err == nil {
			if e, err := s.d.Store.GetEvent(ctx, id); err == nil {
				name = e.Name
			}
		}
	}
	switch it.Kind {
	case KindPartial:
		return "Live heat · " + name
	case KindResults:
		return "Results · " + name
	case KindAck:
		return "Lap correction reply"
	case KindSetup:
		return "Meeting setup · " + name
	case KindEventDetails:
		return "Event details · " + name
	case KindWatchLinks:
		return "Video links · " + name
	case KindBracket:
		if it.RaceID != nil && s.Brackets != nil {
			if id, err := parseID(*it.RaceID); err == nil {
				if info, err := s.Brackets.SyncInfo(ctx, id); err == nil {
					return "Bracket · " + info.Name
				}
			}
		}
		return "Bracket · " + name
	default:
		return "Meeting · " + name
	}
}

// describeIn reads a stored (English) description in lang.
func describeIn(lang, kind, en string) string {
	switch kind {
	case KindPartial:
		return i18n.T(lang, "Live heat · {event}", "event", strings.TrimPrefix(en, "Live heat · "))
	case KindResults:
		return i18n.T(lang, "Results · {event}", "event", strings.TrimPrefix(en, "Results · "))
	case KindAck:
		return i18n.T(lang, "Lap correction reply")
	case KindSetup:
		return i18n.T(lang, "Meeting setup · {event}", "event", strings.TrimPrefix(en, "Meeting setup · "))
	case KindEventDetails:
		return i18n.T(lang, "Event details · {event}", "event", strings.TrimPrefix(en, "Event details · "))
	case KindWatchLinks:
		return i18n.T(lang, "Video links · {event}", "event", strings.TrimPrefix(en, "Video links · "))
	default:
		if name, ok := strings.CutPrefix(en, "Meeting · "); ok {
			return i18n.T(lang, "Meeting · {event}", "event", name)
		}
		return en
	}
}

// poke wakes the sender loop.
func (s *Service) poke() {
	select {
	case s.kick <- struct{}{}:
	default:
	}
}

// Queue lists queued work: unsent first (oldest first), then sent (newest first).
func (s *Service) Queue(ctx context.Context, status string) ([]QueueItem, error) {
	items, err := s.queue.List(ctx, "")
	if err != nil {
		return nil, err
	}
	out := make([]QueueItem, 0, len(items))
	for _, it := range items {
		if status == "" || it.Status == status {
			out = append(out, it.viewIn(s.lang(ctx)))
		}
	}
	rank := func(q QueueItem) int {
		switch q.Status {
		case StatusSending:
			return 0
		case StatusPending:
			return 1
		case StatusFailed:
			return 2
		}
		return 3
	}
	pos := map[string]int{} // insertion order breaks ties (fake clocks, fast pushes)
	for i, it := range out {
		pos[it.ID] = i
	}
	sort.SliceStable(out, func(i, j int) bool {
		ri, rj := rank(out[i]), rank(out[j])
		if ri != rj {
			return ri < rj
		}
		if ri == 3 {
			if !out[i].UpdatedAt.Equal(out[j].UpdatedAt) {
				return out[i].UpdatedAt.After(out[j].UpdatedAt)
			}
			return pos[out[i].ID] > pos[out[j].ID]
		}
		return out[i].CreatedAt.Before(out[j].CreatedAt)
	})
	return out, nil
}

// Retry sends a failed (or backing-off) item now.
func (s *Service) Retry(ctx context.Context, id string) (QueueItem, error) {
	it, err := s.queue.Update(ctx, id, func(q *QueueItem) error {
		if q.Status == StatusSent {
			q.Status = StatusPending // send it again
		}
		if q.Status == StatusFailed {
			q.Status = StatusPending
		}
		q.NextAttemptAt, q.UpdatedAt = nil, s.now()
		return nil
	})
	if err != nil {
		return QueueItem{}, err
	}
	_, _ = s.update(ctx, func(st *linkState) error { st.Offline = false; return nil })
	s.poke()
	return it.viewIn(s.lang(ctx)), nil
}

// Drop removes a queued item.
func (s *Service) Drop(ctx context.Context, id string) error {
	if err := s.queue.Delete(ctx, id); err != nil {
		return err
	}
	s.publishStatus(ctx)
	return nil
}

func (s *Service) backoff(attempts int) time.Duration {
	d := time.Second
	for i := 1; i < attempts && d < s.opt.MaxBackoff; i++ {
		d *= 2
	}
	if d > s.opt.MaxBackoff {
		d = s.opt.MaxBackoff
	}
	return d
}

// Flush sends every due item now, in order, stopping at the first transient
// failure (later items wait so the cloud sees changes in order). It returns
// when nothing more is due.
func (s *Service) Flush(ctx context.Context) {
	s.sendMu.Lock()
	defer s.sendMu.Unlock()
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled || st.Rejected {
		return
	}
	for ctx.Err() == nil {
		items, err := s.queue.List(ctx, "")
		if err != nil {
			return
		}
		var next *QueueItem
		var wakeAt time.Time
		now := s.now()
		sort.SliceStable(items, func(i, j int) bool { return items[i].CreatedAt.Before(items[j].CreatedAt) })
		for i := range items {
			it := items[i]
			if it.Status == StatusSending { // interrupted by a restart
				it.Status = StatusPending
			}
			if it.Status != StatusPending {
				continue
			}
			if it.NextAttemptAt != nil && it.NextAttemptAt.After(now) {
				if wakeAt.IsZero() || it.NextAttemptAt.Before(wakeAt) {
					wakeAt = *it.NextAttemptAt
				}
				if it.Kind == KindWatchLinks {
					continue // video links never hold the meeting's results back (they wait for them, not the reverse)
				}
				break // keep order: nothing after a backing-off item goes first
			}
			next = &it
			break
		}
		if next == nil {
			if !wakeAt.IsZero() {
				s.scheduleWake(wakeAt.Sub(now))
			}
			s.prune(ctx)
			return
		}
		if ok := s.send(ctx, *next); !ok {
			if st, err := s.load(ctx); err != nil || st.Rejected || !st.linked() {
				return // the key was refused: nothing else will get through
			}
			continue // re-list: the failed item now has a NextAttemptAt (or is failed)
		}
	}
}

func (s *Service) scheduleWake(after time.Duration) {
	s.mu.Lock()
	defer s.mu.Unlock()
	at := s.now().Add(after)
	if s.wake != nil && !s.wakeAt.IsZero() && !s.wakeAt.After(at) {
		return
	}
	if s.wake != nil {
		s.wake.Stop()
	}
	s.wakeAt = at
	s.wake = s.clk.AfterFunc(after, func() {
		s.mu.Lock()
		s.wake, s.wakeAt = nil, time.Time{}
		s.mu.Unlock()
		s.poke()
	})
}

// prune keeps the newest KeepSent sent items.
func (s *Service) prune(ctx context.Context) {
	items, err := s.queue.List(ctx, "")
	if err != nil {
		return
	}
	var sent []QueueItem
	for _, it := range items {
		if it.Status == StatusSent {
			sent = append(sent, it)
		}
	}
	if len(sent) <= s.opt.KeepSent {
		return
	}
	sort.Slice(sent, func(i, j int) bool { return sent[i].UpdatedAt.After(sent[j].UpdatedAt) })
	for _, it := range sent[s.opt.KeepSent:] {
		_ = s.queue.Delete(ctx, it.ID)
	}
}

// send delivers one item and records the outcome; it reports success.
func (s *Service) send(ctx context.Context, it QueueItem) bool {
	st, err := s.load(ctx)
	if err != nil || !st.linked() {
		return false
	}
	c := s.client(st)
	if it.Kind != KindAck && it.EventID != nil {
		if ev, perr := parseID(*it.EventID); perr == nil {
			if ec, other := s.elsewhere(ctx, ev, st); other {
				// Another club's event, queued before the live club changed: it is never sent here.
				now := s.now()
				note := i18n.T(s.clubLang(ctx), "Not sent: this event belongs to {club}", "club", firstNonEmpty(ec.ClubName, ec.Club))
				_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
					q.Status, q.SentAt, q.UpdatedAt, q.LastError, q.NextAttemptAt, q.Unchanged = StatusSent, &now, now, nil, nil, true
					q.Description = note
					return nil
				})
				return true
			}
		}
	}
	if it.Kind != KindAck && it.Kind != KindBracket && it.Kind != KindEventDetails && it.Kind != KindWatchLinks && it.EventID != nil { // brackets, event details and video links go up from here either way
		if ev, perr := parseID(*it.EventID); perr == nil && s.WebsitePushes(ctx, ev) {
			// Queued before the website took this meeting over: never posted twice.
			now := s.now()
			sentVia := i18n.T(s.clubLang(ctx), "Sent via your club website") // read here: the update holds the store
			_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
				q.Status, q.SentAt, q.UpdatedAt, q.LastError, q.NextAttemptAt, q.Unchanged = StatusSent, &now, now, nil, nil, true
				q.Description = sentVia
				return nil
			})
			return true
		}
	}
	_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
		q.Status, q.Attempts, q.UpdatedAt = StatusSending, q.Attempts+1, s.now()
		return nil
	})
	it.Attempts++
	s.publishStatus(ctx)

	var size int64
	var res IngestResult
	var sentRaces []string // the heats a results push carried (watchlinks.go)
	sctx, cancel := context.WithTimeout(ctx, 45*time.Second)
	defer cancel()
	switch it.Kind {
	case KindAck:
		var results []LapCorrectionResult
		if err = json.Unmarshal(it.Payload, &results); err == nil {
			size = int64(len(it.Payload))
			err = c.Ack(sctx, results)
		}
	case KindSetup:
		var nothing bool
		size, nothing, err = s.sendSetup(sctx, c, it)
		res.Unchanged = nothing
	case KindEventDetails:
		var nothing bool
		size, nothing, err = s.sendEventDetails(sctx, c, it)
		res.Unchanged = nothing
	case KindWatchLinks:
		var nothing bool
		size, nothing, err = s.sendWatchLinks(sctx, c, it)
		res.Unchanged = nothing
	case KindBracket:
		if it.RaceID != nil {
			var id core.ID
			if id, err = parseID(*it.RaceID); err == nil {
				err = s.syncBracket(sctx, c, id)
			}
		}
	default:
		var snap Snapshot
		var full bool
		snap, full, err = s.snapshotFor(ctx, it, st)
		if err == nil {
			var gz []byte
			var hash string
			gz, _, hash, err = EncodeSnapshot(snap)
			size = int64(len(gz))
			if err == nil {
				res, err = c.Ingest(sctx, gz, hash)
			}
			if err == nil {
				ev, _ := parseID(snap.Event.ID)
				s.mu.Lock()
				if full {
					s.lastFull[ev] = s.now()
				}
				s.lastSig[ev] = snap.RunningSignature()
				s.mu.Unlock()
				for _, r := range snap.Races {
					sentRaces = append(sentRaces, r.ID)
				}
			}
		}
	}
	now := s.now()
	if err == nil {
		if it.Kind != KindAck && it.EventID != nil {
			if ev, perr := parseID(*it.EventID); perr == nil {
				s.bindIfFree(ctx, ev, *st.Credential) // sent to this club: the event is this club's from now on
			}
		}
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.SentAt, q.UpdatedAt, q.LastError, q.NextAttemptAt, q.SizeBytes = StatusSent, &now, now, nil, nil, size
			q.Unchanged, q.Waiting = res.Unchanged, ""
			return nil
		})
		_, _ = s.update(ctx, func(st *linkState) error {
			st.LastSyncAt, st.Offline, st.LastError, st.Rejected = &now, false, "", false
			if res.Status != 0 {
				st.PartialOK = st.PartialOK || res.PartialOK
			}
			return nil
		})
		if it.Kind == KindSnapshot || it.Kind == KindPartial || it.Kind == KindResults {
			s.resultsWentUp(ctx, it, sentRaces) // the meeting (and these heats) are on AUFPV now: video links waiting for them go
		}
		return true
	}
	msg := err.Error()
	if errors.Is(err, store.ErrNotFound) {
		msg = i18n.Mark("The event no longer exists.")
	}
	var sce *setupConflictErr
	var notYet *WatchLinksNotYet
	switch {
	case errors.As(err, &notYet):
		// AUFPV can't take the video links yet (an older site, or the meeting isn't there yet): not a connection
		// problem, and nothing else waits for it. Tried again later, or as soon as the meeting's results go up.
		next := now.Add(s.opt.WatchRetry)
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.LastError, q.UpdatedAt, q.NextAttemptAt, q.SizeBytes, q.Waiting = StatusPending, &msg, now, &next, size, notYet.Reason
			return nil
		})
		s.scheduleWake(next.Sub(now))
		s.publishStatus(ctx)
	case errors.As(err, &sce):
		// Waits for the director (keep mine / use AUFPV's); not a connection problem.
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.LastError, q.UpdatedAt = StatusFailed, &msg, now
			return nil
		})
		s.publishStatus(ctx)
	case isRefusal(err):
		// A signed-in club refused the push (the person lost the right to publish, or was signed out): the item
		// stays waiting, with everything after it, and goes after the next sign-in.
		why, _ := refusal(err)
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.LastError, q.UpdatedAt, q.SizeBytes, q.NextAttemptAt = StatusPending, &why, now, size, nil
			return nil
		})
		_, _ = s.update(ctx, func(st *linkState) error { st.Rejected, st.LastError, st.Offline = true, why, false; return nil })
		msg = why
	case IsUnauthorized(err):
		msg = i18n.Mark("AUFPV refused this computer’s laptop key. Sign in again.")
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.LastError, q.UpdatedAt, q.SizeBytes = StatusFailed, &msg, now, size
			return nil
		})
		_, _ = s.update(ctx, func(st *linkState) error { st.Rejected, st.LastError, st.Offline = true, msg, false; return nil })
	case IsPermanent(err) || errors.Is(err, store.ErrNotFound):
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.LastError, q.UpdatedAt, q.SizeBytes = StatusFailed, &msg, now, size
			return nil
		})
		s.publishStatus(ctx)
	default:
		next := now.Add(s.backoff(it.Attempts))
		_, _ = s.queue.Update(ctx, it.ID, func(q *QueueItem) error {
			q.Status, q.LastError, q.UpdatedAt, q.NextAttemptAt, q.SizeBytes = StatusPending, &msg, now, &next, size
			return nil
		})
		_, _ = s.update(ctx, func(st *linkState) error { st.Offline, st.LastError = true, msg; return nil })
		s.scheduleWake(next.Sub(now))
	}
	s.log.Info("aufpv push failed", "kind", it.Kind, "attempt", it.Attempts, "err", msg)
	return false
}

// snapshotFor builds the payload for a push: a current-race partial when the
// cloud accepts them and nothing structural changed, else the whole meeting.
func (s *Service) snapshotFor(ctx context.Context, it QueueItem, st linkState) (Snapshot, bool, error) {
	if it.EventID == nil {
		return Snapshot{}, false, store.ErrNotFound
	}
	ev, err := parseID(*it.EventID)
	if err != nil {
		return Snapshot{}, false, store.ErrNotFound
	}
	snap, err := BuildSnapshot(ctx, SnapshotInput{Store: s.d.Store, Live: s.d.Race.Race, LoadedRaceID: s.d.Race.LoadedRaceID(), Now: s.now()}, ev)
	if err != nil {
		return Snapshot{}, false, err
	}
	if it.Kind == KindPartial && st.PartialOK {
		s.mu.Lock()
		last, sig := s.lastFull[ev], s.lastSig[ev]
		s.mu.Unlock()
		if !last.IsZero() && s.now().Sub(last) < s.opt.FullInterval && sig == snap.RunningSignature() {
			if part, ok := snap.CurrentRacePartial(); ok {
				return part, false, nil
			}
		}
	}
	return snap, true, nil
}

// ---- change tracking ------------------------------------------------------

var partialTopics = map[string]bool{"race.lap": true, "race.detection": true, "race.sector": true, "race.positions": true}

// watched reports topics that change what AUFPV shows.
func watched(topic string) bool {
	for _, p := range []string{"race.", "heat.", "standings.", "bracket.", "event.", "registration.", "pilot.", "round", "results", "result."} {
		if strings.HasPrefix(topic, p) {
			return topic != "race.countdown" && topic != "race-control.log"
		}
	}
	return false
}

// Observe records a bus change for the debounced push.
func (s *Service) Observe(ctx context.Context, m bus.Message) {
	if m.Topic == streamStatusTopic {
		s.observeStream(ctx, m) // the broadcast went live or ended: the meeting's video links (watchlinks.go)
		return
	}
	if !watched(m.Topic) {
		return
	}
	if m.Topic == "event.updated" && activated(m.Data) {
		s.kickLooks() // the open event's club look, read again when it is old (clublooks.go)
	}
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled {
		return
	}
	ev := core.NilID
	if m.Scope.EventID != "" {
		ev, _ = parseID(m.Scope.EventID)
	}
	if ev == core.NilID {
		a, err := store.GetActiveEvent(ctx, s.d.Store)
		if err != nil || a.EventID == core.NilID {
			return
		}
		ev = a.EventID
	}
	if m.Topic == "event.updated" && activated(m.Data) {
		s.followEvent(ctx, ev) // the open event's club goes live
		s.kickClips()
	}
	if m.Topic == "event.updated" && st.AutoPush && detailsChanged(m.Data) {
		s.observeDetails(ctx, ev) // its title, dates, times, description or venue follow to AUFPV (eventdetails.go)
	}
	if m.Topic == "bracket.updated" {
		s.observeBracket(ctx, ev, m.Data)
	}
	if setupTopic(m.Topic) && s.hasMeetingLink(ctx, ev) {
		// A synced meeting changed here: send the setup changes up (debounced).
		s.mu.Lock()
		s.setupDirty[ev] = true
		if s.debounce == nil {
			s.debounce = s.clk.AfterFunc(s.opt.Debounce, func() { s.flushDirty(ctx) })
		}
		s.mu.Unlock()
	}
	if !st.AutoPush {
		return
	}
	if watchTopic(m.Topic) {
		s.observeWatch(ctx, ev) // a heat's video link may have moved (watchlinks.go)
	}
	if !s.shouldPush(ctx, ev) {
		return
	}
	kind := KindSnapshot
	if partialTopics[m.Topic] {
		kind = KindPartial
	}
	s.mu.Lock()
	if cur := s.dirty[ev]; cur != KindSnapshot {
		s.dirty[ev] = kind
	}
	wait := s.opt.Debounce
	if kind == KindPartial {
		wait = s.opt.PartialDebounce
	}
	if s.debounce == nil {
		s.debounce = s.clk.AfterFunc(wait, func() { s.flushDirty(ctx) })
	}
	s.mu.Unlock()
}

// shouldPush: events linked to a remote meeting follow their autoPush; other
// events push only while they are the active event.
func (s *Service) shouldPush(ctx context.Context, ev core.ID) bool {
	if s.WebsitePushes(ctx, ev) {
		return false // the club website posts this meeting (one source per meeting)
	}
	if st, err := s.load(ctx); err == nil {
		if _, other := s.elsewhere(ctx, ev, st); other {
			return false // another club's event
		}
	}
	if l, err := s.links.Get(ctx, linkKey(ev, PlatformID)); err == nil {
		return l.AutoPush
	}
	a, err := store.GetActiveEvent(ctx, s.d.Store)
	return err == nil && a.EventID == ev
}

func (s *Service) flushDirty(ctx context.Context) {
	s.mu.Lock()
	dirty := s.dirty
	setup := s.setupDirty
	brk := s.bracketDirty
	watch := s.watch.dirty
	s.dirty, s.setupDirty, s.bracketDirty, s.watch.dirty = map[core.ID]string{}, map[core.ID]bool{}, map[core.ID]core.ID{}, nil
	s.debounce = nil
	s.mu.Unlock()
	for ev := range setup {
		s.queueSetupIfChanged(ctx, ev)
	}
	for b, ev := range brk {
		if _, err := s.Enqueue(ctx, KindBracket, ev, b, nil); err != nil {
			s.log.Warn("aufpv: queue bracket", "err", err)
		}
	}
	for ev, kind := range dirty {
		if _, err := s.Enqueue(ctx, kind, ev, core.NilID, nil); err != nil {
			s.log.Warn("aufpv: queue push", "err", err)
		}
	}
	for ev := range watch { // after the results: the heats they link are on AUFPV first
		if _, err := s.Enqueue(ctx, KindWatchLinks, ev, core.NilID, nil); err != nil {
			s.log.Warn("aufpv: queue video links", "err", err)
		}
	}
}

func (s *Service) queueActiveEvent(ctx context.Context, kind string) {
	a, err := store.GetActiveEvent(ctx, s.d.Store)
	if err != nil || a.EventID == core.NilID {
		return
	}
	if _, err := s.d.Store.GetEvent(ctx, a.EventID); err != nil {
		return
	}
	if st, err := s.load(ctx); err == nil {
		if _, other := s.elsewhere(ctx, a.EventID, st); other {
			return // another club's event: its club isn't connected here
		}
	}
	_, _ = s.Enqueue(ctx, kind, a.EventID, core.NilID, nil)
}

// ---- background -----------------------------------------------------------

// Start runs the sender, the bus watcher, the heartbeat and the lap
// correction poller until ctx ends.
func (s *Service) Start(ctx context.Context) {
	ctx, stop := context.WithCancel(ctx)
	s.mu.Lock()
	s.ctx, s.stop = ctx, stop
	s.mu.Unlock()
	sub := s.d.Bus.Subscribe(4096, func(topic string) bool { return watched(topic) || topic == streamStatusTopic })
	go func() {
		defer sub.Close()
		for {
			select {
			case <-ctx.Done():
				return
			case m := <-sub.C:
				s.Observe(ctx, m)
			}
		}
	}()
	go func() {
		for {
			select {
			case <-ctx.Done():
				return
			case <-s.kick:
				s.Flush(ctx)
			}
		}
	}()
	go s.CatchUpWatch(ctx) // links of meetings streamed before they went to AUFPV (watchlinks.go)
	go s.pollLoop(ctx)
	go s.setupPollLoop(ctx)
	go s.remoteStatusLoop(ctx)
	go s.remotePollLoop(ctx)
	go s.marshalRelayLoop(ctx)
	go s.deckRelayLoop(ctx)
	go s.boothRelayLoop(ctx)
	go s.siteLoop(ctx)
	go s.clubRegistrationsLoop(ctx)
	go s.bracketPollLoop(ctx)
	go s.settleClubs(ctx)
	go s.clipLoop(ctx)
	go s.membersLoop(ctx)
	go s.clubLooksLoop(ctx) // each club's look for its events (clublooks.go)
	s.scheduleHeartbeat()
	s.poke() // catch up on anything queued before a restart
}

func (s *Service) scheduleHeartbeat() {
	s.mu.Lock()
	defer s.mu.Unlock()
	ctx := s.ctx
	s.heartbeat = s.clk.AfterFunc(s.opt.Heartbeat, func() {
		if ctx.Err() != nil {
			return // stopped (the plugin was turned off): a new Start schedules its own
		}
		if st, err := s.load(ctx); err == nil && st.linked() && st.Enabled && st.AutoPush {
			s.queueActiveEvent(ctx, KindSnapshot)
		}
		s.scheduleHeartbeat()
	})
}

func (s *Service) linkChanged() <-chan struct{} {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.linkGen
}

func (s *Service) pollLoop(ctx context.Context) {
	backoff := time.Second
	for ctx.Err() == nil {
		changed := s.linkChanged()
		st, err := s.load(ctx)
		if err != nil || !st.linked() || !st.Enabled || st.Rejected {
			select {
			case <-ctx.Done():
				return
			case <-changed:
			case <-time.After(30 * time.Second):
			}
			continue
		}
		pctx, cancel := context.WithCancel(ctx)
		go func() {
			select {
			case <-changed:
				cancel()
			case <-pctx.Done():
			}
		}()
		err = s.PollOnce(pctx, s.opt.PollWait)
		cancel()
		if err == nil {
			backoff = time.Second
			continue
		}
		if ctx.Err() != nil {
			return
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-time.After(backoff):
		}
		if backoff *= 2; backoff > 30*time.Second {
			backoff = 30 * time.Second
		}
	}
}
