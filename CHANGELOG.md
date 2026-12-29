# Changelog

## 1.3.0

- **Your club's look, automatically:** each connected club's colours, fonts and logo from its AUFPV website go to
  the app with the club's events. Open one of the club's events and race control, the big screen, pilots' phones and
  the live stream (overlays and stream screens) all wear the club's look. With two clubs on one laptop, each club's
  events wear that club's look. SVG logos work.
  - Read from the club's public website (AUFPV's theme answer where the site has it, else the home page and its web
    app manifest), again every half hour and when an event opens. Never during a heat.
  - It's automatic: the club's events wear its look whatever skin the laptop wears, and the app's Skins page has one
    switch to turn club looks off. A change made on the laptop while a club's look is on stays with that club.
  - Offline, the last look stays. A club taken off the laptop has its look removed.
- No new permissions. Needs fpv-race-pits 2.0.0-beta.337 or later (the version that adds club looks); with an older app
  nothing changes.
- **Fixed:** with fpv-race-pits 2.0.0-beta.336, a meeting with a time trial on the clock stopped syncing its setup to
  AUFPV ("laps must be 0–200"). A round with no lap target goes to AUFPV as 0 laps again.

## 1.2.1

- **MultiGP pilot IDs for every member:** after updating, each club's next members refresh pulls every member once,
  not only the ones whose AUFPV profile changed since the last refresh, so members who already had a MultiGP pilot ID
  on AUFPV get it in the app too. 1.2.0 only brought the IDs of members who changed their profile afterwards.

## 1.2.0

- **MultiGP pilot IDs from AUFPV:** club members and the pilots in AUFPV's pilot pack bring the MultiGP pilot ID from
  their AUFPV profile to their pilot in the app, so the app can register them in the club's MultiGP race and send
  their results. A MultiGP pilot ID already set on the laptop is kept; one AUFPV set follows AUFPV.
- Needs an AUFPV site that sends MultiGP pilot IDs (members feed `multigp_pilot_id`, pilot pack `MultiGP Pilot ID`
  column). With an older site nothing changes.
- The pilot pack's IDs need fpv-race-pits 2.0.0-beta.309 or later; an older app imports the pilots without them.
  Still needs fpv-race-pits 2.0.0-beta.223 or later.

## 1.1.1

- **▶ Watch links for meetings streamed before 1.1.0:** when the plugin starts (an update or a restart), every
  meeting linked to AUFPV sends its links once, so heats raced and streamed before the links went to AUFPV get them
  too. A set AUFPV already has isn't sent again.
- Needs fpv-race-pits 2.0.0-beta.223 or later.

## 1.1.0

- **▶ Watch links on AUFPV:** every heat's YouTube link, placed in the video by the app, goes to the club's AUFPV
  page, along with the meeting's stream. The links work while the heat is on air and afterwards.
  - The links go again whenever they change: a heat starts or ends, the operator nudges or anchors a heat, a heat
    video finishes uploading, or the broadcast goes live or ends.
  - AUFPV keeps any link a person set on the website.
  - The links go from the laptop even when the club website posts the meeting's results.
  - Settings shows how the links stand, in one line under Sync.
- Needs an AUFPV site with video links (`POST /dronedash/v2/watch-links`). On an older site the links wait without
  holding anything else up, and go once the site has them.
- Needs fpv-race-pits 2.0.0-beta.223 or later.

## 1.0.0

- AUFPV as its own plugin: everything the AUFPV integration built into fpv-race-pits did, installed from the plugin
  registry (**Settings → Plugins → Browse plugins**). Without it, fpv-race-pits has nothing AUFPV in it.
- Sign in with AUFPV, your AUFPV clubs and their events, meeting sync, publishing laps and results, lap corrections
  and race control from the AUFPV website, goggles, pilot pack import, pasted rounds and AUFPV's OBS overlays.
- Brackets stay the same on both sides: results and fixes made on AUFPV reach the laptop, and the laptop's reach
  AUFPV. Fixes made on AUFPV days later still come through.
- Needs fpv-race-pits 2.0.0-beta.223 or later.
