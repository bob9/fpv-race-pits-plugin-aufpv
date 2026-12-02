# AUFPV's screens in fpv-race-pits: pages, slots, commands and actions

What `plugin.json` needs so the app shows the AUFPV pages built here (`../ui/`), and every plugin action the pages
and slots call. The pages are the app's AUFPV screens (`web/src/features/aufpv` of the app), ported to run in the
sandboxed plugin frame (protocol 1.2 §7) with a copy of the app's UI kit.

- Sources: `web/src` (Vite + React + TS). Build: `cd web && npm ci && npm run build` → `../ui` (committed, not
  minified). Tests: `NODE_OPTIONS=--no-experimental-webstorage npm test` (vitest; the `NODE_OPTIONS` only on a Mac
  with Node ≥ 25). Translations: `npm run i18n -- <app>/web/src/i18n/locales` re-extracts the pages' messages from the
  app's catalogs into `web/src/i18n/locales/*.json` (then build).
- Every page is one HTML file in `ui/` that loads the same classic script and stylesheet (`assets/aufpv.js`,
  `assets/aufpv.css`) and picks its screen from `<body data-page>`. Not ES modules and no lazy chunks: a sandboxed
  frame has an opaque origin, so a module script, a lazy chunk, `fetch` or a web font from the app is a cross-origin
  load the app's asset server refuses (it sends no `Access-Control-Allow-Origin`). Fonts are inlined in the
  stylesheet; each language's messages are `ui/i18n/<code>.js`, loaded as a classic script.

## 1. `plugin.json` additions

