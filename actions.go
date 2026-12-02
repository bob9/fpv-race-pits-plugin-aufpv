package main

// The actions AUFPV's slots and pages ask for (plugin.json, web/SLOTS.md §3), the UI state their "when" conditions
// read, and the notices for pilots who register on the club website. Words are in the caller's language.

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/settings"
	fpvracepits "github.com/bob9/fpv-race-pits-plugins/sdk/go"
)

func (a *app) handleActions() {
	p := a.p
	p.Handle("action.club-event-created", a.clubEventCreated)
	p.Handle("action.bracket-status", a.bracketStatus)
	p.Handle("action.pilot-badge", a.pilotBadge)
	p.Handle("action.elrs-sync", a.elrsSync)
	p.Handle("action.sync-status", a.syncStatus)
	p.Handle("action.create-at", a.createAt)
	p.Handle("action.create-at-note", a.createAtNote)
	p.Handle("action.club-site", a.clubSite)
}

func langOf(params json.RawMessage) string {
	if c := fpvracepits.CallerOf(params); c != nil {
		return c.Lang
	}
	return ""
}

// route runs one of AUFPV's own routes in process, as the race director on this laptop, and decodes its JSON into out
// (when it answered 2xx). It returns the status.
func (a *app) route(ctx context.Context, lang, method, path string, body, out any) (int, error) {
	a.mu.Lock()
	router := a.d.API
	a.mu.Unlock()
	if router == nil {
		return 0, fmt.Errorf("not started")
	}
	var raw []byte
	if body != nil {
		var err error
		if raw, err = json.Marshal(body); err != nil {
			return 0, err
		}
	}
	req := httptest.NewRequest(method, httpx.APIPrefix+path, bytes.NewReader(raw)).WithContext(httpx.WithCaller(ctx, "director", ""))
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if lang != "" {
		req.Header.Set("Accept-Language", lang)
	}
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	if rec.Code >= 300 {
		var pr struct {
			Detail string `json:"detail"`
			Title  string `json:"title"`
		}
		_ = json.Unmarshal(rec.Body.Bytes(), &pr)
		msg := pr.Detail
		if msg == "" {
			msg = pr.Title
		}
		return rec.Code, routeError{status: rec.Code, msg: msg}
	}
	if out != nil && rec.Body.Len() > 0 {
		return rec.Code, json.Unmarshal(rec.Body.Bytes(), out)
	}
	return rec.Code, nil
}

type routeError struct {
	status int
	msg    string
}

func (e routeError) Error() string {
	if e.msg != "" {
		return e.msg
	}
	return http.StatusText(e.status)
}

// ---- New event: from a club event, made on AUFPV too -------------------------------------------------------------

type clubPick struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Club     string `json:"club"`
	ClubName string `json:"clubName"`
}

// clubEventCreated links the new event to the club event its pilots came from; check-in then fetches the pilot pack.
func (a *app) clubEventCreated(ctx context.Context, params json.RawMessage) (any, error) {
	var q struct {
		EventID core.ID  `json:"eventId"`
		Picked  clubPick `json:"picked"`
	}
	if err := json.Unmarshal(params, &q); err != nil || q.Picked.ID == "" {
		return nil, badParams(fmt.Errorf(`give {"eventId", "picked": {"id", "name", "club"}}`))
	}
	lang := langOf(params)
	_, err := a.route(ctx, lang, "PUT", "/events/"+q.EventID.String()+"/platform-links/club-event",
		map[string]any{"clubEventId": q.Picked.ID, "clubEventName": q.Picked.Name, "club": q.Picked.Club}, nil)
	if err != nil {
		return map[string]any{"warning": i18n.T(lang, "It isn’t linked to {event} yet: link it on the AUFPV page.", "event", q.Picked.Name)}, nil
	}
	return map[string]any{"next": "/pilots?import=1&fetch=1"}, nil
}

type clubRef struct {
	Club     string `json:"club"`
	ClubName string `json:"clubName"`
	Site     string `json:"site"`
}

// createAtNote says what "New event for {club}" does with AUFPV.
func (a *app) createAtNote(ctx context.Context, params json.RawMessage) (any, error) {
	var q struct {
		Club clubRef `json:"club"`
	}
	_ = json.Unmarshal(params, &q)
	lang := langOf(params)
	if a.service().SignedIn(ctx) {
		return map[string]any{"text": i18n.T(lang, "It’s also made on AUFPV for {club}, and its results go there as you race.", "club", q.Club.ClubName)}, nil
	}
	return map[string]any{"text": i18n.T(lang, "Sign in with AUFPV to make it there too (a club key can only send to an event that’s already on AUFPV). Until then it’s made on this laptop only.")}, nil
}

