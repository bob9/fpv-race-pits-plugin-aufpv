package aufpv_test

import (
	"encoding/json"
	"net/url"
	"strings"
	"testing"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/fakeaufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
)

// A home page written for this test: comments, single quotes, short hex colours, a club dark palette after the plain
// dark page, visitors choosing light or dark, and logos with escaped addresses.
const clubPage = `<!DOCTYPE html>
<html lang="en" data-theme-default="dark">
<head>
<title>HFPV — Home</title>
<meta name="theme-color" content="#0b6e4f">
<style>html,body{margin:0}</style>
<style>
  /* club colours */
  :root, :root[data-theme='light'] {
    --color-primary: #0b6e4f;
    --color-primary-hover: #095c42;
    --color-accent:#F4B400 ;
    --color-bg: #fff;
    --color-text: #1a1a1a;
    --font-heading: 'Bebas Neue', Impact, sans-serif;
    --font-body: "Inter";
  }
  :root[data-theme="dark"] { --color-bg: #121212; --color-text: #ececec; --surface: #1f1f23; }
  :root[data-theme="dark"] {
    --color-primary: #3ddc97;
    --color-accent: #ffd54f;
    --color-bg: #0a0f0d;
  }
  :root[data-theme="dark"] .club-logo--light { display: none; }
  .card { --color-primary: #ff0000; }
</style>
<meta property="og:image" content="https://cdn.example/share.png">
</head>
<body>
<header class="navbar"><div class="navbar-logo"><a href="/">
  <img class="club-logo club-logo--light" src="/media/logos/hawks.png?v=2&amp;s=1" alt="Hawks FPV">
  <img class="club-logo club-logo--dark" src="https://cdn.example/hawks-dark.png" alt="Hawks FPV">
</a></div></header>
</body></html>`

func TestParseClubPage(t *testing.T) {
	th := aufpv.ParseClubPage(clubPage, "https://hawks.example")
	want := aufpv.ClubPalette{Brand: "#0B6E4F", Accent: "#F4B400", Background: "#FFFFFF", Text: "#1A1A1A"}
	if th.Light != want {
		t.Errorf("light %+v, want %+v", th.Light, want)
	}
	if th.Dark == nil || *th.Dark != (aufpv.ClubPalette{Brand: "#3DDC97", Accent: "#FFD54F", Background: "#0A0F0D"}) {
		t.Errorf("dark %+v (the plain dark page isn't the club's)", th.Dark)
	}
	if th.Mode != "auto" || th.Heading != "Bebas Neue" || th.Body != "Inter" || th.Name != "Hawks FPV" {
		t.Errorf("mode %q fonts %q/%q name %q", th.Mode, th.Heading, th.Body, th.Name)
	}
	if th.Logo != "https://hawks.example/media/logos/hawks.png?v=2&s=1" || th.LogoDark != "https://cdn.example/hawks-dark.png" {
		t.Errorf("logos %q %q", th.Logo, th.LogoDark)
	}

	// A dark-only club with one logo and no dark palette of its own.
	page := `<html data-theme="dark"><head><style>:root,:root[data-theme="light"]{--color-primary:#c8102e}
:root[data-theme="dark"]{--color-bg:#121212;--color-text:#ececec;--surface:#1f1f23}</style></head>
<body><div class="navbar-logo"><a href="/"><img src="logo.svg" alt="Harbourside"></a></div></body></html>`
	th = aufpv.ParseClubPage(page, "https://harbourside.example/club")
	if th.Mode != "dark" || th.Light.Brand != "#C8102E" || th.Dark != nil || th.Logo != "https://harbourside.example/club/logo.svg" || th.LogoDark != "" {
		t.Errorf("dark-only club %+v", th)
	}

	// No theme and no header logo: the share picture; a page without colours has none.
	th = aufpv.ParseClubPage(`<html><head><meta content="/share.jpg" property="og:image"></head><body></body></html>`, "https://x.example")
	if th.Logo != "https://x.example/share.jpg" || th.Light != (aufpv.ClubPalette{}) || th.Mode != "auto" {
		t.Errorf("no theme %+v", th)
	}
}

