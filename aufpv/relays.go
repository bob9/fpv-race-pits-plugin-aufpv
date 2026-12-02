package aufpv

// The AUFPV website's relays through this laptop, besides remote control
// (remotecontrol.go): AUFPV's transport, polling the website; sitecontrol answers
// (internal/sitecontrol/relay.go). Each is a loop that runs only while linked and
// while the director allows it, and that backs off for five minutes from a
// website that doesn't have the endpoint yet (404).
//
//   - Marshal relay: the website's marshal page (a saved run's signal trace
//     with draggable Enter/Exit lines) asks for the saved runs, one run, a
//     save, node levels or a level suggestion. fpv-race-pits answers from its own
//     timing — its runs, signal traces and timer nodes — through the marshal
//     service, which also writes the edit back to the timer.
//     POST {base}/dronedash/v2/rh-requests?wait=20  {timer_url,connected,problem} → 200 {requests:[{id,op,args}]} | 204
//     POST {base}/dronedash/v2/rh-results           {results:[{id,ok,detail,result}]}
//   - Deck relay: keys of an imported Stream Deck profile pressed on the
//     phone/iPad deck run here (OBS actions, web requests, multi actions).
//     POST {base}/dronedash/v2/deck-jobs?wait=20     {os,obs,allow_open} → 200 {jobs:[{id,job}]} | 204
//     POST {base}/dronedash/v2/deck-jobs/results     [{id,ok,detail}]
//   - Booth cues: the website's commentary console and race-day deck queue
//     cues (intro the next heat, wrap the last, silence) for the venue booth;
//     fpv-race-pits' own commentary booth speaks them.
//     POST {base}/dronedash/v2/booth-cues            {event,enabled,talking,aired} → 200 {cues:[…]}

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/sitecontrol"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/streamdeck"
)

// ---- client calls --------------------------------------------------------------

type marshalPoll struct {
	Requests []MarshalRequest `json:"requests"`
}

type marshalResultsPost struct {
	Results []MarshalResult `json:"results"`
}

// PollMarshal reports the timer and long-polls for marshal requests.
func (c *Client) PollMarshal(ctx context.Context, st MarshalRelayStatus, wait int) ([]MarshalRequest, error) {
	body, _ := json.Marshal(st)
	req, err := c.newRequest(ctx, http.MethodPost, fmt.Sprintf("/dronedash/v2/rh-requests?wait=%d", wait), bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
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
	var pr marshalPoll
	if err := json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&pr); err != nil {
		return nil, fmt.Errorf("decode marshal requests: %w", err)
	}
	return pr.Requests, nil
}

// PostMarshalResults answers marshal requests.
func (c *Client) PostMarshalResults(ctx context.Context, results []MarshalResult) error {
	body, _ := json.Marshal(marshalResultsPost{Results: results})
	return c.postRaw(ctx, "/dronedash/v2/rh-results", body)
}

type deckPoll struct {
	Jobs []struct {
		ID  int64          `json:"id"`
		Job streamdeck.Job `json:"job"`
	} `json:"jobs"`
}

// PollDeckJobs reports what this laptop can run and long-polls for key presses.
func (c *Client) PollDeckJobs(ctx context.Context, st streamdeck.AgentStatus, wait int) (deckPoll, error) {
	var out deckPoll
	body, _ := json.Marshal(st)
	req, err := c.newRequest(ctx, http.MethodPost, fmt.Sprintf("/dronedash/v2/deck-jobs?wait=%d", wait), bytes.NewReader(body))
	if err != nil {
		return out, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return out, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNoContent:
		return out, nil
	case http.StatusNotFound, http.StatusMethodNotAllowed:
		return out, sitecontrol.ErrWebsiteTooOld
	case http.StatusOK:
	default:
		return out, replyError(resp)
	}
	err = json.NewDecoder(io.LimitReader(resp.Body, 4<<20)).Decode(&out)
	return out, err
}

// PostDeckResults answers deck jobs (the website takes a bare array).
func (c *Client) PostDeckResults(ctx context.Context, results []DeckJobResult) error {
	body, _ := json.Marshal(results)
	return c.postRaw(ctx, "/dronedash/v2/deck-jobs/results", body)
}

