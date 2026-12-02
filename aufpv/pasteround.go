package aufpv

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/bus"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/deps"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/dto"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/pilots"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/registrations"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/rounds"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/store"
)

// AUFPV bracket "Paste Round": the bracket page copies a round as a JSON
// array of races, each with its bracket race id once and its seats (callsign,
// bracket pilot id, VTX channel label; blank seats keep lane alignment):
//
//	[{"externalRaceId":812,"pilots":[{"name":"Nova","externalPilotId":31,"channel":"R1"},{"name":"","channel":"R3"}]}]
//
// (AUFPV's bracket pages). The API
// body wraps it as {races, roundName, classId}; both forms are accepted. The
// ExternalIDs are kept on the heats and pilots so finished heats route back
// into the bracket through the snapshot push.

// PastePilot is one seat.
type PastePilot struct {
	Name            string `json:"name"`
	ExternalPilotID int    `json:"externalPilotId,omitempty"`
	Channel         string `json:"channel,omitempty"`
}

// PasteRace is one heat.
type PasteRace struct {
	ExternalRaceID int          `json:"externalRaceId,omitempty"`
	Pilots         []PastePilot `json:"pilots"`
}

// PasteRound is PasteRoundImport.
type PasteRound struct {
	Races     []PasteRace `json:"races"`
	RoundName string      `json:"roundName,omitempty"`
	ClassID   *core.ID    `json:"classId,omitempty"`
}

// ParsePasteRound reads either the API body or the bare clipboard array.
func ParsePasteRound(body []byte) (PasteRound, error) { return parsePasteRoundIn(i18n.Source, body) }

// parsePasteRoundIn is ParsePasteRound with its problems in lang.
func parsePasteRoundIn(lang string, body []byte) (PasteRound, error) {
	body = bytes.TrimSpace(body)
	var pr PasteRound
	if len(body) == 0 {
		return pr, httpx.Validation(httpx.FieldIssue{Field: "/races", Message: "Paste the round from the AUFPV bracket page", Code: "required"})
	}
	dec := func(v any) error {
		d := json.NewDecoder(bytes.NewReader(body))
		d.DisallowUnknownFields()
		return d.Decode(v)
	}
	if body[0] == '[' {
		if err := dec(&pr.Races); err != nil {
			return pr, httpx.Validation(httpx.FieldIssue{Field: "/races", Message: i18n.T(lang, "That isn’t AUFPV Paste Round data: {error}", "error", err.Error()), Code: "invalid"})
		}
	} else if err := dec(&pr); err != nil {
		return pr, httpx.Validation(httpx.FieldIssue{Field: "", Message: i18n.T(lang, "That isn’t AUFPV Paste Round data: {error}", "error", err.Error()), Code: "invalid"})
	}
	var is httpx.Issues
	if len(pr.Races) == 0 {
		is.Add("/races", "has no heats")
	}
	if len(pr.Races) > 200 {
		is.Add("/races", "has too many heats (200 at most)")
	}
	for i, r := range pr.Races {
		named := 0
		for j, p := range r.Pilots {
			if strings.TrimSpace(p.Name) != "" {
				named++
			}
			if len(p.Name) > 64 {
				is.Add(fmt.Sprintf("/races/%d/pilots/%d/name", i, j), "is too long")
			}
		}
		if len(r.Pilots) > 16 {
			is.Add(fmt.Sprintf("/races/%d/pilots", i), "has more than 16 seats")
		}
		if named == 0 {
			is.Add(fmt.Sprintf("/races/%d/pilots", i), "has no pilots")
		}
	}
	return pr, is.Err()
}

// ImportMatch is the API ImportMatch.
type ImportMatch struct {
	Kind      string   `json:"kind"`
	PilotID   *core.ID `json:"pilotId"`
	PilotName *string  `json:"pilotName"`
	Score     float64  `json:"score"`
}

// ImportPilotRow is the API ImportPilotRow (fields paste-round can fill).
type ImportPilotRow struct {
	Callsign        string      `json:"callsign"`
	ExternalPilotID *int        `json:"externalPilotId"`
	Match           ImportMatch `json:"match"`
	ProposedAction  string      `json:"proposedAction"`
	VTXChannel      *string     `json:"vtxChannel"`
	ChannelID       *core.ID    `json:"channelId"`
	Changes         []any       `json:"changes"`
}

