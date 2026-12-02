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
)

// The AUFPV goggle (ELRS) contract (AUFPV's venue-agent API)
// (internal/platform/elrs, the venue agent's elrs_config / elrs_commands /
// elrs_delivery):
//
//	GET  {base}/dronedash/v2/elrs-config           If-None-Match → 200 ELRSConfig | 304 | 404 (no meeting)
//	GET  {base}/dronedash/v2/elrs-commands?after&wait → 200 {commands:[…]} | 204
//	POST {base}/dronedash/v2/elrs-commands/ack     {results, backpack_connected, backpack_version, agent_version}
//	POST {base}/dronedash/v2/elrs-delivery         {messages:[…]}
//
// A 404 from the command or delivery endpoints means an older AUFPV.

// ErrELRSUnsupported means this AUFPV has no goggle endpoints.
var ErrELRSUnsupported = errors.New("this AUFPV site has no goggle endpoints")

// ELRS command types and targets.
const (
	ELRSCmdSetChannel = "set_channel"
	ELRSCmdOSDMessage = "osd_message"
	ELRSCmdClearOSD   = "clear_osd"
	ELRSCmdPing       = "ping"
	ELRSCmdTestLayout = "test_layout"

	ELRSTargetPilot = "pilot"
	ELRSTargetAll   = "all"
)

// ELRSElementPos places one element of a club-site OSD layout.
type ELRSElementPos struct {
	Enabled  bool `json:"enabled"`
	Row      int  `json:"row"`
	Col      int  `json:"col"`
	Center   bool `json:"center"`
	NumLaps  int  `json:"num_laps,omitempty"`
	HoldSecs int  `json:"hold_secs,omitempty"`
}

// ELRSLayout is a club-site OSD layout (element slugs → placement).
type ELRSLayout struct {
	Version       int                       `json:"version"`
	ShowAfterLaps int                       `json:"show_after_laps,omitempty"`
	Elements      map[string]ELRSElementPos `json:"elements"`
}

// ELRSConfigPilot is one pilot's entry: their goggle UID (12 hex) and
// layout (nil = the default layout).
type ELRSConfigPilot struct {
	UID    string      `json:"uid"`
	Layout *ELRSLayout `json:"layout,omitempty"`
}

// ELRSConfig is GET /dronedash/v2/elrs-config: pilots keyed by upper-case
// callsign; OptOut lists pilots who turned goggle messages off.
type ELRSConfig struct {
	EventID       int64                      `json:"event_id"`
	DefaultLayout ELRSLayout                 `json:"default_layout"`
	Pilots        map[string]ELRSConfigPilot `json:"pilots"`
	OptOut        []string                   `json:"opt_out,omitempty"`
}

// ELRSCommand is one queued race-director command.
type ELRSCommand struct {
	ID       int64           `json:"id"`
	Type     string          `json:"type"`
	Target   string          `json:"target"`
	Callsign string          `json:"callsign"`
	Payload  json.RawMessage `json:"payload"`
}

// ELRSSetChannel is set_channel's payload (index precomputed by AUFPV).
type ELRSSetChannel struct {
	Band    string `json:"band"`
	Channel int    `json:"channel"`
	Index   int    `json:"index"`
}

// ELRSOSDMessage is osd_message's payload.
type ELRSOSDMessage struct {
	Text       string `json:"text"`
	DurationMs int    `json:"duration_ms"`
}

// ELRSTestLayout is test_layout's payload: a self-contained preview.
type ELRSTestLayout struct {
	UID        string     `json:"uid"`
	Layout     ELRSLayout `json:"layout"`
	DurationMs int        `json:"duration_ms"`
}

// ELRSCommandAck is one command's outcome ("acked" | "failed").
type ELRSCommandAck struct {
	ID     int64  `json:"id"`
	Status string `json:"status"`
	Detail string `json:"detail,omitempty"`
}

// ELRSAckRequest acks commands and reports the venue's state.
type ELRSAckRequest struct {
	Results           []ELRSCommandAck `json:"results"`
	BackpackConnected bool             `json:"backpack_connected"`
	BackpackVersion   string           `json:"backpack_version,omitempty"`
	AgentVersion      string           `json:"agent_version,omitempty"`
}

// ELRSDeliveryMessage is one logical goggle message and its outcome.
type ELRSDeliveryMessage struct {
	SentAt       string `json:"sent_at"`
	EventSource  string `json:"event_source_id"`
	RaceSource   string `json:"race_source_id,omitempty"`
	RaceName     string `json:"race_name,omitempty"`
	Pilot        string `json:"pilot"`
	Kind         string `json:"kind"`
	Message      string `json:"message"`
	Status       string `json:"status"`
	Frames       int    `json:"frames"`
	FramesOK     int    `json:"frames_ok"`
	FramesFailed int    `json:"frames_failed"`
	Retries      int    `json:"retries"`
}

// ELRSDeliveryKinds is the closed set AUFPV accepts.
var ELRSDeliveryKinds = []string{"dvr_label", "dvr_clear", "osd_stage", "osd_go", "osd_lap", "osd_gap",
	"osd_finish", "osd_land", "osd_clear", "clock", "channel"}

// ELRSConfig fetches the pilot goggle config. It returns (nil, etag, nil)
// when nothing changed (304) or there is no config (404).
func (c *Client) ELRSConfig(ctx context.Context, etag string) (*ELRSConfig, string, error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/elrs-config", nil)
	if err != nil {
		return nil, etag, err
	}
	if etag != "" {
		req.Header.Set("If-None-Match", etag)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, etag, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNotModified, http.StatusNotFound:
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
		return nil, etag, nil
	case http.StatusOK:
	default:
		return nil, etag, replyError(resp)
	}
	var cfg ELRSConfig
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&cfg); err != nil {
		return nil, etag, fmt.Errorf("decode goggle config: %w", err)
	}
	return &cfg, resp.Header.Get("ETag"), nil
}

// ELRSCommands long-polls for commands after id (wait seconds, max 25).
func (c *Client) ELRSCommands(ctx context.Context, after int64, wait int) ([]ELRSCommand, error) {
	q := url.Values{"after": {strconv.FormatInt(after, 10)}, "wait": {strconv.Itoa(wait)}}
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/elrs-commands?"+q.Encode(), nil)
	if err != nil {
		return nil, err
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNoContent:
		return nil, nil
	case http.StatusNotFound:
		return nil, ErrELRSUnsupported
	case http.StatusOK:
	default:
		return nil, replyError(resp)
	}
	var out struct {
		Commands []ELRSCommand `json:"commands"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&out); err != nil {
		return nil, fmt.Errorf("decode goggle commands: %w", err)
	}
	return out.Commands, nil
}

// ELRSAck reports command outcomes and the backpack's state.
func (c *Client) ELRSAck(ctx context.Context, ack ELRSAckRequest) error {
	return c.postJSON(ctx, "/dronedash/v2/elrs-commands/ack", ack)
}

// ELRSDeliveries uploads finished goggle messages.
func (c *Client) ELRSDeliveries(ctx context.Context, msgs []ELRSDeliveryMessage) error {
	return c.postJSON(ctx, "/dronedash/v2/elrs-delivery", map[string]any{"messages": msgs})
}

func (c *Client) postJSON(ctx context.Context, path string, body any) error {
	raw, err := json.Marshal(body)
	if err != nil {
		return err
	}
	req, err := c.newRequest(ctx, http.MethodPost, path, bytes.NewReader(raw))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	switch {
	case resp.StatusCode == http.StatusNotFound:
		return ErrELRSUnsupported
	case resp.StatusCode >= 300:
		return replyError(resp)
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
	return nil
}
