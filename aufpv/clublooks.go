package aufpv

// Club looks. Every club this laptop is connected to has a look on AUFPV: the colours, fonts and logo its website
// shows. They go to fpv-race-pits (PUT /club-looks/{lookId}) together with the events that belong to the club, and
// fpv-race-pits puts the club's look on every screen, the live stream included, while one of those events is open
// (automatically, each club its own look; a change made on the laptop stays with that club; never during a heat; one
// switch on the Skins page turns it off).
//
// The look is read from the club's public website: GET /dronedash/v2/club-theme where AUFPV has it, else the club's
// home page (its colour and font variables, light or dark, and the logo in its header) and its web app manifest.
// Nothing here needs signing in. Looks are read again every half hour and when an event opens; without the internet
// the last one stays (only the events are sent). An app without /club-looks answers 404 and is left alone.

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"io"
	"net/http"
	"net/url"
	"path"
	"regexp"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

const (
	// LookSourceID is this plugin's id: fpv-race-pits hides its looks while the plugin is turned off.
	LookSourceID   = "au.org.aufpv.platform"
	lookSourceName = "AUFPV"
	// ClubThemePath is AUFPV's public theme of the club whose website answers it.
	ClubThemePath = "/dronedash/v2/club-theme"

	lookMaxAge    = 30 * time.Minute // a look older than this is read again (an event opening, or every half hour)
	lookRetry     = 5 * time.Minute  // a club whose website couldn't be read is tried again after this
	lookPageMax   = 2 << 20          // the club's home page
	lookLogoMax   = 2 << 20          // a logo (fpv-race-pits takes up to 2 MB)
	lookIDPrefix  = "aufpv-"
	lookSettle    = 2 * time.Second // kicks close together (a meeting binding its events) are sent once
	lookRaceRetry = 30 * time.Second
)

// ClubPalette is one set of a club's colours (#RRGGBB; empty = not set).
type ClubPalette struct {
	Brand      string `json:"brand,omitempty"`
	Accent     string `json:"accent,omitempty"`
	Background string `json:"background,omitempty"`
	Text       string `json:"text,omitempty"`
}

func (p *ClubPalette) empty() bool {
	return p == nil || (p.Brand == "" && p.Accent == "" && p.Background == "" && p.Text == "")
}

// ClubTheme is a club's look as its AUFPV website shows it.
type ClubTheme struct {
	Name      string       `json:"name,omitempty"`
	ShortName string       `json:"shortName,omitempty"`
	Mode      string       `json:"mode,omitempty"` // light, dark or auto (visitors choose)
	Light     ClubPalette  `json:"light"`
	Dark      *ClubPalette `json:"dark,omitempty"`
	Heading   string       `json:"heading,omitempty"`
	Body      string       `json:"body,omitempty"`
	Logo      string       `json:"logo,omitempty"`     // shown on light pages
	LogoDark  string       `json:"logoDark,omitempty"` // shown on dark pages
}

// lookLogo is a logo file as fpv-race-pits takes it (data goes as base64).
type lookLogo struct {
	Data []byte `json:"data"`
	Name string `json:"name,omitempty"`
}

// lookColors is fpv-race-pits' ClubColors.
type lookColors struct {
	ClubPalette
	Dark *ClubPalette `json:"dark,omitempty"`
}

// lookBody is PUT /club-looks/{lookId}.
type lookBody struct {
	Source    map[string]string `json:"source"`
	Club      string            `json:"club"`
	ShortName string            `json:"shortName,omitempty"`
	Website   string            `json:"website,omitempty"`
	Colors    *lookColors       `json:"colors,omitempty"`
	Mode      string            `json:"mode,omitempty"`
	Fonts     map[string]string `json:"fonts,omitempty"`
	Logo      *lookLogo         `json:"logo,omitempty"`
	LogoDark  *lookLogo         `json:"logoDark,omitempty"`
	Events    []string          `json:"events"`
}

// sentLook remembers a look sent to fpv-race-pits (collection "aufpv-club-looks"), so a club disconnected here has its
// look taken away, even after a restart.
type sentLook struct {
	ID   string `json:"id"`
	Club string `json:"club"`
}

// clubLookCache is what was read from one club's website.
type clubLookCache struct {
	theme    *ClubTheme
	logo     *lookLogo
	logoDark *lookLogo
	logoURLs [2]string
	readAt   time.Time // last good read
	triedAt  time.Time
}