func TestLookID(t *testing.T) {
	for in, want := range map[string]string{
		"skylinefpv.com": "aufpv-skylinefpv-com",
		"127.0.0.1:8443": "aufpv-127-0-0-1-8443",
		"a-very-long-club-name-that-goes-on.clubs.aufpv.org.au": "aufpv-a-very-long-club-name-that-goes-on-clubs-a",
	} {
		if got := aufpv.LookID(in); got != want || len(got) > 48 {
			t.Errorf("LookID(%q) = %q, want %q", in, got, want)
		}
	}
}

var pngLogo = append([]byte("\x89PNG\r\n\x1a\n"), make([]byte, 64)...)

type sentLookBody struct {
	Source map[string]string `json:"source"`
	Club   string            `json:"club"`
	Mode   string            `json:"mode"`
	Colors *struct {
		Brand  string             `json:"brand"`
		Accent string             `json:"accent"`
		Dark   *aufpv.ClubPalette `json:"dark"`
	} `json:"colors"`
	Fonts    map[string]string `json:"fonts"`
	Logo     *struct{ Data []byte }
	LogoDark *struct{ Data []byte }
	Events   []string `json:"events"`
	Website  string   `json:"website"`
}

func (r *rig) clubHost() string {
	u, _ := url.Parse(r.f.URL)
	return u.Host
}

// bindToClub ties an event to the rig's club, as setting it up from the club's event does.
func (r *rig) bindToClub(ev core.ID) {
	raw, _ := json.Marshal(map[string]string{"eventId": ev.String(), "club": strings.ToLower(r.clubHost()), "clubName": "Riverside FPV"})
	r.h.set(func() {
		if r.h.kv["aufpv-event-clubs"] == nil {
			r.h.kv["aufpv-event-clubs"] = map[string]protocol.KVDoc{}
		}
		r.h.kv["aufpv-event-clubs"][ev.String()] = protocol.KVDoc{Collection: "aufpv-event-clubs", ID: ev.String(), EventID: ev.String(), Version: 1, Data: raw}
	})
}

func (r *rig) sentLook() (sentLookBody, bool) {
	r.t.Helper()
	var b sentLookBody
	var raw json.RawMessage
	var ok bool
	r.h.set(func() { raw, ok = r.h.looks[aufpv.LookID(strings.ToLower(r.clubHost()))] })
	if ok {
		if err := json.Unmarshal(raw, &b); err != nil {
			r.t.Fatal(err)
		}
	}
	return b, ok
}

func (r *rig) lookPuts() int {
	n := 0
	r.h.set(func() {
		for _, c := range r.h.apiCalls {
			if strings.HasPrefix(c, "PUT /club-looks/") {
				n++
			}
		}
	})
	return n
}

func (r *rig) syncLooks(fresh bool) {
	r.t.Helper()
	if err := r.s.SyncClubLooks(r.ctx, fresh); err != nil {
		r.t.Fatal(err)
	}
}

