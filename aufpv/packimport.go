package aufpv

// AUFPV's pilot pack (.zip), parsed here and handed to the app's imports as a staged import
// (internal/imports/staged.go), which matches the pilots, keeps the photos and commits. (AUFPV's registrations CSV
// stays a core format: the generic upload takes it too.)
//
//	POST /events/{eventId}/imports/aufpv-pilot-pack         the pack (multipart `file` or application/zip)
//	POST /events/{eventId}/imports/aufpv-pilot-pack/fetch   downloaded from the linked AUFPV event

import (
	"archive/zip"
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/csv"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"path"
	"path/filepath"
	"strings"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/imports"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/registrations"
)

// Importer is the app's imports as AUFPV's formats use them.
type Importer interface {
	Stage(ctx context.Context, eventID core.ID, in imports.Staged) (imports.Preview, error)
	CommitStaged(ctx context.Context, id core.ID, b imports.CommitBody) (imports.Preview, error)
	Discard(ctx context.Context, id core.ID) error
}

// Import limits.
const (
	maxPackBytes  = 200 << 20
	maxPhotoBytes = 20 << 20
	maxTextBytes  = 4 << 20
)

var photoExts = map[string]bool{".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true}

type pastedPilot struct {
	Name            string `json:"name"`
	ExternalPilotID int    `json:"externalPilotId,omitempty"`
	Channel         string `json:"channel,omitempty"`
}

type pastedRace struct {
	ExternalRaceID int           `json:"externalRaceId,omitempty"`
	Pilots         []pastedPilot `json:"pilots"`
}

// stagedRows collects pilots by folded callsign, keeping first-seen order.
type stagedRows struct {
	rows  []imports.StagedPilot
	index map[string]int
}

func newStagedRows() *stagedRows { return &stagedRows{index: map[string]int{}} }

func (rs *stagedRows) get(callsign string) *imports.StagedPilot {
	k := strings.ToLower(strings.TrimSpace(callsign))
	if i, ok := rs.index[k]; ok {
		return &rs.rows[i]
	}
	rs.index[k] = len(rs.rows)
	rs.rows = append(rs.rows, imports.StagedPilot{Callsign: strings.TrimSpace(callsign)})
	return &rs.rows[len(rs.rows)-1]
}

func sp(s string) *string { return &s }

// eventPool is the event's channels (what channel labels resolve to).
func (s *Service) eventPool(ctx context.Context, eventID core.ID) []core.Channel {
	ev, err := s.d.Store.GetEvent(ctx, eventID)
	if err != nil {
		return nil
	}
	return registrations.EventPool(ev)
}

// ParsePilotPack reads an AUFPV pilot pack.
func (s *Service) ParsePilotPack(ctx context.Context, eventID core.ID, data []byte, source, fileName string) (imports.Staged, error) {
	lang := requestLang(ctx)
	out := imports.Staged{Source: source, FileName: fileName, Photos: map[string][]byte{}}
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return out, httpx.NewProblem(http.StatusUnprocessableEntity, "invalid-pack", "Not a pilot pack",
			"That file isn't a zip. Download the pilot pack from AUFPV (Event → Registrations).")
	}
	pool := s.eventPool(ctx, eventID)
	rs := newStagedRows()
	type photo struct {
		callsign, sum string
		data          []byte
	}
	var photos []photo
	var pasteList, pilotsCSV, heatsCSV, readme []byte
	var roundJSON [][]byte
	var roundJSONNames []string
	for _, f := range zr.File {
		name := strings.ReplaceAll(f.Name, "\\", "/")
		if f.FileInfo().IsDir() || strings.HasPrefix(path.Base(name), ".") || strings.Contains(name, "__MACOSX") {
			continue
		}
		base := strings.ToLower(path.Base(name))
		dir := strings.ToLower(path.Dir(name))
		readAll := func(limit int64) ([]byte, error) {
			if f.UncompressedSize64 > uint64(limit) {
				return nil, i18n.Errorf("%s is too large", f.Name)
			}
			rc, err := f.Open()
			if err != nil {
				return nil, err
			}
			defer rc.Close()
			return io.ReadAll(io.LimitReader(rc, limit+1))
		}
		ext := strings.ToLower(path.Ext(base))
		switch {
		case photoExts[ext] && (dir == "pilots" || strings.HasSuffix(dir, "/pilots")):
			b, err := readAll(maxPhotoBytes)
			if err != nil {
				out.Warnings = append(out.Warnings, imports.Warning{Code: "photo-too-large", Message: i18n.Localize(lang, err)})
				continue
			}
			sum := sha256.Sum256(b)
			cs := strings.TrimSuffix(path.Base(name), path.Ext(name))
			photos = append(photos, photo{cs, fmt.Sprintf("%x", sum), b})
		case base == "pilots-paste-list.txt":
			pasteList, _ = readAll(maxTextBytes)
		case base == "pilots.csv":
			pilotsCSV, _ = readAll(maxTextBytes)
		case base == "heats.csv":
			heatsCSV, _ = readAll(maxTextBytes)
		case base == "readme.txt":
			readme, _ = readAll(maxTextBytes)
		case ext == ".json" && strings.Contains(base, "round1"):
			b, _ := readAll(maxTextBytes)
			roundJSON = append(roundJSON, b)
			roundJSONNames = append(roundJSONNames, path.Base(name))
		}
	}
	if pasteList == nil && pilotsCSV == nil && len(photos) == 0 && heatsCSV == nil && len(roundJSON) == 0 {
		return out, httpx.NewProblem(http.StatusUnprocessableEntity, "invalid-pack", "Not a pilot pack",
			"This zip has no pilots/ folder, pilots-paste-list.txt or pilots.csv.")
	}
	for _, line := range strings.Split(string(pasteList), "\n") {
		if cs := strings.TrimSpace(strings.TrimPrefix(line, "\uFEFF")); cs != "" {
			rs.get(cs)
		}
	}
	if pilotsCSV != nil {
		rows, err := readCSV(pilotsCSV)
		if err != nil {
			out.Warnings = append(out.Warnings, imports.Warning{Code: "bad-csv", Message: i18n.T(lang, "{file} couldn't be read: {error}", "file", "pilots.csv", "error", err.Error())})
		} else if len(rows) > 0 {
			h := header(rows[0])
			for _, row := range rows[1:] {
				cs := col(row, h, "callsign", "pilot name", "pilot")
				if cs == "" {
					continue
				}
				r := rs.get(cs)
				r.FirstName, r.LastName = col(row, h, "first name", "firstname", "first"), col(row, h, "last name", "lastname", "last")
				if id := strings.TrimPrefix(col(row, h, "multigp pilot id", "multigp id", "multigp"), "#"); isMultiGPID(id) {
					r.MultiGPPilotID = id
				}
			}
		}
	}
	// Placeholders: the same image used for several pilots, or listed in README.
	placeholder := map[string]bool{}
	sums := map[string]int{}
	for _, p := range photos {
		sums[p.sum]++
	}
	inPlaceholderSection := false
	for _, line := range strings.Split(string(readme), "\n") {
		t := strings.TrimSpace(line)
		low := strings.ToLower(t)
		switch {
		case strings.Contains(low, "placeholder") && !strings.HasPrefix(t, "-"):
			inPlaceholderSection = true
		case t == "" || strings.HasPrefix(t, "---") || strings.HasPrefix(t, "==="):
			if t == "" && inPlaceholderSection {
				inPlaceholderSection = false
			}
		case inPlaceholderSection:
			cs := strings.TrimSpace(strings.TrimLeft(t, "-•* "))
			if cs != "" && len(cs) < 64 {
				placeholder[strings.ToLower(cs)] = true
			}
		}
	}
	for _, p := range photos {
		if sums[p.sum] > 1 || placeholder[strings.ToLower(p.callsign)] {
			continue
		}
		r := rs.get(p.callsign)
		out.Photos[strings.ToLower(r.Callsign)] = p.data
	}
	// Groups and channels.
	if heatsCSV != nil {
		rows, err := readCSV(heatsCSV)
		if err != nil {
			out.Warnings = append(out.Warnings, imports.Warning{Code: "bad-csv", Message: i18n.T(lang, "{file} couldn't be read: {error}", "file", "heats.csv", "error", err.Error())})
		} else if len(rows) > 0 {
			h := header(rows[0])
			idx := map[string]int{}
			for line, row := range rows[1:] {
				sess, grp, ch, cs := col(row, h, "session", "set"), col(row, h, "group"), col(row, h, "channel"), col(row, h, "callsign", "pilot")
				if cs == "" || grp == "" {
					continue
				}
				key := sess + "\x00" + grp
				gi, ok := idx[key]
				if !ok {
					gi = len(out.Groups)
					idx[key] = gi
					g := imports.StagedGroup{Name: grp, Pilots: []imports.StagedGroupPilot{}}
					if sess != "" && sess != "Event groups" {
						g.Session = sp(sess)
					}
					out.Groups = append(out.Groups, g)
				}
				gp := imports.StagedGroupPilot{Callsign: cs}
				r := rs.get(cs)
				if ch != "" {
					gp.Channel = sp(ch)
					if _, ok := imports.ChannelFromLabel(ch, pool); !ok {
						ln := line + 2
						out.Warnings = append(out.Warnings, imports.Warning{Code: "unknown-channel", Message: i18n.T(lang, "{callsign}'s channel \"{channel}\" isn't a known channel.", "callsign", cs, "channel", ch), Callsign: sp(cs), Line: &ln})
					}
					r.Channel = sp(ch)
				}
				label := grp
				if g := out.Groups[gi]; g.Session != nil {
					label = *g.Session + " · " + grp
				}
				if ch != "" {
					label += " · " + ch
				}
				r.Group = sp(label)
				out.Groups[gi].Pilots = append(out.Groups[gi].Pilots, gp)
			}
		}
	}
	if len(out.Groups) == 0 {
		for i, b := range roundJSON {
			var races []pastedRace
			if err := json.Unmarshal(b, &races); err != nil {
				out.Warnings = append(out.Warnings, imports.Warning{Code: "bad-json", Message: i18n.T(lang, "{file} couldn't be read.", "file", roundJSONNames[i])})
				continue
			}
			addPastedRaces(&out, rs, races, pool)
		}
	}
	out.Pilots = rs.rows
	if len(out.Pilots) == 0 {
		return out, httpx.NewProblem(http.StatusUnprocessableEntity, "empty", "No pilots found", "The pack doesn't list any pilots.")
	}
	return out, nil
}