// PollBoothCues reports the booth and collects pending cues.
func (c *Client) PollBoothCues(ctx context.Context, rep BoothReport) ([]BoothCue, error) {
	if rep.Aired == nil {
		rep.Aired = []BoothAiredLine{}
	}
	body, _ := json.Marshal(rep)
	req, err := c.newRequest(ctx, http.MethodPost, "/dronedash/v2/booth-cues", bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNotFound, http.StatusMethodNotAllowed:
		return nil, sitecontrol.ErrWebsiteTooOld
	case http.StatusOK:
	default:
		return nil, replyError(resp)
	}
	var out struct {
		Cues []BoothCue `json:"cues"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&out); err != nil {
		return nil, fmt.Errorf("decode booth cues: %w", err)
	}
	return out.Cues, nil
}

func (c *Client) postRaw(ctx context.Context, path string, body []byte) error {
	req, err := c.newRequest(ctx, http.MethodPost, path, bytes.NewReader(body))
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

// ---- polling (sitecontrol answers) -------------------------------------------------

// The relay wire types are sitecontrol's.
type (
	MarshalRelayStatus = sitecontrol.MarshalRelayStatus
	MarshalRequest     = sitecontrol.MarshalRequest
	MarshalResult      = sitecontrol.MarshalResult
	DeckJobResult      = sitecontrol.DeckJobResult
	BoothCue           = sitecontrol.BoothCue
	BoothReport        = sitecontrol.BoothReport
	BoothAiredLine     = sitecontrol.BoothAiredLine
)

// Marshal relay ops (the website's names).
const (
	MarshalOpEvent   = sitecontrol.MarshalOpEvent
	MarshalOpRun     = sitecontrol.MarshalOpRun
	MarshalOpSave    = sitecontrol.MarshalOpSave
	MarshalOpLevels  = sitecontrol.MarshalOpLevels
	MarshalOpSuggest = sitecontrol.MarshalOpSuggest
)

// AnswerMarshal carries out one marshal request natively (sitecontrol).
func (s *Service) AnswerMarshal(ctx context.Context, rq MarshalRequest) MarshalResult {
	return s.sc.AnswerMarshal(s.siteCtx(ctx), rq)
}

// MarshalPollOnce reports the timer, collects marshal requests and answers them.
func (s *Service) MarshalPollOnce(ctx context.Context, wait int) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	c := s.client(st)
	if c == nil {
		return ErrNotLinked
	}
	timer, ok := s.sc.MarshalStatus(ctx)
	if !ok {
		return sitecontrol.ErrRelayOff
	}
	reqs, err := c.PollMarshal(ctx, timer, wait)
	s.noteRelay(&s.marshalView, err, len(reqs), "")
	if err != nil || len(reqs) == 0 {
		return err
	}
	results := make([]MarshalResult, 0, len(reqs))
	for _, rq := range reqs {
		results = append(results, s.AnswerMarshal(ctx, rq))
	}
	last := reqs[len(reqs)-1].Op
	s.noteRelay(&s.marshalView, nil, 0, last)
	return c.PostMarshalResults(ctx, results)
}

// RunDeckJob runs one imported key press (sitecontrol).
func (s *Service) RunDeckJob(ctx context.Context, job streamdeck.Job) DeckJobResult {
	return s.sc.RunDeckJob(s.siteCtx(ctx), job)
}

// DeckPollOnce collects key presses and runs them.
func (s *Service) DeckPollOnce(ctx context.Context, wait int) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	c := s.client(st)
	if c == nil {
		return ErrNotLinked
	}
	agent, ok := s.sc.DeckStatus(ctx)
	if !ok {
		return sitecontrol.ErrRelayOff
	}
	jobs, err := c.PollDeckJobs(ctx, agent, wait)
	s.noteRelay(&s.deckView, err, len(jobs.Jobs), "")
	if err != nil || len(jobs.Jobs) == 0 {
		return err
	}
	results := make([]DeckJobResult, 0, len(jobs.Jobs))
	for _, j := range jobs.Jobs {
		r := s.RunDeckJob(ctx, j.Job)
		r.ID = j.ID
		results = append(results, r)
		s.noteRelay(&s.deckView, nil, 0, j.Job.Title)
	}
	return c.PostDeckResults(ctx, results)
}

// BoothPollOnce reports the booth and has it speak the cues the website queued.
func (s *Service) BoothPollOnce(ctx context.Context) error {
	st, err := s.load(ctx)
	if err != nil {
		return err
	}
	c := s.client(st)
	if c == nil {
		return ErrNotLinked
	}
	rep, ok := s.sc.BoothReport(ctx)
	if !ok {
		return sitecontrol.ErrRelayOff
	}
	cues, err := c.PollBoothCues(ctx, rep)
	if err != nil {
		return err
	}
	for _, cue := range cues {
		if err := s.sc.BoothCue(ctx, cue); err != nil {
			s.log.Warn("aufpv: booth cue", "kind", cue.Kind, "err", err)
		}
	}
	return nil
}

// noteRelay records a relay poll for the Website & sharing page.
func (s *Service) noteRelay(v *RelayView, err error, handled int, last string) {
	s.remoteMu.Lock()
	defer s.remoteMu.Unlock()
	now := s.now()
	switch {
	case errors.Is(err, sitecontrol.ErrWebsiteTooOld):
		v.Website = "too-old"
	case err != nil:
		v.Website = "offline"
	default:
		v.Website = "ok"
		v.SeenAt = &now
	}
	v.Handled += handled
	if strings.TrimSpace(last) != "" {
		v.Last = last
	}
}

// relayLoop runs one relay's poll until ctx ends: long polls back to back,
// errors backing off, a website without the endpoint asked again after five
// minutes, nothing while unlinked or switched off.
func (s *Service) relayLoop(ctx context.Context, poll func(context.Context) error, idle time.Duration) {
	backoff := time.Second
	for ctx.Err() == nil {
		changed := s.linkChanged()
		pctx, cancel := context.WithCancel(ctx)
		go func() {
			select {
			case <-changed:
				cancel()
			case <-pctx.Done():
			}
		}()
		err := poll(pctx)
		cancel()
		pause := idle
		switch {
		case err == nil:
			backoff = time.Second
		case ctx.Err() != nil:
			return
		case errors.Is(err, sitecontrol.ErrWebsiteTooOld):
			pause = 5 * time.Minute
		case errors.Is(err, ErrNotLinked), errors.Is(err, sitecontrol.ErrRelayOff):
			pause = 30 * time.Second
		default:
			pause = backoff
			if backoff *= 2; backoff > 30*time.Second {
				backoff = 30 * time.Second
			}
		}
		if pause <= 0 {
			continue
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-time.After(pause):
		}
	}
}

func (s *Service) linkedAndEnabled(ctx context.Context) bool {
	st, err := s.load(ctx)
	return err == nil && st.linked() && st.Enabled && !st.Rejected
}

func (s *Service) marshalRelayLoop(ctx context.Context) {
	s.relayLoop(ctx, func(c context.Context) error {
		if !s.linkedAndEnabled(c) {
			return ErrNotLinked
		}
		return s.MarshalPollOnce(c, s.relayWait())
	}, s.relayIdle())
}

func (s *Service) deckRelayLoop(ctx context.Context) {
	s.relayLoop(ctx, func(c context.Context) error {
		if !s.linkedAndEnabled(c) {
			return ErrNotLinked
		}
		return s.DeckPollOnce(c, s.relayWait())
	}, s.relayIdle())
}

func (s *Service) boothRelayLoop(ctx context.Context) {
	s.relayLoop(ctx, func(c context.Context) error {
		if !s.linkedAndEnabled(c) {
			return ErrNotLinked
		}
		return s.BoothPollOnce(c)
	}, 2*time.Second)
}

// relayWait is the long-poll wait (seconds); tests run with PollWait 0.
func (s *Service) relayWait() int {
	if s.opt.PollWait == 0 {
		return 0
	}
	return 20
}

// relayIdle is the pause between polls that returned (none with long polls).
func (s *Service) relayIdle() time.Duration {
	if s.opt.PollWait == 0 {
		return 50 * time.Millisecond
	}
	return 0
}