// ImportGroupPilot is a seat in a detected heat.
type ImportGroupPilot struct {
	Callsign        string   `json:"callsign"`
	ExternalPilotID *int     `json:"externalPilotId"`
	Channel         *string  `json:"channel"`
	ChannelID       *core.ID `json:"channelId"`
}

// ImportGroup is a heat in the paste.
type ImportGroup struct {
	Name           string             `json:"name"`
	ExternalRaceID *int               `json:"externalRaceId"`
	Session        *string            `json:"session"`
	Pilots         []ImportGroupPilot `json:"pilots"`
}

// ImportWarning is a problem found in the paste.
type ImportWarning struct {
	Code     string  `json:"code"`
	Message  string  `json:"message"`
	Callsign *string `json:"callsign"`
	Line     *int    `json:"line"`
}

// ImportCounts summarises a preview.
type ImportCounts struct {
	Pilots  int `json:"pilots"`
	Matched int `json:"matched"`
	Fuzzy   int `json:"fuzzy"`
	New     int `json:"new"`
	Photos  int `json:"photos"`
	Groups  int `json:"groups"`
	Events  int `json:"events"`
}

// ImportResult says what a commit did.
type ImportResult struct {
	CreatedPilotIDs []core.ID       `json:"createdPilotIds"`
	UpdatedPilotIDs []core.ID       `json:"updatedPilotIds"`
	RegisteredCount int             `json:"registeredCount"`
	PhotosUpdated   int             `json:"photosUpdated"`
	RoundID         *core.ID        `json:"roundId"`
	RaceIDs         []core.ID       `json:"raceIds"`
	EventIDs        []core.ID       `json:"eventIds"`
	Warnings        []ImportWarning `json:"warnings"`
}

// ImportPreview is the API ImportPreview for source "paste-round".
type ImportPreview struct {
	ID               string           `json:"id"`
	Source           string           `json:"source"`
	EventID          *core.ID         `json:"eventId"`
	Status           string           `json:"status"`
	CreatedAt        time.Time        `json:"createdAt"`
	ExpiresAt        time.Time        `json:"expiresAt"`
	Counts           ImportCounts     `json:"counts"`
	Pilots           []ImportPilotRow `json:"pilots"`
	Groups           []ImportGroup    `json:"groups"`
	ChannelsDetected []core.ID        `json:"channelsDetected"`
	Warnings         []ImportWarning  `json:"warnings"`
	Result           *ImportResult    `json:"result"`
	RoundName        string           `json:"roundName,omitempty"`
}

// pasteImport is a stored preview with what is needed to commit it.
type pasteImport struct {
	Preview ImportPreview `json:"preview"`
	Paste   PasteRound    `json:"paste"`
}

// ImportCommitRequest is the API commit body.
type ImportCommitRequest struct {
	CreatePilots           *bool            `json:"createPilots,omitempty"`
	UpdatePhotos           *bool            `json:"updatePhotos,omitempty"`
	UpdateNames            *bool            `json:"updateNames,omitempty"`
	RegisterForEvent       *bool            `json:"registerForEvent,omitempty"`
	ClassID                *core.ID         `json:"classId,omitempty"`
	CreateRound1FromGroups *bool            `json:"createRound1FromGroups,omitempty"`
	ApplyChannels          *bool            `json:"applyChannels,omitempty"`
	KeepExternalIDs        *bool            `json:"keepExternalIds,omitempty"`
	EventIDs               []core.ID        `json:"eventIds,omitempty"`
	Overrides              []ImportOverride `json:"overrides,omitempty"`
}

// ImportOverride is a per-row decision.
type ImportOverride struct {
	Callsign string   `json:"callsign"`
	PilotID  *core.ID `json:"pilotId,omitempty"`
	Create   bool     `json:"create,omitempty"`
	Skip     bool     `json:"skip,omitempty"`
}

func boolOr(p *bool, def bool) bool {
	if p == nil {
		return def
	}
	return *p
}

// normName folds a callsign for fuzzy matching ("Pip-Squeak" ≈ "pip squeak").
func normName(s string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(s) {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r)
		}
	}
	return b.String()
}