// addPastedRaces turns a pack's round-1 paste races into groups.
func addPastedRaces(out *imports.Staged, rs *stagedRows, races []pastedRace, pool []core.Channel) {
	for i, race := range races {
		g := imports.StagedGroup{Name: fmt.Sprintf("Heat %d", i+1), Pilots: []imports.StagedGroupPilot{}}
		if race.ExternalRaceID != 0 {
			id := race.ExternalRaceID
			g.ExternalRaceID = &id
		}
		for lane, p := range race.Pilots {
			name := strings.TrimSpace(p.Name)
			if name == "" {
				continue
			}
			gp := imports.StagedGroupPilot{Callsign: name}
			r := rs.get(name)
			if p.ExternalPilotID != 0 {
				id := p.ExternalPilotID
				gp.ExternalPilotID, r.ExternalPilotID = &id, &id
			}
			label := p.Channel
			if label == "" && lane < len(pool) {
				label = pool[lane].BandChannelText()
			}
			if label != "" {
				gp.Channel = sp(label)
				r.Channel = sp(label)
			}
			gl := g.Name
			if label != "" {
				gl += " · " + label
			}
			r.Group = sp(gl)
			g.Pilots = append(g.Pilots, gp)
		}
		if len(g.Pilots) > 0 {
			out.Groups = append(out.Groups, g)
		}
	}
}

