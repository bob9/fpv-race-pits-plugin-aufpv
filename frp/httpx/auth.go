package httpx

// Inside the plugin, every request comes from fpv-race-pits itself: the host checked who is asking (their role and
// name) before passing the request on with the action call (see WithCaller). The routes keep their own minimum role,
// as in the app, so a pilot's page can't do what only a race director may.

import (
	"context"
	"net/http"
)

// Role is a caller's access level. Higher roles include lower ones.
type Role string

const (
	RolePublic Role = "public" // anyone on the network: public routes only
	RolePilot  Role = "pilot"  // read access + own data
	RoleAdmin  Role = "admin"  // everything
)

func (r Role) rank() int {
	switch r {
	case RoleAdmin:
		return 2
	case RolePilot:
		return 1
	default:
		return 0
	}
}

// AtLeast reports whether r includes min.
func (r Role) AtLeast(min Role) bool { return r.rank() >= min.rank() }

// Principal is who is calling, as the host said.
type Principal struct {
	Role     Role
	Kind     string // "host"
	Name     string
	ClientID string
	Via      string
}

// Actor is the display name used to attribute a change made by p.
func (p Principal) Actor() string {
	if p.Name != "" {
		return p.Name
	}
	return "Race laptop"
}

type principalKey struct{}

// WithCaller is ctx carrying the caller the host passed with a request (protocol.Caller's role: admin, director,
// marshal, announcer, viewer, pilot or agent; name for attribution). Directors and agents (who act for one) may do
// what an admin may; the crew roles and pilots read; anyone else only reaches public routes.
func WithCaller(ctx context.Context, role, name string) context.Context {
	r := RolePublic
	switch role {
	case "admin", "director", "agent":
		r = RoleAdmin
	case "pilot", "marshal", "announcer", "viewer":
		r = RolePilot
	}
	return context.WithValue(ctx, principalKey{}, Principal{Role: r, Kind: "host", Name: name})
}

// PrincipalFrom returns the request's principal (anonymous public if unset).
func PrincipalFrom(ctx context.Context) Principal {
	if p, ok := ctx.Value(principalKey{}).(Principal); ok {
		return p
	}
	return Principal{Role: RolePublic, Kind: "anonymous"}
}

// Actor is the display name of the request's caller.
func Actor(ctx context.Context) string { return PrincipalFrom(ctx).Actor() }

// ClientIP is where the request came from: always the host.
func ClientIP(*http.Request) string { return "127.0.0.1" }

type requestIDKey struct{}

// RequestID returns the request's id (also used as problem traceId).
func RequestID(ctx context.Context) string {
	id, _ := ctx.Value(requestIDKey{}).(string)
	return id
}

// WithRequestID is ctx carrying the host's request id.
func WithRequestID(ctx context.Context, id string) context.Context {
	return context.WithValue(ctx, requestIDKey{}, id)
}

func isSafeMethod(m string) bool {
	return m == http.MethodGet || m == http.MethodHead || m == http.MethodOptions
}

// Require wraps h so only principals with at least min may call it.
func Require(min Role, h http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := PrincipalFrom(r.Context())
		if !p.Role.AtLeast(min) {
			if p.Role == RolePublic {
				WriteProblem(w, r, Unauthorized("Sign in with the event PIN to do this."))
			} else {
				WriteProblem(w, r, Forbidden("Your role ("+string(p.Role)+") cannot do this."))
			}
			return
		}
		h.ServeHTTP(w, r)
	})
}