// looks is the club looks' state in memory.
type looks struct {
	mu      sync.Mutex
	run     sync.Mutex // one round at a time
	clubs   map[string]*clubLookCache
	sent    map[string]string // look id → what was sent last (its signature)
	off     bool              // this fpv-race-pits has no club looks
	kick    chan struct{}
	coll    *store.Collection[sentLook]
	once    sync.Once
	fetcher *http.Client
}

func (s *Service) looksState() *looks {
	s.looks.once.Do(func() {
		s.looks.clubs = map[string]*clubLookCache{}
		s.looks.sent = map[string]string{}
		s.looks.kick = make(chan struct{}, 1)
		s.looks.coll = store.NewCollection[sentLook](s.d.Store, "aufpv-club-looks")
		base := s.opt.HTTP
		if base == nil {
			base = http.DefaultClient
		}
		// Public pages: follow a few redirects (a club's address moving to its own domain), never to anything but http(s).
		s.looks.fetcher = &http.Client{Timeout: 20 * time.Second, Transport: base.Transport, CheckRedirect: func(r *http.Request, via []*http.Request) error {
			if len(via) >= 3 || (r.URL.Scheme != "https" && r.URL.Scheme != "http") {
				return http.ErrUseLastResponse
			}
			return nil
		}}
	})
	return &s.looks
}

// kickLooks sends the club looks soon (a club connected or an event opened or joined a club).
func (s *Service) kickLooks() {
	select {
	case s.looksState().kick <- struct{}{}:
	default:
	}
}

// LookID is a club's look id on fpv-race-pits: "aufpv-" and its website's host.
func LookID(club string) string {
	var b strings.Builder
	dash := false
	for _, r := range strings.ToLower(club) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			dash = false
		} else if !dash && b.Len() > 0 {
			b.WriteByte('-')
			dash = true
		}
	}
	id := strings.TrimRight(b.String(), "-")
	if max := 48 - len(lookIDPrefix); len(id) > max {
		id = strings.TrimRight(id[:max], "-")
	}
	return lookIDPrefix + id
}