```jsonc
{
  "ui": { "static": "ui" },

  "actions": [
    // existing: status, check-changes, publish-now (publish-now is also the "Send now" fix of sync-status)
    { "name": "http",               "hidden": true, "title": "AUFPV routes for its own pages" },
    { "name": "club-event-created", "hidden": true, "title": "Link a new event to its club event" },
    { "name": "bracket-status",     "hidden": true, "title": "A bracket on AUFPV" },
    { "name": "pilot-badge",        "hidden": true, "title": "Linked to AUFPV" },
    { "name": "elrs-sync",          "hidden": true, "title": "Sync pilots from AUFPV" },
    { "name": "sync-status",        "hidden": true, "title": "How sending to AUFPV is going" },
    { "name": "create-at",          "hidden": true, "title": "Make a new event on AUFPV too" },
    { "name": "create-at-note",     "hidden": true, "title": "New event for an AUFPV club" },
    { "name": "club-site",          "hidden": true, "title": "AUFPV on Your clubs" }
  ],

  "contributes": {
    "pages": [
      { "id": "settings",          "title": "AUFPV",                         "icon": "globe",    "section": "settings", "path": "settings.html",
        "description": "Sign in, publishing, your AUFPV clubs, meeting sync, race day from the club website, lap corrections and pasted rounds." },
      { "id": "meeting-sync",      "title": "Sync meeting from AUFPV",       "icon": "download", "section": "main",     "path": "meeting-sync.html",
        "description": "Pick an AUFPV meeting, see what comes in, and sync it into an event." },
      // Slot-only pages: they must not get a nav entry (see §5, host gap H4 — "section": "none" doesn't validate yet).
      { "id": "website",           "title": "AUFPV publishing",              "section": "none", "path": "website.html" },
      { "id": "club-events",       "title": "AUFPV clubs and their events",  "section": "none", "path": "club-events.html" },
      { "id": "club-event-pilots", "title": "From a club event",             "section": "none", "path": "club-event-pilots.html" },
      { "id": "import-pack",       "title": "Import AUFPV pilot pack",       "section": "none", "path": "import-pack.html" },
      { "id": "send-to",           "title": "Send to AUFPV",                 "section": "none", "path": "send-to.html" }
    ],

    "slots": [
      // Settings → Website & sharing: AUFPV's cards stand in for the app's plain "Publish online" card (H3).
      { "slot": "settings.website.sections", "kind": "panel",  "page": "website" },
      // All events → Your clubs: AUFPV, its connected clubs and their upcoming events.
      { "slot": "events.list.sites",         "kind": "panel",  "page": "club-events", "context": ["localIds"] },
      // An event's Send to a site → AUFPV.
      { "slot": "events.event.sendTo",       "kind": "panel",  "page": "send-to", "when": "linked", "context": ["eventId", "name", "date"] },
      // New event → Who's flying? → From a club event (a dialog page; the pick comes back with close {result}).
      { "slot": "events.new.pilotSources",   "kind": "source", "label": "From a club event", "icon": "download",
        "page": "club-event-pilots", "action": "club-event-created", "when": "linked" },
      // Pilots & check-in: the pilot pack import (a dialog page).
      { "slot": "checkin.importSources",     "kind": "button", "label": "Import AUFPV pilot pack", "icon": "import",
        "page": "import-pack", "context": ["eventId"] },

      // Empty states and small lines (no frame).
      { "slot": "events.list.empty", "kind": "text",   "label": "Create your first race meeting — or sync one the club set up on AUFPV." },
      { "slot": "events.list.empty", "kind": "button", "label": "Sync from AUFPV", "icon": "download",
        "to": "/settings/website#meeting-sync", "when": "linked && meetingSetups" },
      { "slot": "rounds.empty",      "kind": "button", "label": "Sync from AUFPV", "icon": "download",
        "to": "/settings/website#meeting-sync", "when": "linked && meetingSetups" },
      { "slot": "brackets.bracket.status", "kind": "status", "label": "AUFPV", "action": "bracket-status", "when": "linked",
        "context": ["bracketId", "seeds", "titles"] },
      { "slot": "elrs.setup.actions", "kind": "button", "label": "Sync pilots from AUFPV", "icon": "refresh",
        "action": "elrs-sync", "when": "elrsLinked" },
      { "slot": "elrs.promo",   "kind": "text", "label": "Each pilot’s ELRS bind phrase, or sync them from AUFPV." },
      { "slot": "pilots.empty", "kind": "text", "label": "Add your first pilot, or import a pilot pack from check-in." },
      { "slot": "pilot.badges", "kind": "status", "action": "pilot-badge", "context": ["pilot"] },

      // No declared kind exists for these yet (H10): proposed shapes.
      { "slot": "events.sync.status",  "kind": "status", "action": "sync-status", "when": "linked" },
      { "slot": "events.new.createAt", "kind": "create-at", "action": "create-at", "note": "create-at-note", "registration": true }
    ],

    // ⌘K, replacing the app's features/aufpv/routes.tsx commands that needed the plugin (requiresPlugin).
    // The app shows them as plugin:au.org.aufpv.platform:<id>; "website.poster" and "aufpv.club-events" stay in the app.
    "commands": [
      { "id": "connect",      "label": "Connect AUFPV",             "group": "Settings", "icon": "link",     "to": "/settings/website",
        "keywords": ["aufpv", "link", "publish", "club page", "sync", "lap corrections"] },
      { "id": "sync-meeting", "label": "Sync meeting from AUFPV",   "group": "Events",   "icon": "download", "to": "/settings/website#meeting-sync",
        "keywords": ["aufpv", "meeting", "pilots", "time trials", "import", "setup"] },
      { "id": "import-pack",  "label": "Import AUFPV pilot pack",   "group": "Pilots",   "icon": "import",   "to": "/pilots?import=1",
        "keywords": ["zip", "csv", "aufpv", "pilot pack"] },
      { "id": "paste-round",  "label": "Paste a round from AUFPV",  "group": "Rounds",   "icon": "bracket",  "to": "/settings/website#paste-round",
        "keywords": ["aufpv", "bracket", "import", "heats", "paste round"] }
    ],

    "sources": [
      { "id": "aufpv", "label": "AUFPV", "kinds": ["registration", "media", "import", "elrs-uid", "elrs-layout", "pilot-link"],
        "clubImport": true, "hint": "Results sync to the club page" },
      { "id": "aufpv-pilot-pack", "label": "AUFPV", "kinds": ["registration", "import"] }
    ]
  }
}
```

