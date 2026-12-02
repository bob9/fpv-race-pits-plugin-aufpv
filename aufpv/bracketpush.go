package aufpv

// Brackets kept in step with AUFPV, both ways.
//
// A bracket locked here is created on AUFPV as a normal AUFPV bracket (the
// website runs the same engines, so the format, settings and seed order are
// all it needs), and results entered on either side reach the other. The
// rules are internal/aufpv/bracketsync (a copy of AUFPV's): every change to
// a race's finishing order is an op; AUFPV decides each op in order (a change
// made on top of the latest wins; of two made without seeing each other, the
// later clock wins and the other is kept as a conflict) and both sides
// rebuild from the winning op of each race.
//
// Here each bracket keeps a bracketLink: the ops AUFPV decided (the feed), and
// per race the op last reconciled into this laptop's bracket (Base). Each sync
// is a three-way merge per race: this laptop's result vs Base vs AUFPV's head.
//
//   - Changed here only: sent as an op on top of Base.
//   - Changed on AUFPV only: applied here like a manual placement.
//   - Changed on both: sent; AUFPV decides; the loser is applied here and
//     listed as a conflict.
//
// Brackets go straight from this laptop to AUFPV (the club website doesn't
// carry them), through the same offline-first queue as the results.

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"io"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/bracketsync"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/brackets"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/raceformat"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// KindBracket is the queue kind for one bracket's sync (RaceID = bracket id).
const KindBracket = "bracket"

// BracketSource is the bracket service, as bracket sync needs it.
type BracketSource interface {
	// SyncInfo includes the fresh drawing's line-ups (the app's engine draws them).
	SyncInfo(ctx context.Context, id core.ID) (brackets.Info, error)
	// Preview is the app's engine replaying placings onto a bracket (to check it draws AUFPV's bracket the same).
	Preview(ctx context.Context, kind raceformat.FormatKind, cfg raceformat.Config, placings map[string][]string) ([]bracketsync.Lineup, []string, []string, error)
	ApplyRemotePlacing(ctx context.Context, id core.ID, key string, placing []string) (bool, error)
	// Taking in brackets made on AUFPV.
	ByExternalID(ctx context.Context, eventID core.ID, ext int) (core.ID, bool)
	MatchImport(ctx context.Context, eventID core.ID, names []string) (core.ID, []core.ID, []string, error)
	ImportLocked(ctx context.Context, classID core.ID, name string, ext int, kind raceformat.FormatKind, cfg raceformat.Config) (core.ID, error)
}

// ---- wire ------------------------------------------------------------------

// BracketConfig is a bracket's engine settings on the wire.
type BracketConfig struct {
	Kind               string      `json:"kind"`
	EliminationType    string      `json:"eliminationType,omitempty"`
	FinalsFormat       string      `json:"finalsFormat,omitempty"`
	PilotsPerRace      int         `json:"pilotsPerRace,omitempty"`
	PilotsToAdvance    int         `json:"pilotsToAdvance,omitempty"`
	AceWinsRequired    int         `json:"aceWinsRequired,omitempty"`
	Mains              []string    `json:"mains,omitempty"`
	Rounds             int         `json:"rounds,omitempty"`
	Direction          string      `json:"direction,omitempty"`
	PointsTable        map[int]int `json:"pointsTable,omitempty"`
	DropWorst          int         `json:"dropWorst,omitempty"`
	QualifierCTA       bool        `json:"qualifierCta,omitempty"`
	QualifierPhotoSeed bool        `json:"qualifierPhotoSeed,omitempty"`
	PilotsPerMain      int         `json:"pilotsPerMain,omitempty"`
	BumpUp             int         `json:"bumpUp,omitempty"`
	CTAMains           []string    `json:"ctaMains,omitempty"`
}

func bracketConfigOf(kind raceformat.FormatKind, c raceformat.Config) BracketConfig {
	return BracketConfig{Kind: string(kind), EliminationType: c.EliminationType, FinalsFormat: c.FinalsFormat,
		PilotsPerRace: c.PilotsPerRace, PilotsToAdvance: c.PilotsToAdvance, AceWinsRequired: c.AceWinsRequired,
		Mains: c.Mains, Rounds: c.Rounds, Direction: c.Direction, PointsTable: c.PointsTable, DropWorst: c.DropWorst,
		QualifierCTA: c.QualifierCTA, QualifierPhotoSeed: c.QualifierPhotoSeed,
		PilotsPerMain: c.PilotsPerMain, BumpUp: c.BumpUp, CTAMains: c.CTAMains}
}

// BracketSeed is one seeded pilot on the wire (Key = the pilot's id here).
type BracketSeed struct {
	Key     string `json:"key"`
	Name    string `json:"name"`
	UserID  int    `json:"userId,omitempty"`
	PilotID int    `json:"pilotId,omitempty"`
}

// BracketPush is a bracket sent to AUFPV.
type BracketPush struct {
	Source    string               `json:"source,omitempty"`
	BracketID int                  `json:"bracketId,omitempty"`
	Name      string               `json:"name"`
	EventID   int                  `json:"eventId,omitempty"`
	Published *bool                `json:"published,omitempty"`
	Config    BracketConfig        `json:"config"`
	Seeds     []BracketSeed        `json:"seeds"`
	Lineups   []bracketsync.Lineup `json:"lineups,omitempty"`
}