// matchPilot finds a pilot by bracket id, then callsign, then folded callsign.
func matchPilot(all []core.Pilot, name string, ext int) ImportMatch {
	pick := func(kind string, p core.Pilot, score float64) ImportMatch {
		id, n := p.ID, p.Name
		return ImportMatch{Kind: kind, PilotID: &id, PilotName: &n, Score: score}
	}
	if ext > 0 {
		for _, p := range all {
			if p.ExternalID == ext {
				return pick("external-id", p, 1)
			}
		}
	}
	var exact, fuzzy []core.Pilot
	for _, p := range all {
		switch {
		case strings.EqualFold(strings.TrimSpace(p.Name), strings.TrimSpace(name)):
			exact = append(exact, p)
		case normName(p.Name) != "" && normName(p.Name) == normName(name):
			fuzzy = append(fuzzy, p)
		}
	}
	switch {
	case len(exact) == 1:
		return pick("exact", exact[0], 1)
	case len(exact) > 1:
		m := pick("ambiguous", exact[0], 0.5)
		return m
	case len(fuzzy) == 1:
		return pick("fuzzy", fuzzy[0], 0.9)
	case len(fuzzy) > 1:
		return pick("ambiguous", fuzzy[0], 0.4)
	}
	return ImportMatch{Kind: "none"}
}

// resolveChannel maps a label like "R7" to a channel, preferring the event's.
func resolveChannel(ev core.Event, label string) (core.Channel, bool) {
	label = strings.ToUpper(strings.TrimSpace(label))
	if label == "" {
		return core.Channel{}, false
	}
	for _, id := range ev.Channels {
		if c, ok := core.ChannelByID(id); ok && strings.ToUpper(c.BandChannelText()) == label {
			return c, true
		}
	}
	var found []core.Channel
	for _, c := range core.AllChannels() {
		if strings.ToUpper(c.BandChannelText()) == label {
			found = append(found, c)
		}
	}
	for _, c := range found {
		if c.Band == core.BandRaceband || c.Band == core.BandFatshark {
			return c, true
		}
	}
	if len(found) > 0 {
		return found[0], true
	}
	return core.Channel{}, false
}

// PreviewPasteRound builds (but does not store) the preview of a paste.
func PreviewPasteRound(ctx context.Context, st *store.Store, eventID core.ID, pr PasteRound, now time.Time) (ImportPreview, error) {
	ev, err := st.GetEvent(ctx, eventID)
	if err != nil {
		return ImportPreview{}, err
	}
	all, err := st.ListPilots(ctx)
	if err != nil {
		return ImportPreview{}, err
	}
	evID := eventID
	pv := ImportPreview{ID: core.NewID().String(), Source: "paste-round", EventID: &evID, Status: "preview", CreatedAt: now,
		ExpiresAt: now.Add(time.Hour), Pilots: []ImportPilotRow{}, Groups: []ImportGroup{}, ChannelsDetected: []core.ID{},
		Warnings: []ImportWarning{}, RoundName: strings.TrimSpace(pr.RoundName)}
	lang := requestLang(ctx)
	warn := func(code, msg string, callsign string) {
		w := ImportWarning{Code: code, Message: msg}
		if callsign != "" {
			w.Callsign = &callsign
		}
		pv.Warnings = append(pv.Warnings, w)
	}
	seen := map[string]int{} // folded callsign → row index
	chSeen := map[core.ID]bool{}
	for i, r := range pr.Races {
		g := ImportGroup{Name: fmt.Sprintf("Heat %d", i+1), Pilots: []ImportGroupPilot{}}
		if r.ExternalRaceID > 0 {
			x := r.ExternalRaceID
			g.ExternalRaceID = &x
		} else {
			warn("no-external-race-id", i18n.T(lang, "Heat {n} has no bracket race id — its result won’t route back to the bracket.", "n", i+1), "")
		}
		for _, p := range r.Pilots {
			name := strings.TrimSpace(p.Name)
			gp := ImportGroupPilot{Callsign: name}
			if p.ExternalPilotID > 0 {
				x := p.ExternalPilotID
				gp.ExternalPilotID = &x
			}
			if p.Channel != "" {
				lbl := strings.TrimSpace(p.Channel)
				gp.Channel = &lbl
				if c, ok := resolveChannel(ev, lbl); ok {
					id := c.ID
					gp.ChannelID = &id
					if !chSeen[id] {
						chSeen[id] = true
						pv.ChannelsDetected = append(pv.ChannelsDetected, id)
					}
				} else {
					if name == "" {
						warn("unknown-channel", i18n.T(lang, "Channel “{channel}” isn’t a channel fpv-race-pits knows — the empty seat gets the heat’s free channel.", "channel", lbl), name)
					} else {
						warn("unknown-channel", i18n.T(lang, "Channel “{channel}” isn’t a channel fpv-race-pits knows — {pilot} gets the heat’s free channel.", "channel", lbl, "pilot", name), name)
					}
				}
			}
			g.Pilots = append(g.Pilots, gp)
			if name == "" {
				continue
			}
			key := normName(name)
			if idx, dup := seen[key]; dup {
				if gp.ExternalPilotID != nil && pv.Pilots[idx].ExternalPilotID == nil {
					pv.Pilots[idx].ExternalPilotID = gp.ExternalPilotID
				}
				continue
			}
			m := matchPilot(all, name, p.ExternalPilotID)
			row := ImportPilotRow{Callsign: name, ExternalPilotID: gp.ExternalPilotID, Match: m, VTXChannel: gp.Channel,
				ChannelID: gp.ChannelID, Changes: []any{}}
			switch m.Kind {
			case "none":
				row.ProposedAction = "create"
				pv.Counts.New++
			case "ambiguous":
				row.ProposedAction = "link"
				warn("ambiguous", i18n.T(lang, "More than one pilot is called “{callsign}” — check the match.", "callsign", name), name)
			case "fuzzy":
				row.ProposedAction = "link"
				pv.Counts.Fuzzy++
			default:
				row.ProposedAction = "link"
				pv.Counts.Matched++
			}
			if m.PilotID != nil && gp.ExternalPilotID != nil {
				for _, ex := range all {
					if ex.ID == *m.PilotID && ex.ExternalID != *gp.ExternalPilotID {
						row.Changes = append(row.Changes, map[string]any{"field": "externalId", "from": ex.ExternalID, "to": *gp.ExternalPilotID})
					}
				}
			}
			seen[key] = len(pv.Pilots)
			pv.Pilots = append(pv.Pilots, row)
		}
		pv.Groups = append(pv.Groups, g)
	}
	pv.Counts.Pilots = len(pv.Pilots)
	pv.Counts.Groups = len(pv.Groups)
	return pv, nil
}

