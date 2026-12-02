package httpx

import (
	"bufio"
	"bytes"
	"context"
	"errors"
	"net"
	"net/http"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
)

// APIPrefix is the base path of the REST API.
const APIPrefix = "/api/v1"

// RouteOption tunes a route's access policy.
type RouteOption func(*route)

type route struct {
	pattern string
	min     Role
	set     bool
}

// Public opens a route to everyone (no sign-in).
func Public() RouteOption { return func(rt *route) { rt.min, rt.set = RolePublic, true } }

// MinRole sets the minimum role for a route.
func MinRole(role Role) RouteOption { return func(rt *route) { rt.min, rt.set = role, true } }

// Router mounts API handlers under /api/v1 with the default access policy:
// GET/HEAD need RolePilot, other methods need RoleAdmin, /public/* is open.
// Override per route with Public() or MinRole().
//
//	r.Handle("GET /events/{eventId}", httpx.H(h.get))
//	r.Handle("POST /auth/pin", httpx.H(h.login), httpx.Public())
type Router struct {
	mux    *http.ServeMux
	mu     sync.Mutex
	routes []RouteInfo

	hookMu  sync.RWMutex
	hooks   []MutationHook
	writers lastWriters
}

// Mutation describes a finished write request (POST/PUT/PATCH/DELETE) for
// audit logs and "who changed this" (see Router.OnMutation).
type Mutation struct {
	Method   string
	Path     string // full path, /api/v1/…
	Pattern  string // route pattern, e.g. "PATCH /rounds/{roundId}"
	Status   int
	At       time.Time
	Who      string
	ClientID string
	Via      string // local | lan | internet
	IP       string
	Kind     string // principal kind: loopback | cookie | token | anonymous
	// Note is the handler's own line for the activity log (AuditNote); empty = one made from the path.
	Note i18n.Message
}

// MutationHook observes finished write requests.
type MutationHook func(r *http.Request, m Mutation)

// OnMutation registers fn to run after every write request on this router
// (any status). Hooks run synchronously after the response is written.
func (rt *Router) OnMutation(fn MutationHook) {
	rt.hookMu.Lock()
	rt.hooks = append(rt.hooks, fn)
	rt.hookMu.Unlock()
}

// LastWriter reports who last changed path (full /api/v1 path) successfully.
func (rt *Router) LastWriter(path string) (who string, at time.Time, ok bool) {
	return rt.writers.get(path)
}

// lastWriters remembers who last changed each path, so a 412 can say
// "changed by Sam just now". Bounded: the oldest entries are dropped.
type lastWriters struct {
	mu sync.Mutex
	m  map[string]writerEntry
}

type writerEntry struct {
	who string
	at  time.Time
}

const maxWriters = 4096

func (l *lastWriters) set(path, who string, at time.Time) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.m == nil {
		l.m = map[string]writerEntry{}
	}
	if len(l.m) >= maxWriters {
		var oldest string
		var ot time.Time
		for k, v := range l.m {
			if oldest == "" || v.at.Before(ot) {
				oldest, ot = k, v.at
			}
		}
		delete(l.m, oldest)
	}
	l.m[path] = writerEntry{who: who, at: at}
}

func (l *lastWriters) get(path string) (string, time.Time, bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	e, ok := l.m[path]
	return e.who, e.at, ok
}

type writersKey struct{}

// touchedKey carries the extra resources a write request changed (Touch).
type touchedKey struct{}

type touched struct {
	mu    sync.Mutex
	paths []string
	note  i18n.Message
}

// AuditNote sets what the activity log says about this write request ("OBS: “Race” on air") in place of the
// line made from its path. Call it once the change has been made.
func AuditNote(r *http.Request, note i18n.Message) {
	if r == nil {
		return
	}
	if t, ok := r.Context().Value(touchedKey{}).(*touched); ok {
		t.mu.Lock()
		t.note = note
		t.mu.Unlock()
	}
}

