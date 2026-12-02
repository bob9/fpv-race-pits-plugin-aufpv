package main

// What fpv-race-pits asks the plugin: its actions (the "http" action carries the plugin pages' calls to AUFPV's
// routes), the event sync (sync.*), the stream scenes' variables and its place in the platforms list.

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/clubhistory"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pronounce"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/siteauth"
	fpvracepits "github.com/bob9/fpv-race-pits-plugins/sdk/go"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/rpc"
	"github.com/google/uuid"
)

func (a *app) service() *aufpv.Service {
	a.mu.Lock()
	defer a.mu.Unlock()
	return a.svc
}

func (a *app) handle() {
	p := a.p
	// Sign in with AUFPV on the app's sign-in screen (contributes.signInSites): where AUFPV is and what to say, and
	// what to do when the person signs in or out.
	p.OnSignInDescribe(func(ctx context.Context, site, lang string) (fpvracepits.SignInDescription, error) {
		var out fpvracepits.SignInDescription
		if site != aufpv.SignInSiteID {
			return out, fmt.Errorf("no sign-in site %q", site)
		}
		err := convert(a.service().SignInDescribe(ctx, lang), &out)
		return out, err
	})
	p.OnSignInChanged(func(ctx context.Context, ch fpvracepits.SignInChanged) {
		if ch.Site != aufpv.SignInSiteID {
			return
		}
		var g *siteauth.Grant
		if ch.Grant != nil {
			g = &siteauth.Grant{}
			if convert(ch.Grant, g) != nil {
				g = nil
			}
		}
		go a.service().SignInChanged(context.WithoutCancel(ctx), ch.Kind, g)
	})
	p.Handle("action.http", a.httpAction)
	p.Handle("action.status", func(ctx context.Context, params json.RawMessage) (any, error) {
		return a.service().Platform(withCaller(ctx, params))
	})
	p.Handle("action.check-changes", func(ctx context.Context, params json.RawMessage) (any, error) {
		ev, err := a.eventArg(ctx, params)
		if ev == core.NilID && rpc.ErrorCode(err) == rpc.CodeInvalidParams && !hasEventID(params) {
			// A read-only look with nothing to look at (no event open, none named): say so rather than fail.
			return map[string]any{"checked": false, "message": "No event is open, so there is nothing to check. Open one, or give eventId."}, nil
		}
		if err != nil {
			return nil, err
		}
		st, err := a.service().CheckMeeting(withCaller(ctx, params), ev, 0)
		if err != nil {
			return nil, syncErr(err)
		}
		return toState(st), nil
	})
	p.Handle("action.publish-now", func(ctx context.Context, params json.RawMessage) (any, error) {
		ev, err := a.eventArg(ctx, params)
		if err != nil {
			return nil, err
		}
		it, err := a.service().Enqueue(ctx, aufpv.KindSnapshot, ev, core.NilID, nil)
		if err != nil {
			return nil, syncErr(err)
		}
		return map[string]any{"queued": true, "item": it.ID}, nil
	})
	p.Handle(protocol.MethodPlatformStatus, func(ctx context.Context, params json.RawMessage) (any, error) {
		return a.platform(withCaller(ctx, params))
	})
	p.Handle(protocol.MethodScenesVariables, func(ctx context.Context, params json.RawMessage) (any, error) {
		var sc struct {
			EventID string `json:"eventId"`
		}
		_ = json.Unmarshal(params, &sc)
		return a.sceneVariables(ctx, sc.EventID)
	})
	p.Handle(protocol.MethodSyncListEvents, func(ctx context.Context, params json.RawMessage) (any, error) {
		var q protocol.SyncListParams
		_ = json.Unmarshal(params, &q)
		return a.listEvents(withCaller(ctx, params), q)
	})
	p.Handle(protocol.MethodSyncPreview, func(ctx context.Context, params json.RawMessage) (any, error) {
		var t protocol.SyncTarget
		if err := json.Unmarshal(params, &t); err != nil {
			return nil, badParams(err)
		}
		return a.preview(withCaller(ctx, params), t)
	})
	p.Handle(protocol.MethodSyncApply, func(ctx context.Context, params json.RawMessage) (any, error) {
		var t protocol.SyncTarget
		if err := json.Unmarshal(params, &t); err != nil {
			return nil, badParams(err)
		}
		remote, ev, err := target(t)
		if err != nil {
			return nil, err
		}
		st, err := a.service().ApplyMeeting(withCaller(ctx, params), remote, ev)
		if err != nil {
			return nil, syncErr(err)
		}
		return toState(st), nil
	})
	for _, m := range []string{protocol.MethodSyncStatus, protocol.MethodSyncApplyChanges, protocol.MethodSyncPush, protocol.MethodSyncUnlink} {
		method := m
		p.Handle(method, func(ctx context.Context, params json.RawMessage) (any, error) {
			return a.syncEvent(withCaller(ctx, params), method, params)
		})
	}
	// Past race days from AUFPV's clubs (the app's club history asks; protocol 1.2 history sources).
	p.OnHistory(historyProvider{a})
	// A pilot's pronunciation changed in the app: it goes to AUFPV (protocol 1.2 pronunciation sites). A pilot who
	// isn't an AUFPV member of a signed-in club is "not there" (nothing waits); AUFPV out of reach keeps it waiting.
	p.OnPronouncePush(func(ctx context.Context, site, pilotID string, c fpvracepits.PronounceChange) (bool, *fpvracepits.PronounceChange, error) {
		id, err := uuid.Parse(pilotID)
		if err != nil || site != aufpv.SignInSiteID {
			return false, nil, fpvracepits.ErrPilotNotThere
		}
		var ch pronounce.Change
		if err := convert(c, &ch); err != nil {
			return false, nil, err
		}
		applied, now, err := a.service().PronunciationSink(ctx, id, ch)
		if errors.Is(err, pronounce.ErrNotThere) {
			return false, nil, fpvracepits.ErrPilotNotThere
		}
		if err != nil || now == nil {
			return applied, nil, err
		}
		var out fpvracepits.PronounceChange
		if err := convert(now, &out); err != nil {
			return applied, nil, err
		}
		return applied, &out, nil
	})
	// The browser came back to the app's /auth/callback with a laptop-key sign-in this plugin started (Loopback).
	p.OnAuthCallback(func(ctx context.Context, cb protocol.AuthCallbackParams) (protocol.AuthCallbackResult, error) {
		if cb.Caller != nil && cb.Caller.Lang != "" {
			ctx = aufpv.WithLanguage(ctx, cb.Caller.Lang)
		}
		acc, err := a.service().ClaimLink(ctx, cb.State, cb.Code)
		if err != nil {
			return protocol.AuthCallbackResult{OK: false, Message: err.Error()}, nil
		}
		return protocol.AuthCallbackResult{OK: true, Message: "Linked to " + acc.ClubName, To: "/settings/website"}, nil
	})
	p.OnResume(func(ctx context.Context) {
		if svc := a.service(); svc != nil {
			svc.Resume()
		}
	})
}

