package aufpv

import (
	"context"
	"net/http"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/settings"
)

type langKey struct{}

// inRequestLanguage runs fn with the reader's language in the request context, so the text the feature
// writes while answering (statuses, previews, warnings) is in their language.
func inRequestLanguage(fn func(http.ResponseWriter, *http.Request) error) func(http.ResponseWriter, *http.Request) error {
	return func(w http.ResponseWriter, r *http.Request) error {
		return fn(w, r.WithContext(context.WithValue(r.Context(), langKey{}, i18n.FromRequest(r))))
	}
}

// requestLang is the reader's language during a request, else English (for text that is only shown to the
// person who asked for it, like an import preview).
func requestLang(ctx context.Context) string {
	if l, ok := ctx.Value(langKey{}).(string); ok && l != "" {
		return l
	}
	return i18n.Source
}

// lang is the language for text written now: the reader's during a request, else the club's (what the
// laptop tells the website, and what it writes down with nobody watching).
func (s *Service) lang(ctx context.Context) string {
	if l, ok := ctx.Value(langKey{}).(string); ok && l != "" {
		return l
	}
	return s.clubLang(ctx)
}

// clubLang is the club's language (Settings → General → Language; "auto" is this computer's).
func (s *Service) clubLang(ctx context.Context) string {
	return settings.ClubLanguage(ctx, s.d.Settings)
}

// WithLanguage is ctx in the reader's language (the host's _caller), for the text the feature writes while
// answering (the plugin's actions and sync calls).
func WithLanguage(ctx context.Context, lang string) context.Context {
	if lang == "" {
		return ctx
	}
	return context.WithValue(ctx, langKey{}, lang)
}