func (s *Service) clubLooksLoop(ctx context.Context) {
	lk := s.looksState()
	// Let the start settle (the open event's club goes live first).
	select {
	case <-ctx.Done():
		return
	case <-time.After(3 * time.Second):
	}
	for ctx.Err() == nil {
		wait := lookMaxAge
		if s.Racing != nil && s.Racing() {
			wait = lookRaceRetry // never during a heat: fonts and logos would share the field's internet with the stream
		} else if s.Active() {
			if err := s.SyncClubLooks(ctx, false); err != nil && ctx.Err() == nil {
				s.log.Debug("aufpv: club looks", "err", err)
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-lk.kick:
			select {
			case <-ctx.Done():
				return
			case <-time.After(lookSettle):
			}
		case <-time.After(wait):
		}
	}
}

// SyncClubLooks reads each connected club's look (again when it is older than half an hour, or always with fresh)
// and sends what changed to fpv-race-pits with the club's events. A club no longer connected loses its look.
func (s *Service) SyncClubLooks(ctx context.Context, fresh bool) error {
	lk := s.looksState()
	lk.run.Lock()
	defer lk.run.Unlock()
	lk.mu.Lock()
	off := lk.off
	lk.mu.Unlock()
	if off {
		return nil
	}
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	clubs := map[string]savedClub{}
	for _, c := range st.targets() {
		if id := clubIDOf(c.BaseURL); id != "" {
			clubs[id] = c
		}
	}
	events := map[string][]string{}
	if list, err := s.eventClubs.List(ctx, ""); err == nil {
		for _, ec := range list {
			if _, ok := clubs[ec.Club]; ok {
				events[ec.Club] = append(events[ec.Club], ec.EventID)
			}
		}
	}
	ids := make([]string, 0, len(clubs))
	for id := range clubs {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	var errs []error
	for _, id := range ids {
		c := clubs[id]
		cache := s.readClubLook(ctx, id, strings.TrimRight(c.BaseURL, "/"), fresh)
		body := lookBody{Source: map[string]string{"id": LookSourceID, "name": lookSourceName}, Club: c.ClubName,
			Website: strings.TrimRight(c.BaseURL, "/"), Events: events[id]}
		if body.Events == nil {
			body.Events = []string{}
		}
		sort.Strings(body.Events)
		if t := cache.theme; t != nil {
			if body.Club == "" {
				body.Club = t.Name
			}
			body.ShortName = t.ShortName
			body.Mode = t.Mode
			if !t.Light.empty() || !t.Dark.empty() || cache.logo != nil || cache.logoDark != nil {
				// Colours (or none, and fpv-race-pits takes them from the logo).
				body.Colors = &lookColors{ClubPalette: t.Light}
				if !t.Dark.empty() {
					body.Colors.Dark = t.Dark
				}
			}
			if t.Heading != "" || t.Body != "" {
				body.Fonts = map[string]string{"heading": t.Heading, "body": t.Body}
			}
			body.Logo, body.LogoDark = cache.logo, cache.logoDark
		}
		if body.Club == "" {
			body.Club = id
		}
		lookID := LookID(id)
		sig := lookSig(body)
		lk.mu.Lock()
		same := lk.sent[lookID] == sig
		lk.mu.Unlock()
		if same {
			continue
		}
		if err := s.d.Host.API(ctx, http.MethodPut, "/club-looks/"+lookID, body, nil); err != nil {
			var ae *frp.APIError
			if errors.As(err, &ae) && (ae.Status == http.StatusNotFound || ae.Status == http.StatusMethodNotAllowed) {
				lk.mu.Lock()
				lk.off = true
				lk.mu.Unlock()
				s.log.Info("aufpv: this fpv-race-pits has no club looks (it needs an update); club colours aren't sent")
				return nil
			}
			errs = append(errs, fmt.Errorf("%s: %w", id, err))
			continue
		}
		lk.mu.Lock()
		lk.sent[lookID] = sig
		lk.mu.Unlock()
		_ = lk.coll.Put(ctx, lookID, "", sentLook{ID: lookID, Club: id})
	}
	// Clubs disconnected from this laptop: their looks go.
	if prev, err := lk.coll.List(ctx, ""); err == nil {
		for _, p := range prev {
			if _, ok := clubs[p.Club]; ok {
				continue
			}
			err := s.d.Host.API(ctx, http.MethodDelete, "/club-looks/"+p.ID, nil, nil)
			var ae *frp.APIError
			if err == nil || (errors.As(err, &ae) && ae.Status == http.StatusNotFound) {
				_ = lk.coll.Delete(ctx, p.ID)
				lk.mu.Lock()
				delete(lk.sent, p.ID)
				delete(lk.clubs, p.Club)
				lk.mu.Unlock()
			} else {
				errs = append(errs, err)
			}
		}
	}
	return errors.Join(errs...)
}

// lookSig is what a look body is, to send it only when it changes.
func lookSig(b lookBody) string {
	raw, _ := json.Marshal(b)
	sum := sha256.Sum256(raw)
	return hex.EncodeToString(sum[:])
}

// readClubLook is a club's look, read from its website when it is due (the last good one otherwise).
func (s *Service) readClubLook(ctx context.Context, id, base string, fresh bool) clubLookCache {
	lk := s.looksState()
	lk.mu.Lock()
	c := lk.clubs[id]
	if c == nil {
		c = &clubLookCache{}
		lk.clubs[id] = c
	}
	now := time.Now()
	due := fresh || c.readAt.IsZero() || now.Sub(c.readAt) > lookMaxAge
	if !fresh && !c.triedAt.IsZero() && now.Sub(c.triedAt) < lookRetry && (c.readAt.IsZero() || c.triedAt.After(c.readAt)) {
		due = false // it failed a moment ago
	}
	cur := *c
	lk.mu.Unlock()
	if !due {
		return cur
	}
	t, err := s.FetchClubTheme(ctx, base)
	lk.mu.Lock()
	defer lk.mu.Unlock()
	c.triedAt = now
	if err != nil {
		s.log.Debug("aufpv: read the club's look", "club", id, "err", err)
		return *c
	}
	// Logos: downloaded again only when they moved.
	urls := [2]string{t.Logo, t.LogoDark}
	if urls != c.logoURLs || (c.logo == nil && urls[0] != "") || (c.logoDark == nil && urls[1] != "") {
		lk.mu.Unlock()
		logo, logoDark := s.fetchLogo(ctx, base, t.Logo), s.fetchLogo(ctx, base, t.LogoDark)
		lk.mu.Lock()
		if (t.Logo == "" || logo != nil) && (t.LogoDark == "" || logoDark != nil) {
			c.logoURLs = urls
		}
		if logo != nil || t.Logo == "" {
			c.logo = logo
		}
		if logoDark != nil || t.LogoDark == "" {
			c.logoDark = logoDark
		}
	}
	c.theme, c.readAt = t, now
	return *c
}

// ---- reading a club's look ------------------------------------------------------------------------------------

// themeDoc is GET /dronedash/v2/club-theme.
type themeDoc struct {
	Club struct {
		Name      string `json:"name"`
		ShortName string `json:"shortName"`
	} `json:"club"`
	Mode  string       `json:"mode"`
	Light ClubPalette  `json:"light"`
	Dark  *ClubPalette `json:"dark"`
	Fonts struct {
		Heading string `json:"heading"`
		Body    string `json:"body"`
	} `json:"fonts"`
	Logo     string `json:"logo"`
	LogoDark string `json:"logoDark"`
}

// FetchClubTheme reads a club's look from its website (base = the club's AUFPV address).
func (s *Service) FetchClubTheme(ctx context.Context, base string) (*ClubTheme, error) {
	base = strings.TrimRight(base, "/")
	if raw, ct, err := s.lookGet(ctx, base+ClubThemePath, 256<<10); err == nil && strings.Contains(ct, "json") {
		var d themeDoc
		if json.Unmarshal(raw, &d) == nil && (d.Light.Brand != "" || d.Logo != "" || d.Mode != "") {
			t := &ClubTheme{Name: d.Club.Name, ShortName: d.Club.ShortName, Mode: themeMode(d.Mode), Light: cleanPalette(d.Light),
				Heading: cleanFont(d.Fonts.Heading), Body: cleanFont(d.Fonts.Body), Logo: absURL(base, d.Logo), LogoDark: absURL(base, d.LogoDark)}
			if d.Dark != nil {
				if p := cleanPalette(*d.Dark); !p.empty() {
					t.Dark = &p
				}
			}
			return t, nil
		}
	}
	page, _, err := s.lookGet(ctx, base+"/", lookPageMax)
	if err != nil {
		return nil, err
	}
	t := ParseClubPage(string(page), base)
	if t.Light.Brand == "" && t.Light.Background == "" {
		// No colours on the page: the web app manifest's.
		if raw, _, err := s.lookGet(ctx, base+"/manifest.json", 64<<10); err == nil {
			var m struct {
				Name       string `json:"name"`
				ShortName  string `json:"short_name"`
				Theme      string `json:"theme_color"`
				Background string `json:"background_color"`
			}
			if json.Unmarshal(raw, &m) == nil {
				t.Light.Brand, t.Light.Background = hexColor(m.Theme), hexColor(m.Background)
				if t.Name == "" {
					t.Name = m.Name
				}
				if t.ShortName == "" {
					t.ShortName = m.ShortName
				}
			}
		}
	}
	return t, nil
}

var (
	reHTMLTag   = regexp.MustCompile(`(?is)<html\b[^>]*>`)
	reStyle     = regexp.MustCompile(`(?is)<style\b[^>]*>(.*?)</style>`)
	reCSSBlock  = regexp.MustCompile(`(?s)([^{}]+)\{([^{}]*)\}`)
	reCSSVar    = regexp.MustCompile(`--([a-z0-9-]+)\s*:\s*([^;]+);?`)
	reImg       = regexp.MustCompile(`(?is)<img\b[^>]*>`)
	reMeta      = regexp.MustCompile(`(?is)<meta\b[^>]*>`)
	reAttr      = regexp.MustCompile(`(?is)([a-z][a-z0-9:-]*)\s*=\s*("([^"]*)"|'([^']*)')`)
	reHex       = regexp.MustCompile(`^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$`)
	reSpaces    = regexp.MustCompile(`\s+`)
	reFontClean = regexp.MustCompile(`^[A-Za-z0-9 \-]{1,64}$`)
)

func attrs(tag string) map[string]string {
	out := map[string]string{}
	for _, m := range reAttr.FindAllStringSubmatch(tag, -1) {
		v := m[3]
		if v == "" {
			v = m[4]
		}
		out[strings.ToLower(m[1])] = html.UnescapeString(v)
	}
	return out
}

// ParseClubPage reads a club's look from its home page: whether it is light or dark (or visitors choose), the
// club's colour and font variables for light and dark pages, and the logos in its header.
func ParseClubPage(page, base string) *ClubTheme {
	t := &ClubTheme{Mode: "auto"}
	if tag := reHTMLTag.FindString(page); tag != "" {
		a := attrs(tag)
		switch {
		case a["data-theme-default"] != "":
			t.Mode = "auto"
		case a["data-theme"] == "dark":
			t.Mode = "dark"
		case a["data-theme"] == "light":
			t.Mode = "light"
		}
	}
	var dark ClubPalette
	for _, st := range reStyle.FindAllStringSubmatch(page, -1) {
		css := stripComments(st[1])
		for _, b := range reCSSBlock.FindAllStringSubmatch(css, -1) {
			sel := normSelector(b[1])
			vars := map[string]string{}
			for _, v := range reCSSVar.FindAllStringSubmatch(b[2], -1) {
				vars[v[1]] = strings.TrimSpace(v[2])
			}
			switch {
			case isLightRoot(sel):
				if vars["color-primary"] == "" && vars["color-accent"] == "" && vars["color-bg"] == "" {
					continue // not the club's colours
				}
				mergePalette(&t.Light, vars)
				if f := cleanFont(vars["font-heading"]); f != "" {
					t.Heading = f
				}
				if f := cleanFont(vars["font-body"]); f != "" {
					t.Body = f
				}
			case sel == `:root[data-theme="dark"]`:
				if _, generic := vars["surface"]; generic {
					continue // the plain dark page every club gets, not the club's own dark colours
				}
				mergePalette(&dark, vars)
			}
		}
	}
	if !dark.empty() {
		t.Dark = &dark
	}
	// Logos: the header's light and dark logos, else its one logo, else the page's share picture.
	var first string
	for _, tag := range reImg.FindAllString(page, -1) {
		a := attrs(tag)
		cls := " " + a["class"] + " "
		switch {
		case strings.Contains(cls, " club-logo--light "):
			t.Logo = absURL(base, a["src"])
			t.Name = orName(t.Name, a["alt"])
		case strings.Contains(cls, " club-logo--dark "):
			t.LogoDark = absURL(base, a["src"])
			t.Name = orName(t.Name, a["alt"])
		}
	}
	if t.Logo == "" && t.LogoDark == "" {
		if i := strings.Index(page, "navbar-logo"); i >= 0 {
			if tag := reImg.FindString(page[i:min(len(page), i+1500)]); tag != "" {
				a := attrs(tag)
				first = absURL(base, a["src"])
				t.Name = orName(t.Name, a["alt"])
			}
		}
		if first == "" {
			for _, tag := range reMeta.FindAllString(page, -1) {
				if a := attrs(tag); strings.EqualFold(a["property"], "og:image") {
					first = absURL(base, a["content"])
					break
				}
			}
		}
		t.Logo = first
	}
	return t
}

func stripComments(css string) string {
	for {
		i := strings.Index(css, "/*")
		if i < 0 {
			return css
		}
		j := strings.Index(css[i+2:], "*/")
		if j < 0 {
			return css[:i]
		}
		css = css[:i] + css[i+2+j+2:]
	}
}

func normSelector(s string) string {
	s = strings.ReplaceAll(strings.TrimSpace(s), "'", `"`)
	s = reSpaces.ReplaceAllString(s, " ")
	return strings.ReplaceAll(strings.ReplaceAll(s, "[ ", "["), " ]", "]")
}

// isLightRoot: ":root", `:root[data-theme="light"]` or both, alone.
func isLightRoot(sel string) bool {
	for _, part := range strings.Split(sel, ",") {
		p := strings.TrimSpace(part)
		if p != ":root" && p != `:root[data-theme="light"]` {
			return false
		}
	}
	return true
}

func mergePalette(p *ClubPalette, vars map[string]string) {
	set := func(dst *string, v string) {
		if c := hexColor(v); c != "" {
			*dst = c
		}
	}
	set(&p.Brand, vars["color-primary"])
	set(&p.Accent, vars["color-accent"])
	set(&p.Background, vars["color-bg"])
	set(&p.Text, vars["color-text"])
}

// hexColor is a CSS colour as #RRGGBB ("" when it isn't a hex colour).
func hexColor(v string) string {
	v = strings.TrimSpace(strings.TrimSuffix(strings.TrimSpace(v), "!important"))
	if !reHex.MatchString(v) {
		return ""
	}
	h := strings.ToUpper(v[1:])
	switch len(h) {
	case 3:
		h = string([]byte{h[0], h[0], h[1], h[1], h[2], h[2]})
	case 8:
		h = h[:6]
	}
	return "#" + h
}

func cleanPalette(p ClubPalette) ClubPalette {
	return ClubPalette{Brand: hexColor(p.Brand), Accent: hexColor(p.Accent), Background: hexColor(p.Background), Text: hexColor(p.Text)}
}

// cleanFont is a font family name from CSS ("'Bebas Neue', sans-serif" → "Bebas Neue"; "" when it isn't a name).
func cleanFont(v string) string {
	v, _, _ = strings.Cut(v, ",")
	v = strings.Trim(strings.TrimSpace(v), `"'`)
	v = strings.TrimSpace(v)
	if !reFontClean.MatchString(v) || strings.HasPrefix(strings.ToLower(v), "var") {
		return ""
	}
	switch strings.ToLower(v) {
	case "inherit", "initial", "unset", "sans-serif", "serif", "monospace", "system-ui":
		return ""
	}
	return v
}

func themeMode(m string) string {
	switch m {
	case "light", "dark":
		return m
	}
	return "auto"
}

func orName(cur, alt string) string {
	if cur != "" {
		return cur
	}
	return strings.TrimSpace(alt)
}

// absURL resolves a link on the club's website ("" when it isn't http(s)).
func absURL(base, ref string) string {
	ref = strings.TrimSpace(ref)
	if ref == "" || strings.HasPrefix(ref, "data:") {
		return ""
	}
	b, err := url.Parse(base + "/")
	if err != nil {
		return ""
	}
	u, err := b.Parse(ref)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
		return ""
	}
	return u.String()
}

// lookGet reads a public page (up to max bytes).
func (s *Service) lookGet(ctx context.Context, u string, max int64) ([]byte, string, error) {
	ctx, cancel := context.WithTimeout(ctx, 20*time.Second)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u, nil)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("User-Agent", "fpv-race-pits-aufpv/"+s.d.Version)
	resp, err := s.looksState().fetcher.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("%s: %s", u, resp.Status)
	}
	raw, err := io.ReadAll(io.LimitReader(resp.Body, max+1))
	if err != nil {
		return nil, "", err
	}
	if int64(len(raw)) > max {
		return nil, "", fmt.Errorf("%s: more than %d bytes", u, max)
	}
	return raw, strings.ToLower(resp.Header.Get("Content-Type")), nil
}