// withCaller is ctx in the reader's language (the host's _caller), for the text the AUFPV code writes.
func withCaller(ctx context.Context, params json.RawMessage) context.Context {
	if c := fpvracepits.CallerOf(params); c != nil && c.Lang != "" {
		return aufpv.WithLanguage(ctx, c.Lang)
	}
	return ctx
}

// ---- the plugin pages' calls ---------------------------------------------------

// httpCall is the "http" action: one request to AUFPV's routes, as the pages made them when they were part of the
// app.
type httpCall struct {
	Method string          `json:"method"`
	Path   string          `json:"path"` // under /api/v1, with its query
	Body   json.RawMessage `json:"body,omitempty"`
	// BodyBase64 is a file instead of Body (the screens' multipart "file" upload), named FileName, of ContentType.
	BodyBase64  string `json:"bodyBase64,omitempty"`
	BodyText    string `json:"bodyText,omitempty"`
	ContentType string `json:"contentType,omitempty"`
	FileName    string `json:"fileName,omitempty"`
	// Headers: If-Match and Idempotency-Key only.
	Headers map[string]string `json:"headers,omitempty"`

	raw json.RawMessage // the action's params (its _caller)
}

// appRoutes are paths the pages send through the plugin that the app serves (a page can't upload a file to the
// app's REST API through the bridge): the plugin passes the bytes on with its token.
var appRoutes = regexp.MustCompile(`^/events/[0-9a-fA-F-]{36}/imports/aufpv-csv$`)

