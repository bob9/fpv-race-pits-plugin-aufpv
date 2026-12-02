package aufpv

// Goggles (ELRS) from AUFPV: the club's AUFPV site is the source of pilots' goggle UIDs and OSD layouts (pilots
// set their bind phrase and layout on their profile), and the race-director console there can send goggle
// commands. While this computer is linked, AUFPV's goggle transport:
//
//   - pulls GET /dronedash/v2/elrs-config every minute (ETag-cached, kept in settings so a venue without internet
//     keeps working) and hands it to the app's goggles as the source "aufpv" (internal/elrs/sources.go);
//   - long-polls GET /dronedash/v2/elrs-commands, has the goggles carry each command out once, and acks each with
//     its outcome plus the backpack's state;
//   - uploads every finished goggle message to /dronedash/v2/elrs-delivery for the club's per-meeting delivery
//     report.
//
// One fpv-race-pits per laptop key takes the commands (a file lock), so two never each run half of them.

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"path/filepath"
	"sort"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/elrs"
)

// GoggleSource is AUFPV's id as a goggle source: its pilots' UID source and its layouts' "managed" mark.
const GoggleSource = "aufpv"

// ELRSHost is the app's goggles (internal/elrs) as AUFPV's goggle sync uses them.
type ELRSHost interface {
	ApplySource(ctx context.Context, source string, cfg elrs.SourceConfig) error
	RunSourceCommands(ctx context.Context, source string, cmds []elrs.SourceCommand) elrs.SourceAcks
	DeliveriesBetween(after, before time.Time, max int) []elrs.Delivery
	SourcePilots(source string) int
}

// gogglesKey is the settings doc holding the sync bookkeeping (and the last config, for an offline restart).
const gogglesKey = "elrs.aufpv"

// Goggle loop cadences (tests may shrink them).
var (
	gogglesConfigEvery    = time.Minute
	gogglesIdleWait       = 30 * time.Second
	gogglesUploadEvery    = 10 * time.Second
	gogglesDeliverySettle = 6 * time.Second
	gogglesPollWait       = 25
)

type gogglesDoc struct {
	ETag            string      `json:"etag,omitempty"`
	LastCommandID   int64       `json:"lastCommandId"`
	UploadedThrough time.Time   `json:"uploadedThrough"`
	Config          *ELRSConfig `json:"config,omitempty"`
	SyncedAt        *time.Time  `json:"syncedAt,omitempty"`
}

type gogglesState struct {
	mu              sync.Mutex
	host            ELRSHost
	lockDir         string
	loaded          bool
	doc             gogglesDoc
	err             string
	busy            bool // another fpv-race-pits holds this laptop key's lock
	lockToken       string
	release         func()
	commandsOff     bool // older AUFPV without the endpoints
	uploadsOff      bool
	commandsHandled int
	uploaded        int
}

// UseGoggles hands AUFPV the app's goggles; lockDir holds the per-laptop-key lock ("" = no lock). The returned
// source is the setup guide's AUFPV line.
func (s *Service) UseGoggles(host ELRSHost, lockDir string) *elrs.GoggleSource {
	s.goggles.mu.Lock()
	s.goggles.host, s.goggles.lockDir = host, lockDir
	s.goggles.mu.Unlock()
	return &elrs.GoggleSource{ID: GoggleSource, Name: "AUFPV",
		Label:  func(lang string) string { return i18n.T(lang, "AUFPV pilot sync") },
		Status: s.GogglesView,
		Sync: func(ctx context.Context) error {
			if s.ELRSClient(ctx) == nil {
				return elrs.ErrSourceNotLinked
			}
			return s.SyncGoggleConfig(ctx)
		},
		NotLinked: func(lang string) string { return i18n.T(lang, "Link this computer to your club’s AUFPV site first.") },
	}
}

func (s *Service) gogglesHost() ELRSHost {
	s.goggles.mu.Lock()
	defer s.goggles.mu.Unlock()
	return s.goggles.host
}

func (s *Service) loadGoggles(ctx context.Context) {
	s.goggles.mu.Lock()
	defer s.goggles.mu.Unlock()
	if s.goggles.loaded {
		return
	}
	_ = s.d.Settings.Get(ctx, gogglesKey, &s.goggles.doc)
	s.goggles.loaded = true
}

