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
- **Your club's look:** open one of your club's events and every screen wears the club's AUFPV colours, fonts and
  logo, with nothing to set up. Each club gets its own look.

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

### Video links

fpv-race-pits streams the race day to YouTube and places every heat in the video: off-air gaps, the operator's
nudges and anchors, and reruns are all accounted for. So the laptop has the right ▶ Watch link for each heat, both
while the heat is on air and afterwards. The plugin sends the whole set to AUFPV (`POST /dronedash/v2/watch-links`):
the meeting's broadcast with the time it went live, and each heat's link with where the heat starts in the video. It
sends the set again whenever any of it changes:

- a heat starts or ends;
- the operator nudges or anchors a heat;
- a heat's own video finishes uploading;
- the broadcast goes live or ends.

The set is idempotent, never a delta. An unchanged set isn't sent again, and a missed send is made good by the next
one. Only YouTube links go; a local recording doesn't. AUFPV keeps any link a person set on the website, and the
laptop's links fill the rest. The links go from the laptop even when the club website posts the meeting's results.

AUFPV may not take the set yet. An AUFPV site older than video links answers 404, and so does one that doesn't have
the meeting's results yet (`unknown-meeting`). Neither is a connection problem. The set waits in the queue, marked
as waiting, and doesn't hold anything else back or count as unsent work. It goes again after five minutes, or as
soon as the meeting's results have gone up. Heats AUFPV didn't have yet are sent again once a results push carries
them. Settings shows the state in one line under Sync (`GET /events/{eventId}/aufpv/watch-links` has the same).

### Club looks

Each club this laptop is connected to has a look on AUFPV: the colours, fonts and logo its website shows. The plugin
reads it from the club's public website and sends it to fpv-race-pits (`PUT /api/v1/club-looks/{lookId}`, look id
`aufpv-` and the club's host) with the ids of the events that belong to the club. fpv-race-pits turns it into an
ordinary skin and puts it on while one of those events is open, live stream included, so two clubs on one laptop
each get their own look. It's automatic: the club's events wear its look whatever skin the laptop wears. A change made
on the laptop while a club's look is on stays with that club, nothing changes during a heat, and **Use each club's
AUFPV look** on the app's Skins page turns it off.

- **Where the look comes from.** AUFPV's theme answer (`GET /dronedash/v2/club-theme` on the club's address) when the
  site has it. Otherwise the club's home page: whether it is light, dark or the visitor's choice, the club's colour
  and font variables for light and dark pages, and the logos in its header (else the share picture). The web app
  manifest's colours fill in when the page has none. No sign-in is needed: it's what anyone sees on the site.
- **When.** When the plugin starts, when a club is connected or disconnected, when an event joins a club, and when an
  event opens (read again if the last read is over half an hour old), plus every half hour. Never while a heat is on
  the line or running. An unchanged look isn't sent again, and logos are downloaded again only when they move.
- **Offline.** The last look read stays; only the events are sent. An fpv-race-pits without club looks (older than
  2.0.0-beta.337) answers 404 and the plugin stops trying until it restarts.
- **Disconnected clubs.** A club taken off the laptop has its look removed (`DELETE`); its events then wear the
  laptop's own look.
- No new permissions: it uses the `sync` API scope the plugin already has, and reads the same club websites.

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