// httpReply is the route's answer.
type httpReply struct {
	Status  int               `json:"status"`
	Headers map[string]string `json:"headers,omitempty"`
	Body    json.RawMessage   `json:"body,omitempty"`
}

func (a *app) httpAction(ctx context.Context, params json.RawMessage) (any, error) {
	var c httpCall
	if err := json.Unmarshal(params, &c); err != nil || c.Method == "" || !strings.HasPrefix(c.Path, "/") {
		return nil, badParams(errors.New(`give {"method", "path"} (path under /api/v1, starting with /)`))
	}
	c.raw = params
	a.mu.Lock()
	router := a.d.API
	a.mu.Unlock()
	if router == nil {
		return nil, &rpc.Error{Code: rpc.CodeNotInitialized, Message: "not started"}
	}
	var raw []byte
	ct := ""
	switch {
	case c.BodyBase64 != "":
		data, err := base64.StdEncoding.DecodeString(c.BodyBase64)
		if err != nil {
			return nil, badParams(fmt.Errorf("bodyBase64: %v", err))
		}
		name := c.FileName
		if name == "" {
			name = "upload"
		}
		if pathOnly, _, _ := strings.Cut(c.Path, "?"); appRoutes.MatchString(pathOnly) {
			return a.toApp(ctx, c, data)
		}
		if raw, ct, err = form(nil, map[string]file{"file": {name, data}}); err != nil {
			return nil, err
		}
	case c.BodyText != "":
		raw, ct = []byte(c.BodyText), c.ContentType
		if ct == "" {
			ct = "text/plain"
		}
	case len(c.Body) > 0 && string(c.Body) != "null":
		raw, ct = c.Body, "application/json"
	}
	req := httptest.NewRequest(strings.ToUpper(c.Method), httpx.APIPrefix+c.Path, bytes.NewReader(raw)).WithContext(ctx)
	if ct != "" {
		req.Header.Set("Content-Type", ct)
	}
	for k, v := range c.Headers {
		if k = http.CanonicalHeaderKey(k); k == "If-Match" || k == "Idempotency-Key" {
			req.Header.Set(k, v)
		}
	}
	role, origin := "public", ""
	if cl := fpvracepits.CallerOf(params); cl != nil {
		role, origin = cl.Role, cl.Origin
		if cl.Lang != "" {
			req.Header.Set("Accept-Language", cl.Lang)
		}
		if cl.Port > 0 {
			req.Host = "127.0.0.1:" + strconv.Itoa(cl.Port)
		}
	}
	if origin != "" {
		req.Header.Set("Origin", origin)
	}
	req = req.WithContext(httpx.WithCaller(req.Context(), role, ""))
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	out := httpReply{Status: rec.Code, Headers: map[string]string{}}
	for _, k := range []string{"Content-Type", "ETag", "Location", "Retry-After"} {
		if v := rec.Header().Get(k); v != "" {
			out.Headers[strings.ToLower(k)] = v
		}
	}
	if b := rec.Body.Bytes(); len(b) > 0 {
		if json.Valid(b) {
			out.Body = b
		} else {
			s, _ := json.Marshal(string(b))
			out.Body = s
		}
	}
	return out, nil
}

// toApp passes a page's file upload on to the app's own route (with the plugin's token) and answers as a route does.
func (a *app) toApp(ctx context.Context, c httpCall, data []byte) (any, error) {
	ct := c.ContentType
	if ct == "" {
		ct = "application/octet-stream"
	}
	if cl := fpvracepits.CallerOf(c.raw); cl != nil {
		ctx = frp.WithLang(ctx, cl.Lang)
	}
	var out json.RawMessage
	err := a.h.APIRaw(ctx, strings.ToUpper(c.Method), c.Path, ct, data, &out)
	var ae *frp.APIError
	switch {
	case err == nil:
		st := 200
		if strings.EqualFold(c.Method, "POST") {
			st = 201
		}
		return httpReply{Status: st, Headers: map[string]string{"content-type": "application/json"}, Body: out}, nil
	case errors.As(err, &ae):
		b, _ := json.Marshal(ae)
		return httpReply{Status: ae.Status, Headers: map[string]string{"content-type": "application/problem+json"}, Body: b}, nil
	}
	return nil, err
}