func (s *Service) saveGoggles(ctx context.Context) {
	s.goggles.mu.Lock()
	doc := s.goggles.doc
	s.goggles.mu.Unlock()
	if err := s.d.Settings.Put(ctx, gogglesKey, doc); err != nil {
		s.log.Warn("aufpv: save the goggle sync state", "err", err)
	}
}

func (s *Service) gogglesError(err error) {
	s.goggles.mu.Lock()
	defer s.goggles.mu.Unlock()
	if err == nil {
		s.goggles.err = ""
	} else {
		s.goggles.err = err.Error()
	}
}

// tokenLockPath is the per-laptop-key lock for the goggle command channel.
func tokenLockPath(dir, token string) string {
	sum := sha256.Sum256([]byte(token))
	return filepath.Join(dir, "elrs-aufpv-"+hex.EncodeToString(sum[:4])+".lock")
}

// gogglesClient returns the AUFPV client and holds this laptop key's single-instance lock (nil when not linked,
// without goggles, or another fpv-race-pits has it).
func (s *Service) gogglesClient(ctx context.Context) *Client {
	if s.gogglesHost() == nil {
		return nil
	}
	c := s.ELRSClient(ctx)
	s.goggles.mu.Lock()
	defer s.goggles.mu.Unlock()
	if c == nil {
		if s.goggles.release != nil {
			s.goggles.release()
			s.goggles.release, s.goggles.lockToken = nil, ""
		}
		s.goggles.busy = false
		return nil
	}
	if s.goggles.lockToken == c.Token && s.goggles.release != nil {
		return c
	}
	if s.goggles.release != nil {
		s.goggles.release()
		s.goggles.release, s.goggles.lockToken = nil, ""
	}
	if s.goggles.lockDir == "" {
		s.goggles.lockToken, s.goggles.release, s.goggles.busy = c.Token, func() {}, false
		return c
	}
	release, err := elrs.LockFile(tokenLockPath(s.goggles.lockDir, c.Token))
	switch {
	case errors.Is(err, elrs.ErrLocked):
		s.goggles.busy = true
		return nil
	case err != nil:
		release = func() {} // can't lock (read-only cache): carry on
	}
	s.goggles.busy = false
	s.goggles.lockToken, s.goggles.release = c.Token, release
	return c
}

// RunGoggles runs the config pull, the command long-poll and the delivery upload until ctx ends.
func (s *Service) RunGoggles(ctx context.Context) {
	s.loadGoggles(ctx)
	if cfg := s.cachedGoggleConfig(); cfg != nil {
		// Offline restart: keep using the last config AUFPV sent.
		if err := s.applyGoggleConfig(ctx, cfg); err != nil {
			s.log.Warn("aufpv: cached goggle config", "err", err)
		}
	}
	go s.loopEvery(ctx, gogglesConfigEvery, func() { _ = s.SyncGoggleConfig(ctx) })
	go s.loopEvery(ctx, gogglesUploadEvery, func() { _ = s.UploadDeliveries(ctx) })
	for ctx.Err() == nil {
		if s.gogglesClient(ctx) == nil {
			sleepCtx(ctx, gogglesIdleWait)
			continue
		}
		s.goggles.mu.Lock()
		off := s.goggles.commandsOff
		s.goggles.mu.Unlock()
		if off {
			sleepCtx(ctx, 5*time.Minute)
			continue
		}
		if err := s.PollGoggleCommands(ctx, gogglesPollWait); err != nil && ctx.Err() == nil {
			sleepCtx(ctx, 5*time.Second)
		}
	}
	s.goggles.mu.Lock()
	if s.goggles.release != nil {
		s.goggles.release()
		s.goggles.release = nil
	}
	s.goggles.mu.Unlock()
}

func (s *Service) loopEvery(ctx context.Context, every time.Duration, f func()) {
	for ctx.Err() == nil {
		f()
		sleepCtx(ctx, every)
	}
}

func sleepCtx(ctx context.Context, d time.Duration) {
	t := time.NewTimer(d)
	defer t.Stop()
	select {
	case <-ctx.Done():
	case <-t.C:
	}
}

func (s *Service) cachedGoggleConfig() *ELRSConfig {
	s.goggles.mu.Lock()
	defer s.goggles.mu.Unlock()
	return s.goggles.doc.Config
}