// createAt makes the new event on AUFPV for the club too (send to a site, a new event there).
func (a *app) createAt(ctx context.Context, params json.RawMessage) (any, error) {
	var q struct {
		EventID core.ID `json:"eventId"`
		Club    clubRef `json:"club"`
		Options struct {
			OpenRegistration *bool `json:"openRegistration"`
		} `json:"options"`
	}
	if err := json.Unmarshal(params, &q); err != nil || q.Club.Club == "" {
		return nil, badParams(fmt.Errorf(`give {"eventId", "club": {"club", "clubName"}}`))
	}
	lang := langOf(params)
	body := map[string]any{"club": q.Club.Club, "siteEventId": 0}
	if q.Options.OpenRegistration != nil {
		body["openRegistration"] = *q.Options.OpenRegistration
	}
	var res aufpv.SendResult
	if _, err := a.route(ctx, lang, "POST", "/events/"+q.EventID.String()+"/send-to-site/aufpv", body, &res); err != nil {
		why := err.Error()
		if why == "" {
			why = i18n.T(lang, "try Send to a site later")
		}
		return map[string]any{"warning": i18n.T(lang, "It wasn’t made on AUFPV for {club}: {why}", "club", q.Club.ClubName, "why", why)}, nil
	}
	if res.RegistrationNote != "" {
		return map[string]any{"note": res.RegistrationNote}, nil
	}
	return map[string]any{}, nil
}

// clubSite is AUFPV on Your clubs: connected, and the laptop's events AUFPV lists as its own.
func (a *app) clubSite(ctx context.Context, params json.RawMessage) (any, error) {
	pf, err := a.service().Platform(ctx)
	if err != nil {
		return nil, err
	}
	claims := []string{}
	if pf.Linked {
		var all struct {
			Events []struct {
				LinkedEventID *string `json:"linkedEventId"`
				AppEventID    *string `json:"appEventId"`
			} `json:"events"`
		}
		if _, err := a.route(ctx, langOf(params), "GET", "/platforms/aufpv/all-club-events", nil, &all); err == nil {
			for _, e := range all.Events {
				if e.LinkedEventID != nil && *e.LinkedEventID != "" && (e.AppEventID == nil || *e.AppEventID == "") {
					claims = append(claims, *e.LinkedEventID)
				}
			}
		}
	}
	return map[string]any{"connected": pf.Linked, "claims": claims}, nil
}

// ---- small status lines -------------------------------------------------------------------------------------------

func (a *app) pilotBadge(ctx context.Context, params json.RawMessage) (any, error) {
	var q struct {
		Context struct {
			Pilot struct {
				Links      map[string]string `json:"links"`
				ExternalID any               `json:"externalId"`
			} `json:"pilot"`
		} `json:"context"`
	}
	_ = json.Unmarshal(params, &q)
	p := q.Context.Pilot
	ext := fmt.Sprint(p.ExternalID)
	if p.Links[aufpv.PilotLinkKey] != "" || (p.ExternalID != nil && ext != "" && ext != "0") {
		return map[string]any{"text": i18n.T(langOf(params), "Linked to AUFPV"), "tone": "info"}, nil
	}
	return map[string]any{}, nil
}

