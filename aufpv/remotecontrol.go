package aufpv

// Remote control from the AUFPV website: AUFPV's transport for race control from a website (internal/sitecontrol
// carries the commands out, keeps the log and the switches). A race director on the club site pushes a bracket's
// (or an event's time-trial) rounds and heats to the race laptop and runs the heats from the bracket page, race
// control on a phone or the race-day deck. The website queues commands; this long-polls them, has sitecontrol carry
// each out, acks the result, and reports every few seconds what the laptop can do and what is running.
//
//	status  POST {base}/dronedash/v2/ft-control/status   RemoteStatus          → 200 | 404 (older website)
//	poll    GET  {base}/dronedash/v2/ft-commands?wait=25&event=<event id>      → 200 {commands:[…]} | 204
//	ack     POST {base}/dronedash/v2/ft-commands/ack     {results:[…]}
//
// (AUFPV's remote-control wire types
// and the bracket page's push handlers.) Every command is carried out at most
// once: a redelivered command (lost ack) is acked with its first result.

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
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/sitecontrol"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// Website paths (the website's names, kept verbatim).
const (
	remoteStatusPath   = "/dronedash/v2/ft-control/status"
	remoteCommandsPath = "/dronedash/v2/ft-commands"
)

// SiteName is AUFPV's name in the command log.
const SiteName = "aufpv"

// The remote-control wire types are sitecontrol's (the website speaks the same protocol as fpv-race-pits' own).
type (
	RemoteRace          = sitecontrol.RemoteRace
	RemoteStatus        = sitecontrol.RemoteStatus
	RemoteCommand       = sitecontrol.RemoteCommand
	RemoteCommandResult = sitecontrol.RemoteCommandResult
	RemoteCommandRecord = sitecontrol.CommandRecord
	RacePayload         = sitecontrol.RacePayload
	SeatPayload         = sitecontrol.SeatPayload
	RenamePayload       = sitecontrol.RenamePayload
	SyncMeetingPayload  = sitecontrol.SyncMeetingPayload
	MeetingPlan         = sitecontrol.MeetingPlan
	PlanPilot           = sitecontrol.PlanPilot
	PlanRound           = sitecontrol.PlanRound
	PlanRace            = sitecontrol.PlanRace
	PlanSeat            = sitecontrol.PlanSeat
	SyncResult          = sitecontrol.SyncResult
	SyncAction          = sitecontrol.SyncAction
)

// Remote command types (website → laptop).
const (
	CmdSyncMeeting    = sitecontrol.CmdSyncMeeting
	CmdRenameRound    = sitecontrol.CmdRenameRound
	CmdSelectRace     = sitecontrol.CmdSelectRace
	CmdStartRace      = sitecontrol.CmdStartRace
	CmdStopRace       = sitecontrol.CmdStopRace
	CmdCancelStart    = sitecontrol.CmdCancelStart
	CmdResetRace      = sitecontrol.CmdResetRace
	CmdNextRace       = sitecontrol.CmdNextRace
	CmdPrevRace       = sitecontrol.CmdPrevRace
	CmdSeatPilot      = sitecontrol.CmdSeatPilot
	CmdUnseatPilot    = sitecontrol.CmdUnseatPilot
	CmdStageRace      = sitecontrol.CmdStageRace
	CmdConfirmResults = sitecontrol.CmdConfirmResults
	CmdReopenResults  = sitecontrol.CmdReopenResults
)

type remoteCommandsResponse struct {
	Commands []RemoteCommand `json:"commands"`
}

type remoteAck struct {
	Results []RemoteCommandResult `json:"results"`
}

// SiteControl is the race control from websites this AUFPV link carries commands to.
func (s *Service) SiteControl() *sitecontrol.Service { return s.sc }

// siteCtx passes the reader's language (during a request) to sitecontrol; otherwise it writes in the club's.
func (s *Service) siteCtx(ctx context.Context) context.Context {
	if l, ok := ctx.Value(langKey{}).(string); ok && l != "" {
		return sitecontrol.WithLanguage(ctx, l)
	}
	return ctx
}

// RemoteStatusNow is what this laptop would report right now.
func (s *Service) RemoteStatusNow(ctx context.Context) RemoteStatus {
	return s.sc.Status(s.siteCtx(ctx))
}

// ApplyRemoteCommand carries out one command from AUFPV (at most once per id) and returns its result.
func (s *Service) ApplyRemoteCommand(ctx context.Context, cmd RemoteCommand) RemoteCommandResult {
	return s.sc.Apply(s.siteCtx(ctx), SiteName, cmd)
}