The deep links (`/settings/website#meeting-sync`, `#paste-round`, `#aufpv-clubs`) work because the `website` panel
gets the app's route in init and scrolls its card into view (checked in Chrome: a sandboxed frame's
`scrollIntoView` scrolls the app's page too). A link inside the panel to a card on the same page scrolls there itself.

## 2. UI state the plugin sets (`ui.setState`), read by `when`

| key | true when | used by |
|---|---|---|
| `linked` | this laptop is linked to AUFPV (`Platform.linked`: a club key, a sign-in or the club website's connection) | send-to, From a club event, bracket line, sync status, the Sync from AUFPV buttons |
| `meetingSetups` | linked, and the live club's AUFPV offers meeting setups (`GET /platforms/aufpv/meeting-setups` not `unsupported`) | "Sync from AUFPV" on the Events and Rounds empty states (the app's `SyncFromAufpvCallout` showed only then) |
| `elrsLinked` | AUFPV's ELRS goggle sync is linked (what the app's ELRS setup reads as `cloud.linked`) | "Sync pilots from AUFPV" |

Set them at start and whenever they change (link/unlink, club switch, meeting-setup support learned). Nothing set means
false, so nothing shows before the plugin has said.

## 3. The actions

All get `_caller {lang, role, origin, port}` from the host (C14): answer in `lang`.

### `http` — AUFPV's own routes, for its pages

The pages call the same paths the app's screens did; the page-side client (`web/src/api/client.ts`) sends these to
this action and everything else to the app's REST API (bridge `api`):

| routes (method, path) | from |
|---|---|
| `GET/PATCH /platforms/aufpv`, `POST/DELETE /platforms/aufpv/link`, `POST …/link/claim`, `POST …/push`, `GET …/queue`, `POST …/queue/{id}/retry`, `DELETE …/queue/{id}`, `GET …/remote-events`, `GET …/club-events`, `GET …/all-club-events`, `GET …/clubs`, `POST …/clubs/{id}/activate`, `DELETE …/clubs/{id}`, `GET …/club-events/{id}/registrations?club=`, `GET …/lap-corrections`, `POST …/lap-corrections/{id}/apply`, `POST …/lap-corrections/{id}/reject`, `GET …/remote-control`, `GET …/meeting-setups`, `POST …/meeting-setups/{id}/preview`, `POST …/meeting-setups/{id}/apply` | `aufpv/http.go`, `meetingsync_http.go` |
| `GET/PUT/DELETE /events/{id}/platform-links`, `PUT /events/{id}/platform-links/club-event` | `aufpv/http.go` |
| `GET /events/{id}/meeting-sync`, `POST …/apply`, `POST …/resolve`, `POST …/check`, `DELETE /events/{id}/meeting-sync` | `meetingsync_http.go` |
| `GET/POST /events/{id}/send-to-site/aufpv` | `sendtosite.go` |
| `POST /events/{id}/imports/aufpv-pilot-pack` (a file), `POST …/aufpv-pilot-pack/fetch` | `packimport.go` |
| `POST /events/{id}/imports/paste-round`, then `GET/DELETE /imports/{id}` and `POST /imports/{id}/commit` **for that preview's id only** | `pasteround.go` (mountPasteRound); the client remembers which import ids the plugin made — every other `/imports/{id}…` (the pilot pack's staged import) goes to the app |
| `POST /events/{id}/imports/aufpv-csv` (a file) | **the app's** import: a page can't upload a file through the bridge's `api` (JSON only, H6), so the plugin passes it on — `POST` the bytes to the app's same path with its token (the app takes the raw body) and return the app's reply |
| `GET /brackets/{id}/aufpv` | `aufpv/http.go` (kept for completeness; the Mains line is the `bracket-status` action now) |