// ---- config -----------------------------------------------------------------

// SyncGoggleConfig pulls the pilot goggle config from AUFPV and applies it.
func (s *Service) SyncGoggleConfig(ctx context.Context) error {
	s.loadGoggles(ctx)
	c := s.gogglesClient(ctx)
	if c == nil {
		return nil
	}
	s.goggles.mu.Lock()
	etag := s.goggles.doc.ETag
	if s.goggles.doc.Config == nil {
		etag = ""
	}
	s.goggles.mu.Unlock()
	cfg, tag, err := c.ELRSConfig(ctx, etag)
	if err != nil {
		s.gogglesError(err)
		return err
	}
	s.gogglesError(nil)
	now := s.clk.Now()
	s.goggles.mu.Lock()
	s.goggles.doc.SyncedAt = &now
	if cfg != nil {
		s.goggles.doc.Config, s.goggles.doc.ETag = cfg, tag
	}
	s.goggles.mu.Unlock()
	if cfg != nil {
		if err := s.applyGoggleConfig(ctx, cfg); err != nil {
			return err
		}
	}
	s.saveGoggles(ctx)
	return nil
}

// applyGoggleConfig hands AUFPV's config to the goggles in their own terms.
func (s *Service) applyGoggleConfig(ctx context.Context, cfg *ELRSConfig) error {
	host := s.gogglesHost()
	if host == nil {
		return nil
	}
	return host.ApplySource(ctx, GoggleSource, GoggleConfig(cfg))
}

// GoggleConfig is AUFPV's config as a goggle source's: its layouts in fpv-race-pits' elements.
func GoggleConfig(cfg *ELRSConfig) elrs.SourceConfig {
	def := LayoutFromAUFPV(cfg.DefaultLayout)
	out := elrs.SourceConfig{Label: "AUFPV", DefaultLayout: &def, Pilots: map[string]elrs.SourcePilotConfig{},
		OptOut: append([]string(nil), cfg.OptOut...)}
	for callsign, p := range cfg.Pilots {
		sp := elrs.SourcePilotConfig{UID: p.UID}
		if p.Layout != nil {
			l := LayoutFromAUFPV(*p.Layout)
			sp.Layout = &l
		}
		out.Pilots[callsign] = sp
	}
	return out
}

// LayoutFromAUFPV converts a club-site layout to fpv-race-pits elements.
func LayoutFromAUFPV(l ELRSLayout) elrs.SourceLayout {
	out := elrs.SourceLayout{ShowAfterLaps: l.ShowAfterLaps}
	els := map[string]elrs.OsdElement{}
	put := func(key string, p ELRSElementPos, format string) {
		if _, taken := els[key]; taken && !p.Enabled {
			return
		}
		e := elrs.OsdElement{Key: key, Row: clampInt(p.Row, 0, elrs.OSDRows-1), Col: clampInt(p.Col, 0, elrs.OSDCols-1), Enabled: p.Enabled,
			Format: format, Align: elrs.AlignLeft, HoldSecs: clampInt(p.HoldSecs, elrs.HoldStay, elrs.MaxHoldSecs)}
		if p.Center {
			e.Align, e.Col = elrs.AlignCenter, 25
		}
		if key == elrs.KeyRecentLaps {
			e.Lines = clampInt(p.NumLaps, 0, elrs.MaxRecentLaps)
		}
		if old, taken := els[key]; taken && old.Enabled {
			return
		}
		els[key] = e
	}
	slugs := make([]string, 0, len(l.Elements))
	for slug := range l.Elements {
		slugs = append(slugs, slug)
	}
	sort.Strings(slugs)
	// race_status first so it owns the message row over announcements.
	sort.SliceStable(slugs, func(i, j int) bool { return slugs[i] == "race_status" && slugs[j] != "race_status" })
	for _, slug := range slugs {
		p := l.Elements[slug]
		switch slug {
		case "race_status", "announcement":
			put(elrs.KeyMessage, p, "")
		case "lap_position":
			put(elrs.KeyLap, p, "P{position} | L{lap}")
		case "lap_result":
			put(elrs.KeyTotal, p, "L{last} | T{total}")
		case "position":
			put(elrs.KeyPosition, p, "")
		case "single_lap_time":
			put(elrs.KeyLastLap, p, "L{last}")
		case "gap_result":
			put(elrs.KeyGapAhead, p, "")
		case "gap_behind":
			put(elrs.KeyGapBehind, p, "")
		case "heat_name":
			put(elrs.KeyHeat, p, "")
		case "class_name":
			put(elrs.KeyClass, p, "")
		case "event_name":
			put(elrs.KeyEvent, p, "")
		case "results":
			put(elrs.KeyResults, p, "")
		case "recent_laps":
			put(elrs.KeyRecentLaps, p, "")
		}
	}
	for _, d := range elrs.DefaultElements() {
		if _, ok := els[d.Key]; !ok {
			d.Enabled = false
			els[d.Key] = d
		}
	}
	for _, k := range elrs.ElementKeys {
		out.Elements = append(out.Elements, els[k])
	}
	return out
}