// ---- errors ------------------------------------------------------------------------------------

func badParams(err error) error { return &rpc.Error{Code: rpc.CodeInvalidParams, Message: err.Error()} }

// syncErr turns AUFPV errors into protocol errors with plain words.
func syncErr(err error) error {
	var he *aufpv.HTTPError
	switch {
	case errors.Is(err, aufpv.ErrNotLinked):
		return &rpc.Error{Code: rpc.CodeInvalidState, Message: "Sign in with AUFPV first (Settings → Website & sharing)."}
	case errors.Is(err, aufpv.ErrMeetingNotLinked):
		return &rpc.Error{Code: rpc.CodeNotFound, Message: "This event isn’t synced with an AUFPV meeting."}
	case errors.Is(err, aufpv.ErrMeetingLinked), errors.Is(err, aufpv.ErrMeetingMoved), errors.Is(err, aufpv.ErrNothingIncoming):
		return &rpc.Error{Code: rpc.CodeInvalidState, Message: err.Error()}
	case errors.As(err, &he) && he.Status == 404:
		return &rpc.Error{Code: rpc.CodeNotFound, Message: "AUFPV doesn’t have that meeting (it may have been removed)."}
	case errors.As(err, &he):
		return &rpc.Error{Code: rpc.CodeUnavailable, Message: "AUFPV said: " + he.Error()}
	}
	return err
}

func target(t protocol.SyncTarget) (int, *core.ID, error) {
	remote, err := strconv.Atoi(t.RemoteID)
	if err != nil || remote <= 0 {
		return 0, nil, &rpc.Error{Code: rpc.CodeNotFound, Message: "no AUFPV meeting " + strconv.Quote(t.RemoteID)}
	}
	if t.EventID == "" {
		return remote, nil, nil
	}
	id, err := uuid.Parse(t.EventID)
	if err != nil {
		return 0, nil, badParams(errors.New("eventId must be a UUID"))
	}
	return remote, &id, nil
}

// eventArg reads {eventId}, defaulting to the open event.
// hasEventID reports params naming an event.
func hasEventID(params json.RawMessage) bool {
	var x struct {
		EventID string `json:"eventId"`
	}
	return json.Unmarshal(params, &x) == nil && x.EventID != ""
}

func (a *app) eventArg(ctx context.Context, params json.RawMessage) (core.ID, error) {
	var x struct {
		EventID string `json:"eventId"`
	}
	_ = json.Unmarshal(params, &x)
	if x.EventID != "" {
		id, err := uuid.Parse(x.EventID)
		if err != nil {
			return core.NilID, badParams(errors.New("eventId must be a UUID"))
		}
		return id, nil
	}
	l, err := a.service().MeetingSetups(ctx)
	if err == nil && l.ActiveEventID != nil {
		return *l.ActiveEventID, nil
	}
	if err != nil && !errors.Is(err, aufpv.ErrNotLinked) {
		return core.NilID, syncErr(err)
	}
	return core.NilID, &rpc.Error{Code: rpc.CodeInvalidParams, Message: "No event is open; give eventId."}
}

// ---- the platforms list ---------------------------------------------------------------------------

func (a *app) platform(ctx context.Context) (protocol.Platform, error) {
	pl, err := a.service().Platform(ctx)
	if err != nil {
		return protocol.Platform{}, err
	}
	out := protocol.Platform{ID: pl.ID, Name: pl.Name, Linked: pl.Linked, PageURL: "/settings/website",
		Status: protocol.PlatformStatus{State: pl.Status.State, Summary: pl.Status.Summary, QueueLength: pl.Status.QueueLength,
			Failed: pl.Status.Failed, LastSyncAt: pl.Status.LastSyncAt}}
	return out, nil
}

// ---- event sync -------------------------------------------------------------------------------

