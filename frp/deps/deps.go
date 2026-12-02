// Package deps is what the AUFPV code is handed, with the names it has always used (the app's deps.Deps): here
// everything is the plugin's view of fpv-race-pits over its Host.
package deps

import (
	"log/slog"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/clock"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/race"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/settings"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Deps is the plugin's view of fpv-race-pits.
type Deps struct {
	Version   string // the app's version (initialize)
	StartedAt time.Time

	Host     frp.Host
	Store    *store.Store
	Bus      *bus.Bus
	Clock    clock.Clock
	Logger   *slog.Logger
	Settings *settings.Settings
	Race     *race.Engine
	// API is the plugin's own routes: what its pages call (through the "http" action), as the app's routes were.
	API *httpx.Router
}