// readCSV parses CSV leniently (BOM, ragged rows, ; or , separators).
func readCSV(data []byte) ([][]string, error) {
	data = bytes.TrimPrefix(data, []byte("\xEF\xBB\xBF"))
	r := csv.NewReader(bytes.NewReader(data))
	r.FieldsPerRecord = -1
	r.TrimLeadingSpace = true
	r.LazyQuotes = true
	first := data
	if i := bytes.IndexByte(data, '\n'); i >= 0 {
		first = data[:i]
	}
	if bytes.Count(first, []byte(";")) > bytes.Count(first, []byte(",")) {
		r.Comma = ';'
	}
	rows, err := r.ReadAll()
	if err != nil {
		return nil, err
	}
	var out [][]string
	for _, row := range rows {
		empty := true
		for i := range row {
			row[i] = strings.TrimSpace(row[i])
			empty = empty && row[i] == ""
		}
		if !empty {
			out = append(out, row)
		}
	}
	return out, nil
}

// header maps lowercased header names to column indexes.
func header(row []string) map[string]int {
	h := map[string]int{}
	for i, c := range row {
		h[strings.ToLower(strings.TrimSpace(c))] = i
	}
	return h
}

func col(row []string, h map[string]int, names ...string) string {
	for _, n := range names {
		if i, ok := h[n]; ok && i < len(row) {
			return row[i]
		}
	}
	return ""
}

