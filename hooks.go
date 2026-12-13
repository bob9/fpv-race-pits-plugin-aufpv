package main

// What the app wired into the built-in AUFPV service, over the app's REST API: its pilot book, pilots' photos and Up
// Now clips, whether a heat is racing, staged imports (pilot packs), the paired club website's AUFPV connection, and
// the commentator's facts about each pilot.

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"maps"
	"mime/multipart"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/imports"
)

// wire gives the service what the app gave the built-in.
func wire(h frp.Host, svc *aufpv.Service) {
	svc.Pilots = pilotBook{h}
	svc.Photos = photos{h}
	svc.Clips = clips{h}
	svc.Importer = importer{h}
	svc.Racing = racing(h)
	svc.Website = website(h)
	svc.OnClubSite = onClubSite(h)
	svc.OnClubRegistrations = func(ctx context.Context, eventID core.ID) ([]string, []string, error) {
		r, err := svc.SyncClubPack(ctx, eventID)
		return r.Added, r.ToCheck, err
	}
}

// ---- pilots -------------------------------------------------------------------------------------------------------

type pilotBook struct{ h frp.Host }

func (b pilotBook) All(ctx context.Context) ([]dto.Pilot, error) {
	return frp.ListAll[dto.Pilot](ctx, b.h, "/pilots")
}

func (b pilotBook) Get(ctx context.Context, id core.ID) (dto.Pilot, error) {
	var p dto.Pilot
	err := b.h.API(ctx, "GET", "/pilots/"+id.String(), nil, &p)
	return p, err
}

// Create adds a club member's pilot: name, first and last name, video system, goggles, channel and links.
func (b pilotBook) Create(ctx context.Context, in dto.Pilot) (dto.Pilot, error) {
	body := map[string]any{"name": in.Name}
	if in.FirstName != "" {
		body["firstName"] = in.FirstName
	}
	if in.LastName != "" {
		body["lastName"] = in.LastName
	}
	if in.ExternalID != 0 {
		body["externalId"] = in.ExternalID
	}
	if in.VideoSystem != "" {
		body["videoSystem"] = in.VideoSystem
	}
	if in.GogglesDirect {
		body["gogglesDirect"] = true
	}
	if in.PreferredChannelID != nil {
		body["preferredChannelId"] = *in.PreferredChannelID
	}
	if in.TimingSensitivityPercent != 0 {
		body["timingSensitivityPercent"] = in.TimingSensitivityPercent
	}
	if len(in.Links) > 0 {
		body["links"] = in.Links
	}
	var p dto.Pilot
	err := b.h.API(ctx, "POST", "/pilots", body, &p)
	return p, err
}