If the app ends up serving `paste-round` itself, delete its line from `PLUGIN_ROUTES` in `web/src/api/client.ts`.

Params:

```jsonc
{
  "method": "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  "path": "/platforms/aufpv/queue?limit=50",          // relative to /api/v1, with its query
  "body": { … },                                       // JSON body, when there is one
  "bodyBase64": "UEsDBA…", "contentType": "application/zip", "fileName": "pack.zip",  // a file instead of body
  "bodyText": "…", "contentType": "text/plain",        // a text body (not used today)
  "headers": { "If-Match": "\"v3\"", "Idempotency-Key": "…" }  // only these two; optional
}
```

`bodyBase64` replaces the app's multipart upload (`file` field): treat it as the uploaded file named `fileName`.
`If-Match` is sent where the app's screen sent `ifMatch: true` (the Sync card's switches: `PATCH /platforms/aufpv`);
the page remembers the `etag` of the last reply for that path. `Idempotency-Key` where the screen asked for one.

Result — always a normal action result, also for a 4xx/5xx route answer:

```jsonc
{ "status": 200, "headers": { "content-type": "application/json", "etag": "\"v3\"", "location": "/api/v1/imports/…" }, "body": <the route's JSON> }
```

A 4xx/5xx carries the RFC 9457 problem as `body` (the page shows its `detail`, else `title`). `204` → no body. If the
action itself fails (an RPC error), the page shows "Server error" with the message.

### `club-event-created` — `events.new.pilotSources` onCreate

Params (from the app's `pilotSourceCreated`): `{ "eventId": "e9", "picked": { "id": "31", "name": "Spring Cup", "club": "riverside", "clubName": "Riverside FPV", "registered": 12 } }`

Does what the app's `linkClubEvent` did: `PUT /events/{eventId}/platform-links/club-event {clubEventId: picked.id,
clubEventName: picked.name, club: picked.club}`.

Result: `{ "next": "/pilots?import=1&fetch=1" }` (check-in opens the pilot pack and downloads it), or when linking
failed `{ "warning": "It isn’t linked to {event} yet: link it on the AUFPV page." }` (event = picked.name).

The page closes the dialog with the pick: `{id, name, club, clubName, registered, names, people: [{name, pilotId,
appPilotId}]}` (H8: the app's `asPilotSourcePick` drops `people` today).

### `bracket-status` — `brackets.bracket.status`

Params: `{ "context": { "bracketId": "b1", "seeds": [{ "pilotId": "a", "pilot": { "name": "Kestrel" }, … }], "titles": { "W1-1": "Winners Round 1 · Race 1" } } }`

Result `{text, tone}` from `BracketStatus(bracketId)` (what `GET /brackets/{id}/aufpv` answered), as the app's
`AufpvBracketSyncLine` drew it:

- not linked, or `state: "off"` → `{}` (nothing shows);
- `text` = `summary`, then for each conflict ` · {race}: ` + "the result entered here ({lost}) at {time} lost to a
  later one ({kept}). Place the race again if that's wrong." (`where: "AUFPV"`: "the result entered on AUFPV ({lost})
  at {time} lost to a later one ({kept}). Place the race again if that's wrong."), then for stale races ` · {races}: `
  + "AUFPV has a result that no longer fits, because an earlier race changed. Place {count, plural, one {it} other
  {them}} again." — `{race}`/`{races}` = `titles[key] ?? key`, `{lost}`/`{kept}` = the pilots' names from `seeds` in
  order ("Unknown pilot" when not there), `{time}` = the local time `h:mm`;
- `tone`: `"danger"` for `state: "error"`; `"warning"` for `unsupported`, or any conflict or stale race; else none.
- The app's line linked "Open on AUFPV" (`url`); a status line can only link an app path (H13), so it is left out.

### `pilot-badge` — `pilot.badges`

Params: `{ "context": { "pilot": { "links": { "aufpv": "…" }, "externalId": "…" } } }` → `{ "text": "Linked to AUFPV",
"tone": "info" }` when `pilot.links.aufpv` or `pilot.externalId` is set, else `{}`.

### `elrs-sync` — `elrs.setup.actions`

Params: `{ "context": { "linked": true } }`. Runs AUFPV's ELRS sync now (what `POST /elrs/cloud/sync` did in the
app: bind phrases and layouts from the club's AUFPV site). Result `{ "message": "Synced with AUFPV" }` (the app toasts
it). On failure return an RPC error whose message is the reason (the app toasts "Sync pilots from AUFPV" with it; the
built-in said "Couldn’t sync with AUFPV").

### `sync-status` — `events.sync.status` (H10)

No params. The app's `AufpvSyncStatus` reported a `SiteSync` into the app's "Syncs with" model; the same JSON:

```jsonc
{ "key": "au.org.aufpv.platform/aufpv", "site": "AUFPV", "lastSyncAt": "…",
  "addresses": { "Riverside FPV": "riverside.aufpv.org.au" },          // every connected club: name → host
  "state": "ok" | "sending" | "waiting" | "attention",
  "waiting": 3,                                                        // sending/waiting: queueLength
  "problem": "Signed out of AUFPV",                                    // attention only
  "fix": { "label": "Sign in", "to": "/settings/account" } }           // or { "label": "Try again", "action": "publish-now" }
