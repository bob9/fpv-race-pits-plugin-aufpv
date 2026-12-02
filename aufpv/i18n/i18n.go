// Package i18n translates the server's own text: problem messages the UI shows, the announcer's words, reports,
// the desktop window and menus. The web app has its own catalogs (web/src/i18n); this package's are
// internal/i18n/locales/<code>.json, keyed by English text like the web's, so English needs no catalog and a
// missing translation reads English.
//
// Two kinds of message share the catalog:
//
//   - T/Tx/M: the web app's syntax, {name} placeholders and plural/select (see format.go), values as name/value
//     pairs: i18n.T(lang, "Heat {n} of {total}", "n", 2, "total", 5).
//   - Sprintf: a printf format, for httpx problems, whose constructors already take one: the format is the key and
//     translations keep its verbs (reordering with %[2]s).
//
// Extraction (go run ./internal/i18n/extract) finds both kinds; node web/scripts/i18n.mjs manages translations
// for both catalogs (--domain server).
package i18n

import (
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"net/http"
	"strings"
	"sync"
)

//go:embed locales
var localesFS embed.FS

// Source is the language messages are written in.
const Source = "en"

// Locale is a language the app ships. Keep in step with LOCALES in web/src/i18n/locales.ts (a test checks).
type Locale struct {
	Code, Name, English string
	RTL                 bool
}

// Locales are the shipped languages, English first.
var Locales = []Locale{
	{"en", "English", "English", false},
	{"ar", "العربية", "Arabic", true},
	{"bn", "বাংলা", "Bengali", false},
	{"cs", "Čeština", "Czech", false},
	{"da", "Dansk", "Danish", false},
	{"de", "Deutsch", "German", false},
	{"el", "Ελληνικά", "Greek", false},
	{"es", "Español", "Spanish", false},
	{"fa", "فارسی", "Persian", true},
	{"fi", "Suomi", "Finnish", false},
	{"fil", "Filipino", "Filipino", false},
	{"fr", "Français", "French", false},
	{"he", "עברית", "Hebrew", true},
	{"hi", "हिन्दी", "Hindi", false},
	{"hu", "Magyar", "Hungarian", false},
	{"id", "Bahasa Indonesia", "Indonesian", false},
	{"it", "Italiano", "Italian", false},
	{"ja", "日本語", "Japanese", false},
	{"ko", "한국어", "Korean", false},
	{"mr", "मराठी", "Marathi", false},
	{"ms", "Bahasa Melayu", "Malay", false},
	{"nb", "Norsk bokmål", "Norwegian", false},
	{"nl", "Nederlands", "Dutch", false},
	{"pl", "Polski", "Polish", false},
	{"pt-BR", "Português (Brasil)", "Portuguese (Brazil)", false},
	{"pt-PT", "Português (Portugal)", "Portuguese (Portugal)", false},
	{"ro", "Română", "Romanian", false},
	{"ru", "Русский", "Russian", false},
	{"sk", "Slovenčina", "Slovak", false},
	{"sv", "Svenska", "Swedish", false},
	{"sw", "Kiswahili", "Swahili", false},
	{"ta", "தமிழ்", "Tamil", false},
	{"te", "తెలుగు", "Telugu", false},
	{"th", "ไทย", "Thai", false},
	{"tr", "Türkçe", "Turkish", false},
	{"uk", "Українська", "Ukrainian", false},
	{"ur", "اردو", "Urdu", true},
	{"vi", "Tiếng Việt", "Vietnamese", false},
	{"zh-Hans", "简体中文", "Chinese (Simplified)", false},
	{"zh-Hant", "繁體中文", "Chinese (Traditional)", false},
}

var byCode = func() map[string]Locale {
	m := map[string]Locale{}
	for _, l := range Locales {
		m[strings.ToLower(l.Code)] = l
	}
	return m
}()

// Info returns a shipped locale (English for an unknown code).
func Info(code string) Locale {
	if l, ok := byCode[strings.ToLower(code)]; ok {
		return l
	}
	return Locales[0]
}

var aliases = map[string]string{"iw": "he", "in": "id", "tl": "fil", "no": "nb", "nn": "nb", "pt": "pt-BR", "zh": "zh-Hans"}

