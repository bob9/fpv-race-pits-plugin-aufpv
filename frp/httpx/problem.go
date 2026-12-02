// Package httpx holds the HTTP plumbing every feature shares: JSON responses,
// RFC 9457 problems, strict decoding, merge-patch, ETags, cursor paging,
// middleware (request id, recovery, logging, CORS) and the auth model.
package httpx

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
)

// ProblemTypeBase prefixes every problem `type` URI.
const ProblemTypeBase = "https://fpv-race-pits.com/problems/"

// Problem is an RFC 9457 problem document (application/problem+json). It is
// also an error, so handlers can simply `return httpx.NotFound(...)`.
type Problem struct {
	Type           string       `json:"type"`
	Title          string       `json:"title"`
	Status         int          `json:"status"`
	Detail         string       `json:"detail,omitempty"`
	Instance       string       `json:"instance,omitempty"`
	Code           string       `json:"code,omitempty"`
	Errors         []FieldIssue `json:"errors,omitempty"`
	TraceID        string       `json:"traceId,omitempty"`
	RetryAfterMs   int64        `json:"retryAfterMs,omitempty"`
	CurrentState   string       `json:"currentState,omitempty"`
	AllowedActions []string     `json:"allowedActions,omitempty"`
	// ChangedBy / ChangedAt name who made the change that beat this request
	// (412 etag-mismatch, 409 stale-revision) when it is known.
	ChangedBy string     `json:"changedBy,omitempty"`
	ChangedAt *time.Time `json:"changedAt,omitempty"`

	// The English printf format and arguments Detail was made from, so WriteProblem can write it in the
	// reader's language (internal/i18n: the format is the catalog key).
	detailFormat string
	detailArgs   []any
	// Upgrade is set on 402 `plan-feature`: the club's fpv-race-pits plan doesn't include the feature (the
	// club website said so). The UI shows it as an upgrade prompt with a button to URL.
	Upgrade *Upgrade `json:"upgrade,omitempty"`

	// resources are extra API paths (relative to /api/v1) whose last writer
	// a 412 names (see StaleFor).
	resources []string
}

// Upgrade is an upgrade prompt: which feature, the plan that includes it and where the club chooses a plan.
type Upgrade struct {
	Feature     string `json:"feature"`     // the website's feature key, e.g. remote_control
	FeatureName string `json:"featureName"` // e.g. "Remote race control"
	Plan        string `json:"plan"`        // club | pro
	PlanName    string `json:"planName"`    // e.g. "Club"
	Message     string `json:"message"`     // the friendly explanation
	URL         string `json:"url,omitempty"`
	Label       string `json:"label"` // the button: "Upgrade on fpv-race-pits.com"
}

// FieldIssue is one validation problem: a JSON Pointer to the field plus a message.
type FieldIssue struct {
	Field   string `json:"field"`
	Message string `json:"message"`
	Code    string `json:"code,omitempty"`

	format string // the printf format Message was made from (Issues.Add), for translation
	args   []any
}

func (p *Problem) Error() string {
	if p.Detail != "" {
		return fmt.Sprintf("%d %s: %s", p.Status, p.Code, p.Detail)
	}
	return fmt.Sprintf("%d %s", p.Status, p.Code)
}

// NewProblem builds a problem with a stable code; the type URI derives from it.
func NewProblem(status int, code, title, detail string) *Problem {
	return &Problem{Type: ProblemTypeBase + code, Title: title, Status: status, Code: code, Detail: detail}
}

// NotFound is a 404 `not-found` problem.
func NotFound(format string, args ...any) *Problem {
	return withFormat(NewProblem(http.StatusNotFound, "not-found", "Not found", fmt.Sprintf(format, args...)), format, args)
}

func withFormat(p *Problem, format string, args []any) *Problem {
	p.detailFormat, p.detailArgs = format, args
	return p
}

// BadRequest is a 400 `bad-request` problem.
func BadRequest(format string, args ...any) *Problem {
	return withFormat(NewProblem(http.StatusBadRequest, "bad-request", "Bad request", fmt.Sprintf(format, args...)), format, args)
}

