// Package dto converts the domain model (internal/core) to and from the REST
// API's JSON shapes (api/openapi.yaml): durations become integer
// milliseconds in fields ending Ms, zero times become null, and unset ids
// become null. Features share these so every endpoint renders an object the
// same way.
package dto

import (
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// Ms converts a duration to integer milliseconds.
func Ms(d time.Duration) int64 { return d.Milliseconds() }

// MsPtr is Ms, nil for zero.
func MsPtr(d time.Duration) *int64 {
	if d == 0 {
		return nil
	}
	v := d.Milliseconds()
	return &v
}

// Dur converts milliseconds to a duration.
func Dur(ms int64) time.Duration { return time.Duration(ms) * time.Millisecond }

// TimePtr returns nil for the zero time.
func TimePtr(t time.Time) *time.Time {
	if t.IsZero() {
		return nil
	}
	return &t
}

// IDPtr returns nil for the nil id.
func IDPtr(id core.ID) *core.ID {
	if id == core.NilID {
		return nil
	}
	return &id
}

// IDOr returns *p or the nil id.
func IDOr(p *core.ID) core.ID {
	if p == nil {
		return core.NilID
	}
	return *p
}

// StrPtr returns nil for "".
// BoolPtr returns a pointer to b.
func BoolPtr(b bool) *bool { return &b }

func StrPtr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

// Channel is the API Channel.
type Channel struct {
	ID          core.ID `json:"id"`
	Number      int     `json:"number"`
	Band        string  `json:"band"`
	Prefix      string  `json:"prefix,omitempty"`
	Frequency   int     `json:"frequency"`
	DisplayName string  `json:"displayName"`
	ShortName   string  `json:"shortName"`
	BandType    string  `json:"bandType"`
}

// FromChannel converts a channel.
func FromChannel(c core.Channel) Channel {
	out := Channel{ID: c.ID, Number: c.Number, Band: c.Band.String(), Frequency: c.Frequency,
		DisplayName: c.DisplayName, ShortName: ChannelShort(c), BandType: c.BandType().String()}
	if c.Prefix != 0 {
		out.Prefix = string(c.Prefix)
	}
	if out.DisplayName == "" {
		out.DisplayName = c.BandChannelText()
	}
	return out
}

// ChannelShort is the compact label used on screens: "R1", "F4", "ZR1"
// (HDZero), "DO3" (DJI O3), "WR5" (Walksnail). It is the channel table's
// band-channel text, so a mixed collection (Raceband R1 next to HDZero R1)
// still shows a different label per channel. The spoken form is
// core.Channel.SpokenBandLetter + number.
func ChannelShort(c core.Channel) string {
	if c.Band == core.BandNone {
		return "—"
	}
	return c.BandChannelText()
}

// ChannelPtr looks a channel up by id (nil when unknown).
func ChannelPtr(id core.ID) *Channel {
	c, ok := core.ChannelByID(id)
	if !ok {
		return nil
	}
	ch := FromChannel(c)
	return &ch
}

// laneColors are the default channel colours by lane/position.
var laneColors = []string{"#FF3B30", "#34C759", "#007AFF", "#FFCC00", "#AF52DE", "#FF9500", "#5AC8FA", "#FF2D55"}

// LaneColor returns a default colour for a 0-based lane.
func LaneColor(i int) string {
	if i < 0 {
		i = 0
	}
	return laneColors[i%len(laneColors)]
}

// ChannelColor returns the event's colour for channel id (falling back to
// the default colour of the channel's place in the event's channel set, and
// to the 0-based seat only when the channel isn't in the set).
func ChannelColor(ev *core.Event, id core.ID, seat int) string {
	if ev != nil {
		for i, c := range ev.Channels {
			if c == id && i < len(ev.ChannelColors) && ev.ChannelColors[i] != "" {
				return ev.ChannelColors[i]
			}
		}
	}
	return LaneColor(ColorIndex(ev, id, seat) - 1)
}

// ColorIndex is the colour (1–8, the theme's var(--lane-N)) a pilot flies in:
// colour follows the video channel, so it is the channel's place in the
// event's channel set. Only when the channel isn't in the set (or there is no
// event) does it fall back to the 0-based seat in the heat. Every screen that
// colours a pilot uses this, so a pilot looks the same everywhere.
func ColorIndex(ev *core.Event, channelID core.ID, seat int) int {
	if ev != nil && channelID != core.NilID {
		for i, c := range ev.Channels {
			if c == channelID {
				if len(ev.ChannelLanes) == len(ev.Channels) && ev.ChannelLanes[i] >= 1 && ev.ChannelLanes[i] <= 8 {
					return ev.ChannelLanes[i]
				}
				return i%8 + 1
			}
		}
	}
	if seat < 0 {
		seat = 0
	}
	return seat%8 + 1
}
