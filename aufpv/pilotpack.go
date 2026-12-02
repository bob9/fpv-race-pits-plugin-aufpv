package aufpv

import (
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
)

// pilotPackPath is the club site's pilot pack export (AUFPV's own route name).
const pilotPackPath = "/admin/export/trackside-pack/"

// MaxPilotPackBytes bounds a downloaded pilot pack.
const MaxPilotPackBytes = 200 << 20

// PilotPack downloads the pilot pack zip (photos, paste list, names, heats)
// for a remote meeting.
func (c *Client) PilotPack(ctx context.Context, remoteEventID string) ([]byte, error) {
	b, err := c.pilotPackFrom(ctx, clubPilotPackPath(remoteEventID))
	if err == nil || !isNotFound(err) {
		return b, err
	}
	// An older club website: only its admin export (which needs a browser sign-in).
	return c.pilotPackFrom(ctx, pilotPackPath+url.PathEscape(remoteEventID))
}

// clubPilotPackPath is the laptop-key route for a club event's pilot pack.
func clubPilotPackPath(id string) string {
	return "/dronedash/v2/events/" + url.PathEscape(id) + "/pilot-pack"
}

func isNotFound(err error) bool {
	var he *HTTPError
	return errors.As(err, &he) && he.Status == http.StatusNotFound
}

func (c *Client) pilotPackFrom(ctx context.Context, path string) ([]byte, error) {
	req, err := c.newRequest(ctx, http.MethodGet, path, nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("Accept", "application/zip")
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, replyError(resp)
	}
	if ct := resp.Header.Get("Content-Type"); ct != "" && !strings.Contains(ct, "zip") && !strings.Contains(ct, "octet-stream") {
		// A sign-in page instead of the zip: the laptop key isn't allowed to export.
		return nil, &HTTPError{Status: http.StatusForbidden, Body: "not a zip (" + ct + ")"}
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, MaxPilotPackBytes+1))
	if err != nil {
		return nil, err
	}
	if len(b) > MaxPilotPackBytes {
		return nil, fmt.Errorf("pilot pack is larger than %d MB", MaxPilotPackBytes>>20)
	}
	return b, nil
}

// FetchPilotPack downloads the pilot pack for a local event. remoteEventID
// may be empty: the event's AUFPV link decides. It implements
// imports.FetchPilotPack.
func (s *Service) FetchPilotPack(ctx context.Context, eventID core.ID, remoteEventID string) ([]byte, error) {
	st, err := s.load(ctx)
	if err != nil {
		return nil, err
	}
	c := s.client(st)
	if c == nil {
		return nil, httpx.Conflict("not-linked", "Sign in with AUFPV first (Settings → Website & sharing), or download the pilot pack from AUFPV and drop it here.")
	}
	if remoteEventID == "" {
		links, err := s.EventLinks(ctx, eventID)
		if err != nil {
			return nil, err
		}
		for _, l := range links {
			if l.PlatformID != PlatformID {
				continue
			}
			// The club event it was set up from has the registrations; older links only know the meeting.
			if l.ClubEventID != nil && *l.ClubEventID != "" {
				remoteEventID = *l.ClubEventID
			} else if l.RemoteEventID != nil && *l.RemoteEventID != "" {
				remoteEventID = *l.RemoteEventID
			}
		}
	}
	if remoteEventID == "" {
		return nil, httpx.Conflict("not-linked", "Pick the AUFPV meeting for this event first (Settings → Website & sharing), or drop the pilot pack file here.")
	}
	b, err := c.PilotPack(ctx, remoteEventID)
	if err != nil {
		if IsUnauthorized(err) || isForbidden(err) {
			return nil, httpx.NewProblem(http.StatusBadGateway, "upstream-refused", "AUFPV didn't allow the download",
				"Download the pilot pack from your club site (Events → Export) and drop it here instead.")
		}
		var he *HTTPError
		if asHTTPError(err, &he) && he.Status == http.StatusNotFound {
			return nil, httpx.NotFound("AUFPV has no meeting %s.", remoteEventID)
		}
		return nil, err
	}
	return b, nil
}

func isForbidden(err error) bool {
	var he *HTTPError
	return asHTTPError(err, &he) && he.Status == http.StatusForbidden
}

func asHTTPError(err error, target **HTTPError) bool { return errors.As(err, target) }