// ErrImportCommitted / ErrImportExpired are commit failures.
var (
	ErrImportCommitted = errors.New("this import was already committed")
	ErrImportExpired   = errors.New("this preview expired — paste the round again")
)

// CommitPasteRound applies a preview: creates or links pilots (keeping their
// bracket ids), registers them for the event, and creates the round with one
// heat per pasted race (bracket race id as the heat's ExternalID, seats on
// their pasted channels). Exported so another importer can reuse it.
func CommitPasteRound(ctx context.Context, d deps.Deps, pv ImportPreview, pr PasteRound, req ImportCommitRequest) (ImportResult, error) {
	if pv.EventID == nil {
		return ImportResult{}, httpx.BadRequest("the import has no event")
	}
	eventID := *pv.EventID
	ev, err := d.Store.GetEvent(ctx, eventID)
	if err != nil {
		return ImportResult{}, err
	}
	res := ImportResult{CreatedPilotIDs: []core.ID{}, UpdatedPilotIDs: []core.ID{}, RaceIDs: []core.ID{}, EventIDs: []core.ID{eventID},
		Warnings: []ImportWarning{}}
	keepExt := boolOr(req.KeepExternalIDs, true)
	createPilots := boolOr(req.CreatePilots, true)
	applyChannels := boolOr(req.ApplyChannels, true)
	classID := req.ClassID
	if classID == nil {
		classID = pr.ClassID
	}
	overrides := map[string]ImportOverride{}
	for _, o := range req.Overrides {
		overrides[normName(o.Callsign)] = o
	}
	ps := pilots.New(d)
	pilotFor := map[string]core.ID{} // folded callsign → pilot
	for _, row := range pv.Pilots {
		key := normName(row.Callsign)
		o, hasO := overrides[key]
		var id core.ID
		switch {
		case hasO && o.Skip:
			continue
		case hasO && o.PilotID != nil:
			id = *o.PilotID
			if _, err := d.Store.GetPilot(ctx, id); err != nil {
				return ImportResult{}, httpx.Validation(httpx.FieldIssue{Field: "/overrides", Message: "unknown pilot for " + row.Callsign})
			}
		case !(hasO && o.Create) && row.Match.PilotID != nil && row.Match.Kind != "none":
			id = *row.Match.PilotID
		default:
			if !createPilots && !(hasO && o.Create) {
				cs := row.Callsign
				res.Warnings = append(res.Warnings, ImportWarning{Code: "skipped", Message: cs + " isn’t on file and wasn’t created.", Callsign: &cs})
				continue
			}
			in := dto.Pilot{Name: row.Callsign}
			if keepExt && row.ExternalPilotID != nil {
				in.ExternalID = *row.ExternalPilotID
			}
			p, err := ps.Create(ctx, in)
			if err != nil {
				return ImportResult{}, fmt.Errorf("create %s: %w", row.Callsign, err)
			}
			id = p.ID
			res.CreatedPilotIDs = append(res.CreatedPilotIDs, id)
		}
		pilotFor[key] = id
		if keepExt && row.ExternalPilotID != nil {
			p, err := d.Store.GetPilot(ctx, id)
			if err == nil && p.ExternalID != *row.ExternalPilotID {
				if err := ps.SetExternalID(ctx, id, *row.ExternalPilotID); err != nil {
					return ImportResult{}, err
				}
				if !containsID(res.CreatedPilotIDs, id) {
					res.UpdatedPilotIDs = append(res.UpdatedPilotIDs, id)
				}
			}
		}
	}

	// Seats: pasted channel when known, else a free event channel by lane.
	evChannels := ev.Channels
	if len(evChannels) == 0 {
		for _, c := range core.DefaultChannels() {
			evChannels = append(evChannels, c.ID)
		}
	}
	type seat struct {
		pilot   core.ID
		channel core.ID
		lane    int
	}
	heats := make([][]seat, len(pr.Races))
	firstChannel := map[core.ID]core.ID{}
	for i, r := range pv.Groups {
		used := map[core.ID]bool{}
		for _, gp := range r.Pilots {
			if gp.ChannelID != nil && applyChannels {
				used[*gp.ChannelID] = true
			}
		}
		for lane, gp := range r.Pilots {
			id, ok := pilotFor[normName(gp.Callsign)]
			if gp.Callsign == "" || !ok {
				continue
			}
			ch := core.NilID
			if applyChannels && gp.ChannelID != nil {
				ch = *gp.ChannelID
			}
			if ch == core.NilID {
				if lane < len(evChannels) && !used[evChannels[lane]] {
					ch = evChannels[lane]
				} else {
					for _, c := range evChannels {
						if !used[c] {
							ch = c
							break
						}
					}
				}
				used[ch] = true
			}
			heats[i] = append(heats[i], seat{pilot: id, channel: ch, lane: lane + 1})
			if _, ok := firstChannel[id]; !ok {
				firstChannel[id] = ch
			}
		}
	}

	if boolOr(req.RegisterForEvent, true) {
		regs := registrations.New(d)
		existing, err := regs.List(ctx, eventID)
		if err != nil {
			return ImportResult{}, err
		}
		have := map[core.ID]bool{}
		for _, r := range existing {
			have[r.PilotID] = true
		}
		for _, row := range pv.Pilots {
			id, ok := pilotFor[normName(row.Callsign)]
			if !ok || have[id] {
				continue
			}
			have[id] = true
			b := registrations.Body{PilotID: &id, Source: "aufpv"}
			if classID != nil {
				b.ClassIDs = &[]core.ID{*classID}
			}
			if ch, ok := firstChannel[id]; ok && ch != core.NilID {
				b.ChannelID = &ch
			}
			if _, err := regs.Create(ctx, eventID, b); err != nil {
				cs := row.Callsign
				res.Warnings = append(res.Warnings, ImportWarning{Code: "not-registered", Message: cs + " couldn’t be registered: " + err.Error(), Callsign: &cs})
				continue
			}
			res.RegisteredCount++
		}
	}

	if boolOr(req.CreateRound1FromGroups, true) {
		rs := rounds.New(d)
		rb := rounds.RoundBody{ClassID: classID}
		if name := strings.TrimSpace(pv.RoundName); name != "" {
			rb.Name = &name
		}
		rd, err := rs.CreateRound(ctx, eventID, rb)
		if err != nil {
			return ImportResult{}, fmt.Errorf("create round: %w", err)
		}
		rid := rd.ID
		res.RoundID = &rid
		for i, r := range pr.Races {
			num := i + 1
			seats := []rounds.RacePilotInput{}
			for _, s := range heats[i] {
				seats = append(seats, rounds.RacePilotInput{PilotID: s.pilot, ChannelID: s.channel, Lane: s.lane})
			}
			body := rounds.RaceBody{RoundID: &rid, Number: &num, Pilots: &seats}
			if r.ExternalRaceID > 0 {
				x := r.ExternalRaceID
				body.ExternalID = &x
			}
			rc, err := rs.CreateRace(ctx, eventID, body)
			if err != nil {
				return ImportResult{}, fmt.Errorf("create heat %d: %w", num, err)
			}
			res.RaceIDs = append(res.RaceIDs, rc.ID)
		}
	}
	return res, nil
}

