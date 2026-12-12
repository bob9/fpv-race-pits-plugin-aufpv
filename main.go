// Command aufpv is the AUFPV plugin for fpv-race-pits: sign in with AUFPV, sync a meeting set up on AUFPV into an
// event and keep it in step, publish laps and results as you race, keep brackets the same on both sides, take lap
// corrections and race control from the AUFPV website, keep goggles and pilot details in step, and use AUFPV's OBS
// overlays as stream scenes.
//
// fpv-race-pits starts it and talks to it over stdio (the plugin protocol, docs/PROTOCOL.md in
// github.com/bob9/fpv-race-pits-plugins). It reads the app's documents over the protocol, changes them through the
// app's REST API with the token the app hands it, keeps its own state in its plugin storage, and talks to AUFPV with
// its own HTTP client.
package main

import (
	"context"
	"log/slog"
	"os"
	"sync"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/brackets"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/clock"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/elrs"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/lanshare"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pronounce"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/race"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/settings"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/sitecontrol"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
	fpvracepits "github.com/bob9/fpv-race-pits-plugins/sdk/go"
)

// topics are the app's events the AUFPV code listens to (aufpv.watched, members.go, race control from websites).
var topics = []string{"race.*", "heat.*", "standings.*", "bracket.*", "event.*", "registration.*", "pilot.*", "round", "round.*",
	"rounds.*", "results", "results.*", "result.*", "account.status", sitecontrol.ChangedTopic,
	"stream.status"} // the broadcast going live or ending: the meeting's video links (aufpv/watchlinks.go)

func main() {
	p := fpvracepits.New()
	a := &app{p: p, h: sdkHost{p}, uiKick: make(chan struct{}, 1)}
	p.OnInit(a.init)
	p.OnReady(a.ready)
	p.OnShutdown(a.shutdown)
	for _, t := range topics {
		p.OnEvent(t, a.event)
	}
	a.handle()
	a.handleActions()
	if err := p.Run(); err != nil {
		os.Exit(1)
	}
}

// app is the running plugin: the AUFPV service over the plugin's view of fpv-race-pits.
type app struct {
	p *fpvracepits.Plugin
	h sdkHost

	mu     sync.Mutex
	svc    *aufpv.Service
	d      deps.Deps
	sc     *sitecontrol.Service
	cancel context.CancelFunc

	notified map[string]int // event id → incoming meeting version already announced

	ui     uiState       // what the slots' "when" conditions read (actions.go)
	uiKick chan struct{} // send the UI state again now
}

func (a *app) init(ctx context.Context, in *fpvracepits.InitializeParams) error {
	lanshare.SetBase(in.Host.APIURL)
	log := slog.New(logHandler{p: a.p})
	st := store.New(a.h)
	b := bus.New(a.h, "sync.")
	clubLang := in.Host.ClubLanguage
	d := deps.Deps{Version: in.Host.Version, Host: a.h, Store: st, Bus: b, Clock: clock.Real{}, Logger: log,
		Settings: settings.New(a.h, func() string { return clubLang }), Race: race.NewEngine(a.h, st), API: httpx.NewRouter()}
	sc := sitecontrol.New(a.h)
	svc := aufpv.New(d, aufpv.Options{SiteControl: sc, Loopback: func(ctx context.Context, label string, port int) (string, string, error) {
		r, err := a.p.AuthLoopback(ctx, label, port)
		return r.CallbackURL, r.State, err
	}})
	// What the built-in had wired by the app: brackets (the app's bracket sync REST) and the pronunciation hub (the
	// app's, through this plugin's pronunciation site).
	svc.Brackets = brackets.New(a.h)
	svc.Pronounce = pronounce.NewHub(a.h, aufpv.SignInSiteID)
	wire(a.h, svc)
	// Goggles: pilots' ELRS details and OSD layouts from AUFPV, through the app's goggle sources (no lock file: the
	// built-in is off while this plugin runs).
	svc.UseGoggles(elrs.NewHost(a.h), "")
	aufpv.Mount(d, svc)
	b.Watch(a.announceOwn)
	a.mu.Lock()
	a.d, a.svc, a.sc = d, svc, sc
	a.mu.Unlock()
	return nil
}

func (a *app) ready(context.Context) {
	ctx, cancel := context.WithCancel(context.Background())
	a.mu.Lock()
	a.cancel = cancel
	svc := a.svc
	a.mu.Unlock()
	svc.SetActive(true)
	svc.Start(ctx)
	go pushPilotFacts(ctx, a.h, svc)
	go svc.RunGoggles(ctx)
	go a.uiStateLoop(ctx)
}

func (a *app) shutdown(context.Context) {
	a.mu.Lock()
	cancel, svc := a.cancel, a.svc
	a.mu.Unlock()
	if svc != nil {
		svc.SetActive(false)
	}
	if cancel != nil {
		cancel()
	}
}

// event hands an app event to the AUFPV code (and race control's changes to its website loops).
func (a *app) event(_ context.Context, ev fpvracepits.Event) {
	a.mu.Lock()
	d, sc := a.d, a.sc
	a.mu.Unlock()
	if d.Bus == nil {
		return
	}
	if ev.Topic == sitecontrol.ChangedTopic && sc != nil {
		sc.Changed()
		return
	}
	d.Bus.Deliver(ev)
}
