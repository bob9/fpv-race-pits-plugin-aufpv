package main

// The plugin's Host (frp.Host) over the plugin SDK: requests and notifications go over stdio to fpv-race-pits, REST
// calls go to the app with the token it handed this run, and the plugin's log goes to the app's log for it.

import (
	"context"
	"errors"
	"log/slog"
	"net/url"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	fpvracepits "github.com/bob9/fpv-race-pits-plugins/sdk/go"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
)

type sdkHost struct{ p *fpvracepits.Plugin }

func (h sdkHost) Call(ctx context.Context, method string, params, result any) error {
	return h.p.Call(ctx, method, params, result)
}

func (h sdkHost) Notify(ctx context.Context, method string, params any) error {
	return h.p.Notify(ctx, method, params)
}

// API calls the app's REST API. The reader's language (frp.WithLang) goes as ?lang=, which the app honours like
// Accept-Language.
func (h sdkHost) API(ctx context.Context, method, path string, body, out any) error {
	return apiErr(h.p.API().Do(ctx, method, withLang(ctx, path), body, out))
}

// APIRaw is API with a body that isn't JSON.
func (h sdkHost) APIRaw(ctx context.Context, method, path, contentType string, body []byte, out any) error {
	return apiErr(h.p.API().DoRaw(ctx, method, withLang(ctx, path), contentType, body, nil, out))
}

func (h sdkHost) Topic(name string) string { return h.p.Topic(name) }

// withLang adds the reader's language (frp.WithLang) as ?lang=, which the app honours like Accept-Language.
func withLang(ctx context.Context, path string) string {
	if l := frp.LangFrom(ctx); l != "" {
		sep := "?"
		if strings.Contains(path, "?") {
			sep = "&"
		}
		path += sep + "lang=" + url.QueryEscape(l)
	}
	return path
}

// apiErr is the SDK's refusal as the plugin's.
func apiErr(err error) error {
	var ae *fpvracepits.APIError
	if errors.As(err, &ae) {
		return &frp.APIError{Status: ae.Status, Code: ae.Code, Title: ae.Title, Detail: ae.Detail}
	}
	return err
}

var _ frp.Host = sdkHost{}

// logHandler sends slog records to the app's log for this plugin.
type logHandler struct {
	p     *fpvracepits.Plugin
	attrs []slog.Attr
}

func (l logHandler) Enabled(context.Context, slog.Level) bool { return true }

func (l logHandler) Handle(_ context.Context, r slog.Record) error {
	kv := make([]any, 0, 2*(len(l.attrs)+r.NumAttrs()))
	for _, a := range l.attrs {
		kv = append(kv, a.Key, a.Value.Any())
	}
	r.Attrs(func(a slog.Attr) bool {
		kv = append(kv, a.Key, a.Value.Any())
		return true
	})
	level := protocol.LevelInfo
	switch {
	case r.Level >= slog.LevelError:
		level = protocol.LevelError
	case r.Level >= slog.LevelWarn:
		level = protocol.LevelWarn
	case r.Level < slog.LevelInfo:
		level = protocol.LevelDebug
	}
	l.p.Log(level, r.Message, kv...)
	return nil
}

func (l logHandler) WithAttrs(as []slog.Attr) slog.Handler {
	return logHandler{p: l.p, attrs: append(append([]slog.Attr{}, l.attrs...), as...)}
}

func (l logHandler) WithGroup(string) slog.Handler { return l }