// RemoteBracketRace is one race of a bracket on AUFPV.
type RemoteBracketRace struct {
	Race     string   `json:"race"`
	ID       int      `json:"id"`
	Title    string   `json:"title,omitempty"`
	Pilots   []string `json:"pilots"`
	Complete bool     `json:"complete"`
	Void     bool     `json:"void,omitempty"`
	Placings []string `json:"placings,omitempty"`
	Head     string   `json:"head,omitempty"`
}

// RemoteBracket is a bracket as AUFPV holds it.
type RemoteBracket struct {
	BracketID int                 `json:"bracketId"`
	Source    string              `json:"source,omitempty"`
	Origin    string              `json:"origin"`
	Epoch     int                 `json:"epoch"`
	Name      string              `json:"name"`
	EventID   int                 `json:"eventId,omitempty"`
	Status    string              `json:"status"`
	Published bool                `json:"published"`
	Champion  string              `json:"champion,omitempty"`
	Config    BracketConfig       `json:"config"`
	Seeds     []BracketSeed       `json:"seeds"`
	Races     []RemoteBracketRace `json:"races"`
	Stale     []string            `json:"stale,omitempty"`
	Conflicts []bracketsync.Op    `json:"conflicts,omitempty"`
	LastSeq   int64               `json:"lastSeq"`
	URL       string              `json:"url"`
}

// BracketOpResult is AUFPV's decision on one sent op.
type BracketOpResult struct {
	ID           string `json:"id"`
	Seq          int64  `json:"seq,omitempty"`
	Outcome      string `json:"outcome"`
	ConflictWith string `json:"conflictWith,omitempty"`
	Message      string `json:"message,omitempty"`
}

// BracketFeed is the ops after a seq, with the bracket as it stands.
type BracketFeed struct {
	Epoch   int              `json:"epoch"`
	Ops     []bracketsync.Op `json:"ops"`
	Bracket RemoteBracket    `json:"bracket"`
}

// RemoteError is AUFPV's own reason for refusing a bracket ("different-drawing", …).
type RemoteError struct {
	Status  int
	Code    string `json:"error"`
	Message string `json:"message"`
}

func (e *RemoteError) Error() string {
	if e.Message != "" {
		return e.Message
	}
	return i18n.T(i18n.Source, "AUFPV replied {status}", "status", e.Status)
}

func (c *Client) bracketCall(ctx context.Context, method, path string, in, out any) error {
	var body io.Reader
	if in != nil {
		b, err := json.Marshal(in)
		if err != nil {
			return err
		}
		body = bytes.NewReader(b)
	}
	req, err := c.newRequest(ctx, method, path, body)
	if err != nil {
		return err
	}
	if in != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode/100 != 2 {
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, 4096))
		var re RemoteError
		if json.Unmarshal(raw, &re) == nil && re.Code != "" {
			re.Status = resp.StatusCode
			if resp.StatusCode < 500 && resp.StatusCode != http.StatusRequestTimeout && resp.StatusCode != http.StatusTooManyRequests {
				return &HTTPError{Status: resp.StatusCode, Body: re.Message}
			}
		}
		return &HTTPError{Status: resp.StatusCode, Body: strings.TrimSpace(string(raw))}
	}
	if out == nil {
		return nil
	}
	return json.NewDecoder(io.LimitReader(resp.Body, 16<<20)).Decode(out)
}

// PushBracket creates or updates a bracket on AUFPV.
func (c *Client) PushBracket(ctx context.Context, p BracketPush) (RemoteBracket, error) {
	var out RemoteBracket
	err := c.bracketCall(ctx, http.MethodPost, "/dronedash/v2/brackets", p, &out)
	return out, err
}

// BracketFeed reads a bracket's ops after a seq.
func (c *Client) BracketFeed(ctx context.Context, id int, after int64) (BracketFeed, error) {
	var out BracketFeed
	err := c.bracketCall(ctx, http.MethodGet, "/dronedash/v2/brackets/"+strconv.Itoa(id)+"/ops?after="+strconv.FormatInt(after, 10), nil, &out)
	return out, err
}

// SendBracketOps sends ops and returns AUFPV's decisions.
func (c *Client) SendBracketOps(ctx context.Context, id int, ops []bracketsync.Op) ([]BracketOpResult, RemoteBracket, error) {
	var out struct {
		Results []BracketOpResult `json:"results"`
		Bracket RemoteBracket     `json:"bracket"`
	}
	err := c.bracketCall(ctx, http.MethodPost, "/dronedash/v2/brackets/"+strconv.Itoa(id)+"/ops", map[string]any{"ops": ops}, &out)
	return out.Results, out.Bracket, err
}

// GetBracket reads one bracket from AUFPV.
func (c *Client) GetBracket(ctx context.Context, id int) (RemoteBracket, error) {
	var out RemoteBracket
	err := c.bracketCall(ctx, http.MethodGet, "/dronedash/v2/brackets/"+strconv.Itoa(id), nil, &out)
	return out, err
}