// Match is the shipped locale for one BCP 47 tag ("de-AT" → "de", "zh-TW" → "zh-Hant"), or "" if we don't ship
// the language. Same rules as matchLocale in web/src/i18n/locales.ts.
func Match(tag string) string {
	tag = strings.ToLower(strings.ReplaceAll(strings.TrimSpace(tag), "_", "-"))
	if i := strings.IndexAny(tag, ".@"); i >= 0 { // POSIX "de_DE.UTF-8", "sr@latin"
		tag = tag[:i]
	}
	parts := strings.FieldsFunc(tag, func(r rune) bool { return r == '-' })
	if len(parts) == 0 {
		return ""
	}
	if l, ok := byCode[strings.Join(parts, "-")]; ok {
		return l.Code
	}
	lang := parts[0]
	if lang == "zh" {
		for _, p := range parts[1:] {
			if p == "hant" || p == "tw" || p == "hk" || p == "mo" {
				return "zh-Hant"
			}
		}
		return "zh-Hans"
	}
	if lang == "pt" {
		for _, p := range parts[1:] {
			if len(p) == 2 && p != "br" {
				return "pt-PT"
			}
		}
		return "pt-BR"
	}
	if l, ok := byCode[lang]; ok {
		return l.Code
	}
	return aliases[lang]
}

// Pick is the first of tags (most preferred first) we ship, else English.
func Pick(tags ...string) string {
	for _, t := range tags {
		if m := Match(t); m != "" {
			return m
		}
	}
	return Source
}

// Negotiate picks a language from an Accept-Language header ("de-AT,de;q=0.9,en;q=0.8").
func Negotiate(acceptLanguage string) string {
	type entry struct {
		tag string
		q   float64
	}
	var list []entry
	for _, part := range strings.Split(acceptLanguage, ",") {
		tag, params, _ := strings.Cut(strings.TrimSpace(part), ";")
		if tag == "" || tag == "*" {
			continue
		}
		q := 1.0
		if v, ok := strings.CutPrefix(strings.TrimSpace(params), "q="); ok {
			if _, err := fmt.Sscanf(v, "%g", &q); err != nil {
				q = 0
			}
		}
		if q > 0 {
			list = append(list, entry{tag, q})
		}
	}
	// Stable sort by q, highest first.
	for i := 1; i < len(list); i++ {
		for j := i; j > 0 && list[j].q > list[j-1].q; j-- {
			list[j], list[j-1] = list[j-1], list[j]
		}
	}
	tags := make([]string, len(list))
	for i, e := range list {
		tags[i] = e.tag
	}
	return Pick(tags...)
}

// FromRequest is the language a request reads: ?lang=, else Accept-Language (the web app sends the viewer's
// choice there), else English.
func FromRequest(r *http.Request) string {
	if r == nil {
		return Source
	}
	if l := r.URL.Query().Get("lang"); l != "" {
		return Pick(l)
	}
	return Negotiate(r.Header.Get("Accept-Language"))
}

// ---------------------------------------------------------------------------------------------------------------
// Catalogs

var (
	catalogMu sync.RWMutex
	catalogs  = map[string]map[string]string{}
)

func catalog(lang string) map[string]string {
	if lang == Source || lang == "" {
		return nil
	}
	catalogMu.RLock()
	c, ok := catalogs[lang]
	catalogMu.RUnlock()
	if ok {
		return c
	}
	c = map[string]string{}
	if b, err := fs.ReadFile(localesFS, "locales/"+lang+".json"); err == nil {
		if err := json.Unmarshal(b, &c); err != nil {
			c = map[string]string{}
		}
	}
	catalogMu.Lock()
	catalogs[lang] = c
	catalogMu.Unlock()
	return c
}

// Catalog returns a language's translations (English text → translation). For tests and tools.
func Catalog(lang string) map[string]string { return catalog(lang) }

// SetCatalog replaces a language's translations (tests).
func SetCatalog(lang string, c map[string]string) {
	catalogMu.Lock()
	catalogs[lang] = c
	catalogMu.Unlock()
}

