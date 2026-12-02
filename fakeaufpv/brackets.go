package fakeaufpv

// Brackets kept in step with the laptop (aufpv/bracketpush.go), decided with
// the same rules as AUFPV (aufpv/bracketsync). Pilot keys double as the
// engine's pilot names here (AUFPV maps them to display names).

import (
	"encoding/json"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/bracketsync"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/raceformat"
	"github.com/google/uuid"
)

type fakeBracket struct {
	id     int
	source string
	name   string
	event  int
	epoch  int
	cfg    aufpv.BracketConfig
	seeds  []aufpv.BracketSeed
	ops    []bracketsync.Op // every epoch, in seq order
	pushes int
	engine Engine // the server's (nil: no races drawn)
}

type bracketState struct {
	byID   map[int]*fakeBracket
	nextID int
	seq    int64
	clock  int64
}

func (s *Server) brackets() *bracketState {
	if s.brk == nil {
		s.brk = &bracketState{byID: map[int]*fakeBracket{}, nextID: 500}
	}
	return s.brk
}

func (b *fakeBracket) config() (raceformat.FormatKind, raceformat.Config) {
	keys := make([]string, len(b.seeds))
	for i, sd := range b.seeds {
		keys[i] = sd.Key
	}
	c := b.cfg
	return raceformat.FormatKind(c.Kind), raceformat.Config{PilotCount: len(keys), PilotNames: keys,
		EliminationType: c.EliminationType, FinalsFormat: c.FinalsFormat, PilotsPerRace: c.PilotsPerRace, PilotsToAdvance: c.PilotsToAdvance,
		AceWinsRequired: c.AceWinsRequired, Mains: c.Mains, Rounds: c.Rounds, Direction: c.Direction, PointsTable: c.PointsTable,
		DropWorst: c.DropWorst, QualifierCTA: c.QualifierCTA, QualifierPhotoSeed: c.QualifierPhotoSeed,
		PilotsPerMain: c.PilotsPerMain, BumpUp: c.BumpUp, CTAMains: c.CTAMains}
}

func (b *fakeBracket) log() *bracketsync.Log {
	l := bracketsync.NewLog(b.epoch)
	for _, o := range b.ops {
		l.Replay(o)
	}
	return l
}

func (b *fakeBracket) view() aufpv.RemoteBracket {
	l := b.log()
	out := aufpv.RemoteBracket{BracketID: b.id, Source: b.source, Origin: "laptop", Epoch: b.epoch, Name: b.name, EventID: b.event,
		Status: "running", Published: true, Config: b.cfg, Seeds: b.seeds, URL: "/race-brackets/" + strconv.Itoa(b.id)}
	if b.source == "" {
		out.Origin = "web"
	}
	out.Conflicts = l.Conflicts
	if n := len(b.ops); n > 0 {
		out.LastSeq = b.ops[n-1].Seq
	}
	if b.engine == nil {
		return out // no engine: the structure and the op log only
	}
	kind, cfg := b.config()
	res, err := b.engine.Draw(kind, cfg, l.Placings())
	if err != nil {
		return out
	}
	for i, rv := range res.Races {
		r := aufpv.RemoteBracketRace{Race: rv.ID, ID: b.id*1000 + i + 1, Title: rv.Title, Complete: rv.Complete, Void: rv.Void, Pilots: []string{}}
		for _, p := range rv.Pilots {
			if p != "" {
				r.Pilots = append(r.Pilots, p)
			}
		}
		if rv.Complete {
			r.Placings = rv.Placings
		}
		if h, ok := l.Head(rv.ID); ok {
			r.Head = h.ID
		}
		out.Races = append(out.Races, r)
	}
	out.Stale = res.Stale
	if res.Complete {
		out.Status, out.Champion = "complete", res.Champion
	}
	return out
}

// Engine draws a bracket and replays its placings, as AUFPV's own bracket engine does. The plugin carries no engine
// (fpv-race-pits draws its brackets); tests that need AUFPV's bracket races give the stand-in one (fpv-race-pits'
// own, in its integration tests). Without one, a bracket shows its structure and op log only.
type Engine interface {
	Draw(kind raceformat.FormatKind, cfg raceformat.Config, placings map[string][]string) (Drawn, error)
}