// Conflict is a 409 problem with the given code (e.g. `in-use`, `invalid-transition`).
func Conflict(code, format string, args ...any) *Problem {
	return withFormat(NewProblem(http.StatusConflict, code, "Conflict", fmt.Sprintf(format, args...)), format, args)
}

// Validation is a 422 `validation-failed` problem listing field issues.
func Validation(issues ...FieldIssue) *Problem {
	p := NewProblem(http.StatusUnprocessableEntity, "validation-failed", "Validation failed", "")
	p.Errors = issues
	if len(issues) == 1 {
		p.Detail = issues[0].Field + ": " + issues[0].Message
	} else if len(issues) > 1 {
		p.Detail = fmt.Sprintf("%d fields are invalid", len(issues))
		p.detailFormat, p.detailArgs = i18n.Mark("%d fields are invalid"), []any{len(issues)}
	}
	return p
}

// Unauthorized is a 401 problem (no credentials).
func Unauthorized(detail string) *Problem {
	return NewProblem(http.StatusUnauthorized, "unauthorized", "Sign in required", detail)
}

// Forbidden is a 403 problem (credentials lack the role).
func Forbidden(detail string) *Problem {
	return NewProblem(http.StatusForbidden, "forbidden", "Not allowed", detail)
}

// PreconditionFailed is a 412 `etag-mismatch` problem. When written for a
// router path, it names who made the newer change (changedBy/changedAt).
func PreconditionFailed() *Problem {
	return NewProblem(http.StatusPreconditionFailed, "etag-mismatch", "Changed by someone else",
		"Someone else changed this just now — your change wasn’t applied. Here’s the latest.")
}

// StaleFor is a 412 `etag-mismatch` problem for an operation-level
// precondition ("that seat no longer holds Sam") on the resources at paths
// (relative to /api/v1, most specific first, e.g. "/races/R/pilots/P",
// "/races/R"): it names who last changed the first one with a known writer. detail is optional extra context for logs and API users; the
// friendly "Changed by … just now" wording is filled in when the writer is
// known.
func StaleFor(detail string, paths ...string) *Problem {
	p := PreconditionFailed()
	if detail != "" {
		p.Detail = detail
	}
	p.resources = append([]string(nil), paths...)
	return p
}

// Unavailable is a 503 `unavailable` problem.
func Unavailable(format string, args ...any) *Problem {
	return withFormat(NewProblem(http.StatusServiceUnavailable, "unavailable", "Unavailable", fmt.Sprintf(format, args...)), format, args)
}

// Issues collects validation issues; Err returns nil when there are none.
type Issues []FieldIssue

// Add records a problem with field (a JSON Pointer such as "/name").
func (is *Issues) Add(field, format string, args ...any) {
	*is = append(*is, FieldIssue{Field: field, Message: fmt.Sprintf(format, args...), format: format, args: args})
}

// Err returns a Validation problem, or nil when no issues were added.
func (is Issues) Err() error {
	if len(is) == 0 {
		return nil
	}
	return Validation(is...)
}

// AsProblem converts any error to a Problem: problems pass through,
// a missing document (frp.IsNotFound) becomes 404, the app's refusals (4xx) keep their status and code, context
// cancellation 503, the rest 500.
func AsProblem(err error) *Problem {
	var p *Problem
	var ae *frp.APIError
	switch {
	case errors.As(err, &p):
		return p
	case frp.IsNotFound(err):
		return NewProblem(http.StatusNotFound, "not-found", "Not found", err.Error())
	case errors.As(err, &ae) && ae.Status >= 400 && ae.Status < 500:
		// The app refused a change (409, 412, 422, …): its status, code and words, as the built-in's pages had them.
		code := ae.Code
		if code == "" {
			code = "refused"
		}
		return NewProblem(ae.Status, code, ae.Title, ae.Detail)
	case errors.Is(err, context.Canceled), errors.Is(err, context.DeadlineExceeded):
		return NewProblem(http.StatusServiceUnavailable, "unavailable", "Request cancelled", "")
	default:
		return NewProblem(http.StatusInternalServerError, "internal", "Internal error",
			"Something went wrong; the details are in the server log.")
	}
}

