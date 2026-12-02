package elrs

// Host is the app's goggles as a goggle source (the AUFPV plugin) uses them, over the REST API: apply the source's
// pilots and layouts, have the goggles carry out its commands, read what was delivered.

import (
	"context"
	"net/url"
	"sync"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
)

// Host calls the app's /elrs.
type Host struct {
	h       frp.Host
	mu      sync.Mutex
	matched map[string]int
}

// NewHost is the app's goggles over h.
func NewHost(h frp.Host) *Host { return &Host{h: h, matched: map[string]int{}} }

// ApplySource hands the goggles a source's config (a bind phrase typed on the laptop still wins).
func (g *Host) ApplySource(ctx context.Context, source string, cfg SourceConfig) error {
	var out struct {
		Matched int `json:"matched"`
	}
	if err := g.h.API(ctx, "PUT", "/elrs/sources/"+url.PathEscape(source), cfg, &out); err != nil {
		return err
	}
	g.mu.Lock()
	g.matched[source] = out.Matched
	g.mu.Unlock()
	return nil
}

// RunSourceCommands has the goggles carry out a source's commands, each once.
func (g *Host) RunSourceCommands(ctx context.Context, source string, cmds []SourceCommand) SourceAcks {
	var out SourceAcks
	if err := g.h.API(ctx, "POST", "/elrs/sources/"+url.PathEscape(source)+"/commands", map[string]any{"commands": cmds}, &out); err != nil {
		out.Results = make([]SourceAck, 0, len(cmds))
		for _, c := range cmds {
			out.Results = append(out.Results, SourceAck{ID: c.ID, Status: "failed", Detail: err.Error()})
		}
	}
	return out
}

// DeliveriesBetween is what the goggles delivered after after and up to before (zero: now), at most max (0: all).
func (g *Host) DeliveriesBetween(after, before time.Time, max int) []Delivery {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	var page struct {
		Items []Delivery `json:"items"`
	}
	if err := g.h.API(ctx, "GET", "/elrs/deliveries?limit=500&since="+url.QueryEscape(after.UTC().Format(time.RFC3339Nano)), nil, &page); err != nil {
		return nil
	}
	var out []Delivery
	for _, d := range page.Items {
		if !d.At.After(after) || (!before.IsZero() && d.At.After(before)) {
			continue
		}
		if max > 0 && len(out) >= max {
			break
		}
		out = append(out, d)
	}
	return out
}

// SourcePilots is how many pilots took their UID from source when it was last applied.
func (g *Host) SourcePilots(source string) int {
	g.mu.Lock()
	defer g.mu.Unlock()
	return g.matched[source]
}
