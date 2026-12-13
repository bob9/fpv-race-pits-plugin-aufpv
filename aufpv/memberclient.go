package aufpv

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strconv"
	"strings"
)

// The members, pronunciation, change feed and event calls a signed-in laptop makes (AUFPV's venue-agent API):
//
//	GET {club}/dronedash/v2/members[?since=<as_of>]                       the club's members (send as_of back as since)
//	PUT {club}/dronedash/v2/pilots/{pilot_id}/pronunciation                newest updated_at wins; a tie: the pilot's own
//	GET {club}/dronedash/v2/changes?since=<as_of>[&event=<id>…]            what changed on the site (pointers)
//	GET {club}/dronedash/v2/events?include=past                            the club's events (app_event_id when made here)
//	POST {club}/dronedash/v2/events {app_event_id,title,date…}             create (201) or update (200) by app_event_id

// WirePronunciation is how to say a callsign, as AUFPV keeps it.
type WirePronunciation struct {
	Text      string `json:"text"`
	AudioURL  string `json:"audio_url,omitempty"`
	UpdatedAt string `json:"updated_at,omitempty"`
	UpdatedBy string `json:"updated_by,omitempty"` // pilot | official
	ByName    string `json:"by_name,omitempty"`
}

// Member is one of a club's members.
type Member struct {
	PilotID          int                `json:"pilot_id"`
	Name             string             `json:"name"`
	FirstName        string             `json:"first_name"`
	LastName         string             `json:"last_name"`
	Callsign         string             `json:"callsign"`
	PhotoURL         string             `json:"photo_url"`
	Channel          string             `json:"channel"`
	VideoSystem      string             `json:"video_system"`
	GogglesDirect    bool               `json:"goggles_direct"`
	MembershipStatus string             `json:"membership_status"`
	UpNowClipURL     string             `json:"up_now_clip_url"`
	Pronunciation    *WirePronunciation `json:"pronunciation"`
	// Commentary is null when the pilot opted out ("Leave me out of commentary"): just call them by name.
	Commentary json.RawMessage `json:"commentary"`
	UpdatedAt  string          `json:"updated_at"`
	// MultiGPPilotID is the pilot's MultiGP pilot ID from their AUFPV profile ("" = none, or an older AUFPV site).
	MultiGPPilotID string `json:"multigp_pilot_id"`
}

// MembersPage is GET /dronedash/v2/members.
type MembersPage struct {
	AsOf     string   `json:"as_of"`
	PilotIDs []int    `json:"pilot_ids"`
	Members  []Member `json:"members"`
}

// ErrSignInNeeded: the call needs a signed-in person (a club key gets 403 sign_in_required), or their permission.
var ErrSignInNeeded = fmt.Errorf("sign in with AUFPV to read the club's members")

// Members reads the club's members (since "" = all).
func (c *Client) Members(ctx context.Context, since string) (MembersPage, error) {
	path := "/dronedash/v2/members"
	if since != "" {
		path += "?" + url.Values{"since": {since}}.Encode()
	}
	var out MembersPage
	if err := c.getJSON(ctx, path, &out); err != nil {
		return MembersPage{}, err
	}
	return out, nil
}

func (c *Client) getJSON(ctx context.Context, path string, out any) error {
	req, err := c.newRequest(ctx, http.MethodGet, path, nil)
	if err != nil {
		return err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return replyError(resp)
	}
	return json.NewDecoder(io.LimitReader(resp.Body, 16<<20)).Decode(out)
}

func (c *Client) sendJSON(ctx context.Context, method, path string, in, out any) (int, error) {
	body, _ := json.Marshal(in)
	req, err := c.newRequest(ctx, method, path, bytes.NewReader(body))
	if err != nil {
		return 0, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return resp.StatusCode, replyError(resp)
	}
	if out != nil {
		if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(out); err != nil {
			return resp.StatusCode, err
		}
	}
	return resp.StatusCode, nil
}

// PronunciationPut is a change made at the field.
type PronunciationPut struct {
	Text      *string `json:"text,omitempty"`
	UpdatedAt string  `json:"updated_at,omitempty"`
	// UpdatedBy/ByName: AUFPV sets them from the signed-in person; sent for a club key and relayed pilot edits.
	UpdatedBy string `json:"updated_by,omitempty"`
	ByName    string `json:"by_name,omitempty"`
}

// PronunciationResult is AUFPV's answer: applied false = a newer (or the pilot's same-time) edit is kept there.
type PronunciationResult struct {
	Applied       bool               `json:"applied"`
	Pronunciation *WirePronunciation `json:"pronunciation"`
}

// PutPronunciation sends a pronunciation change for one of the club's members.
func (c *Client) PutPronunciation(ctx context.Context, pilotID int, p PronunciationPut) (PronunciationResult, error) {
	var out PronunciationResult
	_, err := c.sendJSON(ctx, http.MethodPut, "/dronedash/v2/pilots/"+strconv.Itoa(pilotID)+"/pronunciation", p, &out)
	return out, err
}