// Update changes what patch sets; its links are merged into the pilot's.
func (b pilotBook) Update(ctx context.Context, id core.ID, patch aufpv.PilotPatch) (dto.Pilot, error) {
	body := map[string]any{}
	set := func(k string, v any, ok bool) {
		if ok {
			body[k] = v
		}
	}
	set("firstName", deref(patch.FirstName), patch.FirstName != nil)
	set("lastName", deref(patch.LastName), patch.LastName != nil)
	set("videoSystem", deref(patch.VideoSystem), patch.VideoSystem != nil)
	set("pronunciation", deref(patch.Pronunciation), patch.Pronunciation != nil)
	if patch.GogglesDirect != nil {
		body["gogglesDirect"] = *patch.GogglesDirect
	}
	if patch.PreferredChannelID != nil {
		body["preferredChannelId"] = *patch.PreferredChannelID
	}
	if len(patch.Links) > 0 {
		cur, err := b.Get(ctx, id)
		if err != nil {
			return dto.Pilot{}, err
		}
		links := maps.Clone(cur.Links)
		if links == nil {
			links = map[string]string{}
		}
		maps.Copy(links, patch.Links)
		body["links"] = links
	}
	var p dto.Pilot
	if len(body) == 0 {
		return b.Get(ctx, id)
	}
	err := b.h.API(ctx, "PATCH", "/pilots/"+id.String(), body, &p)
	return p, err
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

// ---- photos and clips ---------------------------------------------------------------------------------------------

type photos struct{ h frp.Host }

// HasPhoto: a pilot with a picture here keeps it (true when it can't tell).
func (p photos) HasPhoto(ctx context.Context, id core.ID) bool {
	var doc struct {
		Photo  json.RawMessage `json:"photo"`
		Avatar json.RawMessage `json:"avatar"`
	}
	if err := p.h.API(ctx, "GET", "/pilots/"+id.String()+"/media", nil, &doc); err != nil {
		return true
	}
	return !isNull(doc.Photo) || !isNull(doc.Avatar)
}

func isNull(r json.RawMessage) bool { return len(r) == 0 || string(r) == "null" }

// SetPhoto gives a pilot a club member's photo, recorded as a club import (source) a picture chosen here replaces.
func (p photos) SetPhoto(ctx context.Context, id core.ID, data []byte, fileName, source string) error {
	body, ct, err := form(nil, map[string]file{"file": {fileName, data}})
	if err != nil {
		return err
	}
	return p.h.APIRaw(ctx, "PUT", "/pilots/"+id.String()+"/media/photo?source="+source, ct, body, nil)
}

type clips struct{ h frp.Host }

func (c clips) ClipOrigin(ctx context.Context, id core.ID) (string, string, bool) {
	var o struct {
		Has    bool   `json:"has"`
		From   string `json:"from"`
		SHA256 string `json:"sha256"`
	}
	if err := c.h.API(ctx, "GET", "/pilots/"+id.String()+"/media/clip", nil, &o); err != nil {
		return "", "", false
	}
	return o.SHA256, o.From, o.Has
}

func (c clips) PutKeyedClip(ctx context.Context, id core.ID, webm, poster []byte, sum, from string) error {
	files := map[string]file{"clip": {"clip.webm", webm}}
	if len(poster) > 0 {
		files["poster"] = file{"poster.jpg", poster}
	}
	body, ct, err := form(map[string]string{"keyed": "true", "from": from, "sha256": sum}, files)
	if err != nil {
		return err
	}
	return c.h.APIRaw(ctx, "PUT", "/pilots/"+id.String()+"/media/clip", ct, body, nil)
}

// RemoveClip takes away a clip that came from AUFPV (one made here since is kept).
func (c clips) RemoveClip(ctx context.Context, id core.ID) error {
	err := c.h.API(ctx, "DELETE", "/pilots/"+id.String()+"/media/clip?from=aufpv", nil, nil)
	if frp.IsNotFound(err) {
		return nil
	}
	return err
}

type file struct {
	name string
	data []byte
}

// form is a multipart/form-data body of fields and files.
func form(fields map[string]string, files map[string]file) ([]byte, string, error) {
	var buf bytes.Buffer
	w := multipart.NewWriter(&buf)
	for k, v := range fields {
		if err := w.WriteField(k, v); err != nil {
			return nil, "", err
		}
	}
	for k, f := range files {
		fw, err := w.CreateFormFile(k, f.name)
		if err != nil {
			return nil, "", err
		}
		if _, err := fw.Write(f.data); err != nil {
			return nil, "", err
		}
	}
	if err := w.Close(); err != nil {
		return nil, "", err
	}
	return buf.Bytes(), w.FormDataContentType(), nil
}

// ---- racing, imports, the club website ----------------------------------------------------------------------------

// racing reports a heat on the line or running (club members are refreshed only between heats).
func racing(h frp.Host) func() bool {
	return func() bool {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		var st struct {
			Phase string `json:"phase"`
		}
		if err := h.API(ctx, "GET", "/race-control", nil, &st); err != nil {
			return false
		}
		switch st.Phase {
		case "staged", "armed", "running", "paused", "finishing":
			return true
		}
		return false
	}
}

type importer struct{ h frp.Host }

func (i importer) Stage(ctx context.Context, eventID core.ID, in imports.Staged) (imports.Preview, error) {
	var pv imports.Preview
	err := i.h.API(ctx, "POST", "/events/"+eventID.String()+"/imports/staged", in, &pv)
	if err != nil && stripMultiGPIDs(&in) {
		// fpv-race-pits before 2.0.0-beta.309 refuses the MultiGP pilot IDs (an unknown field): the pilots still come in.
		pv = imports.Preview{}
		err = i.h.API(ctx, "POST", "/events/"+eventID.String()+"/imports/staged", in, &pv)
	}
	return pv, err
}

// stripMultiGPIDs takes the MultiGP pilot IDs out of a staged import (true: there were some).
func stripMultiGPIDs(in *imports.Staged) bool {
	had := false
	pilots := make([]imports.StagedPilot, len(in.Pilots))
	for k, p := range in.Pilots {
		had = had || p.MultiGPPilotID != ""
		p.MultiGPPilotID = ""
		pilots[k] = p
	}
	if had {
		in.Pilots = pilots
	}
	return had
}

func (i importer) CommitStaged(ctx context.Context, id core.ID, b imports.CommitBody) (imports.Preview, error) {
	var pv imports.Preview
	err := i.h.API(ctx, "POST", "/imports/"+id.String()+"/commit", b, &pv)
	return pv, err
}

func (i importer) Discard(ctx context.Context, id core.ID) error {
	err := i.h.API(ctx, "DELETE", "/imports/"+id.String(), nil, nil)
	if frp.IsNotFound(err) {
		return nil
	}
	return err
}

// website is the paired club website's AUFPV connection (nil: not paired, or the website has none).
func website(h frp.Host) func(ctx context.Context) (*aufpv.SiteLink, error) {
	return func(ctx context.Context) (*aufpv.SiteLink, error) {
		var l aufpv.SiteLink
		err := h.API(ctx, "GET", "/clubsite/integrations/aufpv", nil, &l)
		switch {
		case err == nil:
			return &l, nil
		case frp.IsNotFound(err) || frp.Status(err) == 409:
			return nil, nil
		}
		return nil, err
	}
}

// onClubSite: an event goes through the paired club website when it is published there (else the laptop posts it).
func onClubSite(h frp.Host) func(ctx context.Context, ev core.ID) bool {
	return func(ctx context.Context, ev core.ID) bool {
		var r struct {
			Paired    bool `json:"paired"`
			Published bool `json:"published"`
		}
		if err := h.API(ctx, "GET", "/clubsite/events/"+ev.String()+"/published", nil, &r); err != nil {
			return true
		}
		return !r.Paired || r.Published
	}
}

// ---- the commentator ----------------------------------------------------------------------------------------------

// pushPilotFacts keeps the commentator's facts about each pilot (website profiles, club members' cards) on the app,
// sending the whole set when it changes; they go when the plugin stops.
func pushPilotFacts(ctx context.Context, h frp.Host, svc *aufpv.Service) {
	var last map[string]string
	t := time.NewTicker(30 * time.Second)
	defer t.Stop()
	for {
		facts := svc.AllPilotFacts()
		if !maps.Equal(facts, last) {
			pctx, cancel := context.WithTimeout(ctx, 30*time.Second)
			err := h.API(pctx, "PUT", "/ai/pilot-facts/aufpv", map[string]any{"pilots": facts}, nil)
			cancel()
			if err == nil {
				last = facts
			}
		}
		select {
		case <-ctx.Done():
			dctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
			if err := h.API(dctx, "DELETE", "/ai/pilot-facts/aufpv", nil, nil); err != nil && !errors.Is(err, context.Canceled) {
				_ = err // the app forgets them when the plugin stops anyway
			}
			cancel()
			return
		case <-t.C:
		}
	}
}