func clampInt(v, lo, hi int) int {
	if v < lo {
		return lo
	}
	if v > hi {
		return hi
	}
	return v
}

// ---- commands ---------------------------------------------------------------

// PollGoggleCommands runs one long-poll for race-director commands, has the goggles carry them out and acks the
// results.
func (s *Service) PollGoggleCommands(ctx context.Context, wait int) error {
	s.loadGoggles(ctx)
	c := s.gogglesClient(ctx)
	host := s.gogglesHost()
	if c == nil || host == nil {
		return nil
	}
	s.goggles.mu.Lock()
	after := s.goggles.doc.LastCommandID
	s.goggles.mu.Unlock()
	cmds, err := c.ELRSCommands(ctx, after, wait)
	if errors.Is(err, ErrELRSUnsupported) {
		s.goggles.mu.Lock()
		s.goggles.commandsOff = true
		s.goggles.mu.Unlock()
		return nil
	}
	if err != nil {
		s.gogglesError(err)
		return err
	}
	// At-least-once delivery: never run a command twice.
	var fresh []elrs.SourceCommand
	for _, cmd := range cmds {
		if cmd.ID > after {
			after = cmd.ID
			fresh = append(fresh, goggleCommand(cmd))
		}
	}
	if len(fresh) == 0 {
		return nil
	}
	s.goggles.mu.Lock()
	s.goggles.doc.LastCommandID = after
	s.goggles.mu.Unlock()
	s.saveGoggles(ctx)
	res := host.RunSourceCommands(ctx, GoggleSource, fresh)
	s.goggles.mu.Lock()
	s.goggles.commandsHandled += len(fresh)
	s.goggles.mu.Unlock()
	acks := make([]ELRSCommandAck, 0, len(res.Results))
	for _, a := range res.Results {
		acks = append(acks, ELRSCommandAck{ID: a.ID, Status: a.Status, Detail: a.Detail})
	}
	return c.ELRSAck(ctx, ELRSAckRequest{Results: acks, BackpackConnected: res.BackpackConnected, BackpackVersion: res.BackpackVersion,
		AgentVersion: s.d.Version})
}

// goggleCommand is an AUFPV command in the goggles' terms (a test layout's layout converted).
func goggleCommand(cmd ELRSCommand) elrs.SourceCommand {
	out := elrs.SourceCommand{ID: cmd.ID, Type: cmd.Type, Target: cmd.Target, Callsign: cmd.Callsign, Payload: cmd.Payload}
	if cmd.Type == ELRSCmdTestLayout {
		var p ELRSTestLayout
		if err := json.Unmarshal(cmd.Payload, &p); err == nil {
			out.Payload, _ = json.Marshal(elrs.TestLayoutPayload{UID: p.UID, Layout: LayoutFromAUFPV(p.Layout), DurationMs: p.DurationMs})
		}
	}
	return out
}

// ---- delivery upload ----------------------------------------------------------

// tagForUpload maps a delivery onto AUFPV's report kinds ("" = not uploaded).
func tagForUpload(d elrs.Delivery) string {
	for _, k := range ELRSDeliveryKinds {
		if d.Tag == k {
			return d.Tag
		}
	}
	switch d.Kind {
	case elrs.KindOSD:
		return "osd_lap"
	case elrs.KindRTC:
		return "clock"
	case elrs.KindChannel:
		return "channel"
	}
	return ""
}