func (a *app) syncEvent(ctx context.Context, method string, params json.RawMessage) (any, error) {
	var q protocol.SyncEventParams
	if err := json.Unmarshal(params, &q); err != nil {
		return nil, badParams(err)
	}
	ev, err := uuid.Parse(q.EventID)
	if err != nil {
		return nil, badParams(errors.New("eventId must be a UUID"))
	}
	svc := a.service()
	switch method {
	case protocol.MethodSyncStatus:
		st, err := svc.MeetingState(ctx, ev)
		if err != nil {
			return nil, syncErr(err)
		}
		return toState(st), nil
	case protocol.MethodSyncApplyChanges:
		st, err := svc.ApplyIncoming(ctx, ev, q.Version)
		if err != nil {
			return nil, syncErr(err)
		}
		return toState(st), nil
	case protocol.MethodSyncPush:
		it, err := svc.Enqueue(ctx, aufpv.KindSnapshot, ev, core.NilID, nil)
		if err != nil {
			return nil, syncErr(err)
		}
		return map[string]any{"queued": true, "item": it.ID, "message": "Results and laps are on their way to AUFPV."}, nil
	default:
		if err := svc.UnlinkMeeting(ctx, ev); err != nil {
			return nil, syncErr(err)
		}
		return map[string]any{"unlinked": true}, nil
	}
}

func (a *app) listEvents(ctx context.Context, q protocol.SyncListParams) (protocol.SyncListResult, error) {
	l, err := a.service().MeetingSetups(ctx)
	if err != nil {
		return protocol.SyncListResult{}, syncErr(err)
	}
	today := time.Now().Format("2006-01-02")
	search := strings.ToLower(strings.TrimSpace(q.Search))
	out := protocol.SyncListResult{Events: []protocol.SyncRemoteEvent{}}
	for _, m := range l.Meetings {
		e := protocol.SyncRemoteEvent{RemoteID: strconv.Itoa(m.RemoteEventID), Name: m.Name, Date: m.Date, EndDate: m.EndDate, Club: m.Club, Venue: m.Venue,
			Pilots: m.Entrants, Rounds: m.Rounds, Current: m.Current, EventName: m.EventName}
		if m.EventID != nil {
			s := m.EventID.String()
			e.EventID = &s
		}
		end := m.EndDate
		if end == "" {
			end = m.Date
		}
		switch {
		case m.Date == "":
			e.Status = "upcoming"
		case end < today:
			e.Status = "past"
		case m.Date <= today:
			e.Status = "today"
		default:
			e.Status = "upcoming"
		}
		if search != "" && !strings.Contains(strings.ToLower(m.Name+" "+m.Club+" "+m.Venue), search) {
			continue
		}
		if q.From != "" && end != "" && end < q.From {
			continue
		}
		if q.To != "" && m.Date != "" && m.Date > q.To {
			continue
		}
		switch q.Status {
		case "upcoming":
			if e.Status == "past" {
				continue
			}
		case "past":
			if e.Status != "past" {
				continue
			}
		case "linked":
			if e.EventID == nil {
				continue
			}
		}
		out.Events = append(out.Events, e)
	}
	// Today and soonest first, then the most recent past ones.
	sort.SliceStable(out.Events, func(i, j int) bool {
		x, y := out.Events[i], out.Events[j]
		if (x.Status == "past") != (y.Status == "past") {
			return y.Status == "past"
		}
		if x.Status == "past" {
			return x.Date > y.Date
		}
		return x.Date < y.Date
	})
	if l.Suggested != nil {
		out.Suggested = strconv.Itoa(*l.Suggested)
	}
	return out, nil
}

