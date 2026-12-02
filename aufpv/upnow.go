package aufpv

// Up Now clips. Pilots record a green-screen clip on AUFPV, which keys it to a transparent WebM for the stream's
// "Up now" graphics. For the open event this laptop keeps each pilot's clip from AUFPV, read with the laptop key
// (GET /dronedash/v2/agent-clip-manifest: the clips of the club's current meeting), so the Up Now scenes play them
// from the laptop, offline too. A clip made here is never replaced. One that came from AUFPV follows AUFPV: a new
// take replaces it, and one the pilot removed there is removed here (pilots decide where their clip is shown).

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/race"
)

// ClipStore keeps pilots' Up Now clips (the app wires it to pilot media).
type ClipStore interface {
	// ClipOrigin is a pilot's clip: its sha256 and where it came keyed from ("" = made here); has is false without one.
	ClipOrigin(ctx context.Context, pilotID core.ID) (sha256, from string, has bool)
	// PutKeyedClip stores a clip that is already keyed (transparent WebM) as ready.
	PutKeyedClip(ctx context.Context, pilotID core.ID, webm, poster []byte, sha256, from string) error
	RemoveClip(ctx context.Context, pilotID core.ID) error
}

// clipFrom marks clips that came from AUFPV.
const clipFrom = "aufpv"

// Size limits for what AUFPV sends.
const (
	maxClipBytes   = 220 << 20
	maxPosterBytes = 8 << 20
)

// ClipEntry is one pilot's clip in AUFPV's list.
type ClipEntry struct {
	Callsign string `json:"callsign"`
	URL      string `json:"url"`
	SHA256   string `json:"sha256"`
	Bytes    int64  `json:"bytes"`
	Poster   string `json:"poster,omitempty"`
}

// ErrClipsUnsupported: this AUFPV doesn't list Up Now clips.
var ErrClipsUnsupported = errors.New("this AUFPV doesn't list Up Now clips")

// Clips lists the Up Now clips of the club's current meeting. etag is the last answer's: changed is false when
// nothing changed since.
func (c *Client) Clips(ctx context.Context, etag string) (clips []ClipEntry, tag string, changed bool, err error) {
	req, err := c.newRequest(ctx, http.MethodGet, "/dronedash/v2/agent-clip-manifest", nil)
	if err != nil {
		return nil, etag, false, err
	}
	req.Header.Set("Accept", "application/json")
	if etag != "" {
		req.Header.Set("If-None-Match", etag)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, etag, false, err
	}
	defer resp.Body.Close()
	switch resp.StatusCode {
	case http.StatusNotModified:
		return nil, etag, false, nil
	case http.StatusNotFound, http.StatusMethodNotAllowed:
		return nil, "", false, ErrClipsUnsupported
	case http.StatusOK:
	default:
		return nil, etag, false, replyError(resp)
	}
	var out struct {
		Clips []ClipEntry `json:"clips"`
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 2<<20)).Decode(&out); err != nil {
		return nil, etag, false, fmt.Errorf("decode clips: %w", err)
	}
	return out.Clips, resp.Header.Get("ETag"), true, nil
}

// fetch downloads a file AUFPV names: a path on the club's address, or a full https address. The laptop key only
// goes to the club's own address.
func (c *Client) fetch(ctx context.Context, ref string, limit int64) ([]byte, error) {
	base, err := url.Parse(c.Base)
	if err != nil {
		return nil, err
	}
	u, err := base.Parse(strings.TrimSpace(ref))
	if err != nil {
		return nil, err
	}
	same := strings.EqualFold(u.Host, base.Host)
	if u.Scheme != "https" && !(same && u.Scheme == base.Scheme) {
		return nil, fmt.Errorf("refused to download %s", u.Redacted())
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
	if err != nil {
		return nil, err
	}
	req.Header.Set("User-Agent", "fpv-race-pits/"+c.Version)
	if same {
		req.Header.Set("Authorization", "Bearer "+c.Token)
	}
	resp, err := c.http().Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, replyError(resp)
	}
	b, err := io.ReadAll(io.LimitReader(resp.Body, limit+1))
	if err != nil {
		return nil, err
	}
	if int64(len(b)) > limit {
		return nil, fmt.Errorf("the file is over %d MB", limit>>20)
	}
	return b, nil
}

func sumOf(b []byte) string {
	h := sha256.Sum256(b)
	return hex.EncodeToString(h[:])
}

func callsignKey(s string) string { return strings.ToLower(strings.Join(strings.Fields(s), " ")) }