// Touch records that this write request also changed the resources at paths
// (relative to /api/v1, e.g. "/races/<id>"). When the request succeeds they
// are remembered as written by the caller, so a later 412 on any of them
// names who changed it — use it when one operation edits several resources
// (a seat swap changes two races; auto-fill changes every race in a round).
func Touch(r *http.Request, paths ...string) {
	if r == nil {
		return
	}
	t, ok := r.Context().Value(touchedKey{}).(*touched)
	if !ok {
		return
	}
	t.mu.Lock()
	t.paths = append(t.paths, paths...)
	t.mu.Unlock()
}

// resourcePaths lists path and each enclosing resource ("/api/v1/races/R"
// for "/api/v1/races/R/pilots/P"): a write to a sub-resource or an action
// also changes the resource it belongs to.
func resourcePaths(path string) []string {
	out := []string{path}
	rest := strings.TrimPrefix(path, APIPrefix)
	if rest == path {
		return out
	}
	segs := strings.Split(strings.Trim(rest, "/"), "/")
	for n := len(segs) - 1; n >= 2; n-- {
		if n%2 == 0 { // "/collection/id" pairs
			out = append(out, APIPrefix+"/"+strings.Join(segs[:n], "/"))
		}
	}
	return out
}

// changedBy finds who last changed the request's path or the resource it
// belongs to (the newest write wins) for 412 problems. With extra API paths
// (StaleFor) those are used instead, most specific first: the first one with
// a known writer names them.
func changedBy(r *http.Request, extra ...string) (string, time.Time, bool) {
	if r == nil {
		return "", time.Time{}, false
	}
	l, ok := r.Context().Value(writersKey{}).(*lastWriters)
	if !ok {
		return "", time.Time{}, false
	}
	for _, p := range extra {
		if w, t, ok := l.get(APIPrefix + p); ok {
			return w, t, true
		}
	}
	var who string
	var at time.Time
	found := false
	cands := resourcePaths(r.URL.Path)
	for _, p := range cands {
		if w, t, ok := l.get(p); ok && (!found || t.After(at)) {
			who, at, found = w, t, true
		}
	}
	return who, at, found
}

// mutationRecorder captures the status of a write request while staying
// transparent to Flusher/Hijacker.
type mutationRecorder struct {
	http.ResponseWriter
	status int
}

func (m *mutationRecorder) WriteHeader(code int) {
	if m.status == 0 {
		m.status = code
	}
	m.ResponseWriter.WriteHeader(code)
}

func (m *mutationRecorder) Write(b []byte) (int, error) {
	if m.status == 0 {
		m.status = http.StatusOK
	}
	return m.ResponseWriter.Write(b)
}

func (m *mutationRecorder) Flush() {
	if f, ok := m.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

func (m *mutationRecorder) Hijack() (net.Conn, *bufio.ReadWriter, error) {
	if h, ok := m.ResponseWriter.(http.Hijacker); ok {
		return h.Hijack()
	}
	return nil, nil, errors.New("hijack not supported")
}

func (m *mutationRecorder) Unwrap() http.ResponseWriter { return m.ResponseWriter }

// track wraps h: write requests are recorded (last writer per path) and
// passed to the mutation hooks.
func (rt *Router) track(pattern string, h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		r = r.WithContext(context.WithValue(r.Context(), writersKey{}, &rt.writers))
		if isSafeMethod(r.Method) {
			h.ServeHTTP(w, r)
			return
		}
		tch := &touched{}
		r = r.WithContext(context.WithValue(r.Context(), touchedKey{}, tch))
		rec := &mutationRecorder{ResponseWriter: w}
		h.ServeHTTP(rec, r)
		status := rec.status
		if status == 0 {
			status = http.StatusOK
		}
		p := PrincipalFrom(r.Context())
		m := Mutation{Method: r.Method, Path: r.URL.Path, Pattern: pattern, Status: status, At: time.Now(),
			Who: Actor(r.Context()), ClientID: p.ClientID, Via: p.Via, IP: ClientIP(r), Kind: p.Kind}
		tch.mu.Lock()
		m.Note = tch.note
		tch.mu.Unlock()
		if status < 400 {
			paths := resourcePaths(r.URL.Path)
			tch.mu.Lock()
			for _, p := range tch.paths {
				paths = append(paths, APIPrefix+p)
			}
			tch.mu.Unlock()
			for _, p := range paths {
				rt.writers.set(p, m.Who, m.At)
			}
		}
		rt.hookMu.RLock()
		hooks := rt.hooks
		rt.hookMu.RUnlock()
		for _, fn := range hooks {
			fn(r, m)
		}
	})
}

