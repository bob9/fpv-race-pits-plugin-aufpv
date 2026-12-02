# AUFPV for fpv-race-pits

The AUFPV plugin for [fpv-race-pits](https://fpv-race-pits.com), the FPV race-day app. It brings
[AUFPV](https://aufpv.org.au) into the app for clubs that run their events there:

- **Sign in with AUFPV** on your club's own AUFPV website, for one club or several.
- **Your club's meetings** come in with their pilots, classes, rounds and heats, and stay in step: changes made on
  AUFPV wait for you to review them, and what you change on the laptop goes back.
- **Laps, results, brackets and video links** go to your club's AUFPV page as you race. With no internet, they wait
  on the laptop and go in order when it's back.
- **Brackets stay the same on both sides.** A result entered or corrected on AUFPV reaches the laptop, and one
  corrected on the laptop reaches AUFPV.
- **Lap corrections and race control** from the AUFPV website, when you allow them.
- **Goggles:** pilots' ELRS details and OSD layouts from AUFPV.
- **AUFPV's OBS overlays** as stream scenes.

Without this plugin, fpv-race-pits has nothing AUFPV in it. Add it in **Settings → Plugins → Browse plugins**; take it
out the same way. Your events stay on the laptop either way.

## How it works

The plugin is its own program (Go). fpv-race-pits starts it and talks to it over the
[plugin protocol](https://github.com/bob9/fpv-race-pits-plugins/blob/main/docs/PROTOCOL.md): it reads the app's events
and race data over the protocol, changes them through the app's REST API with the scopes you approved, keeps its own
state in its plugin storage, and talks to AUFPV itself. Its screens are pages the app shows in its plugin frame.

| Folder | What |
| --- | --- |
| `main.go`, `host.go`, `adapter.go` | the program: what the app asks the plugin, and how the plugin reaches the app |
| `aufpv/` | the AUFPV integration: sign-in, clubs, meeting sync, the send queue, brackets, corrections, race control, goggles |
| `bracketsync/` | the rules that keep one bracket the same on AUFPV and the laptop (a replicated log of placings) |
| `frp/` | the plugin's view of fpv-race-pits: its data types and the calls behind them |
| `fakeaufpv/` | a stand-in for AUFPV, for tests and the app's demo |
| `web/`, `ui/` | the plugin's pages: sources, and the built pages the app shows |

## Build and test

```sh
go test ./...
go build -o bin/aufpv .
```

The pages: `cd web && npm ci && npm test && npm run build` (writes `ui/`, readable, not minified).

## Releases

Publish a GitHub release tagged `v<version>` (the version in `plugin.json`, with a `## <version>` section at the top
of `CHANGELOG.md`). The [plugin registry](https://github.com/bob9/fpv-race-pits-plugins) checks it, builds it for every
platform, signs it and lists it; clubs get it within about two hours.