```

In this order: not linked → `null`. Signed in to AUFPV but the sign-in needs redoing (`signInAgain`) → attention
"Signed out of AUFPV", fix "Sign in" → `/settings/account`. Signed in and the live club is `refused` or can't publish →
attention "You can’t publish for {club} any more", fix "Ask a club admin" → `/help/getting-started/sign-in-to-your-club`.
`failed > 0` or state `error` → attention "Couldn’t send", fix "Try again" → action `publish-now`. Queue > 0 and
offline → waiting, fix "Send now" → action `publish-now`. Queue > 0 or syncing → sending. Else ok. (`publish-now`
should answer `{message: "Sent"}`; the built-in toasted "Sent" / "Couldn’t send".)

### `create-at`, `create-at-note` — `events.new.createAt` (H10)

New event for an AUFPV club (All events → Your clubs → "New event for {club}", which links to
`/events/new?for=au.org.aufpv.platform/aufpv&club={clubId}&name={club}&site={address}`).

- `create-at-note` `{ "club": { "club": "riverside", "clubName": "Riverside FPV", "site": "…" } }` → `{ "text": … }`:
  signed in with AUFPV → "It’s also made on AUFPV for {club}, and its results go there as you race."; else "Sign in
  with AUFPV to make it there too (a club key can only send to an event that’s already on AUFPV). Until then it’s made
  on this laptop only."
- `create-at` `{ "eventId": "e9", "club": {…}, "options": { "openRegistration": true } }`: send-to-site with
  `{club: club.club, siteEventId: 0, openRegistration?}` → `{ "note": registrationNote }` or `{}`; on failure
  `{ "warning": "It wasn’t made on AUFPV for {club}: {why}" }` (why = the error, else "try Send to a site later").
- `registration: true`: New event offers "Pilots can register on …".

### `club-site` — Your clubs (H11)

No params → `{ "connected": true, "claims": ["e9", …] }`: connected = linked; claims = this laptop's event ids AUFPV
lists as its own (every `all-club-events` event with `linkedEventId` and no `appEventId`), so the club website's card
leaves those out and "Sign in to your club" shows only when no site is connected. (The app's panel reported this into
the page's state; a sandboxed panel can't. A `ui.setState {clubSite: {connected, claims}}` would do as well.)

### Notices — `ui.notify` instead of the app's `ClubSyncNotices`

When the plugin publishes `sync.club-registrations` `{eventId, added, toCheck, rounds}`, notify (names = up to 3
joined by ", ", else the first two + " and {n} more"):

- added: title "{name} registered" (one) / "{n} new pilots registered", message "{names} is/are now in the event, from
  the club website.", level success;
- rounds: title "{round} is ready" / "{n} rounds are ready", message "Set up on the club website: {names}.", success;
- toCheck: title "A new registration needs a look", message "{names} might already be here under another name.
  Choose in Pilots → Import.", level warning, link `/pilots?import=1`.

(The built-in also refreshed every screen; the app's screens follow their own `registration.*` topics.)

### Topics

The pages subscribe to `plugin.au.org.aufpv.platform.sync.status`, `….sync.meeting-setup`, `….sync.lap-correction`
(the app always forwards the plugin's own topics) and, through the `stream` scope, `bracket.*`, `settings.changed`,
`account.status`, `clubsite.status`, `clubhistory.changed`.

### What the pages call on the app's REST API (the plugin's `apiScopes` must cover it)

`GET /events` (`read`), `GET /events/{id}` (`read`), `POST /events` and `POST /events/{id}/activate` (Set up this
event: `events:write`), `GET/DELETE /imports/{id}`, `POST /imports/{id}/commit` (pilot pack: `sync` /
`pilots:write`), `GET /account`, `POST/DELETE /account/sites/aufpv/sign-in`, `GET /account/sites/aufpv/choices`,
`POST /account/sites/aufpv/refresh`, `DELETE /account/sites/aufpv` (Sign in with AUFPV, the app's own sign-in card
embedded in Your AUFPV clubs and on Your clubs: whatever scope `/account` needs — without it the sign-in block just
doesn't show), `GET /clubsite`, `GET /clubsite/events` (an event on both sites shows once), `GET
/club-history/sites…`, `POST /club-history/sites/aufpv/clubs/{club}/events/{id}/save` (Past events).

## 4. Where each screen went

| the app's AUFPV screen | now |
|---|---|
| WebsiteSections (PublishOnline's AUFPV part with Sync and Meeting cards, ClubConnections, MeetingSync, RemoteControl, Corrections, PasteRound) | page `website` (panel in `settings.website.sections`), page `settings` (full), page `meeting-sync` (full) |
| AufpvSiteEvents (+ ClubEvents, PastEvents, the app's ImportPanel after Set up) | page `club-events` (panel in `events.list.sites`) |
| ClubEventPilots | page `club-event-pilots` (source dialog) + action `club-event-created` |
| ImportPanel in `checkin.importSources` | page `import-pack` (dialog; `?fetch=1` in the app's address or `autoFetch` in the context downloads it straight away) |
| SendToAufpv | page `send-to` (panel in `events.event.sendTo`) |
| AufpvBracketSyncLine | status action `bracket-status` |
| LinkedBadge | status action `pilot-badge` |
| ElrsSyncButton | button action `elrs-sync` |
| SyncFromAufpvCallout | `button` slots (the callout's two lines of text don't exist for a declared button) |
| empty-state sentences | `text` slots |
| AufpvSyncStatus | action `sync-status` (H10) |
| AufpvCreateNote / aufpvCreateAt | actions `create-at-note` / `create-at` (H10) |
| ClubSyncNotices | `ui.notify` |
| routes.tsx commands with `requiresPlugin` | `contributes.commands` |

## 5. Host gaps (the app side; each noted where it bites)

- **H1 Popups stay sandboxed.** The frame is `sandbox="allow-scripts allow-forms allow-popups allow-modals"` (and the
  asset CSP the same) without `allow-popups-to-escape-sandbox`, so every tab a page opens inherits the sandbox: the AUFPV
  sign-in tab ("Connect AUFPV", "Sign in with AUFPV", "Connect another club"), the club's AUFPV page, "Open" on the
  server-mode row (`/site`). A sandboxed tab has no cookies or storage — AUFPV's sign-in won't work there. Add
  `allow-popups-to-escape-sandbox` to PluginPanelFrame's iframe and to `internal/plugin/assets.go`'s CSP.
- **H2 Full plugin pages get no API.** `PluginPage.tsx` builds the panel without `apiToken`/`apiScopes` (and no
  context), so `settings` and `meeting-sync` can't call the app's REST or hear its topics. Pass them as
  `DeclaredFrames` does.
- **H3 A declared panel can't stand in for the slot's own content.** `settings.website.sections` would show the app's
  plain "Publish online" card next to AUFPV's (which has the same server-mode row). Add `replacesDefault` to
  `SlotContribution` (Go + web `PluginSlot`).
- **H4 Every page becomes a nav entry.** `navFrom` adds each `contributes.pages` entry to the menu; the slot-only pages
  need a way out (`"section": "none"` or `"nav": false`; validation allows only main|tools|event|settings).
- **H5 Manifest words aren't translated.** Declared labels and `text` sentences show as written (English) while the
  pages and actions speak 40 languages. A `labels: {"de": …}` per contribution, or `ui.setState`-style labels from the
  plugin, would fix it.
- **H6 The bridge's `api` is JSON only, without headers.** No `Idempotency-Key`/`If-Match` (the ported calls on the
  app's routes lose them: `POST /events`, `POST /imports/{id}/commit`), no file uploads (hence the CSV through `http`).
- **H7 Action limits.** `POST /plugins/{id}/actions/{name}` reads at most 1 MiB (`httpx.MaxBodyBytes`) and times out
  after 30 s: a pilot pack zip over ~750 KB (base64) can't be uploaded through `http` ("Get it from the club website"
  still works), and a big meeting's `meeting-setups/{id}/apply` may outrun 30 s. A larger limit and timeout for
  hidden actions (or an upload route) is needed.
- **H8** `asPilotSourcePick` drops `people` (AUFPV matches registered pilots by AUFPV id, never by name).
- **H9** `events.event.sendTo`'s `done` callback can't cross into a frame and `DeclaredPanel` has no `onClose`: the
  page says `close {result: {sent: true}}`; wire it to close the Send dialog.
- **H10** No declared kinds for `events.sync.status` (SiteSync with a `fix` that runs an action) and
  `events.new.createAt` (a note action + an onCreate action + `registration`). Shapes proposed in §1/§3.
- **H11** Your clubs' site reports (connected, claimed events) and each "On this laptop" row's sync line (`HereSync`)
  live in the app's page state; the `club-events` panel can't report or read them. The `club-site` action covers the
  report; the sync lines would need the host to pass `{eventId: {state, words}}` in the context (left out of the panel
  for now).
- **H12** The operator's current event (kept per device in the app's localStorage) isn't in init: pages use the slot's
  `eventId`, else the active event, else the newest. Add the current `eventId` to every page's init context. After a
  meeting sync the page can't make the new event the app's current one either.
- **H13** A status line links only app paths (`isAppPath`): the bracket line's "Open on AUFPV" is gone. Allow https
  links that open in a new tab.
- **H14** Panel chrome: `.plugin-panel` draws a border, surface and shadow, so AUFPV's cards sit in a box (card in a
  card). A bare panel for slots whose page draws its own cards would keep the look. A panel is at least 160 px even
  when its page draws nothing (hence `when: linked` on `send-to`).
- **H15** `checkin.importSources`: the built-in's empty-roster button and hint and the `?import=1&fetch=1` opening
  only exist for native import sources; the ⌘K "Import AUFPV pilot pack" (`/pilots?import=1`) needs the check-in page to
  open a declared import dialog on `?import=1`.
- **H16** Pictures from the app's API in a page (`photoPreviewUrl` in the pilot pack preview) load from an opaque
  origin, so without the session cookie: outside field mode they may not show (avatars fall back to initials). Only
  the latin subsets of Inter, JetBrains Mono and Archivo are inlined; a club theme with another display face (Bebas
  Neue, Space Grotesk, Barlow) falls back to the system font in the pages. `Access-Control-Allow-Origin: *` on plugin
  assets would let pages load fonts (and module scripts) from the app instead.
- **H17** `internal/plugin/manifest12.go` `SourceKinds` lacks `pilot-link` (the web registry has it): AUFPV's source
  entry fails validation until it's added.
