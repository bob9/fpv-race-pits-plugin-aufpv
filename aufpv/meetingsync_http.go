package aufpv

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
)

// Meeting sync endpoints (api/openapi.yaml, tag platforms):
//
//	GET    /platforms/{platformId}/meeting-setups
//	POST   /platforms/{platformId}/meeting-setups/{remoteEventId}/preview
//	POST   /platforms/{platformId}/meeting-setups/{remoteEventId}/apply
//	GET    /events/{eventId}/meeting-sync
//	POST   /events/{eventId}/meeting-sync/apply     (AUFPV's pending changes)
//	POST   /events/{eventId}/meeting-sync/resolve   ({keep: mine|aufpv})
//	POST   /events/{eventId}/meeting-sync/check     (ask AUFPV now)
//	DELETE /events/{eventId}/meeting-sync           (stop syncing)
func mountMeetingSync(r *httpx.Router, h *handlers) {
	admin := httpx.MinRole(httpx.RoleAdmin)
	r.Handle("GET /platforms/{platformId}/meeting-setups", h.g(h.meetingSetups), admin)
	r.Handle("POST /platforms/{platformId}/meeting-setups/{remoteEventId}/preview", h.g(h.meetingPreview), admin)
	r.Handle("POST /platforms/{platformId}/meeting-setups/{remoteEventId}/apply", h.g(h.meetingApply), admin)
	r.Handle("GET /events/{eventId}/meeting-sync", h.g(h.meetingState))
	r.Handle("POST /events/{eventId}/meeting-sync/apply", h.g(h.meetingApplyIncoming), admin)
	r.Handle("POST /events/{eventId}/meeting-sync/resolve", h.g(h.meetingResolve), admin)
	r.Handle("POST /events/{eventId}/meeting-sync/check", h.g(h.meetingCheck), admin)
	r.Handle("DELETE /events/{eventId}/meeting-sync", h.g(h.meetingUnlink), admin)
}

func remoteEventID(r *http.Request) (int, error) {
	id, err := strconv.Atoi(r.PathValue("remoteEventId"))
	if err != nil || id <= 0 {
		return 0, httpx.NotFound("no AUFPV meeting %q", r.PathValue("remoteEventId"))
	}
	return id, nil
}

// meetingErr turns sync failures into plain-word problems.
func meetingErr(err error) error {
	var he *HTTPError
	switch {
	case errors.Is(err, ErrNotLinked):
		return httpx.Conflict("not-linked", "Sign in with AUFPV first.")
	case errors.Is(err, ErrMeetingNotLinked):
		return httpx.NotFound("This event isn’t synced with an AUFPV meeting.")
	case errors.Is(err, ErrMeetingLinked):
		return httpx.Conflict("meeting-linked", "%s", err.Error())
	case errors.Is(err, ErrMeetingMoved):
		return httpx.Conflict("changed-again", "AUFPV changed the meeting again — check the new list of changes.")
	case errors.Is(err, ErrNothingIncoming):
		return httpx.Conflict("nothing-to-apply", "There are no changes from AUFPV to apply.")
	case errors.As(err, &he) && he.Status == http.StatusNotFound:
		return httpx.NotFound("AUFPV doesn’t have that meeting (it may have been removed).")
	case errors.As(err, &he), isNetErr(err):
		return upstream(err)
	}
	return err
}

func (h *handlers) meetingSetups(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	out, err := h.s.MeetingSetups(r.Context())
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, out)
	return nil
}

type meetingTarget struct {
	EventID *core.ID `json:"eventId,omitempty"`
}

func (h *handlers) meetingPreview(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id, err := remoteEventID(r)
	if err != nil {
		return err
	}
	var b meetingTarget
	if err := httpx.DecodeOptional(r, &b); err != nil {
		return err
	}
	pv, err := h.s.PreviewMeeting(r.Context(), id, b.EventID)
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, pv)
	return nil
}

func (h *handlers) meetingApply(w http.ResponseWriter, r *http.Request) error {
	if err := platformID(r); err != nil {
		return err
	}
	id, err := remoteEventID(r)
	if err != nil {
		return err
	}
	var b meetingTarget
	if err := httpx.DecodeOptional(r, &b); err != nil {
		return err
	}
	st, err := h.s.ApplyMeeting(r.Context(), id, b.EventID)
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, st)
	return nil
}

func (h *handlers) meetingState(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	st, err := h.s.MeetingState(r.Context(), ev)
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, st)
	return nil
}

func (h *handlers) meetingApplyIncoming(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	var b struct {
		Version int `json:"version"`
	}
	if err := httpx.DecodeOptional(r, &b); err != nil {
		return err
	}
	st, err := h.s.ApplyIncoming(r.Context(), ev, b.Version)
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, st)
	return nil
}

func (h *handlers) meetingResolve(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	var b struct {
		Keep string `json:"keep"`
	}
	if err := httpx.Decode(r, &b); err != nil {
		return err
	}
	var is httpx.Issues
	is.Required("/keep", b.Keep)
	is.OneOf("/keep", b.Keep, "mine", "aufpv")
	if err := is.Err(); err != nil {
		return err
	}
	st, err := h.s.ResolveConflict(r.Context(), ev, b.Keep)
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, st)
	return nil
}

func (h *handlers) meetingCheck(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	st, err := h.s.CheckMeeting(r.Context(), ev, 0)
	if err != nil {
		return meetingErr(err)
	}
	httpx.OK(w, st)
	return nil
}

func (h *handlers) meetingUnlink(w http.ResponseWriter, r *http.Request) error {
	ev, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	if err := h.s.UnlinkMeeting(r.Context(), ev); err != nil {
		return meetingErr(err)
	}
	httpx.NoContent(w)
	return nil
}