// bracketStatus is the bracket screen's AUFPV line.
func (a *app) bracketStatus(ctx context.Context, params json.RawMessage) (any, error) {
	var q struct {
		Context struct {
			BracketID core.ID `json:"bracketId"`
			Seeds     []struct {
				PilotID string `json:"pilotId"`
				Pilot   struct {
					Name string `json:"name"`
				} `json:"pilot"`
			} `json:"seeds"`
			Titles map[string]string `json:"titles"`
		} `json:"context"`
	}
	if err := json.Unmarshal(params, &q); err != nil {
		return nil, badParams(err)
	}
	lang := langOf(params)
	pf, err := a.service().Platform(ctx)
	if err != nil || !pf.Linked {
		return map[string]any{}, nil
	}
	st := a.service().BracketStatus(ctx, q.Context.BracketID)
	if st.State == "off" || st.State == "" {
		return map[string]any{}, nil
	}
	names := map[string]string{}
	for _, sd := range q.Context.Seeds {
		names[sd.PilotID] = sd.Pilot.Name
	}
	who := func(ids []string) string {
		out := make([]string, 0, len(ids))
		for _, id := range ids {
			n := names[id]
			if n == "" {
				n = i18n.T(lang, "Unknown pilot")
			}
			out = append(out, n)
		}
		return strings.Join(out, ", ")
	}
	title := func(key string) string {
		if t := q.Context.Titles[key]; t != "" {
			return t
		}
		return key
	}
	text := st.Summary
	for _, c := range st.Conflicts {
		msg := "the result entered here ({lost}) at {time} lost to a later one ({kept}). Place the race again if that’s wrong."
		if c.Where == "AUFPV" {
			msg = "the result entered on AUFPV ({lost}) at {time} lost to a later one ({kept}). Place the race again if that’s wrong."
		}
		text += " · " + title(c.Race) + ": " + i18n.T(lang, msg, "lost", who(c.Lost), "kept", who(c.Kept), "time", c.At.Local().Format("15:04"))
	}
	if len(st.Stale) > 0 {
		keys := make([]string, len(st.Stale))
		for i, k := range st.Stale {
			keys[i] = title(k)
		}
		text += " · " + strings.Join(keys, ", ") + ": " + i18n.T(lang,
			"AUFPV has a result that no longer fits, because an earlier race changed. Place {count, plural, one {it} other {them}} again.",
			"count", len(st.Stale))
	}
	out := map[string]any{"text": text}
	if strings.HasPrefix(st.URL, "https://") {
		out["href"], out["linkLabel"] = st.URL, i18n.T(lang, "Open on AUFPV")
	}
	switch {
	case st.State == "error":
		out["tone"] = "danger"
	case st.State == "unsupported" || len(st.Conflicts) > 0 || len(st.Stale) > 0:
		out["tone"] = "warning"
	}
	return out, nil
}

// elrsSync pulls pilots' ELRS details from AUFPV now.
func (a *app) elrsSync(ctx context.Context, params json.RawMessage) (any, error) {
	lang := langOf(params)
	svc := a.service()
	if svc.ELRSClient(ctx) == nil {
		return nil, fmt.Errorf("%s", i18n.T(lang, "Link this computer to your club’s AUFPV site first."))
	}
	if err := svc.SyncGoggleConfig(ctx); err != nil {
		return nil, fmt.Errorf("%s: %v", i18n.T(lang, "Couldn’t sync with AUFPV"), err)
	}
	a.refreshUIState(ctx)
	return map[string]any{"message": i18n.T(lang, "Synced with AUFPV")}, nil
}

// syncStatus is AUFPV in the event's "Syncs with" line.
func (a *app) syncStatus(ctx context.Context, params json.RawMessage) (any, error) {
	lang := langOf(params)
	svc := a.service()
	pf, err := svc.Platform(ctx)
	if err != nil || !pf.Linked {
		return nil, nil
	}
	out := map[string]any{"key": "au.org.aufpv.platform/aufpv", "site": "AUFPV", "state": "ok"}
	if pf.Status.LastSyncAt != nil {
		out["lastSyncAt"] = pf.Status.LastSyncAt
	}
	addresses := map[string]string{}
	live := ""
	if acc := pf.Account; acc != nil && acc.SiteURL != nil {
		if u, err := url.Parse(*acc.SiteURL); err == nil {
			addresses[acc.ClubName] = u.Host
			live = u.Host
		}
	}
	g, _ := svc.SignInGrant(ctx)
	if g != nil {
		for _, c := range g.Clubs {
			if u, err := url.Parse(c.BaseURL); err == nil && u.Host != "" {
				addresses[c.Name] = u.Host
			}
		}
	}
	out["addresses"] = addresses
	attention := func(problem, label string, fix map[string]any) (any, error) {
		out["state"], out["problem"] = "attention", problem
		fix["label"] = label
		out["fix"] = fix
		return out, nil
	}
	if g != nil && g.SignInAgain != "" {
		return attention(i18n.T(lang, "Signed out of AUFPV"), i18n.T(lang, "Sign in"), map[string]any{"to": "/settings/account"})
	}
	if g != nil && live != "" {
		for _, c := range g.Clubs {
			if u, err := url.Parse(c.BaseURL); err == nil && u.Host == live && (!c.CanPublish || g.Revoked[c.Resource] != "") {
				return attention(i18n.T(lang, "You can’t publish for {club} any more", "club", c.Name), i18n.T(lang, "Ask a club admin"),
					map[string]any{"to": "/help/getting-started/sign-in-to-your-club"})
			}
		}
	}
	q := pf.Status
	switch {
	case q.Failed > 0 || q.State == "error":
		return attention(i18n.T(lang, "Couldn’t send"), i18n.T(lang, "Try again"), map[string]any{"action": "publish-now"})
	case q.QueueLength > 0 && q.State == "offline":
		out["state"], out["waiting"] = "waiting", q.QueueLength
		out["fix"] = map[string]any{"label": i18n.T(lang, "Send now"), "action": "publish-now"}
	case q.QueueLength > 0 || q.State == "syncing":
		out["state"], out["waiting"] = "sending", q.QueueLength
	}
	return out, nil
}

