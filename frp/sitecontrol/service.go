package sitecontrol

// Service is race control from websites as the plugin sees it: the app carries out the commands (and answers the
// marshal, Stream Deck and booth relays) behind /site-control; AUFPV only carries the messages to and from its
// website (remotecontrol.go, relays.go).

import (
	"context"
	"sync"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/streamdeck"
)

// ChangedTopic is published by the app when a website's command has run or the switches changed.
const ChangedTopic = "site-control.changed"

// Switches are what websites may do on this laptop.
type Switches struct {
	RemoteControl bool `json:"remoteControl"`
	ConfirmOnStop bool `json:"confirmOnStop"`
	MarshalRelay  bool `json:"marshalRelay"`
	DeckRelay     bool `json:"deckRelay"`
}

// Service calls the app's /site-control.
type Service struct {
	h  frp.Host
	mu sync.Mutex
	on []func()
}

// New is race control from websites over h.
func New(h frp.Host) *Service { return &Service{h: h} }

// WithLanguage is ctx asking for answers in lang.
func WithLanguage(ctx context.Context, lang string) context.Context { return frp.WithLang(ctx, lang) }

// OnChange calls fn after a website's command has run and after the switches change (Changed is called by the
// plugin when the app announces ChangedTopic).
func (s *Service) OnChange(fn func()) {
	s.mu.Lock()
	s.on = append(s.on, fn)
	s.mu.Unlock()
}

// Changed runs the OnChange functions.
func (s *Service) Changed() {
	s.mu.Lock()
	fns := append([]func(){}, s.on...)
	s.mu.Unlock()
	for _, fn := range fns {
		fn()
	}
}

// Switches are the laptop's switches (all on when they can't be read: as the app's defaults).
func (s *Service) Switches(ctx context.Context) Switches {
	sw := Switches{RemoteControl: true, ConfirmOnStop: true, MarshalRelay: true, DeckRelay: true}
	_ = s.h.API(ctx, "GET", "/site-control", nil, &sw)
	return sw
}

// SetSwitches changes the switches.
func (s *Service) SetSwitches(ctx context.Context, p SwitchesPatch) (Switches, error) {
	var sw Switches
	return sw, s.h.API(ctx, "PATCH", "/site-control", p, &sw)
}

// Status is race control now, as a website shows it.
func (s *Service) Status(ctx context.Context) RemoteStatus {
	var st RemoteStatus
	_ = s.h.API(ctx, "GET", "/site-control/status", nil, &st)
	return st
}

// Log is the commands websites sent, newest first.
func (s *Service) Log(ctx context.Context) ([]CommandRecord, error) {
	var page struct {
		Items []CommandRecord `json:"items"`
	}
	err := s.h.API(ctx, "GET", "/site-control/log?limit=500", nil, &page)
	return page.Items, err
}

// Apply carries out one command from site (at most once per site and command id).
func (s *Service) Apply(ctx context.Context, site string, cmd RemoteCommand) RemoteCommandResult {
	var out struct {
		Results []RemoteCommandResult `json:"results"`
	}
	err := s.h.API(ctx, "POST", "/site-control/commands", map[string]any{"site": site, "commands": []RemoteCommand{cmd}}, &out)
	if err != nil || len(out.Results) == 0 {
		msg := "fpv-race-pits couldn't carry out the command"
		if err != nil {
			msg = err.Error()
		}
		return RemoteCommandResult{ID: cmd.ID, OK: false, Detail: msg}
	}
	return out.Results[0]
}

// MarkAcked records that site was told the outcome of these commands.
func (s *Service) MarkAcked(ctx context.Context, site string, ids []int64) {
	_ = s.h.API(ctx, "POST", "/site-control/log/acked", map[string]any{"site": site, "ids": ids}, nil)
}

// MarshalStatus is the marshal relay's status (false: switched off, or this laptop can't marshal).
func (s *Service) MarshalStatus(ctx context.Context) (MarshalRelayStatus, bool) {
	var st MarshalRelayStatus
	if err := s.h.API(ctx, "GET", "/site-control/relays/marshal/status", nil, &st); err != nil {
		return MarshalRelayStatus{}, false
	}
	return st, true
}

// AnswerMarshal answers a marshal page request.
func (s *Service) AnswerMarshal(ctx context.Context, rq MarshalRequest) MarshalResult {
	var res MarshalResult
	if err := s.h.API(ctx, "POST", "/site-control/relays/marshal", rq, &res); err != nil {
		return MarshalResult{OK: false, Detail: err.Error()}
	}
	return res
}

// DeckStatus is the Stream Deck relay's status (false: switched off, or no deck here).
func (s *Service) DeckStatus(ctx context.Context) (streamdeck.AgentStatus, bool) {
	var st streamdeck.AgentStatus
	if err := s.h.API(ctx, "GET", "/site-control/relays/deck/status", nil, &st); err != nil {
		return streamdeck.AgentStatus{}, false
	}
	return st, true
}

// RunDeckJob presses an imported Stream Deck key.
func (s *Service) RunDeckJob(ctx context.Context, job streamdeck.Job) DeckJobResult {
	var res DeckJobResult
	if err := s.h.API(ctx, "POST", "/site-control/relays/deck", map[string]any{"job": job}, &res); err != nil {
		return DeckJobResult{OK: false, Detail: err.Error()}
	}
	return res
}

// BoothReport is the commentary booth's report (false: no booth on this laptop).
func (s *Service) BoothReport(ctx context.Context) (BoothReport, bool) {
	var rep BoothReport
	if err := s.h.API(ctx, "GET", "/site-control/relays/booth", nil, &rep); err != nil {
		return BoothReport{}, false
	}
	return rep, true
}

// BoothCue hands the booth one cue.
func (s *Service) BoothCue(ctx context.Context, c BoothCue) error {
	var out struct {
		Results []struct {
			OK     bool   `json:"ok"`
			Detail string `json:"detail"`
		} `json:"results"`
	}
	if err := s.h.API(ctx, "POST", "/site-control/relays/booth/cues", map[string]any{"cues": []BoothCue{c}}, &out); err != nil {
		return err
	}
	if len(out.Results) > 0 && !out.Results[0].OK {
		return &frp.APIError{Status: 409, Detail: out.Results[0].Detail}
	}
	return nil
}