// eventPilots maps the open event's pilots (the ones its push names) by callsign.
func (s *Service) eventPilots(ctx context.Context, ev core.ID) (map[string]core.ID, error) {
	e, err := s.d.Store.GetEvent(ctx, ev)
	if err != nil {
		return nil, err
	}
	ids := map[core.ID]bool{}
	for _, pc := range e.PilotChannels {
		if pc.PilotID != core.NilID {
			ids[pc.PilotID] = true
		}
	}
	races, err := race.ScheduleOrder(ctx, s.d.Store, ev)
	if err != nil {
		return nil, err
	}
	for _, r := range races {
		for _, p := range r.Pilots {
			if p.PilotID != core.NilID {
				ids[p.PilotID] = true
			}
		}
	}
	out := map[string]core.ID{}
	for id := range ids {
		if p, err := s.d.Store.GetPilot(ctx, id); err == nil && strings.TrimSpace(p.Name) != "" {
			out[callsignKey(p.Name)] = id
		}
	}
	return out, nil
}

// SyncClips brings the open event's pilots' Up Now clips in step with AUFPV. It reports how many clips it added,
// replaced or removed. Nothing happens for another club's event, or when AUFPV doesn't list clips.
func (s *Service) SyncClips(ctx context.Context) (int, error) {
	if s.Clips == nil {
		return 0, nil
	}
	st, err := s.load(ctx)
	if err != nil || !st.linked() || !st.Enabled || st.Rejected {
		return 0, err
	}
	ev, ec := s.openEventClub(ctx)
	if ev == core.NilID || (ec.Club != "" && ec.Club != st.liveClubID()) {
		return 0, nil
	}
	key := st.liveClubID() + "\x00" + ev.String()
	s.mu.Lock()
	tag := s.clipTags[key]
	s.mu.Unlock()
	c := s.client(st)
	clips, newTag, changed, err := c.Clips(ctx, tag)
	if err != nil || !changed {
		return 0, err
	}
	pilots, err := s.eventPilots(ctx, ev)
	if err != nil {
		return 0, err
	}
	listed := map[core.ID]ClipEntry{}
	for _, cl := range clips {
		if id, ok := pilots[callsignKey(cl.Callsign)]; ok && strings.TrimSpace(cl.URL) != "" {
			listed[id] = cl
		}
	}
	n, failed := 0, false
	for _, id := range pilots {
		sum, from, has := s.Clips.ClipOrigin(ctx, id)
		cl, ok := listed[id]
		switch {
		case ok && (!has || (from == clipFrom && !strings.EqualFold(sum, cl.SHA256))):
			if err := s.takeClip(ctx, c, id, cl); err != nil {
				failed = true
				s.log.Info("aufpv: up now clip", "pilot", cl.Callsign, "err", err)
				continue
			}
			n++
		case !ok && has && from == clipFrom && len(clips) > 0:
			// The pilot removed it on AUFPV (an empty list is a club with no current meeting: nothing to go by).
			if err := s.Clips.RemoveClip(ctx, id); err == nil {
				n++
			}
		}
	}
	if !failed {
		s.mu.Lock()
		s.clipTags[key] = newTag
		s.mu.Unlock()
	}
	return n, nil
}

// takeClip downloads one pilot's clip (checked against AUFPV's sha256) and its still, and keeps them.
func (s *Service) takeClip(ctx context.Context, c *Client, pilot core.ID, cl ClipEntry) error {
	if cl.Bytes > maxClipBytes {
		return fmt.Errorf("the clip is over %d MB", maxClipBytes>>20)
	}
	webm, err := c.fetch(ctx, cl.URL, maxClipBytes)
	if err != nil {
		return err
	}
	sum := sumOf(webm)
	if cl.SHA256 != "" && !strings.EqualFold(sum, cl.SHA256) {
		return errors.New("the clip didn't arrive whole (its checksum differs)")
	}
	var poster []byte
	if strings.TrimSpace(cl.Poster) != "" {
		poster, _ = c.fetch(ctx, cl.Poster, maxPosterBytes) // the still is optional
	}
	return s.Clips.PutKeyedClip(ctx, pilot, webm, poster, sum, clipFrom)
}

// clipLoop keeps the open event's Up Now clips in step: every ClipEvery, and at once when the link or the open
// event changes. A club whose AUFPV doesn't list clips is asked again only every half hour.
func (s *Service) clipLoop(ctx context.Context) {
	for ctx.Err() == nil {
		changed := s.linkChanged()
		wait := s.opt.ClipEvery
		if s.Active() {
			if _, err := s.SyncClips(ctx); errors.Is(err, ErrClipsUnsupported) {
				wait = 30 * time.Minute
			} else if err != nil && ctx.Err() == nil {
				s.log.Debug("aufpv: up now clips", "err", err)
			}
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-s.clipKick:
		case <-time.After(wait):
		}
	}
}

// kickClips looks at the clips now (the open event changed).
func (s *Service) kickClips() {
	select {
	case s.clipKick <- struct{}{}:
	default:
	}
}