func yes(s string) *bool {
	switch strings.ToLower(strings.TrimSpace(s)) {
	case "yes", "y", "true", "1", "✓", "x":
		v := true
		return &v
	case "no", "n", "false", "0", "":
		v := false
		return &v
	}
	return nil
}

func splitName(full string) (string, string) {
	full = strings.Join(strings.Fields(full), " ")
	if i := strings.LastIndexByte(full, ' '); i > 0 {
		return full[:i], full[i+1:]
	}
	return full, ""
}

// ---- routes -----------------------------------------------------------------------

// readUpload returns the uploaded file: multipart `file`, or the raw body.
func readUpload(w http.ResponseWriter, r *http.Request, limit int64) ([]byte, string, error) {
	tooLarge := func() error {
		return httpx.NewProblem(http.StatusRequestEntityTooLarge, "too-large", "File too large", i18n.T(i18n.FromRequest(r), "Imports are limited to {mb} MB.", "mb", limit>>20))
	}
	r.Body = http.MaxBytesReader(w, r.Body, limit+1<<20)
	if strings.HasPrefix(r.Header.Get("Content-Type"), "multipart/form-data") {
		if err := r.ParseMultipartForm(32 << 20); err != nil {
			var mbe *http.MaxBytesError
			if errors.As(err, &mbe) {
				return nil, "", tooLarge()
			}
			return nil, "", httpx.BadRequest("malformed multipart body")
		}
		defer r.MultipartForm.RemoveAll()
		f, hdr, err := r.FormFile("file")
		if err != nil {
			return nil, "", httpx.Validation(httpx.FieldIssue{Field: "file", Message: "is required", Code: "required"})
		}
		defer f.Close()
		b, err := io.ReadAll(io.LimitReader(f, limit+1))
		if err != nil {
			return nil, "", err
		}
		if int64(len(b)) > limit {
			return nil, "", tooLarge()
		}
		return b, filepath.Base(hdr.Filename), nil
	}
	b, err := io.ReadAll(io.LimitReader(r.Body, limit+1))
	if err != nil {
		var mbe *http.MaxBytesError
		if errors.As(err, &mbe) {
			return nil, "", tooLarge()
		}
		return nil, "", err
	}
	if len(b) == 0 {
		return nil, "", httpx.Validation(httpx.FieldIssue{Field: "file", Message: "is required", Code: "required"})
	}
	return b, "", nil
}

func (h *handlers) importer() (Importer, error) {
	if h.s.Importer == nil {
		return nil, httpx.Unavailable("imports are not running")
	}
	return h.s.Importer, nil
}

func (h *handlers) stage(w http.ResponseWriter, r *http.Request, eventID core.ID, in imports.Staged) error {
	im, err := h.importer()
	if err != nil {
		return err
	}
	pv, err := im.Stage(r.Context(), eventID, in)
	if err != nil {
		return err
	}
	httpx.Created(w, "/api/v1/imports/"+pv.ID.String(), pv)
	return nil
}