// Drawn is a drawn bracket: its races (with what the placings decided), the placings that didn't fit, and whether
// it is over (with its champion).
type Drawn struct {
	Races    []DrawnRace
	Stale    []string
	Complete bool
	Champion string
}

// DrawnRace is one race of a drawn bracket. Placings is the recorded finishing order when it is complete.
type DrawnRace struct {
	ID, Title        string
	Complete, Void   bool
	Pilots, Placings []string
}

func structureOf(cfg aufpv.BracketConfig, seeds []aufpv.BracketSeed) string {
	keys := make([]string, len(seeds))
	for i, sd := range seeds {
		keys[i] = sd.Key
	}
	b, _ := json.Marshal(struct {
		C aufpv.BracketConfig
		K []string
	}{cfg, keys})
	return string(b)
}

func (s *Server) serveBrackets(w http.ResponseWriter, r *http.Request) bool {
	const base = "/dronedash/v2/brackets"
	if !strings.HasPrefix(r.URL.Path, base) {
		return false
	}
	if !s.authorized(w, r) {
		return true
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	st := s.brackets()
	rest := strings.Trim(strings.TrimPrefix(r.URL.Path, base), "/")
	if rest == "" {
		switch r.Method {
		case http.MethodPost:
			var p aufpv.BracketPush
			if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
				http.Error(w, err.Error(), http.StatusBadRequest)
				return true
			}
			if s.RefuseBrackets != "" {
				w.WriteHeader(http.StatusUnprocessableEntity)
				writeJSON(w, map[string]string{"error": "different-drawing", "message": s.RefuseBrackets})
				return true
			}
			var b *fakeBracket
			if p.BracketID > 0 {
				b = st.byID[p.BracketID]
			}
			for _, x := range st.byID {
				if b == nil && p.Source != "" && x.source == p.Source {
					b = x
				}
			}
			if b == nil {
				st.nextID++
				b = &fakeBracket{id: st.nextID, source: p.Source, epoch: 1, engine: s.Engine}
				st.byID[b.id] = b
			} else if structureOf(b.cfg, b.seeds) != structureOf(p.Config, p.Seeds) {
				b.epoch++
			}
			b.name, b.event, b.cfg, b.seeds = p.Name, p.EventID, p.Config, p.Seeds
			b.pushes++
			writeJSON(w, b.view())
		case http.MethodGet:
			out := []aufpv.RemoteBracketSummary{}
			for _, b := range st.byID {
				v := b.view()
				out = append(out, aufpv.RemoteBracketSummary{BracketID: b.id, Name: b.name, Kind: b.cfg.Kind, Status: v.Status,
					Published: true, Epoch: b.epoch, Source: b.source, Origin: v.Origin, EventID: b.event})
			}
			sort.Slice(out, func(i, j int) bool { return out[i].BracketID < out[j].BracketID })
			writeJSON(w, map[string]any{"brackets": out})
		default:
			http.NotFound(w, r)
		}
		return true
	}
	parts := strings.Split(rest, "/")
	id, _ := strconv.Atoi(parts[0])
	b := st.byID[id]
	if b == nil {
		w.WriteHeader(http.StatusNotFound)
		writeJSON(w, map[string]string{"error": "not-found", "message": "No such bracket for this club"})
		return true
	}
	switch {
	case len(parts) == 1 && r.Method == http.MethodGet:
		writeJSON(w, b.view())
	case len(parts) == 1 && r.Method == http.MethodDelete:
		delete(st.byID, id)
		writeJSON(w, map[string]bool{"deleted": true})
	case len(parts) == 2 && parts[1] == "ops" && r.Method == http.MethodGet:
		after, _ := strconv.ParseInt(r.URL.Query().Get("after"), 10, 64)
		ops := []bracketsync.Op{}
		for _, o := range b.ops {
			if o.Epoch == b.epoch && o.Seq > after {
				ops = append(ops, o)
			}
		}
		writeJSON(w, map[string]any{"epoch": b.epoch, "ops": ops, "bracket": b.view()})
	case len(parts) == 2 && parts[1] == "ops" && r.Method == http.MethodPost:
		var body struct {
			Ops []bracketsync.Op `json:"ops"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return true
		}
		l := b.log()
		results := []aufpv.BracketOpResult{}
		for _, o := range body.Ops {
			res := aufpv.BracketOpResult{ID: o.ID}
			if prev, ok := b.find(o.ID); ok {
				res.Seq, res.Outcome, res.ConflictWith = prev.Seq, string(bracketsync.Duplicate), prev.ConflictWith
				results = append(results, res)
				continue
			}
			o.Origin = "laptop:1"
			decided, err := l.Add(o)
			if err == bracketsync.ErrStaleEpoch {
				res.Outcome = "stale-epoch"
				results = append(results, res)
				continue
			}
			if err != nil {
				res.Outcome, res.Message = "rejected", err.Error()
				results = append(results, res)
				continue
			}
			st.seq++
			decided.Seq = st.seq
			b.ops = append(b.ops, decided)
			res.Seq, res.Outcome, res.ConflictWith = decided.Seq, string(decided.Outcome), decided.ConflictWith
			results = append(results, res)
		}
		writeJSON(w, map[string]any{"results": results, "bracket": b.view()})
	default:
		http.NotFound(w, r)
	}
	return true
}

func (b *fakeBracket) find(id string) (bracketsync.Op, bool) {
	for _, o := range b.ops {
		if o.ID == id {
			return o, true
		}
	}
	return bracketsync.Op{}, false
}

// Brackets returns the brackets laptops created or took in (tests).
func (s *Server) Brackets() []aufpv.RemoteBracket {
	s.mu.Lock()
	defer s.mu.Unlock()
	var out []aufpv.RemoteBracket
	for _, b := range s.brackets().byID {
		out = append(out, b.view())
	}
	sort.Slice(out, func(i, j int) bool { return out[i].BracketID < out[j].BracketID })
	return out
}

// BracketPushes is how many times a bracket's structure was sent (tests).
func (s *Server) BracketPushes(id int) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	if b := s.brackets().byID[id]; b != nil {
		return b.pushes
	}
	return 0
}

// WebPlace enters a result on the "website": placings (pilot keys) for a
// race, or nil to clear it. parent is the op the website saw ("" = the head
// as it stands now); a stale parent makes a concurrent edit. It returns the
// decided op.
func (s *Server) WebPlace(id int, race string, placings []string, parent *string, at time.Time) bracketsync.Op {
	s.mu.Lock()
	defer s.mu.Unlock()
	st := s.brackets()
	b := st.byID[id]
	l := b.log()
	p := ""
	if parent != nil {
		p = *parent
	} else if h, ok := l.Head(race); ok {
		p = h.ID
	}
	hlc := at.UnixMilli() * 4096
	if hlc <= st.clock {
		hlc = st.clock + 1
	}
	st.clock = hlc
	o, err := l.Add(bracketsync.Op{ID: uuid.NewString(), Epoch: b.epoch, Race: race, Placings: placings, HLC: hlc, Origin: "web", Parent: p})
	if err != nil {
		panic(err)
	}
	st.seq++
	o.Seq = st.seq
	b.ops = append(b.ops, o)
	return o
}

// AddWebBracket makes a bracket "on the website" for an AUFPV event: its
// pilots get website keys ("bp:1", …) and these display names. It returns
// the bracket's id (tests).
func (s *Server) AddWebBracket(event int, name string, cfg aufpv.BracketConfig, names []string) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	st := s.brackets()
	st.nextID++
	b := &fakeBracket{id: st.nextID, name: name, event: event, epoch: 1, cfg: cfg, engine: s.Engine}
	for i, n := range names {
		b.seeds = append(b.seeds, aufpv.BracketSeed{Key: "bp:" + strconv.Itoa(i+1), Name: n, PilotID: i + 1})
	}
	st.byID[b.id] = b
	return b.id
}