// The club's colours, fonts and logos from its website go to fpv-race-pits with the club's events, and again only
// when something changed.
func TestClubLookSentWithTheClubsEvents(t *testing.T) {
	r := newRig(t)
	r.h.set(func() { r.h.looks = map[string]json.RawMessage{} })
	site := &fakeaufpv.ClubSite{Name: "Riverside FPV", Mode: "user", Light: aufpv.ClubPalette{Brand: "#0B6E4F", Accent: "#F4B400", Background: "#FFFFFF"},
		Dark: &aufpv.ClubPalette{Brand: "#3DDC97"}, Heading: "Bebas Neue", Body: "Inter", Logo: pngLogo, LogoDark: pngLogo}
	r.f.SetClubSite(site)
	ev, _ := r.event("Winter Series 1", 0)
	r.bindToClub(ev)
	r.syncLooks(false)
	b, ok := r.sentLook()
	if !ok {
		t.Fatalf("no look sent: %v", r.h.apiCalls)
	}
	if b.Source["id"] != aufpv.LookSourceID || b.Source["name"] != "AUFPV" || b.Club != "Riverside FPV" || b.Website != r.f.URL || b.Mode != "auto" {
		t.Errorf("look %+v", b)
	}
	if b.Colors == nil || b.Colors.Brand != "#0B6E4F" || b.Colors.Accent != "#F4B400" || b.Colors.Dark == nil || b.Colors.Dark.Brand != "#3DDC97" {
		t.Errorf("colours %+v", b.Colors)
	}
	if b.Fonts["heading"] != "Bebas Neue" || b.Fonts["body"] != "Inter" || b.Logo == nil || len(b.Logo.Data) != len(pngLogo) || b.LogoDark == nil {
		t.Errorf("fonts %v logos %v %v", b.Fonts, b.Logo != nil, b.LogoDark != nil)
	}
	if len(b.Events) != 1 || b.Events[0] != ev.String() {
		t.Errorf("events %v", b.Events)
	}

	// Nothing changed: nothing sent, and the website isn't read again within the half hour.
	puts := r.lookPuts()
	r.syncLooks(false)
	if r.lookPuts() != puts || r.f.ClubSiteHits("/") != 1 {
		t.Errorf("sent again (%d → %d) or read again (%d)", puts, r.lookPuts(), r.f.ClubSiteHits("/"))
	}

	// The club changes its colours: read now (fresh), sent; the logos didn't move, so they aren't downloaded again.
	r.f.SetClubSite(&fakeaufpv.ClubSite{Name: "Riverside FPV", Mode: "dark", Light: aufpv.ClubPalette{Brand: "#1565C0"}, Logo: pngLogo, LogoDark: pngLogo})
	r.syncLooks(true)
	if b, _ = r.sentLook(); b.Colors == nil || b.Colors.Brand != "#1565C0" || b.Mode != "dark" || b.Colors.Dark != nil || b.Logo == nil {
		t.Errorf("after the change %+v", b)
	}
	if r.f.ClubSiteHits("/media/logo.png") != 0 { // a new site: its counter started again
		t.Errorf("the logo was downloaded again")
	}

	// The website can't be reached: the last look stays, and a new event of the club is sent.
	r.f.SetClubSite(nil)
	ev2, _ := r.event("Winter Series 2", 0)
	r.bindToClub(ev2)
	r.syncLooks(true)
	if b, _ = r.sentLook(); b.Colors == nil || b.Colors.Brand != "#1565C0" || len(b.Events) != 2 || b.Logo == nil {
		t.Errorf("offline %+v", b)
	}

	// The club is disconnected from this laptop: its look goes.
	r.h.set(func() {
		raw, _ := json.Marshal(map[string]any{"enabled": true})
		r.h.kv["platforms"]["aufpv"] = protocol.KVDoc{Collection: "platforms", ID: "aufpv", Version: 9, Data: raw}
	})
	r.syncLooks(false)
	if _, ok := r.sentLook(); ok {
		t.Error("the disconnected club's look is still there")
	}
}

// AUFPV's own theme answer is used when it has one (the home page isn't read).
func TestClubLookFromAUFPVsThemeAnswer(t *testing.T) {
	r := newRig(t)
	r.h.set(func() { r.h.looks = map[string]json.RawMessage{} })
	r.f.SetClubSite(&fakeaufpv.ClubSite{Name: "Riverside FPV", Mode: "light", ThemeJSON: true, Light: aufpv.ClubPalette{Brand: "#7B1FA2"}, Heading: "Orbitron", Logo: pngLogo})
	ev, _ := r.event("Night race", 0)
	r.bindToClub(ev)
	r.syncLooks(false)
	b, _ := r.sentLook()
	if b.Colors == nil || b.Colors.Brand != "#7B1FA2" || b.Mode != "light" || b.Fonts["heading"] != "Orbitron" || b.Logo == nil {
		t.Errorf("look %+v", b)
	}
	if r.f.ClubSiteHits("/") != 0 || r.f.ClubSiteHits(aufpv.ClubThemePath) != 1 {
		t.Errorf("home page read %d times, theme %d", r.f.ClubSiteHits("/"), r.f.ClubSiteHits(aufpv.ClubThemePath))
	}
}

