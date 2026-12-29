package fakeaufpv

import (
	"encoding/json"
	"fmt"
	"html"
	"net/http"
	"path"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
)

// ClubSite is a club's public website as far as its look goes (tests): its colours, fonts and logos on the home
// page, the web app manifest, and AUFPV's theme answer when ThemeJSON is set.
type ClubSite struct {
	Name      string
	Mode      string // light, dark, user (visitors choose) or "" (not set)
	Light     aufpv.ClubPalette
	Dark      *aufpv.ClubPalette
	Heading   string
	Body      string
	Logo      []byte // served at /media/logo.png
	LogoDark  []byte // served at /media/logo-dark.png
	ThemeJSON bool   // GET /dronedash/v2/club-theme answers (else 404: an AUFPV without it)
	// ThemeRaw, when set, is GET /dronedash/v2/club-theme's answer word for word (AUFPV's own shape), and Files are
	// more files of the site by path (the logos that answer names).
	ThemeRaw []byte
	Files    map[string][]byte
	// Hits counts the requests for each path.
	Hits map[string]int
}

// SetClubSite sets the club website's look (nil: the home page is 404).
func (s *Server) SetClubSite(c *ClubSite) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if c != nil && c.Hits == nil {
		c.Hits = map[string]int{}
	}
	s.site = c
}

// ClubSiteHits is how often a path of the club website was read.
func (s *Server) ClubSiteHits(path string) int {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.site == nil {
		return 0
	}
	return s.site.Hits[path]
}

func (s *Server) serveClubSite(w http.ResponseWriter, r *http.Request) bool {
	if r.Method != http.MethodGet {
		return false
	}
	p := r.URL.Path
	s.mu.Lock()
	c := s.site
	extra := false
	if c != nil {
		_, extra = c.Files[p]
	}
	if p != "/" && p != "/manifest.json" && p != aufpv.ClubThemePath && p != "/media/logo.png" && p != "/media/logo-dark.png" && !extra {
		s.mu.Unlock()
		return false
	}
	if c != nil {
		c.Hits[p]++
	}
	var cp ClubSite
	if c != nil {
		cp = *c
	}
	s.mu.Unlock()
	if c == nil {
		http.NotFound(w, r)
		return true
	}
	switch {
	case extra:
		ct := "application/octet-stream"
		switch path.Ext(p) {
		case ".svg":
			ct = "image/svg+xml"
		case ".png":
			ct = "image/png"
		}
		w.Header().Set("Content-Type", ct)
		_, _ = w.Write(cp.Files[p])
		return true
	case p == aufpv.ClubThemePath && cp.ThemeRaw != nil:
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		_, _ = w.Write(cp.ThemeRaw)
		return true
	}
	switch p {
	case "/":
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte(cp.homePage()))
	case "/manifest.json":
		w.Header().Set("Content-Type", "application/manifest+json")
		_ = json.NewEncoder(w).Encode(map[string]any{"name": cp.Name, "short_name": cp.Name, "theme_color": orHex(cp.Light.Brand, "#336699"), "background_color": "#ffffff"})
	case aufpv.ClubThemePath:
		if !cp.ThemeJSON {
			http.NotFound(w, r)
			return true
		}
		doc := map[string]any{"club": map[string]any{"name": cp.Name, "shortName": cp.Name}, "mode": cp.Mode, "light": cp.Light,
			"fonts": map[string]any{"heading": cp.Heading, "body": cp.Body}}
		if cp.Dark != nil {
			doc["dark"] = cp.Dark
		}
		if cp.Logo != nil {
			doc["logo"] = "/media/logo.png"
		}
		if cp.LogoDark != nil {
			doc["logoDark"] = "/media/logo-dark.png"
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(doc)
	case "/media/logo.png", "/media/logo-dark.png":
		b := cp.Logo
		if p == "/media/logo-dark.png" {
			b = cp.LogoDark
		}
		if b == nil {
			http.NotFound(w, r)
			return true
		}
		w.Header().Set("Content-Type", "image/png")
		_, _ = w.Write(b)
	}
	return true
}

func orHex(v, def string) string {
	if v == "" {
		return def
	}
	return v
}

// homePage is a club home page written for these tests: the theme as CSS variables, the logos in the header.
func (c ClubSite) homePage() string {
	var b strings.Builder
	b.WriteString(`<!doctype html><html lang="en"`)
	switch c.Mode {
	case "dark", "light":
		fmt.Fprintf(&b, ` data-theme="%s"`, c.Mode)
	case "user":
		b.WriteString(` data-theme-default="light"`)
	}
	fmt.Fprintf(&b, "><head><title>%s</title>\n<style>\n", html.EscapeString(c.Name))
	vars := func(p aufpv.ClubPalette) {
		for _, kv := range [][2]string{{"color-primary", p.Brand}, {"color-accent", p.Accent}, {"color-bg", p.Background}, {"color-text", p.Text}} {
			if kv[1] != "" {
				fmt.Fprintf(&b, "  --%s: %s;\n", kv[0], kv[1])
			}
		}
	}
	b.WriteString(":root,\n:root[data-theme='light'] {\n")
	vars(c.Light)
	if c.Heading != "" {
		fmt.Fprintf(&b, "  --font-heading: \"%s\", sans-serif;\n", c.Heading)
	}
	if c.Body != "" {
		fmt.Fprintf(&b, "  --font-body: '%s';\n", c.Body)
	}
	b.WriteString("}\n/* every dark page */\n:root[data-theme=\"dark\"] { --color-bg: #101010; --color-text: #eeeeee; --surface: #1c1c1c; }\n")
	if c.Dark != nil {
		b.WriteString(":root[data-theme=\"dark\"] {\n")
		vars(*c.Dark)
		b.WriteString("}\n")
	}
	b.WriteString(":root[data-theme=\"dark\"] .club-logo--light { display: none }\n</style>\n")
	b.WriteString(`<meta property="og:image" content="/media/share.png"></head><body><nav class="navbar"><div class="navbar-logo"><a href="/">`)
	name := html.EscapeString(c.Name)
	switch {
	case c.Logo != nil && c.LogoDark != nil:
		fmt.Fprintf(&b, `<img alt="%s" src="/media/logo.png" class="club-logo club-logo--light"><img class="club-logo club-logo--dark" src="/media/logo-dark.png" alt="%s">`, name, name)
	case c.Logo != nil:
		fmt.Fprintf(&b, `<img src="/media/logo.png" alt="%s">`, name)
	}
	b.WriteString(`</a></div></nav><main><img src="/media/banner.jpg" alt=""></main></body></html>`)
	return b.String()
}
