// Package frp is how the AUFPV plugin reaches fpv-race-pits: the plugin protocol (the app's own documents, the
// plugin's own storage, the bus, reports) and the app's REST API with the plugin's scoped token.
//
// The plugin program implements Host with the plugin SDK (main.go). fpv-race-pits' own integration tests implement
// it in process, so the same code runs against the real app there.
package frp

import (
	"context"
	"errors"
	"strconv"

	"github.com/bob9/fpv-race-pits-plugins/sdk/go/rpc"
)

// Host is everything the plugin asks of fpv-race-pits.
type Host interface {
	// Call is a plugin → host request ("store.getEvent", "kv.put", "bus.publish", "sync.report", …).
	Call(ctx context.Context, method string, params, result any) error
	// Notify is a plugin → host notification ("log", "ui.notify", …).
	Notify(ctx context.Context, method string, params any) error
	// API calls the app's REST API (path under /api/v1, e.g. "/events/…") with the plugin's token, in the language
	// WithLang put on ctx (Accept-Language). A reply of 400 or more is an *APIError.
	API(ctx context.Context, method, path string, body, out any) error
	// APIRaw is API with a body that isn't JSON (a picture, a multipart form) of contentType.
	APIRaw(ctx context.Context, method, path, contentType string, body []byte, out any) error
	// Topic is "plugin.<id>.<name>": the plugin's own bus namespace.
	Topic(name string) string
}

// APIError is a REST reply of 400 or more (an RFC 9457 problem).
type APIError struct {
	Status int    `json:"status"`
	Code   string `json:"code,omitempty"`
	Title  string `json:"title,omitempty"`
	Detail string `json:"detail,omitempty"`
}

func (e *APIError) Error() string {
	if e.Detail != "" {
		return e.Detail
	}
	if e.Title != "" {
		return e.Title
	}
	return "fpv-race-pits answered " + strconv.Itoa(e.Status)
}

type langKey struct{}

// WithLang is ctx asking the app to answer in lang (BCP-47; "" leaves the club's language).
func WithLang(ctx context.Context, lang string) context.Context {
	if lang == "" {
		return ctx
	}
	return context.WithValue(ctx, langKey{}, lang)
}

// LangFrom is the language WithLang put on ctx ("" for none).
func LangFrom(ctx context.Context) string {
	l, _ := ctx.Value(langKey{}).(string)
	return l
}

// ErrNotFound is a document, event or route that isn't there.
var ErrNotFound = errors.New("not found")

// IsNotFound reports a missing document: a protocol not-found, an API 404 or ErrNotFound.
func IsNotFound(err error) bool {
	if err == nil {
		return false
	}
	if errors.Is(err, ErrNotFound) || rpc.ErrorCode(err) == rpc.CodeNotFound {
		return true
	}
	var ae *APIError
	return errors.As(err, &ae) && ae.Status == 404
}

// Status is an API error's HTTP status (0 when err isn't one).
func Status(err error) int {
	var ae *APIError
	if errors.As(err, &ae) {
		return ae.Status
	}
	return 0
}