func (h *handlers) importPack(w http.ResponseWriter, r *http.Request) error {
	eventID, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	data, name, err := readUpload(w, r, maxPackBytes)
	if err != nil {
		return err
	}
	if name == "" {
		name = "pilot-pack.zip"
	}
	in, err := h.s.ParsePilotPack(r.Context(), eventID, data, "aufpv-pilot-pack", name)
	if err != nil {
		return err
	}
	return h.stage(w, r, eventID, in)
}

func (h *handlers) fetchPack(w http.ResponseWriter, r *http.Request) error {
	eventID, err := h.eventFromPath(r)
	if err != nil {
		return err
	}
	var b struct {
		RemoteEventID string `json:"remoteEventId,omitempty"`
		PlatformID    string `json:"platformId,omitempty"`
	}
	if err := httpx.DecodeOptional(r, &b); err != nil {
		return err
	}
	var data []byte
	err = ErrInactive
	if h.s.Active() {
		data, err = h.s.FetchPilotPack(r.Context(), eventID, b.RemoteEventID)
	}
	if err != nil {
		var p *httpx.Problem
		if errors.As(err, &p) {
			return p
		}
		return httpx.Unavailable("couldn't download the pilot pack from AUFPV: %v", err)
	}
	in, err := h.s.ParsePilotPack(r.Context(), eventID, data, "aufpv-pilot-pack-fetch", "aufpv-pilot-pack.zip")
	if err != nil {
		return err
	}
	return h.stage(w, r, eventID, in)
}

// ---- pilots who registered on the club site -------------------------------------------------------------------

// ClubSyncResult is what a background sync of the club's registrations did.
type ClubSyncResult struct {
	// Added are pilots newly entered in the event.
	Added []string `json:"added"`
	// ToCheck are pilots who only loosely match someone here: left for the race director (Pilots → Import).
	ToCheck  []string `json:"toCheck"`
	ImportID core.ID  `json:"importId"`
}

// SyncClubPack brings pilots who registered on the club site since the last sync into eventID, without asking:
// exact matches are linked, clearly new pilots are created, and loose matches are left for the race director.
// Heats, channels and names already here are not touched (round 1 is made only by the first, reviewed import).
func (s *Service) SyncClubPack(ctx context.Context, eventID core.ID) (ClubSyncResult, error) {
	var out ClubSyncResult
	if s.Importer == nil {
		return out, nil
	}
	data, err := s.FetchPilotPack(ctx, eventID, "")
	if err != nil {
		return out, err
	}
	in, err := s.ParsePilotPack(ctx, eventID, data, "club-sync", "club-pilot-pack.zip")
	if err != nil {
		return out, err
	}
	pv, err := s.Importer.Stage(ctx, eventID, in)
	if err != nil {
		return out, err
	}
	regs, err := registrations.New(s.d).List(ctx, eventID)
	if err != nil {
		return out, err
	}
	entered := map[core.ID]bool{}
	for _, rg := range regs {
		entered[rg.PilotID] = true
	}
	yesV, noV := true, false
	var over []imports.Override
	for _, row := range pv.Pilots {
		skip := false
		switch row.Match.Kind {
		case "exact", "alias", "external-id":
			skip = row.Match.PilotID != nil && entered[*row.Match.PilotID]
		case "none":
		default: // fuzzy or ambiguous: a person decides
			skip = true
			out.ToCheck = append(out.ToCheck, row.Callsign)
		}
		if skip {
			over = append(over, imports.Override{Callsign: row.Callsign, Skip: &yesV})
			continue
		}
		out.Added = append(out.Added, row.Callsign)
	}
	out.ImportID = pv.ID
	if len(out.Added) == 0 {
		// Nothing new: drop the preview.
		_ = s.Importer.Discard(ctx, pv.ID)
		return out, nil
	}
	if _, err := s.Importer.CommitStaged(ctx, pv.ID, imports.CommitBody{CreatePilots: &yesV, UpdatePhotos: &yesV, UpdateNames: &noV,
		RegisterForEvent: &yesV, CreateRound1FromGroups: &noV, ApplyChannels: &noV, Overrides: over}); err != nil {
		return ClubSyncResult{}, err
	}
	return out, nil
}