// SiteChanges is GET /dronedash/v2/changes: pointers to what changed on the site.
type SiteChanges struct {
	AsOf   string `json:"as_of"`
	Events []struct {
		ID         int    `json:"id"`
		Title      string `json:"title"`
		Date       string `json:"date"`
		Status     string `json:"status"`
		UpdatedAt  string `json:"updated_at"`
		AppEventID string `json:"app_event_id"`
	} `json:"events"`
	Registrations []struct {
		EventID        int    `json:"event_id"`
		RegistrationID int    `json:"registration_id"`
		PilotID        *int   `json:"pilot_id"`
		Callsign       string `json:"callsign"`
		Status         string `json:"status"`
		UpdatedAt      string `json:"updated_at"`
	} `json:"registrations"`
	EventVersions []struct {
		EventID int    `json:"event_id"`
		Version string `json:"version"`
	} `json:"event_versions"`
	// Pilots are the same objects as Members; nil with PilotsWithheld when the person can't see members.
	Pilots         []Member `json:"pilots"`
	PilotsWithheld bool     `json:"pilots_withheld"`
	Brackets       []struct {
		ID        int    `json:"id"`
		EventID   int    `json:"event_id"`
		UpdatedAt string `json:"updated_at"`
	} `json:"brackets"`
	LapCorrections []struct {
		ID     int64  `json:"id"`
		Status string `json:"status"`
	} `json:"lap_corrections"`
}

// Changes reads what changed on the site since the last as_of (events: only these club events' items).
func (c *Client) Changes(ctx context.Context, since string, events []int) (SiteChanges, error) {
	q := url.Values{"since": {since}}
	for _, e := range events {
		q.Add("event", strconv.Itoa(e))
	}
	var out SiteChanges
	err := c.getJSON(ctx, "/dronedash/v2/changes?"+q.Encode(), &out)
	return out, err
}

// SiteEvent is one of the club's events as GET /dronedash/v2/events lists it.
type SiteEvent struct {
	ID         int    `json:"id"`
	Title      string `json:"title"`
	Slug       string `json:"slug"`
	Status     string `json:"status"`
	Date       string `json:"date"`
	EndDate    string `json:"end_date"`
	URL        string `json:"url"`
	AppEventID string `json:"app_event_id,omitempty"`
	// Results is how many result rows the event has (newer AUFPV; 0 = none, or an AUFPV that doesn't say).
	Results int `json:"results,omitempty"`
}

// SiteEvents lists the club's events, past ones included.
func (c *Client) SiteEvents(ctx context.Context) ([]SiteEvent, error) {
	var out struct {
		Events []SiteEvent `json:"events"`
	}
	if err := c.getJSON(ctx, "/dronedash/v2/events?include=past", &out); err != nil {
		return nil, err
	}
	return out.Events, nil
}

// CreateEventIn is POST /dronedash/v2/events: an event made in the app, sent to the club ("Send to a site").
type CreateEventIn struct {
	AppEventID  string  `json:"app_event_id"`
	Title       string  `json:"title"`
	Date        string  `json:"date"`
	EndDate     string  `json:"end_date,omitempty"`
	StartTime   string  `json:"start_time,omitempty"`
	EndTime     string  `json:"end_time,omitempty"`
	Description *string `json:"description,omitempty"`
	// Venue and Address: where it is (AUFPV uses the club's saved location of that name, else adds one).
	Venue   string `json:"venue,omitempty"`
	Address string `json:"address,omitempty"`
	// Registration: "open" lets pilots register on the club's website (AUFPV opens it only for someone who may edit
	// the club's events, else it stays closed and RegistrationNote says why); "closed"; "" = leave it (new: closed).
	Registration string `json:"registration,omitempty"`
	// MaxPilots is the pilot limit (nil: leave it; new: 50).
	MaxPilots *int `json:"max_pilots,omitempty"`
}

// CreatedEvent is its answer (Created false: it was already there and was updated).
type CreatedEvent struct {
	ID         int    `json:"id"`
	AppEventID string `json:"app_event_id"`
	Title      string `json:"title"`
	Slug       string `json:"slug"`
	Status     string `json:"status"`
	Date       string `json:"date"`
	URL        string `json:"url"`
	Created    bool   `json:"created"`
	// Registration is the event's registration there now ("" from an AUFPV that doesn't say);
	// RegistrationNote why it isn't what was asked.
	Registration     string `json:"registration,omitempty"`
	MaxPilots        int    `json:"max_pilots,omitempty"`
	RegistrationNote string `json:"registration_note,omitempty"`
}

// CreateEvent makes (or updates, by app_event_id) the club's event for an app event. Never duplicates.
func (c *Client) CreateEvent(ctx context.Context, in CreateEventIn) (CreatedEvent, error) {
	var out CreatedEvent
	status, err := c.sendJSON(ctx, http.MethodPost, "/dronedash/v2/events", in, &out)
	if err == nil && status == http.StatusCreated {
		out.Created = true
	}
	return out, err
}

// signInRequired reports AUFPV's 403 sign_in_required (a club key can't do this) or a missing permission.
func signInRequired(err error) bool {
	var he *HTTPError
	return errors.As(err, &he) && he.Status == http.StatusForbidden && strings.Contains(he.Body, "sign_in_required")
}