// ---- UI state and notices -----------------------------------------------------------------------------------------

// uiState is what the slots' "when" conditions read: linked, meetingSetups, elrsLinked.
type uiState struct {
	mu   sync.Mutex
	last map[string]any
}

// refreshUIState sends the UI state when it changed.
func (a *app) refreshUIState(ctx context.Context) {
	svc := a.service()
	if svc == nil {
		return
	}
	pf, err := svc.Platform(ctx)
	if err != nil {
		return
	}
	st := map[string]any{"linked": pf.Linked, "meetingSetups": false, "elrsLinked": false}
	if pf.Linked {
		var list struct {
			Unsupported bool `json:"unsupported"`
		}
		if _, err := a.route(ctx, "", "GET", "/platforms/aufpv/meeting-setups", nil, &list); err == nil {
			st["meetingSetups"] = !list.Unsupported
		}
		st["elrsLinked"] = svc.GogglesView(ctx).Linked
	}
	a.ui.mu.Lock()
	same := a.ui.last != nil && fmt.Sprint(a.ui.last) == fmt.Sprint(st)
	if !same {
		a.ui.last = st
	}
	a.ui.mu.Unlock()
	if !same {
		if err := a.p.SetUIState(ctx, st); err != nil {
			a.ui.mu.Lock()
			a.ui.last = nil // try again next time
			a.ui.mu.Unlock()
		}
	}
}

// uiStateLoop keeps the UI state current: at start, on AUFPV's own status changes (announceOwn) and every minute.
func (a *app) uiStateLoop(ctx context.Context) {
	t := time.NewTicker(time.Minute)
	defer t.Stop()
	for {
		a.refreshUIState(ctx)
		select {
		case <-ctx.Done():
			return
		case <-t.C:
		case <-a.uiKick:
		}
	}
}

func (a *app) kickUIState() {
	select {
	case a.uiKick <- struct{}{}:
	default:
	}
}

// notifyRegistrations tells the race director about pilots who registered on the club website.
func (a *app) notifyRegistrations(ctx context.Context, ev aufpv.ClubSyncEvent) {
	a.mu.Lock()
	st := a.d.Settings
	a.mu.Unlock()
	lang := settings.ClubLanguage(ctx, st)
	names := func(list []string) string {
		switch {
		case len(list) <= 3:
			return strings.Join(list, ", ")
		default:
			return i18n.T(lang, "{names} and {n} more", "names", strings.Join(list[:2], ", "), "n", len(list)-2)
		}
	}
	send := func(level, title, msg, link string) {
		_ = a.p.Call(ctx, "ui.notify", map[string]any{"level": level, "title": title, "message": msg, "link": link}, nil)
	}
	if n := len(ev.Added); n > 0 {
		title := i18n.T(lang, "{n} new pilots registered", "n", n)
		msg := i18n.T(lang, "{names} are now in the event, from the club website.", "names", names(ev.Added))
		if n == 1 {
			title = i18n.T(lang, "{name} registered", "name", ev.Added[0])
			msg = i18n.T(lang, "{names} is now in the event, from the club website.", "names", ev.Added[0])
		}
		send("success", title, msg, "")
	}
	if n := len(ev.Rounds); n > 0 {
		title := i18n.T(lang, "{n} rounds are ready", "n", n)
		if n == 1 {
			title = i18n.T(lang, "{round} is ready", "round", ev.Rounds[0])
		}
		send("success", title, i18n.T(lang, "Set up on the club website: {names}.", "names", names(ev.Rounds)), "")
	}
	if len(ev.ToCheck) > 0 {
		send("warning", i18n.T(lang, "A new registration needs a look"),
			i18n.T(lang, "{names} might already be here under another name. Choose in Pilots → Import.", "names", names(ev.ToCheck)), "/pilots?import=1")
	}
}