// WriteProblem writes p (filling instance and traceId from the request).
func WriteProblem(w http.ResponseWriter, r *http.Request, p *Problem) {
	cp := *p
	if cp.Instance == "" && r != nil {
		cp.Instance = r.URL.Path
	}
	if cp.TraceID == "" && r != nil {
		cp.TraceID = RequestID(r.Context())
	}
	if cp.Type == "" {
		cp.Type = "about:blank"
	}
	if cp.Title == "" {
		cp.Title = http.StatusText(cp.Status)
	}
	if cp.Status == http.StatusPreconditionFailed && cp.ChangedBy == "" {
		if who, at, ok := changedBy(r, cp.resources...); ok && who != "" {
			cp.ChangedBy = who
			t := at.UTC()
			cp.ChangedAt = &t
			cp.Title = fmt.Sprintf("Changed by %s", who)
			cp.Detail = fmt.Sprintf("Changed by %s just now — your change wasn’t applied. Here’s the latest.", who)
			cp.detailFormat, cp.detailArgs = i18n.Mark("Changed by %s just now — your change wasn’t applied. Here’s the latest."), []any{who}
			if lang := i18n.FromRequest(r); lang != i18n.Source {
				cp.Title = i18n.Sprintf(lang, "Changed by %s", who)
			}
		}
	}
	localize(&cp, r)
	writeJSON(w, cp.Status, "application/problem+json", &cp)
}

// localize writes a problem's title, detail and field messages in the request's language. Text made from a
// format (NotFound, Conflict, Issues.Add…) translates its format and keeps the values; literal text translates
// when the catalog has it; anything else (an error's own text) stays as it is.
func localize(p *Problem, r *http.Request) {
	lang := i18n.FromRequest(r)
	if lang == i18n.Source {
		return
	}
	if !strings.HasPrefix(p.Title, "Changed by ") {
		p.Title = i18n.Sprintf(lang, p.Title)
	}
	if len(p.Errors) > 0 {
		errs := make([]FieldIssue, len(p.Errors))
		for i, e := range p.Errors {
			if e.format != "" {
				e.Message = i18n.Sprintf(lang, e.format, e.args...)
			} else {
				e.Message = i18n.Sprintf(lang, e.Message)
			}
			errs[i] = e
		}
		p.Errors = errs
		if len(errs) == 1 && p.detailFormat == "" {
			p.Detail = errs[0].Field + ": " + errs[0].Message
			return
		}
	}
	switch {
	case p.detailFormat != "":
		p.Detail = i18n.Sprintf(lang, p.detailFormat, p.detailArgs...)
	case p.Detail != "":
		p.Detail = i18n.Sprintf(lang, p.Detail)
	}
}

// WriteError writes err as a problem, logging unexpected (5xx) errors.
func WriteError(w http.ResponseWriter, r *http.Request, err error) {
	p := AsProblem(err)
	if p.Status >= 500 {
		Logger(r.Context()).Error("request failed", "err", err, "path", r.URL.Path)
	}
	WriteProblem(w, r, p)
}

// HandlerFunc is an http handler that may return an error; errors are
// written as problems. Use H to adapt it.
type HandlerFunc func(w http.ResponseWriter, r *http.Request) error

// ServeHTTP implements http.Handler.
func (f HandlerFunc) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if err := f(w, r); err != nil {
		WriteError(w, r, err)
	}
}

// H adapts an error-returning handler to http.Handler.
func H(f func(w http.ResponseWriter, r *http.Request) error) http.Handler { return HandlerFunc(f) }

// Logger returns the request-scoped logger (falls back to slog.Default).
func Logger(ctx context.Context) *slog.Logger {
	if l, ok := ctx.Value(loggerKey{}).(*slog.Logger); ok {
		return l
	}
	return slog.Default()
}

type loggerKey struct{}

func isProblemJSON(ct string) bool { return strings.HasPrefix(ct, "application/problem+json") }

// Required adds an issue when s is blank.
func (is *Issues) Required(field, s string) {
	if strings.TrimSpace(s) == "" {
		is.Add(field, "is required")
	}
}

// OneOf adds an issue unless v is empty or one of allowed.
func (is *Issues) OneOf(field, v string, allowed ...string) {
	if v == "" {
		return
	}
	for _, a := range allowed {
		if v == a {
			return
		}
	}
	is.Add(field, "must be one of: %s", strings.Join(allowed, ", "))
}