// RemoteCommandLog lists received commands (from every website), newest first.
func (s *Service) RemoteCommandLog(ctx context.Context) ([]RemoteCommandRecord, error) {
	return s.sc.Log(ctx)
}

func (s *Service) publishRemote() {
	s.d.Bus.Publish("sync.status", map[string]any{"platformId": PlatformID, "remote": true})
}

// PostRemoteStatus reports the laptop's state to the website.
func (c *Client) PostRemoteStatus(ctx context.Context, st RemoteStatus) error {
	body, _ := json.Marshal(st)
	req, err := c.newRequest(ctx, http.MethodPost, remoteStatusPath, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode == http.StatusNotFound || resp.StatusCode == http.StatusMethodNotAllowed {
		return sitecontrol.ErrWebsiteTooOld
	}
	if resp.StatusCode >= 300 {
		return replyError(resp)
	}
	return nil
}

// RemoteCommands long-polls for commands for an event (wait ≤ 25 s).
func (c *Client) RemoteCommands(ctx context.Context, wait int, event string) ([]RemoteCommand, error) {
	q := url.Values{"wait": {strconv.Itoa(wait)}, "event": {event}}
	req, err := c.newRequest(ctx, http.MethodGet, remoteCommandsPath+"?"+q.Encode(), nil)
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
	case http.StatusNotFound, http.StatusMethodNotAllowed:
		return nil, sitecontrol.ErrWebsiteTooOld
	case http.StatusOK:
	default:
		return nil, replyError(resp)
	}
	var cr remoteCommandsResponse
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&cr); err != nil {
		return nil, fmt.Errorf("decode remote commands: %w", err)
	}
	return cr.Commands, nil
}

// AckRemoteCommands reports results.
func (c *Client) AckRemoteCommands(ctx context.Context, results []RemoteCommandResult) error {
	body, _ := json.Marshal(remoteAck{Results: results})
	req, err := c.newRequest(ctx, http.MethodPost, remoteCommandsPath+"/ack", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 300 {
		return replyError(resp)
	}
	return nil
}

// remoteStatusLoop reports the laptop's state every RemoteEvery while linked
// (immediately after a command). A website without remote control (404) is
// asked again after five minutes.
func (s *Service) remoteStatusLoop(ctx context.Context) {
	for ctx.Err() == nil {
		changed := s.linkChanged()
		wait := s.opt.RemoteEvery
		switch err := s.ReportRemoteOnce(ctx); {
		case errors.Is(err, sitecontrol.ErrWebsiteTooOld):
			wait = 5 * time.Minute
		case errors.Is(err, ErrNotLinked):
			wait = 30 * time.Second
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-s.remoteKick:
		case <-time.After(wait):
		}
	}
}

// ReportRemoteOnce posts the laptop's state to the website now.
// ErrNotLinked when not linked (or switched off); a website without remote
// control answers sitecontrol.ErrWebsiteTooOld (IsWebsiteTooOld).
func (s *Service) ReportRemoteOnce(ctx context.Context) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	if !st.linked() || !st.Enabled || st.Rejected {
		return ErrNotLinked
	}
	rs := s.RemoteStatusNow(ctx)
	perr := s.client(st).PostRemoteStatus(ctx, rs)
	s.remoteMu.Lock()
	s.remoteLast, s.remoteLastAt = rs, s.now()
	switch {
	case errors.Is(perr, sitecontrol.ErrWebsiteTooOld):
		s.remoteWebsite = "too-old"
	case perr != nil:
		s.remoteWebsite = "offline"
		s.remoteErr = perr.Error()
	default:
		s.remoteWebsite, s.remoteErr = "ok", ""
	}
	s.remoteMu.Unlock()
	return perr
}

// IsWebsiteTooOld reports the website answering 404 to a new endpoint.
func IsWebsiteTooOld(err error) bool { return sitecontrol.IsWebsiteTooOld(err) }

func (s *Service) kickRemoteStatus() {
	select {
	case s.remoteKick <- struct{}{}:
	default:
	}
}

