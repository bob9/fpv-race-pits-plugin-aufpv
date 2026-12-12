package aufpv

import (
	"context"
	"errors"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/jobs"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/lanshare"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/sitecontrol"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Mount registers /platforms/aufpv/*, /events/{eventId}/platform-links and the rest of AUFPV's routes, and lists
// AUFPV on GET /platforms (internal/platforms) while its plugin is on.
func Mount(d deps.Deps, s *Service) {
	h := &handlers{d: d, s: s}
	r := d.API
	admin := httpx.MinRole(httpx.RoleAdmin)
	// GET /platforms lists AUFPV from its platform.status answer (main.go), while the plugin runs.
	r.Handle("GET /platforms/{platformId}", h.g(h.get))
	r.Handle("PATCH /platforms/{platformId}", h.g(h.patch))
	r.Handle("POST /platforms/{platformId}/link", h.g(h.startLink))
	r.Handle("DELETE /platforms/{platformId}/link", h.g(h.unlink))
	r.Handle("POST /platforms/{platformId}/link/claim", h.g(h.claim))
	r.Handle("POST /platforms/{platformId}/push", h.g(h.push))
	r.Handle("GET /platforms/{platformId}/queue", h.g(h.queue), admin)
	r.Handle("POST /platforms/{platformId}/queue/{itemId}/retry", h.g(h.retry))
	r.Handle("DELETE /platforms/{platformId}/queue/{itemId}", h.g(h.drop))
	r.Handle("GET /platforms/{platformId}/remote-events", h.g(h.remoteEvents), admin)
	r.Handle("GET /platforms/{platformId}/club-events", h.g(h.clubEvents), admin)
	r.Handle("GET /platforms/{platformId}/all-club-events", h.g(h.allClubEvents), admin)
	r.Handle("GET /platforms/{platformId}/clubs", h.g(h.clubs))
	r.Handle("POST /platforms/{platformId}/clubs/{clubId}/activate", h.g(h.activateClub), admin)
	r.Handle("DELETE /platforms/{platformId}/clubs/{clubId}", h.g(h.removeClub), admin)
	r.Handle("GET /platforms/{platformId}/club-events/{clubEventId}/registrations", h.g(h.clubEventRegistrations), admin)
	r.Handle("PUT /events/{eventId}/platform-links/club-event", h.g(h.setClubEvent))
	r.Handle("GET /events/{eventId}/platform-links", h.g(h.eventLinks))
	r.Handle("PUT /events/{eventId}/platform-links", h.g(h.setEventLink))
	r.Handle("DELETE /events/{eventId}/platform-links", h.g(h.deleteEventLink))
	r.Handle("GET /platforms/{platformId}/lap-corrections", h.g(h.corrections), admin)
	r.Handle("POST /platforms/{platformId}/lap-corrections/{correctionId}/apply", h.g(h.apply))
	r.Handle("POST /platforms/{platformId}/lap-corrections/{correctionId}/reject", h.g(h.reject))
	mountMeetingSync(r, h)
	mountSendToSite(r, h)
	// AUFPV's pilot pack, as a staged import (packimport.go). The upload works with the plugin off, as it always has.
	r.Handle("POST /events/{eventId}/imports/aufpv-pilot-pack", httpx.H(inRequestLanguage(h.importPack)))
	r.Handle("POST /events/{eventId}/imports/aufpv-pilot-pack/fetch", httpx.H(inRequestLanguage(h.fetchPack)))
	// A bracket's place on AUFPV (bracketpush.go).
	r.Handle("GET /brackets/{bracketId}/aufpv", httpx.H(inRequestLanguage(func(w http.ResponseWriter, req *http.Request) error {
		id, err := httpx.PathID(req, "bracketId")
		if err != nil {
			return err
		}
		out := s.BracketStatus(req.Context(), id)
		if st, err := s.load(req.Context()); err != nil || !st.linked() {
			out.State, out.Summary, out.URL = "off", i18n.T(requestLang(req.Context()), "Sign in to AUFPV to put brackets there"), ""
		}
		httpx.JSON(w, http.StatusOK, out)
		return nil
	})))
	// An event's ▶ Watch links on AUFPV, for its status line (watchlinks.go).
	r.Handle("GET /events/{eventId}/aufpv/watch-links", httpx.H(inRequestLanguage(func(w http.ResponseWriter, req *http.Request) error {
		id, err := httpx.PathID(req, "eventId")
		if err != nil {
			return err
		}
		httpx.JSON(w, http.StatusOK, s.WatchLinksStatus(req.Context(), id))
		return nil
	})))
	r.Handle("GET /platforms/{platformId}/remote-control", h.g(func(w http.ResponseWriter, req *http.Request) error {
		if err := platformID(req); err != nil {
			return err
		}
		v, err := s.RemoteControl(req.Context())
		if err != nil {
			return err
		}
		httpx.OK(w, v)
		return nil
	}), admin)

}

// mountPasteRound serves AUFPV's own paste-round preview and commit over HTTP. The app never mounts it (the
// imports feature owns /events/{eventId}/imports/paste-round and /imports/{importId}); AUFPV's tests do
// (export_test.go), to drive the paste-round the club events use.
func mountPasteRound(d deps.Deps, s *Service) {
	h := &handlers{d: d, s: s}
	d.API.Handle("POST /events/{eventId}/imports/paste-round", httpx.H(inRequestLanguage(h.pasteRound)))
	d.API.Handle("GET /imports/{importId}", httpx.H(inRequestLanguage(h.getImport)), httpx.MinRole(httpx.RoleAdmin))
	d.API.Handle("POST /imports/{importId}/commit", httpx.H(inRequestLanguage(h.commitImport)))
	d.API.Handle("DELETE /imports/{importId}", httpx.H(inRequestLanguage(h.discardImport)))
}

type handlers struct {
	d deps.Deps
	s *Service
}

func platformID(r *http.Request) error {
	if r.PathValue("platformId") != PlatformID {
		return httpx.NotFound("no platform %q (only %q is built in)", r.PathValue("platformId"), PlatformID)
	}
	return nil
}

func upstream(err error) error {
	var he *HTTPError
	if errors.As(err, &he) {
		return httpx.NewProblem(http.StatusBadGateway, "platform-error", "AUFPV error", he.Error())
	}
	return httpx.NewProblem(http.StatusBadGateway, "platform-unreachable", "AUFPV unreachable",
		"Couldn’t reach AUFPV. Check the internet connection and try again.")
}

func (h *handlers) get(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	p, err := h.s.Platform(r.Context())
	if err != nil {
		return err
	}
	httpx.WriteCached(w, r, p)
	return nil
}

type platformPatch struct {
	Enabled  *bool          `json:"enabled,omitempty"`
	Settings map[string]any `json:"settings,omitempty"`
}

func (h *handlers) patch(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	ctx := r.Context()
	cur, err := h.s.Platform(ctx)
	if err != nil {
		return err
	}
	if err := httpx.CheckIfMatch(r, cur); err != nil {
		return err
	}
	var b platformPatch
	if err := httpx.Decode(r, &b); err != nil {
		return err
	}
	var is httpx.Issues
	var authURL *string
	var autoPush *bool
	flags := map[string]*bool{}
	site, key := "", ""
	for k, v := range b.Settings {
		switch k {
		case "authUrl":
			s, ok := v.(string)
			if !ok {
				is.Add("/settings/authUrl", "must be a string")
				continue
			}
			if s == "" {
				s = DefaultAuthBase
			}
			n, err := NormalizeBase(s)
			if err != nil {
				is.Add("/settings/authUrl", "%v", err)
				continue
			}
			authURL = &n
		case "autoPush":
			bv, ok := v.(bool)
			if !ok {
				is.Add("/settings/autoPush", "must be true or false")
				continue
			}
			autoPush = &bv
		case "remoteControl", "marshalRelay", "deckRelay", "confirmOnStop":
			bv, ok := v.(bool)
			if !ok {
				is.Add("/settings/"+k, "must be true or false")
				continue
			}
			flags[k] = &bv
		case "siteUrl":
			site, _ = v.(string)
		case "laptopKey":
			key, _ = v.(string)
		default:
			is.Add("/settings/"+k, "is not a setting of this platform")
		}
	}
	if site != "" && key == "" {
		is.Add("/settings/laptopKey", "paste your AUFPV key (it starts with ddi_)")
	}
	if err := is.Err(); err != nil {
		return err
	}
	if key != "" {
		if err := h.s.LinkWithKey(ctx, site, key); err != nil {
			if IsUnauthorized(err) {
				return httpx.Validation(httpx.FieldIssue{Field: "/settings/laptopKey", Message: "AUFPV didn’t accept that laptop key", Code: "rejected"})
			}
			var he *HTTPError
			if errors.As(err, &he) || isNetErr(err) {
				return upstream(err)
			}
			return httpx.Validation(httpx.FieldIssue{Field: "/settings/siteUrl", Message: i18n.Localize(i18n.FromRequest(r), err), Code: "invalid"})
		}
	}
	if _, err := h.s.update(ctx, func(st *linkState) error {
		if b.Enabled != nil {
			st.Enabled = *b.Enabled
		}
		if authURL != nil {
			st.AuthBase = *authURL
		}
		if autoPush != nil {
			st.AutoPush = *autoPush
		}
		return nil
	}); err != nil {
		return err
	}
	// The race-control switches are laptop-wide (they cover the club's fpv-race-pits website too).
	if _, err := h.s.sc.SetSwitches(ctx, sitecontrol.SwitchesPatch{RemoteControl: flags["remoteControl"],
		MarshalRelay: flags["marshalRelay"], DeckRelay: flags["deckRelay"], ConfirmOnStop: flags["confirmOnStop"]}); err != nil {
		return err
	}
	if b.Enabled != nil && *b.Enabled {
		h.s.poke()
	}
	h.s.kickRemoteStatus()
	p, err := h.s.Platform(ctx)
	if err != nil {
		return err
	}
	httpx.SetETag(w, p)
	httpx.OK(w, p)
	return nil
}

func isNetErr(err error) bool {
	var ne net.Error
	var ue *url.Error
	return errors.As(err, &ne) || errors.As(err, &ue)
}

// callbackPort is the port the browser reaches this app on: the page's own
// origin (through a dev proxy too), else the Host header, else the listener.
func callbackPort(r *http.Request) int {
	for _, raw := range []string{r.Header.Get("Origin"), r.Header.Get("Referer")} {
		if u, err := url.Parse(raw); err == nil && u.Host != "" {
			if p := u.Port(); p != "" {
				if n, err := strconv.Atoi(p); err == nil {
					return n
				}
			} else if u.Scheme == "http" {
				return 80
			}
		}
	}
	if _, p, err := net.SplitHostPort(r.Host); err == nil {
		if n, err := strconv.Atoi(p); err == nil {
			return n
		}
	}
	return lanshare.ServerPort(r)
}

func (h *handlers) startLink(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	// One button: a laptop paired with a club website that already has AUFPV just takes that connection.
	// ?another=true (Connect another club) always signs in, to add a club.
	if r.URL.Query().Get("another") != "true" {
		_, _ = h.s.update(r.Context(), func(st *linkState) error { st.DeclinedSite = false; return nil })
		h.s.forgetSite()
		if ok, err := h.s.Inherit(r.Context()); err == nil && ok {
			httpx.OK(w, OAuthStart{Linked: true, Via: "club-website", PollURL: "/api/v1/platforms/" + PlatformID})
			return nil
		}
	}
	port := callbackPort(r)
	if port < 1024 {
		return httpx.Conflict("port-unsupported", "AUFPV sign-in needs fpv-race-pits on a port from 1024 up (it is on %d).", port)
	}
	out, err := h.s.StartLink(r.Context(), port)
	if err != nil {
		return err
	}
	httpx.OK(w, out)
	return nil
}

func (h *handlers) unlink(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	if err := h.s.Unlink(r.Context()); err != nil {
		return err
	}
	// Unlinked by hand: don't take the club website's connection again until Connect is pressed.
	_, _ = h.s.update(r.Context(), func(st *linkState) error { st.DeclinedSite = true; return nil })
	httpx.NoContent(w)
	return nil
}

var hex64 = regexp.MustCompile(`^[0-9a-f]{64}$`)

func (h *handlers) claim(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	var b struct {
		State string `json:"state"`
		Code  string `json:"code"`
	}
	if err := httpx.Decode(r, &b); err != nil {
		return err
	}
	var is httpx.Issues
	is.Required("/state", b.State)
	is.Required("/code", b.Code)
	if b.Code != "" && !hex64.MatchString(b.Code) {
		is.Add("/code", "isn’t a sign-in code from AUFPV")
	}
	if err := is.Err(); err != nil {
		return err
	}
	ctx := r.Context()
	connected, err := h.s.ClaimLink(ctx, b.State, b.Code)
	if err != nil {
		switch {
		case errors.Is(err, ErrLinkExpired):
			return httpx.NewProblem(http.StatusGone, "link-expired", "Sign-in expired",
				"This sign-in expired or was already used. Start again from fpv-race-pits.")
		case errors.Is(err, ErrClaimRefused):
			return httpx.Conflict("sign-in-refused", "AUFPV refused the sign-in (it expired, was used, or your club permission changed). Sign in again.")
		}
		return upstream(err)
	}
	p, err := h.s.Platform(ctx)
	if err != nil {
		return err
	}
	p.Connected = &connected
	httpx.OK(w, p)
	return nil
}

type pushRequest struct {
	EventID *core.ID `json:"eventId,omitempty"`
	Mode    string   `json:"mode,omitempty"`
	RaceID  *core.ID `json:"raceId,omitempty"`
}

func (h *handlers) push(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	ctx := r.Context()
	var b pushRequest
	if err := httpx.DecodeOptional(r, &b); err != nil {
		return err
	}
	if b.Mode == "" {
		b.Mode = "full"
	}
	var is httpx.Issues
	is.OneOf("/mode", b.Mode, "full", "partial", "race", "results")
	if err := is.Err(); err != nil {
		return err
	}
	st, err := h.s.load(ctx)
	if err != nil {
		return err
	}
	if !st.linked() {
		return httpx.Conflict("not-linked", "Sign in with AUFPV first.")
	}
	ev := core.NilID
	if b.EventID != nil {
		ev = *b.EventID
	} else if a, err := store.GetActiveEvent(ctx, h.d.Store); err == nil {
		ev = a.EventID
	}
	if ev == core.NilID {
		return httpx.Validation(httpx.FieldIssue{Field: "/eventId", Message: "pick an event (there is no active event)", Code: "required"})
	}
	if _, err := h.d.Store.GetEvent(ctx, ev); err != nil {
		return err
	}
	kind, race := KindSnapshot, core.NilID
	switch b.Mode {
	case "partial", "race":
		kind = KindPartial
	case "results":
		kind = KindResults
	}
	if b.RaceID != nil {
		race = *b.RaceID
		if rc, err := h.d.Store.GetRace(ctx, race); err != nil || rc.EventID != ev {
			return httpx.Validation(httpx.FieldIssue{Field: "/raceId", Message: "not a race of this event", Code: "invalid"})
		}
	}
	item, err := h.s.Enqueue(ctx, kind, ev, race, nil)
	if err != nil {
		return err
	}
	job := h.pushJob(item, i18n.FromRequest(r))
	w.Header().Set("Location", job.Links["self"])
	httpx.JSON(w, http.StatusAccepted, job)
	return nil
}

// pushJob tracks a push as a job (job.updated) when the jobs feature runs,
// else describes the queued item in the Job shape (its stage in lang).
func (h *handlers) pushJob(item QueueItem, lang string) jobs.Job {
	queueURL := httpx.APIPrefix + "/platforms/" + PlatformID + "/queue"
	if runner := jobs.Shared(); runner != nil {
		j, err := runner.Start(context.Background(), jobs.KindPlatformPsh, func(ctx context.Context, jh *jobs.Handle) error {
			jh.Progress(0.1, i18n.Mark("Queued"))
			deadline := time.Now().Add(2 * time.Minute)
			for time.Now().Before(deadline) {
				it, err := h.s.queue.Get(ctx, item.ID)
				if err != nil {
					// Coalesced or dropped: a newer push carries the change.
					jh.SetMessage(i18n.Mark("Superseded by a newer push."))
					return nil
				}
				switch it.Status {
				case StatusSent:
					jh.SetResult(map[string]any{"queueItemId": it.ID, "sizeBytes": it.SizeBytes, "unchanged": it.Unchanged})
					return nil
				case StatusFailed:
					msg := i18n.Mark("Push failed")
					if it.LastError != nil {
						msg = *it.LastError
					}
					return errors.New(i18n.Sprintf(jh.Lang(), msg))
				case StatusPending:
					if it.LastError != nil {
						jh.Progress(0.3, i18n.Mark("Waiting for the connection"))
					}
				case StatusSending:
					jh.Progress(0.6, i18n.Mark("Sending"))
				}
				select {
				case <-ctx.Done():
					return ctx.Err()
				case <-time.After(250 * time.Millisecond):
				}
			}
			jh.SetMessage(i18n.Mark("Still queued — it sends when the connection returns."))
			return nil
		})
		if err == nil {
			if j.Links == nil {
				j.Links = map[string]string{}
			}
			j.Links["queue"] = queueURL
			return j
		}
	}
	return jobs.Job{ID: item.ID, Kind: jobs.KindPlatformPsh, Status: jobs.StatusQueued, CreatedAt: item.CreatedAt,
		Stage: i18n.T(lang, "Queued"), Links: map[string]string{"self": queueURL, "queue": queueURL}, Result: map[string]any{"queueItemId": item.ID}}
}

func (h *handlers) queue(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	status := r.URL.Query().Get("status")
	if status != "" {
		var is httpx.Issues
		is.OneOf("status", status, StatusPending, StatusSending, StatusFailed, StatusSent)
		if err := is.Err(); err != nil {
			return err
		}
	}
	items, err := h.s.Queue(r.Context(), status)
	if err != nil {
		return err
	}
	return httpx.List(w, r, items, func(q QueueItem) string { return q.ID })
}

func (h *handlers) retry(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	it, err := h.s.Retry(r.Context(), r.PathValue("itemId"))
	if err != nil {
		return err
	}
	httpx.OK(w, it)
	return nil
}

func (h *handlers) drop(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	if err := h.s.Drop(r.Context(), r.PathValue("itemId")); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (h *handlers) remoteEvents(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	out, err := h.s.RemoteEvents(r.Context())
	if err != nil {
		if errors.Is(err, ErrNotLinked) {
			return httpx.Conflict("not-linked", "Sign in with AUFPV to see your club’s meetings.")
		}
		return upstream(err)
	}
	httpx.OK(w, out)
	return nil
}

func (h *handlers) eventFromPath(r *http.Request) (core.ID, error) {
	id, err := httpx.PathID(r, "eventId")
	if err != nil {
		return core.NilID, err
	}
	if _, err := h.d.Store.GetEvent(r.Context(), id); err != nil {
		return core.NilID, err
	}
	return id, nil
}

func (h *handlers) eventLinks(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	out, err := h.s.EventLinks(r.Context(), ev)
	if err != nil {
		return err
	}
	httpx.WriteCached(w, r, out)
	return nil
}

func (h *handlers) setEventLink(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	b := struct {
		PlatformID    string  `json:"platformId"`
		RemoteEventID *string `json:"remoteEventId"`
		RemoteName    string  `json:"remoteName"`
		AutoPush      *bool   `json:"autoPush"`
		Visible       *bool   `json:"visible"`
		EventID       string  `json:"eventId,omitempty"`
		UpdatedAt     any     `json:"updatedAt,omitempty"`
	}{}
	if err := httpx.Decode(r, &b); err != nil {
		return err
	}
	var is httpx.Issues
	is.Required("/platformId", b.PlatformID)
	if b.PlatformID != "" && b.PlatformID != PlatformID {
		is.Add("/platformId", "unknown platform (only %q is built in)", PlatformID)
	}
	if len(b.RemoteName) > 200 {
		is.Add("/remoteName", "is too long")
	}
	if err := is.Err(); err != nil {
		return err
	}
	l := EventLink{PlatformID: b.PlatformID, RemoteEventID: b.RemoteEventID, RemoteName: strings.TrimSpace(b.RemoteName),
		AutoPush: b.AutoPush == nil || *b.AutoPush, Visible: b.Visible == nil || *b.Visible}
	out, err := h.s.SetEventLink(r.Context(), ev, l)
	if err != nil {
		return err
	}
	httpx.OK(w, out)
	return nil
}

func (h *handlers) deleteEventLink(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	p := r.URL.Query().Get("platformId")
	if p == "" {
		return httpx.BadRequest("platformId is required")
	}
	if err := h.s.DeleteEventLink(r.Context(), ev, p); err != nil {
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (h *handlers) corrections(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	status := r.URL.Query().Get("status")
	if status != "" {
		var is httpx.Issues
		is.OneOf("status", status, CorrPending, CorrApplied, CorrRejected, CorrFailed)
		if err := is.Err(); err != nil {
			return err
		}
	}
	out, err := h.s.Corrections(r.Context(), status)
	if err != nil {
		return err
	}
	lang := i18n.FromRequest(r)
	for i := range out {
		out[i] = out[i].in(lang)
	}
	httpx.WriteCached(w, r, out)
	return nil
}

func correctionID(r *http.Request) (int64, error) {
	id, err := strconv.ParseInt(r.PathValue("correctionId"), 10, 64)
	if err != nil {
		return 0, httpx.NotFound("no lap correction %q", r.PathValue("correctionId"))
	}
	return id, nil
}

func (h *handlers) apply(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id, err := correctionID(r)
	if err != nil {
		return err
	}
	out, err := h.s.Apply(r.Context(), id)
	if err != nil {
		var ce *CorrectionError
		switch {
		case errors.Is(err, ErrNotPending):
			return httpx.Conflict("already-decided", "This correction was already %s.", out.Status)
		case errors.As(err, &ce):
			return httpx.Conflict("correction-failed", "Couldn’t apply the correction: %s. AUFPV has been told.", ce.Detail)
		}
		return err
	}
	httpx.OK(w, out.in(i18n.FromRequest(r)))
	return nil
}

func (h *handlers) reject(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id, err := correctionID(r)
	if err != nil {
		return err
	}
	var b struct {
		Reason string `json:"reason"`
	}
	if err := httpx.DecodeOptional(r, &b); err != nil {
		return err
	}
	if len(b.Reason) > 200 {
		return httpx.Validation(httpx.FieldIssue{Field: "/reason", Message: "keep it under 200 characters", Code: "too-long"})
	}
	out, err := h.s.Reject(r.Context(), id, b.Reason)
	if err != nil {
		if errors.Is(err, ErrNotPending) {
			return httpx.Conflict("already-decided", "This correction was already %s.", out.Status)
		}
		return err
	}
	httpx.OK(w, out.in(i18n.FromRequest(r)))
	return nil
}

func (h *handlers) pasteRound(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	body, err := httpx.ReadBody(r)
	if err != nil {
		return err
	}
	pv, err := h.s.CreatePasteImport(r.Context(), ev, body)
	if err != nil {
		return err
	}
	httpx.Created(w, httpx.APIPrefix+"/imports/"+pv.ID, pv)
	return nil
}

func (h *handlers) getImport(w http.ResponseWriter, r *http.Request) error {
	pv, err := h.s.PasteImport(r.Context(), r.PathValue("importId"))
	if err != nil {
		return err
	}
	httpx.WriteCached(w, r, pv)
	return nil
}

func (h *handlers) commitImport(w http.ResponseWriter, r *http.Request) error {
	var req ImportCommitRequest
	if err := httpx.DecodeOptional(r, &req); err != nil {
		return err
	}
	pv, err := h.s.CommitPasteImport(r.Context(), r.PathValue("importId"), req)
	if err != nil {
		switch {
		case errors.Is(err, ErrImportCommitted):
			return httpx.Conflict("already-committed", "This import was already committed.")
		case errors.Is(err, ErrImportExpired):
			return httpx.NewProblem(http.StatusGone, "import-expired", "Preview expired", "This preview expired — paste the round again.")
		}
		return err
	}
	httpx.OK(w, pv)
	return nil
}

func (h *handlers) discardImport(w http.ResponseWriter, r *http.Request) error {
	if err := h.s.DiscardPasteImport(r.Context(), r.PathValue("importId")); err != nil {
		if errors.Is(err, ErrImportCommitted) {
			return httpx.Conflict("already-committed", "This import was already committed.")
		}
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (h *handlers) clubEvents(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	out, err := h.s.ListClubEvents(r.Context())
	if err != nil {
		return clubEventsError(err)
	}
	httpx.OK(w, out)
	return nil
}

func (h *handlers) clubEventRegistrations(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id := strings.TrimSpace(r.PathValue("clubEventId"))
	if id == "" || len(id) > 64 {
		return httpx.BadRequest("That isn’t an event id from your club’s website.")
	}
	club := r.URL.Query().Get("club")
	out, err := h.s.ListClubEventRegistrations(r.Context(), id, club)
	if err != nil {
		return clubEventsError(err)
	}
	// How many rounds the website has set up (the first import skips its own round 1 when there are some).
	n := 0
	if c, err := h.s.clubClient(r.Context(), club); err == nil {
		if rs, err := c.ClubEventRounds(r.Context(), id); err == nil {
			n = len(rs)
		}
	}
	httpx.OK(w, map[string]any{"registrations": out, "rounds": n})
	return nil
}

func (h *handlers) setClubEvent(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	var b struct {
		ClubEventID   string `json:"clubEventId"`
		ClubEventName string `json:"clubEventName"`
		Club          string `json:"club"`
	}
	if err := httpx.Decode(r, &b); err != nil {
		return err
	}
	if len(b.ClubEventID) > 64 || len(b.ClubEventName) > 200 || len(b.Club) > 253 {
		return httpx.BadRequest("That club event id or name is too long.")
	}
	out, err := h.s.SetClubEvent(r.Context(), ev, b.ClubEventID, b.ClubEventName, b.Club)
	if err != nil {
		if errors.Is(err, ErrNoSuchClub) {
			return clubEventsError(err)
		}
		return err
	}
	httpx.OK(w, out)
	return nil
}

// ---- clubs (clubs.go) ----------------------------------------------------------------------------------------

func clubIDParam(r *http.Request) (string, error) {
	id := strings.ToLower(strings.TrimSpace(r.PathValue("clubId")))
	if id == "" || len(id) > 253 {
		return "", httpx.NotFound("no club %q", r.PathValue("clubId"))
	}
	return id, nil
}

func (h *handlers) clubs(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	out, err := h.s.Clubs(r.Context())
	if err != nil {
		return err
	}
	httpx.WriteCached(w, r, out)
	return nil
}

func (h *handlers) activateClub(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id, err := clubIDParam(r)
	if err != nil {
		return err
	}
	if err := h.s.SwitchClub(r.Context(), id); err != nil {
		if errors.Is(err, ErrNoSuchClub) {
			return httpx.NotFound("This laptop isn’t connected to that club.")
		}
		return err
	}
	out, err := h.s.Clubs(r.Context())
	if err != nil {
		return err
	}
	httpx.OK(w, out)
	return nil
}

func (h *handlers) removeClub(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id, err := clubIDParam(r)
	if err != nil {
		return err
	}
	if err := h.s.RemoveClub(r.Context(), id); err != nil {
		if errors.Is(err, ErrNoSuchClub) {
			return httpx.NotFound("This laptop isn’t connected to that club.")
		}
		return err
	}
	httpx.NoContent(w)
	return nil
}

func (h *handlers) allClubEvents(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	out, err := h.s.ListAllClubEvents(r.Context())
	if err != nil {
		return clubEventsError(err)
	}
	httpx.OK(w, out)
	return nil
}