const contextSep = "\u0004"

// Key is a message's catalog key: its English text, after a context when given.
func Key(context, msg string) string {
	if context == "" {
		return msg
	}
	return context + contextSep + msg
}

func lookup(lang, key, fallback string) string {
	if s := catalog(Pick(lang))[key]; s != "" {
		return s
	}
	return fallback
}

func pairs(kv []any) map[string]any {
	if len(kv) == 0 {
		return nil
	}
	m := make(map[string]any, len(kv)/2)
	for i := 0; i+1 < len(kv); i += 2 {
		m[fmt.Sprint(kv[i])] = kv[i+1]
	}
	return m
}

// T translates msg (a string literal, for extraction) into lang and fills it from name/value pairs.
//
//	i18n.T(lang, "{count, plural, one {# lap} other {# laps}}", "count", n)
func T(lang, msg string, kv ...any) string {
	lang = Pick(lang)
	return Format(lang, lookup(lang, msg, msg), pairs(kv))
}

// Lookup is msg's translation in lang, or msg itself, without filling anything in: for templates another
// formatter fills (the announcer's callouts use their own {placeholders}).
func Lookup(lang, msg string) string { return lookup(Pick(lang), msg, msg) }

// Tx is T with a context, for an English word used two ways: i18n.Tx(lang, "verb", "Close").
func Tx(lang, context, msg string, kv ...any) string {
	lang = Pick(lang)
	return Format(lang, lookup(lang, Key(context, msg), msg), pairs(kv))
}

// Mark marks a printf format or message for extraction where it isn't passed straight to a translating call
// (e.g. stored for later): it returns s unchanged.
func Mark(s string) string { return s }

// Localizer is text that can be read in any language: a Message, or an error from Errorf.
type Localizer interface{ Localize(lang string) string }

// Message is text to translate later, when the reader's language is known.
type Message struct {
	Text   string
	values map[string]any
}

// M builds a Message: i18n.M("Heat {n} is full", "n", 3). Its String is English.
func M(msg string, kv ...any) Message { return Message{Text: msg, values: pairs(kv)} }

// Localize renders the message in lang.
func (m Message) Localize(lang string) string {
	lang = Pick(lang)
	return Format(lang, lookup(lang, m.Text, m.Text), m.values)
}

func (m Message) String() string { return m.Localize(Source) }

// Sprintf translates a printf format into lang and formats it. Arguments that are Localizers (Messages, errors
// from Errorf, or anything wrapping one) are read in lang too.
func Sprintf(lang, format string, args ...any) string {
	lang = Pick(lang)
	f := lookup(lang, format, format)
	if len(args) == 0 {
		if f == format {
			return format
		}
		return strings.ReplaceAll(f, "%%", "%")
	}
	out := make([]any, len(args))
	for i, a := range args {
		out[i] = localized(lang, a)
	}
	return fmt.Sprintf(f, out...)
}

func localized(lang string, a any) any {
	if l, ok := a.(Localizer); ok {
		return l.Localize(lang)
	}
	if err, ok := a.(error); ok {
		var le *Error
		if errors.As(err, &le) && le.Error() == err.Error() {
			return le.Localize(lang)
		}
	}
	return a
}

// Error is an error people read: a printf format and its arguments, translated when written to a reader.
type Error struct {
	format string
	args   []any
}

// Errorf is fmt.Errorf for errors people read (problem details shown in the UI). The format is a catalog key;
// %w is not supported (wrap the result instead).
func Errorf(format string, args ...any) error { return &Error{format: format, args: args} }

func (e *Error) Error() string { return fmt.Sprintf(e.format, e.args...) }

// Localize renders the error in lang.
func (e *Error) Localize(lang string) string { return Sprintf(lang, e.format, e.args...) }

// Localize reads any error in lang: an Error (or one wrapped without extra text) translates, others are as is.
func Localize(lang string, err error) string {
	if err == nil {
		return ""
	}
	if l, ok := err.(Localizer); ok {
		return l.Localize(lang)
	}
	var le *Error
	if errors.As(err, &le) && le.Error() == err.Error() {
		return le.Localize(lang)
	}
	return err.Error()
}
