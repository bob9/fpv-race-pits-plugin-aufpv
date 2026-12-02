package aufpv

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"io"
	"net/http"
	"net/url"
	"strconv"
)

// ErrSetupNotModified is a long-poll that ended with no change.
var ErrSetupNotModified = errors.New("meeting setup unchanged")

// SetupConflictError is a 412: AUFPV's copy moved on since the version the
// change was based on. Current is AUFPV's copy now.
type SetupConflictError struct {
	Message string
	Current SetupDoc
}

func (e *SetupConflictError) Error() string {
	if e.Message != "" {
		return e.Message
	}
	return i18n.T(i18n.Source, "AUFPV changed this meeting since fpv-race-pits last looked")
}

// MeetingSetups lists the club's meetings that can be set up from AUFPV.
func (c *Client) MeetingSetups(ctx context.Context) ([]SetupMeeting, error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/meeting-setups", nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, replyError(resp)
	}
	var out struct {
		Meetings []SetupMeeting `json:"meetings"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&out); err != nil {
		return nil, fmt.Errorf("decode meeting setups: %w", err)
	}
	if out.Meetings == nil {
		out.Meetings = []SetupMeeting{}
	}
	return out.Meetings, nil
}

// MeetingSetup fetches a meeting's setup. With etag set it is a conditional
// long-poll of up to wait seconds: ErrSetupNotModified when nothing changed.
func (c *Client) MeetingSetup(ctx context.Context, id int, etag string, wait int) (SetupDoc, error) {
	path := "/dronedash/v2/meeting-setups/" + strconv.Itoa(id)
	if wait > 0 {
		path += "?" + url.Values{"wait": {strconv.Itoa(wait)}}.Encode()
	}
	req, err := c.newRequest(ctx, http.MethodGet, path, nil)
	if err != nil {
		return SetupDoc{}, err
	}
	if etag != "" {
		req.Header.Set("If-None-Match", etag)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return SetupDoc{}, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNotModified:
		return SetupDoc{}, ErrSetupNotModified
	case http.StatusOK:
	default:
		return SetupDoc{}, replyError(resp)
	}
	var d SetupDoc
	if err := json.NewDecoder(io.LimitReader(resp.Body, 8<<20)).Decode(&d); err != nil {
		return SetupDoc{}, fmt.Errorf("decode meeting setup: %w", err)
	}
	return d.Clone(), nil
}

// PatchMeetingSetup sends changes made in the field, based on version
// ifMatch. A 412 comes back as *SetupConflictError.
func (c *Client) PatchMeetingSetup(ctx context.Context, id int, ifMatch string, p SetupPatch) (SetupDoc, error) {
	body, _ := json.Marshal(p)
	req, err := c.newRequest(ctx, http.MethodPatch, "/dronedash/v2/meeting-setups/"+strconv.Itoa(id), bytes.NewReader(body))
	if err != nil {
		return SetupDoc{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	if ifMatch != "" {
		req.Header.Set("If-Match", ifMatch)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return SetupDoc{}, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusOK:
	case http.StatusPreconditionFailed:
		var cf SetupConflict
		if err := json.NewDecoder(io.LimitReader(resp.Body, 8<<20)).Decode(&cf); err != nil {
			return SetupDoc{}, &HTTPError{Status: resp.StatusCode, Body: "conflict"}
		}
		return SetupDoc{}, &SetupConflictError{Message: cf.Message, Current: cf.Current.Clone()}
	default:
		return SetupDoc{}, replyError(resp)
	}
	var d SetupDoc
	if err := json.NewDecoder(io.LimitReader(resp.Body, 8<<20)).Decode(&d); err != nil {
		return SetupDoc{}, fmt.Errorf("decode meeting setup: %w", err)
	}
	return d.Clone(), nil
}