// UploadDeliveries sends goggle messages that have settled (late reports had their chance) to AUFPV's delivery
// report.
func (s *Service) UploadDeliveries(ctx context.Context) error {
	s.loadGoggles(ctx)
	s.goggles.mu.Lock()
	off := s.goggles.uploadsOff
	through := s.goggles.doc.UploadedThrough
	s.goggles.mu.Unlock()
	host := s.gogglesHost()
	if off || host == nil {
		return nil
	}
	c := s.gogglesClient(ctx)
	if c == nil {
		return nil
	}
	cutoff := s.clk.Now().Add(-gogglesDeliverySettle)
	var msgs []ELRSDeliveryMessage
	last := through
	for _, d := range host.DeliveriesBetween(through, cutoff, 500) {
		last = d.At
		kind := tagForUpload(d)
		if kind == "" || d.Pilot == "" {
			continue
		}
		m := ELRSDeliveryMessage{SentAt: d.At.UTC().Format(time.RFC3339), Pilot: d.Pilot, Kind: kind,
			Message: d.Summary, Status: d.Status, Frames: d.Frames, FramesOK: d.FramesOK, FramesFailed: d.FramesFailed,
			RaceName: d.Race}
		if d.Attempts > 1 {
			m.Retries = d.Attempts - 1
		}
		if d.EventID != nil {
			m.EventSource = d.EventID.String()
		}
		if d.RaceID != nil {
			m.RaceSource = d.RaceID.String()
		}
		msgs = append(msgs, m)
	}
	if last.Equal(through) {
		return nil
	}
	if len(msgs) > 0 {
		err := c.ELRSDeliveries(ctx, msgs)
		if errors.Is(err, ErrELRSUnsupported) {
			s.goggles.mu.Lock()
			s.goggles.uploadsOff = true
			s.goggles.mu.Unlock()
			return nil
		}
		if err != nil {
			return err // retried next round
		}
	}
	s.goggles.mu.Lock()
	s.goggles.doc.UploadedThrough = last
	s.goggles.uploaded += len(msgs)
	s.goggles.mu.Unlock()
	s.saveGoggles(ctx)
	return nil
}

// GogglesView is the AUFPV goggle sync state (the setup guide's AUFPV line).
func (s *Service) GogglesView(ctx context.Context) elrs.CloudStatus {
	s.loadGoggles(ctx)
	host := s.gogglesHost()
	linked := host != nil && s.ELRSClient(ctx) != nil
	matched := 0
	if host != nil {
		matched = host.SourcePilots(GoggleSource)
	}
	s.goggles.mu.Lock()
	defer s.goggles.mu.Unlock()
	st := elrs.CloudStatus{Linked: linked, SyncedAt: s.goggles.doc.SyncedAt, CommandsHandled: s.goggles.commandsHandled,
		Uploaded: s.goggles.uploaded, Matched: matched}
	if cfg := s.goggles.doc.Config; cfg != nil {
		st.Pilots, st.OptOuts = len(cfg.Pilots), len(cfg.OptOut)
	}
	var detail i18n.Message
	switch {
	case !linked:
		st.State, detail = "off", i18n.M("Link this computer to your club’s AUFPV site to sync pilots’ goggle UIDs and layouts.")
	case s.goggles.busy:
		st.State, detail = "busy", i18n.M("Another fpv-race-pits on this computer already handles this club’s goggle commands.")
	case s.goggles.err != "":
		e := s.goggles.err
		st.State, detail, st.LastError = "error", i18n.M("Couldn’t reach AUFPV — using the last pilot list it sent."), &e
	case st.SyncedAt == nil:
		st.State, detail = "waiting", i18n.M("Waiting for the first pilot list from AUFPV…")
	case s.goggles.doc.Config == nil:
		st.State, detail = "waiting", i18n.M("AUFPV has no goggle setup yet — pilots add their bind phrase on their club profile.")
	default:
		st.State = "ok"
		detail = i18n.M("{count, plural, one {# pilot} other {# pilots}} from AUFPV · {matched} matched here", "count", st.Pilots, "matched", st.Matched)
	}
	return elrs.SourceStatus(st, detail)
}

// ELRSClient is the club-site client for goggle traffic: nil unless this
// computer is linked, the link is on and the laptop key hasn't been refused.
func (s *Service) ELRSClient(ctx context.Context) *Client {
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled || st.Rejected {
		return nil
	}
	return s.client(st)
}