func containsID(ids []core.ID, id core.ID) bool {
	for _, x := range ids {
		if x == id {
			return true
		}
	}
	return false
}

// CreatePasteImport parses and stores a preview (POST …/imports/paste-round).
func (s *Service) CreatePasteImport(ctx context.Context, eventID core.ID, body []byte) (ImportPreview, error) {
	pr, err := parsePasteRoundIn(requestLang(ctx), body)
	if err != nil {
		return ImportPreview{}, err
	}
	pv, err := PreviewPasteRound(ctx, s.d.Store, eventID, pr, s.now())
	if err != nil {
		return ImportPreview{}, err
	}
	if err := s.imports.Put(ctx, pv.ID, eventID.String(), pasteImport{Preview: pv, Paste: pr}); err != nil {
		return ImportPreview{}, err
	}
	s.d.Bus.PublishScoped("import.updated", bus.Scope{EventID: eventID.String()}, pv)
	return pv, nil
}

// PasteImport returns a stored preview (marked expired once past its time).
func (s *Service) PasteImport(ctx context.Context, id string) (ImportPreview, error) {
	im, err := s.imports.Get(ctx, id)
	if err != nil {
		return ImportPreview{}, err
	}
	if im.Preview.Status == "preview" && s.now().After(im.Preview.ExpiresAt) {
		im.Preview.Status = "expired"
	}
	return im.Preview, nil
}