// RouteInfo describes a registered route.
type RouteInfo struct {
	Method  string `json:"method"`
	Path    string `json:"path"`
	MinRole Role   `json:"minRole"`
}

// NewRouter returns an empty API router.
func NewRouter() *Router { return &Router{mux: http.NewServeMux()} }

// Handle registers h for pattern ("METHOD /path", path relative to /api/v1).
func (rt *Router) Handle(pattern string, h http.Handler, opts ...RouteOption) {
	method, path, ok := strings.Cut(pattern, " ")
	if !ok || method == "" || !strings.HasPrefix(path, "/") {
		panic("httpx: route pattern must be \"METHOD /path\": " + pattern)
	}
	r := route{pattern: pattern}
	for _, o := range opts {
		o(&r)
	}
	if !r.set {
		switch {
		case strings.HasPrefix(path, "/public/") || path == "/public":
			r.min = RolePublic
		case method == http.MethodGet || method == http.MethodHead:
			r.min = RolePilot
		default:
			r.min = RoleAdmin
		}
	}
	rt.mux.Handle(method+" "+APIPrefix+path, rt.track(pattern, Require(r.min, h)))
	rt.mu.Lock()
	rt.routes = append(rt.routes, RouteInfo{Method: method, Path: APIPrefix + path, MinRole: r.min})
	rt.mu.Unlock()
}

// HandleFunc registers a plain handler function.
func (rt *Router) HandleFunc(pattern string, h func(http.ResponseWriter, *http.Request), opts ...RouteOption) {
	rt.Handle(pattern, http.HandlerFunc(h), opts...)
}

// Routes lists registered routes sorted by path then method.
func (rt *Router) Routes() []RouteInfo {
	rt.mu.Lock()
	out := append([]RouteInfo(nil), rt.routes...)
	rt.mu.Unlock()
	sort.Slice(out, func(i, j int) bool {
		if out[i].Path != out[j].Path {
			return out[i].Path < out[j].Path
		}
		return out[i].Method < out[j].Method
	})
	return out
}

// ServeHTTP dispatches to the matching route; unmatched API paths get a
// problem+json 404 or 405 instead of the mux's plain-text replies.
func (rt *Router) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if _, pattern := rt.mux.Handler(r); pattern == "" {
		rec := &captureWriter{header: http.Header{}}
		h, _ := rt.mux.Handler(r)
		h.ServeHTTP(rec, r)
		status := rec.status
		if status == 0 {
			status = http.StatusNotFound
		}
		if allow := rec.header.Get("Allow"); allow != "" {
			w.Header().Set("Allow", allow)
		}
		switch status {
		case http.StatusMethodNotAllowed:
			WriteProblem(w, r, NewProblem(status, "method-not-allowed", "Method not allowed",
				r.Method+" is not supported on "+r.URL.Path))
		case http.StatusNotFound:
			WriteProblem(w, r, NotFound("no API route %s %s", r.Method, r.URL.Path))
		default:
			// e.g. a redirect for a cleaned path: replay it.
			for k, v := range rec.header {
				w.Header()[k] = v
			}
			w.WriteHeader(status)
			_, _ = w.Write(rec.body.Bytes())
		}
		return
	}
	rt.mux.ServeHTTP(w, r)
}

type captureWriter struct {
	header http.Header
	status int
	body   bytes.Buffer
}

func (c *captureWriter) Header() http.Header { return c.header }
func (c *captureWriter) Write(b []byte) (int, error) {
	if c.status == 0 {
		c.status = http.StatusOK
	}
	return c.body.Write(b)
}
func (c *captureWriter) WriteHeader(code int) {
	if c.status == 0 {
		c.status = code
	}
}