// An fpv-race-pits from before club looks (404): nothing more is sent.
func TestClubLooksOlderApp(t *testing.T) {
	r := newRig(t)
	r.f.SetClubSite(&fakeaufpv.ClubSite{Name: "Riverside FPV", Light: aufpv.ClubPalette{Brand: "#7B1FA2"}})
	r.syncLooks(false)
	n := r.lookPuts()
	if n != 1 {
		t.Fatalf("%d PUTs", n)
	}
	r.syncLooks(true)
	if r.lookPuts() != n {
		t.Error("kept sending to an app without club looks")
	}
}

// AUFPV's theme answer in its real shape (as a live club site sends it): auto mode with a default, light and dark
// palettes with a hover shade, the same font twice, logos only as SVG at site-relative addresses, and a favicon. Both
// SVG logos go to fpv-race-pits as they are (the app shows SVG logos on every screen, the stream included).
func TestClubLookFromAUFPVsRealThemeAnswer(t *testing.T) {
	r := newRig(t)
	r.h.set(func() { r.h.looks = map[string]json.RawMessage{} })
	svg := func(text string) []byte {
		return []byte(`<?xml version="1.0" encoding="UTF-8"?>` + "\n" + `<svg xmlns="http://www.w3.org/2000/svg" id="logo" viewBox="0 0 636 106">` +
			`<defs><style>.cls-1{fill:#db4345;}.cls-2{fill:` + text + `;}</style></defs><polygon class="cls-1" points="0 0 120 0 100 106 0 106"/>` +
			`<rect class="cls-2" x="140" y="20" width="480" height="66"/></svg>`)
	}
	light, dark := svg("#000"), svg("#fff")
	r.f.SetClubSite(&fakeaufpv.ClubSite{Name: "Riverside FPV", ThemeRaw: []byte(`{"club":{"name":"Riverside FPV","shortName":"Riverside"},
		"mode":"auto","defaultMode":"light",
		"light":{"brand":"#c33739","brandHover":"#a82d2f","accent":"#ff4d00","background":"#ffffff","text":"#000000"},
		"dark":{"brand":"#c33739","brandHover":"#a82d2f","accent":"#ff4d00","background":"#0f1115","text":"#e6e6e6"},
		"fonts":{"heading":"Inter","body":"Inter"},
		"logo":"/static/uploads/riverside/1700000000000000001_logo-light.svg",
		"logoDark":"/static/uploads/riverside/1700000000000000002_logo-dark.svg",
		"favicon":"/static/uploads/riverside/icon.png"}`),
		Files: map[string][]byte{
			"/static/uploads/riverside/1700000000000000001_logo-light.svg": light,
			"/static/uploads/riverside/1700000000000000002_logo-dark.svg":  dark,
		}})
	ev, _ := r.event("Winter Series 1", 0)
	r.bindToClub(ev)
	r.syncLooks(false)
	b, ok := r.sentLook()
	if !ok {
		t.Fatalf("no look sent: %v", r.h.apiCalls)
	}
	if b.Club != "Riverside FPV" || b.Mode != "auto" || b.Colors == nil || !strings.EqualFold(b.Colors.Brand, "#c33739") ||
		!strings.EqualFold(b.Colors.Accent, "#ff4d00") || b.Colors.Dark == nil || !strings.EqualFold(b.Colors.Dark.Background, "#0f1115") ||
		b.Fonts["heading"] != "Inter" || b.Fonts["body"] != "Inter" {
		t.Errorf("look %+v colours %+v", b, b.Colors)
	}
	if b.Logo == nil || string(b.Logo.Data) != string(light) || b.LogoDark == nil || string(b.LogoDark.Data) != string(dark) {
		t.Errorf("SVG logos not sent as they are: %v %v", b.Logo != nil, b.LogoDark != nil)
	}
	if r.f.ClubSiteHits("/") != 0 {
		t.Errorf("home page read %d times", r.f.ClubSiteHits("/"))
	}
}