func (a *app) preview(ctx context.Context, t protocol.SyncTarget) (protocol.SyncPreview, error) {
	remote, ev, err := target(t)
	if err != nil {
		return protocol.SyncPreview{}, err
	}
	pv, err := a.service().PreviewMeeting(ctx, remote, ev)
	if err != nil {
		return protocol.SyncPreview{}, syncErr(err)
	}
	out := protocol.SyncPreview{RemoteID: strconv.Itoa(pv.RemoteEventID), Name: pv.Name, Date: pv.Date, Version: pv.Version, EventName: pv.EventName,
		Linked: pv.Linked, Classes: []protocol.SyncPreviewClass{}, Pilots: []protocol.SyncPreviewPilot{}, Rounds: []protocol.SyncPreviewRound{},
		Changes: []protocol.SyncChange{}, Warnings: append([]string{}, pv.Warnings...),
		Counts: map[string]int{"pilots": pv.Counts.Pilots, "scratched": pv.Counts.Scratched, "matched": pv.Counts.ByPlatformID + pv.Counts.ByCallsign,
			"new": pv.Counts.New, "classes": len(pv.Classes), "rounds": pv.Counts.Rounds}}
	if pv.EventID != nil {
		s := pv.EventID.String()
		out.EventID = &s
	}
	for _, c := range pv.Classes {
		out.Classes = append(out.Classes, protocol.SyncPreviewClass{Name: c.Name, Action: c.Action})
	}
	for _, x := range pv.Pilots {
		m := x.Match
		if m == "platform-id" {
			m = "linked"
		}
		out.Pilots = append(out.Pilots, protocol.SyncPreviewPilot{Name: x.Callsign, Class: x.Class, Match: m, PilotName: x.PilotName, Video: x.Video,
			Band: x.Band, Channel: x.Channel, FrequencyMHz: x.FrequencyMHz, Scratched: x.Scratched})
	}
	heats := 0
	for _, r := range pv.Rounds {
		rr := protocol.SyncPreviewRound{Name: r.Name, Stage: r.Stage, Class: r.Class, Format: r.Summary, Creates: r.Creates, Heats: []protocol.SyncPreviewHeat{}}
		if len(r.HeatList) == 0 {
			rr.HeatsNote = r.Heats
		}
		for _, h := range r.HeatList {
			hh := protocol.SyncPreviewHeat{Name: h.Name, Seats: []protocol.SyncPreviewSeat{}}
			for _, s := range h.Seats {
				hh.Seats = append(hh.Seats, protocol.SyncPreviewSeat{Pilot: s.Pilot, Channel: s.Channel, FrequencyMHz: s.FrequencyMHz})
			}
			rr.Heats = append(rr.Heats, hh)
			heats++
		}
		out.Rounds = append(out.Rounds, rr)
	}
	out.Counts["heats"] = heats
	for _, c := range pv.Changes {
		out.Changes = append(out.Changes, protocol.SyncChange{Op: c.Op, Description: c.Description, Skipped: c.Skipped, Reason: c.Reason})
	}
	return out, nil
}

func toState(st aufpv.MeetingSyncState) protocol.SyncState {
	out := protocol.SyncState{EventID: st.EventID.String(), RemoteID: strconv.Itoa(st.RemoteEventID), RemoteName: st.RemoteName, Version: st.Version,
		AppliedAt: st.AppliedAt, CheckedAt: st.CheckedAt, Incoming: []protocol.SyncChange{}, Outgoing: []protocol.SyncChange{}, Summary: st.Ready.Summary}
	if !st.LinkedAt.IsZero() {
		t := st.LinkedAt
		out.LinkedAt = &t
	}
	if st.Incoming != nil {
		out.IncomingVersion = st.Incoming.Version
		for _, c := range st.Incoming.Changes {
			out.Incoming = append(out.Incoming, protocol.SyncChange{Op: c.Op, Description: c.Description, Skipped: c.Skipped, Reason: c.Reason})
		}
	}
	for _, c := range st.PendingChanges {
		out.Outgoing = append(out.Outgoing, protocol.SyncChange{Op: c.Op, Description: c.Description, Skipped: c.Skipped, Reason: c.Reason})
	}
	if st.Conflict != nil {
		out.Conflict = st.Conflict.Message
	}
	if st.LastError != nil {
		out.LastError = *st.LastError
	}
	if n := len(out.Incoming); n > 0 {
		out.Summary = fmt.Sprintf("%d %s from AUFPV to review", n, map[bool]string{true: "change", false: "changes"}[n == 1])
	}
	return out
}

// ---- scene sources ------------------------------------------------------------------------------

type pluginSettings struct {
	OverlaySite   string `json:"overlaySite"`
	PinMeeting    *bool  `json:"pinMeeting"`
	NotifyChanges *bool  `json:"notifyChanges"`
}

func on(b *bool) bool { return b == nil || *b }

func (a *app) settings() pluginSettings {
	var st pluginSettings
	_ = a.p.Settings(&st)
	return st
}

func (a *app) sceneVariables(ctx context.Context, eventID string) (map[string]string, error) {
	var ev core.ID
	if eventID != "" {
		ev, _ = uuid.Parse(eventID)
	}
	site, remote := a.service().OverlayContext(ctx, ev)
	st := a.settings()
	if s := strings.TrimRight(strings.TrimSpace(st.OverlaySite), "/"); s != "" {
		site = s
	}
	out := map[string]string{"aufpvSite": site}
	if remote > 0 && on(st.PinMeeting) {
		out["aufpvEventId"] = strconv.Itoa(remote)
	}
	return out, nil
}