// RemotePollOnce long-polls for commands for the active event once, carries
// them out and acks them.
func (s *Service) RemotePollOnce(ctx context.Context, wait int) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	c := s.client(st)
	if c == nil {
		return ErrNotLinked
	}
	a, err := store.GetActiveEvent(ctx, s.d.Store)
	if err != nil || a.EventID == core.NilID {
		return sitecontrol.ErrNoActiveEvent
	}
	cmds, err := c.RemoteCommands(ctx, wait, a.EventID.String())
	if err != nil {
		return err
	}
	if len(cmds) == 0 {
		return nil
	}
	results := make([]RemoteCommandResult, 0, len(cmds))
	ids := make([]int64, 0, len(cmds))
	for _, cmd := range cmds {
		results = append(results, s.ApplyRemoteCommand(ctx, cmd))
		ids = append(ids, cmd.ID)
	}
	if err := c.AckRemoteCommands(ctx, results); err != nil {
		s.log.Warn("aufpv: remote ack", "err", err)
	} else {
		s.sc.MarkAcked(ctx, SiteName, ids)
	}
	s.kickRemoteStatus()
	return nil
}

func (s *Service) remotePollLoop(ctx context.Context) {
	backoff := time.Second
	for ctx.Err() == nil {
		changed := s.linkChanged()
		st, err := s.load(ctx)
		if err != nil || !st.linked() || !st.Enabled || st.Rejected {
			select {
			case <-ctx.Done():
				return
			case <-changed:
			case <-time.After(30 * time.Second):
			}
			continue
		}
		pctx, cancel := context.WithCancel(ctx)
		go func() {
			select {
			case <-changed:
				cancel()
			case <-pctx.Done():
			}
		}()
		err = s.RemotePollOnce(pctx, s.opt.PollWait)
		cancel()
		if err == nil {
			backoff = time.Second
			if s.opt.PollWait == 0 {
				// Tests poll without waiting: don't spin.
				select {
				case <-ctx.Done():
					return
				case <-time.After(50 * time.Millisecond):
				}
			}
			continue
		}
		if ctx.Err() != nil {
			return
		}
		pause := backoff
		switch {
		case errors.Is(err, sitecontrol.ErrWebsiteTooOld):
			pause = 5 * time.Minute
		case errors.Is(err, sitecontrol.ErrNoActiveEvent):
			pause = 5 * time.Second
		default:
			if backoff *= 2; backoff > 30*time.Second {
				backoff = 30 * time.Second
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-time.After(pause):
		}
	}
}

// ---- API view ----------------------------------------------------------------------

// RemoteControlView is GET /platforms/aufpv/remote-control.
type RemoteControlView struct {
	Linked        bool                  `json:"linked"`
	RemoteControl bool                  `json:"remoteControl"`
	MarshalRelay  bool                  `json:"marshalRelay"`
	DeckRelay     bool                  `json:"deckRelay"`
	Website       string                `json:"website"` // ok | too-old | offline | unknown
	LastError     *string               `json:"lastError"`
	ReportedAt    *time.Time            `json:"reportedAt"`
	Status        RemoteStatus          `json:"status"`
	Commands      []RemoteCommandRecord `json:"commands"`
	Marshal       RelayView             `json:"marshal"`
	Deck          RelayView             `json:"deck"`
}

// RelayView is the state of one website relay (marshal, deck).
type RelayView struct {
	Website string     `json:"website"` // ok | too-old | offline | unknown
	SeenAt  *time.Time `json:"seenAt"`
	Handled int        `json:"handled"`
	Last    string     `json:"last,omitempty"`
}

// RemoteControl is the remote-control status the Website & sharing page shows.
func (s *Service) RemoteControl(ctx context.Context) (RemoteControlView, error) {
	st, err := s.load(ctx)
	if err != nil {
		return RemoteControlView{}, err
	}
	cmds, err := s.RemoteCommandLog(ctx)
	if err != nil {
		return RemoteControlView{}, err
	}
	if len(cmds) > 20 {
		cmds = cmds[:20]
	}
	sw := s.sc.Switches(ctx)
	out := RemoteControlView{Linked: st.linked(), RemoteControl: sw.RemoteControl, MarshalRelay: sw.MarshalRelay,
		DeckRelay: sw.DeckRelay, Commands: cmds, Status: s.RemoteStatusNow(ctx)}
	if out.Commands == nil {
		out.Commands = []RemoteCommandRecord{}
	}
	s.remoteMu.Lock()
	out.Website = s.remoteWebsite
	if !s.remoteLastAt.IsZero() {
		at := s.remoteLastAt
		out.ReportedAt = &at
	}
	if s.remoteErr != "" {
		e := s.remoteErr
		out.LastError = &e
	}
	out.Marshal = s.marshalView
	out.Deck = s.deckView
	s.remoteMu.Unlock()
	if out.Website == "" {
		out.Website = "unknown"
	}
	if out.Marshal.Website == "" {
		out.Marshal.Website = "unknown"
	}
	if out.Deck.Website == "" {
		out.Deck.Website = "unknown"
	}
	return out, nil
}