// DeleteBracket removes a bracket this laptop created on AUFPV.
func (c *Client) DeleteBracket(ctx context.Context, id int) error {
	return c.bracketCall(ctx, http.MethodDelete, "/dronedash/v2/brackets/"+strconv.Itoa(id), nil, nil)
}

// RemoteBracketSummary is one bracket in an event's list.
type RemoteBracketSummary struct {
	BracketID int       `json:"bracketId"`
	Name      string    `json:"name"`
	Kind      string    `json:"kind"`
	Status    string    `json:"status"`
	Published bool      `json:"published"`
	Epoch     int       `json:"epoch"`
	Source    string    `json:"source,omitempty"`
	Origin    string    `json:"origin"`
	EventID   int       `json:"eventId,omitempty"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// ListBrackets lists an AUFPV event's brackets.
func (c *Client) ListBrackets(ctx context.Context, eventID int) ([]RemoteBracketSummary, error) {
	var out struct {
		Brackets []RemoteBracketSummary `json:"brackets"`
	}
	err := c.bracketCall(ctx, http.MethodGet, "/dronedash/v2/brackets?event="+url.QueryEscape(strconv.Itoa(eventID)), nil, &out)
	return out.Brackets, err
}

// ---- state -----------------------------------------------------------------

// bracketBase is the op last reconciled into this laptop's bracket for a race.
type bracketBase struct {
	Op       string   `json:"op,omitempty"`
	Placings []string `json:"placings,omitempty"`
}

// bracketLink is one bracket's sync state (collection "aufpv-bracket-sync",
// id = local bracket id).
type bracketLink struct {
	BracketID string `json:"bracketId"`
	EventID   string `json:"eventId"`
	Name      string `json:"name"`
	RemoteID  int    `json:"remoteId,omitempty"`
	URL       string `json:"url,omitempty"`
	Epoch     int    `json:"epoch,omitempty"`
	// Signature is the structure last sent (format, settings, seeds, name).
	Signature string                 `json:"signature,omitempty"`
	LastSeq   int64                  `json:"lastSeq,omitempty"`
	Ops       []bracketsync.Op       `json:"ops,omitempty"` // this epoch's decided ops, in seq order
	Base      map[string]bracketBase `json:"base,omitempty"`
	// Clock is the latest clock this laptop had seen at the end of its last
	// sync: a change made here since is after those ops, not after ones
	// that arrived with this sync.
	Clock   int64          `json:"clock,omitempty"`
	RaceIDs map[string]int `json:"raceIds,omitempty"` // bracket race key → AUFPV bracket race id
	// Keys maps a pilot's id here to AUFPV's key for them, for a bracket taken
	// in from AUFPV ("bp:<id>"); empty = the ids are the keys (made here).
	Keys map[string]string `json:"keys,omitempty"`
	// Imported marks a bracket made on AUFPV and taken in here.
	Imported bool `json:"imported,omitempty"`
	// What the director sees.
	Conflicts   []BracketConflict `json:"conflicts,omitempty"`
	Stale       []string          `json:"stale,omitempty"`
	Unsupported string            `json:"unsupported,omitempty"`
	LastError   string            `json:"lastError,omitempty"`
	SyncedAt    *time.Time        `json:"syncedAt,omitempty"`
}

// BracketConflict is one result that lost to another made at the same time.
type BracketConflict struct {
	Race  string    `json:"race"`
	Lost  []string  `json:"lost"`  // pilot ids, finishing order
	Kept  []string  `json:"kept"`  // what stands
	Where string    `json:"where"` // "here" | "AUFPV": where the losing result was entered
	At    time.Time `json:"at"`
	OpID  string    `json:"opId"`
}

// BracketSyncStatus is a bracket's AUFPV sync, for the bracket screen.
type BracketSyncStatus struct {
	BracketID string            `json:"bracketId"`
	State     string            `json:"state"` // off | draft | synced | pending | error | unsupported
	Summary   string            `json:"summary"`
	URL       string            `json:"url,omitempty"`
	Conflicts []BracketConflict `json:"conflicts"`
	Stale     []string          `json:"stale"`
	SyncedAt  *time.Time        `json:"syncedAt,omitempty"`
}

var bracketLocks sync.Map

func bracketLock(id core.ID) *sync.Mutex {
	m, _ := bracketLocks.LoadOrStore(id, &sync.Mutex{})
	return m.(*sync.Mutex)
}

func (s *Service) bracketLinks() *store.Collection[bracketLink] {
	return store.NewCollection[bracketLink](s.d.Store, "aufpv-bracket-sync")
}

// nextClock is the hybrid logical clock reading for a change made here at
// `at`: after every op this laptop had seen when it made it (l.Clock), so a
// result entered offline keeps the time it was entered, and still orders
// after what it was based on.
func (s *Service) nextClock(l *bracketLink, at time.Time) int64 {
	hlc := at.UnixMilli() * 4096
	if hlc <= l.Clock {
		hlc = l.Clock + 1
	}
	l.Clock = hlc
	return hlc
}

// seenClock advances l.Clock past every op the laptop now has.
func seenClock(l *bracketLink) {
	for _, o := range l.Ops {
		if o.HLC > l.Clock {
			l.Clock = o.HLC
		}
	}
}

// clubEventOf is the AUFPV event an event was set up from (0 = none).
func (s *Service) clubEventOf(ctx context.Context, ev core.ID) int {
	if l, err := s.links.Get(ctx, linkKey(ev, PlatformID)); err == nil && l.ClubEventID != nil {
		if n, err := strconv.Atoi(*l.ClubEventID); err == nil && n > 0 {
			return n
		}
	}
	return 0
}

// bracketsGoUp reports whether this event's brackets are sent to AUFPV: the
// event's results go to AUFPV (from here or through the club website).
func (s *Service) bracketsGoUp(ctx context.Context, ev core.ID) bool {
	return s.shouldPush(ctx, ev) || s.WebsitePushes(ctx, ev)
}

// toRemote maps pilot ids here to AUFPV keys.
func (l *bracketLink) toRemote(ids []string) []string {
	if len(l.Keys) == 0 || ids == nil {
		return ids
	}
	out := make([]string, len(ids))
	for i, id := range ids {
		if k, ok := l.Keys[id]; ok {
			out[i] = k
		} else {
			out[i] = id
		}
	}
	return out
}

// toLocal maps AUFPV keys to pilot ids here.
func (l *bracketLink) toLocal(keys []string) []string {
	if len(l.Keys) == 0 || keys == nil {
		return keys
	}
	back := make(map[string]string, len(l.Keys))
	for id, k := range l.Keys {
		back[k] = id
	}
	out := make([]string, len(keys))
	for i, k := range keys {
		if id, ok := back[k]; ok {
			out[i] = id
		} else {
			out[i] = k
		}
	}
	return out
}

// ---- sync ------------------------------------------------------------------

// errBracketRetry asks the queue to try a bracket again (AUFPV moved on).
var errBracketRetry = errors.New("aufpv: bracket changed on AUFPV meanwhile; trying again")

func sameOrder(a, b []string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

// buildPush makes the bracket to send.
func (s *Service) buildPush(ctx context.Context, info brackets.Info, l *bracketLink) (BracketPush, error) {
	pilots, err := s.d.Store.ListPilots(ctx)
	if err != nil {
		return BracketPush{}, err
	}
	names := make(map[string]string, len(pilots))
	for _, p := range pilots {
		names[p.ID.String()] = p.Name
	}
	p := BracketPush{Source: info.ID.String(), Name: info.Name, EventID: s.clubEventOf(ctx, info.EventID),
		Config: bracketConfigOf(info.Kind, info.Cfg)}
	if l.Imported {
		// AUFPV's own bracket: addressed by its id, with AUFPV's pilot keys.
		p.Source, p.BracketID = "", l.RemoteID
	}
	for _, id := range info.Cfg.PilotNames {
		p.Seeds = append(p.Seeds, BracketSeed{Key: l.toRemote([]string{id})[0], Name: names[id]})
	}
	if len(info.Lineups) > 0 {
		p.Lineups = make([]bracketsync.Lineup, len(info.Lineups))
		for i, ln := range info.Lineups {
			p.Lineups[i] = bracketsync.Lineup{Race: ln.Race, Pilots: l.toRemote(ln.Pilots)}
		}
	}
	return p, nil
}

func pushSignature(p BracketPush) string {
	p.Lineups = nil
	b, _ := json.Marshal(p)
	return string(b)
}

// syncBracket brings one bracket and its AUFPV copy into step. It returns an
// error to retry later (offline, AUFPV busy); a refusal AUFPV gives for good
// is recorded on the link instead.
func (s *Service) syncBracket(ctx context.Context, c *Client, id core.ID) error {
	src := s.Brackets
	if src == nil {
		return nil
	}
	mu := bracketLock(id)
	mu.Lock()
	defer mu.Unlock()
	col := s.bracketLinks()
	l, err := col.Get(ctx, id.String())
	if errors.Is(err, store.ErrNotFound) {
		l, err = bracketLink{BracketID: id.String()}, nil
	}
	if err != nil {
		return err
	}
	info, err := src.SyncInfo(ctx, id)
	if brackets.IsNotFound(err) {
		// Deleted here: remove the copy it made on AUFPV (one made on AUFPV stays there).
		if l.RemoteID > 0 && !l.Imported {
			if err := c.DeleteBracket(ctx, l.RemoteID); err != nil && !IsPermanent(err) {
				return err
			}
		}
		if err := col.Delete(ctx, id.String()); err != nil && !errors.Is(err, store.ErrNotFound) {
			return err
		}
		return nil
	}
	if err != nil {
		return err
	}
	l.EventID, l.Name = info.EventID.String(), info.Name
	save := func() error { return col.Put(ctx, id.String(), l.EventID, l) }
	if !info.Locked {
		return save() // a draft: nothing runs yet
	}
	if why := unsupported(info.SyncInfo); why != "" {
		l.Unsupported = why
		return save()
	}
	l.Unsupported = ""

	// 1. Structure.
	push, err := s.buildPush(ctx, info, &l)
	if err != nil {
		return err
	}
	if sig := pushSignature(push); l.RemoteID == 0 || sig != l.Signature {
		rb, err := c.PushBracket(ctx, push)
		if err != nil {
			if IsPermanent(err) {
				l.LastError = err.Error()
				_ = save()
				return nil // AUFPV won't take it as it is; shown on the bracket
			}
			return err
		}
		if rb.Epoch != l.Epoch || rb.BracketID != l.RemoteID {
			l.Ops, l.Base, l.LastSeq, l.Conflicts = nil, map[string]bracketBase{}, 0, nil
		}
		l.RemoteID, l.Epoch, l.Signature, l.URL = rb.BracketID, rb.Epoch, sig, rb.URL
		l.RaceIDs = raceIDsOf(rb)
	}
	l.LastError = ""

	// 2. Catch up with AUFPV, merge, send, until nothing is left to send.
	for round := 0; round < 3; round++ {
		if err := s.pullBracket(ctx, c, &l); err != nil {
			return err
		}
		ops := s.mergeBracket(ctx, src, info.SyncInfo, &l)
		if len(ops) == 0 {
			break
		}
		results, rb, err := c.SendBracketOps(ctx, l.RemoteID, ops)
		if err != nil {
			if IsPermanent(err) {
				l.LastError = err.Error()
				_ = save()
				return nil
			}
			return err
		}
		l.RaceIDs = raceIDsOf(rb)
		retry := false
		for i, r := range results {
			switch r.Outcome {
			case string(bracketsync.Applied), string(bracketsync.Won), string(bracketsync.Duplicate):
				if i < len(ops) {
					l.Base[ops[i].Race] = bracketBase{Op: ops[i].ID, Placings: ops[i].Placings}
				}
			case string(bracketsync.Lost):
				// Ours lost to an edit made on AUFPV at the same time. Mark ours as
				// the base, so the next merge sees AUFPV's head as AUFPV's change
				// and takes it here.
				if i < len(ops) {
					l.Base[ops[i].Race] = bracketBase{Op: ops[i].ID, Placings: ops[i].Placings}
				}
			case "stale-epoch":
				// Reseeded on AUFPV meanwhile: start over from its bracket.
				l.Signature = ""
				retry = true
			}
		}
		if retry {
			_ = save()
			return errBracketRetry
		}
		// Re-read: the ops just decided (and any that lost) come back in the feed.
		if info, err = src.SyncInfo(ctx, id); err != nil {
			return err
		}
	}
	seenClock(&l)
	if err := s.stampBracketRaces(ctx, info.SyncInfo, &l); err != nil {
		s.log.Warn("aufpv: bracket heat ids", "bracket", info.Name, "err", err)
	}
	now := s.now()
	l.SyncedAt = &now
	return save()
}

// changedAt is when the bracket's results last changed here.
func changedAt(info brackets.SyncInfo, now time.Time) time.Time {
	if info.Modified.IsZero() || info.Modified.After(now) {
		return now
	}
	return info.Modified
}

func raceIDsOf(rb RemoteBracket) map[string]int {
	out := make(map[string]int, len(rb.Races))
	for _, r := range rb.Races {
		if r.ID > 0 {
			out[r.Race] = r.ID
		}
	}
	return out
}

// pullBracket appends AUFPV's new decisions to the link.
func (s *Service) pullBracket(ctx context.Context, c *Client, l *bracketLink) error {
	for page := 0; page < 20; page++ {
		f, err := c.BracketFeed(ctx, l.RemoteID, l.LastSeq)
		if err != nil {
			return err
		}
		if f.Epoch != l.Epoch {
			// The structure changed on AUFPV's side: a fresh log.
			l.Ops, l.Base, l.LastSeq, l.Conflicts, l.Epoch = nil, map[string]bracketBase{}, 0, nil, f.Epoch
			l.Signature = "" // send ours again so both agree on the structure
			continue
		}
		for _, o := range f.Ops {
			if o.Seq > l.LastSeq {
				l.Ops = append(l.Ops, o)
				l.LastSeq = o.Seq
			}
		}
		l.RaceIDs = raceIDsOf(f.Bracket)
		l.Stale = f.Bracket.Stale
		if len(f.Ops) < 1000 {
			return nil
		}
	}
	return nil
}

// mergeBracket reconciles each race (this laptop vs Base vs AUFPV's head),
// applies AUFPV's results here and returns the ops to send.
func (s *Service) mergeBracket(ctx context.Context, src BracketSource, info brackets.SyncInfo, l *bracketLink) []bracketsync.Op {
	if l.Base == nil {
		l.Base = map[string]bracketBase{}
	}
	log := bracketsync.NewLog(l.Epoch)
	for _, o := range l.Ops {
		log.Replay(o)
	}
	l.Conflicts = s.conflictsOf(l, log)
	races := map[string]bool{}
	localPl := make(map[string][]string, len(info.Placings))
	for r, p := range info.Placings {
		localPl[r] = l.toRemote(p)
		races[r] = true
	}
	for r := range log.Heads {
		races[r] = true
	}
	for r := range l.Base {
		races[r] = true
	}
	keys := make([]string, 0, len(races))
	for r := range races {
		keys = append(keys, r)
	}
	sort.Strings(keys) // stable op order (the engine order isn't needed: AUFPV rebuilds)
	var out []bracketsync.Op
	for _, race := range keys {
		local := localPl[race]
		base := l.Base[race]
		head, hasHead := log.Head(race)
		headID := ""
		var headPl []string
		if hasHead {
			headID, headPl = head.ID, head.Placings
		}
		localChanged := !sameOrder(local, base.Placings)
		remoteChanged := headID != base.Op
		switch {
		case localChanged:
			out = append(out, bracketsync.Op{ID: core.NewID().String(), Epoch: l.Epoch, Race: race, Placings: local,
				HLC: s.nextClock(l, changedAt(info, s.now())), Origin: "laptop", Parent: base.Op})
		case remoteChanged:
			if sameOrder(local, headPl) {
				l.Base[race] = bracketBase{Op: headID, Placings: headPl}
				continue
			}
			if _, err := src.ApplyRemotePlacing(ctx, info.ID, race, l.toLocal(headPl)); err != nil {
				// Can't take it here (a later race already ran on it): ours stands,
				// and is sent back to AUFPV on top of its result.
				s.log.Warn("aufpv: bracket result from AUFPV not applied", "bracket", info.Name, "race", race, "err", err)
				l.Base[race] = bracketBase{Op: headID, Placings: headPl}
				continue
			}
			l.Base[race] = bracketBase{Op: headID, Placings: headPl}
		}
	}
	return out
}

// conflictsOf lists the results that lost, newest first, for the director.
func (s *Service) conflictsOf(l *bracketLink, log *bracketsync.Log) []BracketConflict {
	var out []BracketConflict
	for i := len(log.Conflicts) - 1; i >= 0 && len(out) < 20; i-- {
		o := log.Conflicts[i]
		kept, _ := log.Head(o.Race)
		where := "AUFPV"
		if strings.HasPrefix(o.Origin, "laptop") {
			where = "here"
		}
		out = append(out, BracketConflict{Race: o.Race, Lost: l.toLocal(o.Placings), Kept: l.toLocal(kept.Placings), Where: where,
			At: time.UnixMilli(o.HLC / 4096).UTC(), OpID: o.ID})
	}
	return out
}

// stampBracketRaces sets each bracket heat's ExternalID to its AUFPV bracket
// race id, so AUFPV links the heat (live view, video) to the bracket.
func (s *Service) stampBracketRaces(ctx context.Context, info brackets.SyncInfo, l *bracketLink) error {
	for key, raceID := range info.Races {
		ext := l.RaceIDs[key]
		if ext == 0 {
			continue
		}
		rc, err := s.d.Race.Race(ctx, raceID)
		if err != nil || rc.ExternalID == ext {
			continue
		}
		if _, err := s.d.Race.Mutate(ctx, raceID, func(r *core.Race) error { r.ExternalID = ext; return nil }); err != nil {
			return err
		}
	}
	return nil
}

// ---- triggers --------------------------------------------------------------

// observeBracket queues a bracket's sync when it changes here.
func (s *Service) observeBracket(ctx context.Context, ev core.ID, data json.RawMessage) {
	if s.Brackets == nil || !s.bracketsGoUp(ctx, ev) {
		return
	}
	var m struct {
		BracketID core.ID `json:"bracketId"`
	}
	if json.Unmarshal(data, &m) != nil || m.BracketID == core.NilID {
		return
	}
	s.mu.Lock()
	if s.bracketDirty == nil {
		s.bracketDirty = map[core.ID]core.ID{}
	}
	s.bracketDirty[m.BracketID] = ev
	if s.debounce == nil {
		s.debounce = s.clk.AfterFunc(s.opt.Debounce, func() { s.flushDirty(ctx) })
	}
	s.mu.Unlock()
}

// pollBrackets reads AUFPV's feed for each synced bracket and queues a sync
// for the ones that changed there. Brackets synced in the last 48 hours are
// read every poll; older ones only when all is set (a result fixed on AUFPV
// days later still reaches the laptop, without reading every old bracket every
// few seconds).
func (s *Service) pollBrackets(ctx context.Context, c *Client, all bool) {
	links, err := s.bracketLinks().List(ctx, "")
	if err != nil {
		return
	}
	cutoff := s.now().Add(-48 * time.Hour)
	for _, l := range links {
		if l.RemoteID == 0 || l.SyncedAt == nil || (!all && l.SyncedAt.Before(cutoff)) {
			continue
		}
		f, err := c.BracketFeed(ctx, l.RemoteID, l.LastSeq)
		if err != nil {
			continue
		}
		if f.Epoch == l.Epoch && len(f.Ops) == 0 {
			continue
		}
		bid, err1 := parseID(l.BracketID)
		ev, err2 := parseID(l.EventID)
		if err1 == nil && err2 == nil {
			_, _ = s.Enqueue(ctx, KindBracket, ev, bid, nil)
		}
	}
}

// bracketPollLoop polls the recent synced brackets every BracketPoll, all of
// them every 120th poll (10 minutes by default), and looks for new brackets
// made on AUFPV every sixth poll.
func (s *Service) bracketPollLoop(ctx context.Context) {
	for tick := 0; ; tick++ {
		select {
		case <-ctx.Done():
			return
		case <-time.After(s.opt.BracketPoll):
		}
		if s.Brackets == nil || s.inactive.Load() {
			continue
		}
		st, err := s.load(ctx)
		if err != nil || !st.linked() || !st.Enabled || st.Rejected {
			continue
		}
		c := s.client(st)
		if tick%6 == 0 {
			if a, err := store.GetActiveEvent(ctx, s.d.Store); err == nil && a.EventID != core.NilID {
				s.ImportBrackets(ctx, c, a.EventID)
			}
		}
		s.pollBrackets(ctx, c, tick%120 == 0)
	}
}

// BracketImport says what happened to one AUFPV bracket on the last look.
type BracketImport struct {
	RemoteID int       `json:"remoteId"`
	Name     string    `json:"name"`
	State    string    `json:"state"` // imported | waiting
	Message  string    `json:"message,omitempty"`
	At       time.Time `json:"at"`
}

// ImportBrackets takes in the brackets made on AUFPV for this event's AUFPV
// event that aren't here yet. A bracket whose pilots aren't all in the event
// waits (listed in BracketImports) and is tried again next time.
func (s *Service) ImportBrackets(ctx context.Context, c *Client, ev core.ID) []BracketImport {
	src := s.Brackets
	clubEv := s.clubEventOf(ctx, ev)
	if src == nil || clubEv == 0 || !s.bracketsGoUp(ctx, ev) {
		return nil
	}
	list, err := c.ListBrackets(ctx, clubEv)
	if err != nil {
		return nil
	}
	links, _ := s.bracketLinks().List(ctx, ev.String())
	have := map[int]bool{}
	for _, l := range links {
		if l.RemoteID > 0 {
			have[l.RemoteID] = true
		}
	}
	var out []BracketImport
	for _, sum := range list {
		if have[sum.BracketID] || sum.Origin != "web" || !brackets.ImportKinds[raceformat.FormatKind(sum.Kind)] {
			continue // ours, already here, or an engine this app hasn't got
		}
		if _, ok := src.ByExternalID(ctx, ev, sum.BracketID); ok {
			continue
		}
		res := BracketImport{RemoteID: sum.BracketID, Name: sum.Name, At: s.now()}
		if err := s.importBracket(ctx, c, ev, sum.BracketID); err != nil {
			res.State, res.Message = "waiting", err.Error()
		} else {
			res.State = "imported"
		}
		out = append(out, res)
	}
	s.mu.Lock()
	if s.bracketImports == nil {
		s.bracketImports = map[core.ID][]BracketImport{}
	}
	s.bracketImports[ev] = out
	s.mu.Unlock()
	return out
}

// BracketImports is what the last look at AUFPV found for an event.
func (s *Service) BracketImports(ev core.ID) []BracketImport {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]BracketImport{}, s.bracketImports[ev]...)
}

func (s *Service) importBracket(ctx context.Context, c *Client, ev core.ID, remoteID int) error {
	src := s.Brackets
	rb, err := c.GetBracket(ctx, remoteID)
	if err != nil {
		return err
	}
	names := make([]string, len(rb.Seeds))
	for i, sd := range rb.Seeds {
		names[i] = sd.Name
	}
	// This app must draw the bracket exactly as AUFPV does, or the two would
	// run different brackets: rebuild AUFPV's (in its keys) and compare.
	keys := make([]string, len(rb.Seeds))
	for i, sd := range rb.Seeds {
		keys[i] = sd.Key
	}
	placed := map[string][]string{}
	var theirs []bracketsync.Lineup
	for _, r := range rb.Races {
		if r.Complete && len(r.Placings) > 0 {
			placed[r.Race] = r.Placings
		}
		if !r.Void {
			theirs = append(theirs, bracketsync.Lineup{Race: r.Race, Pilots: r.Pilots})
		}
	}
	mine, _, _, err := src.Preview(ctx, raceformat.FormatKind(rb.Config.Kind), raceformatConfigOf(rb.Config, keys), placed)
	if err != nil {
		return fmt.Errorf("this app can't draw it: %v", err)
	}
	if diff := bracketsync.CompareLineups(mine, theirs); diff != "" {
		return fmt.Errorf("this app draws it differently from AUFPV (%s); update the app", strings.Replace(diff, "on AUFPV", "on the website", 1))
	}
	classID, ids, missing, err := src.MatchImport(ctx, ev, names)
	if err != nil {
		return err
	}
	if len(missing) > 0 {
		return fmt.Errorf("%s isn't in this event yet", strings.Join(missing, ", "))
	}
	l := bracketLink{EventID: ev.String(), Name: rb.Name, RemoteID: rb.BracketID, URL: rb.URL, Epoch: rb.Epoch,
		Imported: true, Keys: map[string]string{}, Base: map[string]bracketBase{}, RaceIDs: raceIDsOf(rb)}
	local := make([]string, len(ids))
	for i, id := range ids {
		local[i] = id.String()
		l.Keys[local[i]] = rb.Seeds[i].Key
	}
	cfg := raceformatConfigOf(rb.Config, local)
	id, err := src.ImportLocked(ctx, classID, rb.Name, rb.BracketID, raceformat.FormatKind(rb.Config.Kind), cfg)
	if err != nil {
		return err
	}
	l.BracketID = id.String()
	info, err := src.SyncInfo(ctx, id)
	if err != nil {
		return err
	}
	push, err := s.buildPush(ctx, info, &l)
	if err != nil {
		return err
	}
	l.Signature = pushSignature(push) // the structure is AUFPV's: nothing to send unless it changes here
	if err := s.bracketLinks().Put(ctx, l.BracketID, l.EventID, l); err != nil {
		return err
	}
	// The results so far come in through the normal sync.
	_, err = s.Enqueue(ctx, KindBracket, ev, id, nil)
	return err
}

// raceformatConfigOf is a wire config with the seeds (pilot ids here).
func raceformatConfigOf(c BracketConfig, seeds []string) raceformat.Config {
	return raceformat.Config{PilotCount: len(seeds), PilotNames: seeds,
		EliminationType: c.EliminationType, FinalsFormat: c.FinalsFormat, PilotsPerRace: c.PilotsPerRace, PilotsToAdvance: c.PilotsToAdvance,
		AceWinsRequired: c.AceWinsRequired, Mains: c.Mains, Rounds: c.Rounds, Direction: c.Direction, PointsTable: c.PointsTable,
		DropWorst: c.DropWorst, QualifierCTA: c.QualifierCTA, QualifierPhotoSeed: c.QualifierPhotoSeed,
		PilotsPerMain: c.PilotsPerMain, BumpUp: c.BumpUp, CTAMains: c.CTAMains}
}

// BracketStatus is a bracket's AUFPV sync for the bracket screen.
func (s *Service) BracketStatus(ctx context.Context, id core.ID) BracketSyncStatus {
	lang := s.lang(ctx)
	out := BracketSyncStatus{BracketID: id.String(), State: "off", Conflicts: []BracketConflict{}, Stale: []string{}}
	l, err := s.bracketLinks().Get(ctx, id.String())
	if err != nil {
		out.Summary = i18n.T(lang, "Not on AUFPV")
		return out
	}
	out.SyncedAt, out.Conflicts, out.Stale = l.SyncedAt, append(out.Conflicts, l.Conflicts...), append(out.Stale, l.Stale...)
	if l.URL != "" {
		if st, err := s.load(ctx); err == nil && st.Credential != nil {
			out.URL = strings.TrimRight(st.Credential.BaseURL, "/") + l.URL
		}
	}
	switch {
	case l.Unsupported != "":
		out.State, out.Summary = "unsupported", i18n.T(lang, "Not on AUFPV: {reason}", "reason", l.Unsupported)
	case l.LastError != "":
		out.State, out.Summary = "error", i18n.T(lang, "AUFPV didn't take this bracket: {error}", "error", l.LastError)
	case l.RemoteID == 0:
		out.State, out.Summary = "draft", i18n.T(lang, "Goes to AUFPV when it's locked")
	case len(l.Conflicts) > 0:
		out.State, out.Summary = "synced", i18n.T(lang, "{count, plural, one {# result was entered on both sides at once — see below} other {# results were entered on both sides at once — see below}}", "count", len(l.Conflicts))
	default:
		out.State, out.Summary = "synced", i18n.T(lang, "On AUFPV · results go both ways")
	}
	return out
}

// aufpvKinds are the bracket engines the AUFPV website has.
var aufpvKinds = map[raceformat.FormatKind]bool{
	raceformat.KindElimination: true, raceformat.KindLadder: true, raceformat.KindMains: true,
	raceformat.KindQualifier: true, raceformat.KindMainsProgression: true,
}

// unsupported says why AUFPV can't run a locked bracket ("" = it can). Its results and race links are still read,
// so it can go to the club website as an explicit bracket.
func unsupported(info brackets.SyncInfo) string {
	switch {
	case !info.Locked || info.Kind == "":
		return ""
	case !aufpvKinds[info.Kind]:
		return unsupportedKind(info.FormatName, info.Kind)
	case info.Withdrawn > 0:
		// A withdrawal reshapes the bracket here in a way AUFPV can't follow.
		return "a pilot withdrew from this bracket, which AUFPV can't show"
	}
	return ""
}

// unsupportedKind says, in plain words, why AUFPV's website can't run a bracket of this format (its name) and
// engine ("" when it can). Those brackets still run here and on the club website; AUFPV only gets their results.
func unsupportedKind(name string, kind raceformat.FormatKind) string {
	if aufpvKinds[kind] {
		return ""
	}
	switch kind {
	case raceformat.KindRegulation:
		return fmt.Sprintf("AUFPV's website can't draw the %s sheet yet — it runs here and on the club website", name)
	case brackets.KindAce:
		return fmt.Sprintf("AUFPV's website can't run a chase the ace final on a %s bracket yet — it runs here and on the club website", lowerFirst(name))
	}
	return fmt.Sprintf("AUFPV's website has no %s bracket yet — it runs here and on the club website", lowerFirst(name))
}

func lowerFirst(s string) string {
	r, n := utf8.DecodeRuneInString(s)
	if n == 0 {
		return s
	}
	return string(unicode.ToLower(r)) + s[n:]
}