// CommitPasteImport commits a stored preview.
func (s *Service) CommitPasteImport(ctx context.Context, id string, req ImportCommitRequest) (ImportPreview, error) {
	im, err := s.imports.Get(ctx, id)
	if err != nil {
		return ImportPreview{}, err
	}
	switch {
	case im.Preview.Status == "committed" || im.Preview.Status == "committing":
		return im.Preview, ErrImportCommitted
	case im.Preview.Status == "discarded" || s.now().After(im.Preview.ExpiresAt):
		return im.Preview, ErrImportExpired
	}
	if _, err := s.imports.Update(ctx, id, func(v *pasteImport) error {
		if v.Preview.Status != "preview" {
			return ErrImportCommitted
		}
		v.Preview.Status = "committing"
		return nil
	}); err != nil {
		return ImportPreview{}, err
	}
	res, cerr := CommitPasteRound(ctx, s.d, im.Preview, im.Paste, req)
	out, err := s.imports.Update(ctx, id, func(v *pasteImport) error {
		if cerr != nil {
			v.Preview.Status = "failed"
			v.Preview.Warnings = append(v.Preview.Warnings, ImportWarning{Code: "commit-failed", Message: cerr.Error()})
			return nil
		}
		v.Preview.Status, v.Preview.Result = "committed", &res
		return nil
	})
	if err != nil {
		return ImportPreview{}, err
	}
	scope := bus.Scope{}
	if out.Preview.EventID != nil {
		scope.EventID = out.Preview.EventID.String()
	}
	s.d.Bus.PublishScoped("import.updated", scope, out.Preview)
	if cerr != nil {
		return out.Preview, cerr
	}
	return out.Preview, nil
}

// DiscardPasteImport drops an uncommitted preview.
func (s *Service) DiscardPasteImport(ctx context.Context, id string) error {
	_, err := s.imports.Update(ctx, id, func(v *pasteImport) error {
		if v.Preview.Status == "committed" {
			return ErrImportCommitted
		}
		v.Preview.Status = "discarded"
		return nil
	})
	return err
}