// fetchLogo downloads a logo (nil when there is none or it isn't a picture). Only from https, or the club's own
// website.
func (s *Service) fetchLogo(ctx context.Context, base, u string) *lookLogo {
	if u == "" {
		return nil
	}
	pu, err := url.Parse(u)
	if err != nil {
		return nil
	}
	if bu, _ := url.Parse(base); pu.Scheme != "https" && (bu == nil || !strings.EqualFold(bu.Host, pu.Host)) {
		return nil
	}
	raw, _, err := s.lookGet(ctx, u, lookLogoMax)
	if err != nil || !isPicture(raw) {
		return nil
	}
	name := path.Base(pu.Path)
	if name == "/" || name == "." {
		name = ""
	}
	return &lookLogo{Data: raw, Name: name}
}

// isPicture: PNG, JPEG, WebP, GIF or SVG.
func isPicture(b []byte) bool {
	switch {
	case bytes.HasPrefix(b, []byte("\x89PNG\r\n\x1a\n")), bytes.HasPrefix(b, []byte{0xFF, 0xD8, 0xFF}),
		bytes.HasPrefix(b, []byte("GIF87a")), bytes.HasPrefix(b, []byte("GIF89a")):
		return true
	case len(b) > 12 && string(b[:4]) == "RIFF" && string(b[8:12]) == "WEBP":
		return true
	}
	head := strings.ToLower(string(b[:min(len(b), 1024)]))
	return strings.Contains(head, "<svg")
}