// announceOwn shows "N changes from AUFPV" once per new version of a synced meeting (the plugin's own
// sync.meeting-setup).
func (a *app) announceOwn(topic string, data json.RawMessage) {
	switch topic {
	case "sync.status":
		a.kickUIState() // linked or not, a club switch
		return
	case "sync.club-registrations":
		var ev aufpv.ClubSyncEvent
		if json.Unmarshal(data, &ev) == nil {
			go a.notifyRegistrations(context.Background(), ev)
		}
		return
	case "sync.meeting-setup":
	default:
		return
	}
	var st aufpv.MeetingSyncState
	if json.Unmarshal(data, &st) != nil || st.Incoming == nil || len(st.Incoming.Changes) == 0 {
		return
	}
	if !on(a.settings().NotifyChanges) {
		return
	}
	key := st.EventID.String()
	a.mu.Lock()
	if a.notified == nil {
		a.notified = map[string]int{}
	}
	seen := a.notified[key] >= st.Incoming.Version
	a.notified[key] = max(a.notified[key], st.Incoming.Version)
	a.mu.Unlock()
	if seen {
		return
	}
	n := len(st.Incoming.Changes)
	msg := fmt.Sprintf("%d %s from AUFPV for %s — review them before applying.", n, map[bool]string{true: "change", false: "changes"}[n == 1], st.RemoteName)
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = a.p.Call(ctx, protocol.MethodUINotify, protocol.NotifyParams{Level: "info", Title: "AUFPV meeting changed", Message: msg, Link: "/settings/website#meeting-sync"}, nil)
	}()
}

// convert copies in into out through JSON (the plugin's types and the SDK's are the same documents).
func convert(in, out any) error {
	b, err := json.Marshal(in)
	if err != nil {
		return err
	}
	return json.Unmarshal(b, out)
}

// historyProvider is AUFPV's clubs' past race days for the app's club history (in the reader's language).
type historyProvider struct{ a *app }

func (h historyProvider) src(ctx context.Context, source string, c *fpvracepits.Caller) (context.Context, aufpv.HistorySource, error) {
	if source != aufpv.SignInSiteID {
		return ctx, aufpv.HistorySource{}, fpvracepits.ErrNoSuchClub
	}
	if c != nil && c.Lang != "" {
		ctx = aufpv.WithLanguage(frp.WithLang(ctx, c.Lang), c.Lang)
	}
	return ctx, aufpv.HistorySource{S: h.a.service()}, nil
}

func historyErr(err error) error {
	if errors.Is(err, clubhistory.ErrNoSuchClub) || frp.IsNotFound(err) {
		return fpvracepits.ErrNoSuchClub
	}
	return err
}

func (h historyProvider) Clubs(ctx context.Context, source string, c *fpvracepits.Caller) ([]fpvracepits.HistoryClub, error) {
	ctx, hs, err := h.src(ctx, source, c)
	if err != nil {
		return nil, err
	}
	clubs, err := hs.Clubs(ctx)
	if err != nil {
		return nil, historyErr(err)
	}
	out := []fpvracepits.HistoryClub{}
	return out, convert(clubs, &out)
}

func (h historyProvider) Past(ctx context.Context, source, clubKey string, offset int, c *fpvracepits.Caller) ([]fpvracepits.HistoryPastEvent, bool, error) {
	ctx, hs, err := h.src(ctx, source, c)
	if err != nil {
		return nil, false, err
	}
	evs, more, err := hs.Past(ctx, clubKey, offset)
	if err != nil {
		return nil, false, historyErr(err)
	}
	out := []fpvracepits.HistoryPastEvent{}
	return out, more, convert(evs, &out)
}

func (h historyProvider) Results(ctx context.Context, source, clubKey, eventID string, c *fpvracepits.Caller) (fpvracepits.HistoryResults, error) {
	var out fpvracepits.HistoryResults
	ctx, hs, err := h.src(ctx, source, c)
	if err != nil {
		return out, err
	}
	r, err := hs.Results(ctx, clubKey, eventID)
	if err != nil {
		return out, historyErr(err)
	}
	return out, convert(r, &out)
}
