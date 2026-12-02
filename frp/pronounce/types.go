package pronounce

import (
	"context"
	"errors"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

const ByPilot = "pilot"

const ByOfficial = "official"

// Change is a pronunciation as one place has it.
type Change struct {
	Text      string    `json:"text"`
	AudioURL  string    `json:"audioUrl,omitempty"`
	UpdatedAt time.Time `json:"updatedAt"`
	UpdatedBy string    `json:"updatedBy"` // pilot | official
	ByName    string    `json:"byName,omitempty"`
	// From is where it came from: "app" (changed here), or a site's id.
	From string `json:"from"`
}

// Wins reports whether a beats b: the newer one; on the same time the pilot's own edit beats an official's.
func Wins(a, b Change) bool {
	if b.UpdatedAt.IsZero() {
		return true
	}
	switch {
	case a.UpdatedAt.After(b.UpdatedAt):
		return true
	case a.UpdatedAt.Before(b.UpdatedAt):
		return false
	}
	return a.UpdatedBy == ByPilot && b.UpdatedBy != ByPilot
}

// ErrNotThere: a site has no such pilot (not a member of a club this laptop is signed in to there).
var ErrNotThere = errors.New("this pilot isn't on that site")

// Hub is the app's pronunciation hub as a pronunciation site (the AUFPV plugin) uses it: what changed on the site
// comes in through it, and what waited (offline) goes out again (protocol 1.2 pronunciation sites).
type Hub struct {
	h    frp.Host
	site string
}

// NewHub is the hub for the plugin's site over h.
func NewHub(h frp.Host, site string) *Hub { return &Hub{h: h, site: site} }

// FromSite records a change made on the site (the hub decides whether it is newer than what the laptop has).
func (p *Hub) FromSite(ctx context.Context, pilot core.ID, c Change) (bool, error) {
	var out struct {
		Applied bool `json:"applied"`
	}
	err := p.h.Call(ctx, "pronounce.fromSite", map[string]any{"site": p.site, "pilotId": pilot, "change": c}, &out)
	return out.Applied, err
}

// Flush sends the sites what waited (one pilot's, or everyone's with core.NilID).
func (p *Hub) Flush(ctx context.Context, pilot core.ID) {
	params := map[string]any{}
	if pilot != core.NilID {
		params["pilotId"] = pilot
	}
	_ = p.h.Call(ctx, "pronounce.flush", params, nil)
}
