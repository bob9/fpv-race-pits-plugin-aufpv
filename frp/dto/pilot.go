package dto

import (
	"sync/atomic"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
)

// PilotSummary is the compact pilot embedded in other objects.
type PilotSummary struct {
	ID            core.ID `json:"id"`
	Name          string  `json:"name"`
	AvatarURL     *string `json:"avatarUrl"`
	PhotoURL      *string `json:"photoUrl"`
	ClipURL       *string `json:"clipUrl"`
	ClipPosterURL *string `json:"clipPosterUrl"`
	ClubName      *string `json:"clubName"`
	Country       *string `json:"country"`
	ExternalID    int     `json:"externalId"`
}

// SummaryOf converts a pilot to a summary, with the pilot's avatar and
// photo when the media feature is running (see SetSummaryMedia).
func SummaryOf(p core.Pilot) PilotSummary {
	s := PilotSummary{ID: p.ID, Name: p.Name, ExternalID: p.ExternalID}
	if f, _ := summaryMedia.Load().(SummaryMediaFunc); f != nil {
		s.AvatarURL, s.PhotoURL, s.ClipURL, s.ClipPosterURL = f(p.ID)
	}
	preferOwnSiteAvatar(p.ID, &s.AvatarURL, &s.PhotoURL)
	if s.AvatarURL == nil || s.PhotoURL == nil {
		if f, _ := summaryFallback.Load().(SummaryFallbackFunc); f != nil {
			a, ph := f(p.ID)
			if s.AvatarURL == nil {
				s.AvatarURL = a
			}
			if s.PhotoURL == nil {
				s.PhotoURL = ph
			}
		}
	}
	return s
}

// SummaryFallbackFunc returns a pilot's avatar and photo from another source
// (the club site's synced stream profile) for pilots with none of their own.
type SummaryFallbackFunc func(id core.ID) (avatar, photo *string)

var summaryFallback atomic.Value

// ApplyFallback fills a pilot's missing avatar and photo from the fallback (the club site's profile).
func ApplyFallback(p *Pilot) {
	preferOwnSiteAvatar(p.ID, &p.AvatarURL, &p.PhotoURL)
	if p.AvatarURL != nil && p.PhotoURL != nil {
		return
	}
	if f, _ := summaryFallback.Load().(SummaryFallbackFunc); f != nil {
		a, ph := f(p.ID)
		if p.AvatarURL == nil {
			p.AvatarURL = a
		}
		if p.PhotoURL == nil {
			p.PhotoURL = ph
		}
	}
}

// SetSummaryFallback installs the lookup SummaryOf uses when the pilot has no
// avatar or photo of their own (pictures set at the field always win).
func SetSummaryFallback(f SummaryFallbackFunc) { summaryFallback.Store(f) }

// Picture precedence (AUFPV clubs): a pilot's own fpv-race-pits profile avatar beats the photo the club
// imported for them (an AUFPV pilot pack or meeting); a picture taken or chosen at the field still wins over
// both, and the imported photo is used when the pilot has no avatar of their own.

// SummarySourceFunc says where a pilot's local picture came from ("pilot-pack", "aufpv", "local", …; "" = none).
type SummarySourceFunc func(id core.ID) string

// SiteOwnAvatarFunc returns the avatar the pilot set on their fpv-race-pits profile (nil when they have none,
// or the club website's picture is only the club's own picture of them).
type SiteOwnAvatarFunc func(id core.ID) (avatar, photo *string)

var summarySource, siteOwnAvatar atomic.Value

// SetSummarySource installs the picture-source lookup (the media feature).
func SetSummarySource(f SummarySourceFunc) { summarySource.Store(f) }

// SetSiteOwnAvatar installs the own-avatar lookup (the club website feature).
func SetSiteOwnAvatar(f SiteOwnAvatarFunc) { siteOwnAvatar.Store(f) }

// LocalPictures are the pilot's pictures on this laptop only (no club-website avatar, no precedence) and where
// they came from.
func LocalPictures(id core.ID) (avatar, photo *string, source string) {
	if f, _ := summaryMedia.Load().(SummaryMediaFunc); f != nil {
		avatar, photo, _, _ = f(id)
	}
	if f, _ := summarySource.Load().(SummarySourceFunc); f != nil {
		source = f(id)
	}
	return avatar, photo, source
}

// ClubImportFunc reports a source string a plugin names as a club import (its contributes.sources clubImport).
type ClubImportFunc func(source string) bool

var clubImport atomic.Value

// SetClubImportSources lets plugins name their own club-import sources (the plugin host, protocol 1.2).
func SetClubImportSources(f ClubImportFunc) { clubImport.Store(f) }

// ClubImported reports a picture the club imported (not chosen by the pilot or at the field): the core's pilot pack,
// a source a running plugin declares as a club import, or the built-in AUFPV's (until it is that plugin).
func ClubImported(source string) bool {
	if source == "pilot-pack" || source == "aufpv" {
		return true
	}
	f, _ := clubImport.Load().(ClubImportFunc)
	return f != nil && source != "" && f(source)
}

// preferOwnSiteAvatar swaps a club-imported picture for the pilot's own profile avatar when they set one.
func preferOwnSiteAvatar(id core.ID, avatar, photo **string) {
	src, _ := summarySource.Load().(SummarySourceFunc)
	own, _ := siteOwnAvatar.Load().(SiteOwnAvatarFunc)
	if src == nil || own == nil || (*avatar == nil && *photo == nil) || !ClubImported(src(id)) {
		return
	}
	a, ph := own(id)
	if a == nil {
		return
	}
	*avatar = a
	if ph != nil {
		*photo = ph
	}
}

// SummaryMediaFunc returns a pilot's media URLs (nil when unset).
type SummaryMediaFunc func(id core.ID) (avatar, photo, clip, clipPoster *string)

var summaryMedia atomic.Value

// SetSummaryMedia installs the media lookup SummaryOf uses (the media
// feature calls it at mount; results, standings and race views then show
// avatars instead of initials).
func SetSummaryMedia(f SummaryMediaFunc) { summaryMedia.Store(f) }

// Pilot is the API Pilot. Fields not in core.Pilot (clubId, country, email,
// preferredChannelId, videoSystem, aliases) live in PilotExtra.
type Pilot struct {
	ID                       core.ID   `json:"id"`
	Created                  time.Time `json:"created"`
	Modified                 time.Time `json:"modified"`
	ExternalID               int       `json:"externalId"`
	Name                     string    `json:"name"`
	FirstName                string    `json:"firstName"`
	LastName                 string    `json:"lastName"`
	SillyName                string    `json:"sillyName"`
	DiscordID                string    `json:"discordId"`
	Aircraft                 string    `json:"aircraft"`
	CatchPhrase              string    `json:"catchPhrase"`
	BestResult               string    `json:"bestResult"`
	TimingSensitivityPercent int       `json:"timingSensitivityPercent"`
	PracticePilot            bool      `json:"practicePilot"`
	PhotoPath                string    `json:"photoPath"`
	VideoFlipped             bool      `json:"videoFlipped"`
	VideoMirrored            bool      `json:"videoMirrored"`
	VelocidroneUID           string    `json:"velocidroneUid"`
	Pronunciation            string    `json:"pronunciation"`
	ELRSUID                  string    `json:"elrsUid"`
	PilotExtra
	AvatarURL     *string `json:"avatarUrl"`
	PhotoURL      *string `json:"photoUrl"`
	ClipURL       *string `json:"clipUrl"`
	ClipPosterURL *string `json:"clipPosterUrl"`
	Rating        *int    `json:"rating"`
	EventsCount   int     `json:"eventsCount"`
}

// PilotExtra holds API pilot fields that core.Pilot does not model.
type PilotExtra struct {
	ClubID             *core.ID `json:"clubId"`
	Country            string   `json:"country"`
	Email              string   `json:"email"`
	PreferredChannelID *core.ID `json:"preferredChannelId"`
	VideoSystem        string   `json:"videoSystem"`
	Aliases            []string `json:"aliases"`

	// Pilot configuration (fpv-race-pits extensions). Pointer bools default to
	// true when unset (see FromPilot).
	DateOfBirth   *string `json:"dateOfBirth"` // YYYY-MM-DD, private
	PublicProfile *bool   `json:"publicProfile"`
	HasLowBand    bool    `json:"hasLowBand"`
	// GogglesDirect: the pilot plugs their goggles' HDMI out straight into
	// the capture card (a true 16:9 picture, not a VRX's stretched 4:3).
	GogglesDirect      bool              `json:"gogglesDirect"`
	AllowedChannelIDs  []core.ID         `json:"allowedChannelIds"` // empty = any channel the video system can fly
	AutoLaps           *bool             `json:"autoLaps"`
	HandicapMs         int64             `json:"handicapMs"`
	AllowTeasing       *bool             `json:"allowTeasing"`
	UseBioInCommentary *bool             `json:"useBioInCommentary"`
	CommentaryNotes    string            `json:"commentaryNotes"`
	Goggles            *GoggleSettings   `json:"goggles"`
	Links              map[string]string `json:"links"`
}

// GoggleSettings are a pilot's ELRS backpack preferences.
type GoggleSettings struct {
	OSD           bool   `json:"osd"`
	DVRNaming     bool   `json:"dvrNaming"`
	SwitchChannel bool   `json:"switchChannel"`
	LayoutID      string `json:"layoutId"`
}

// WithDefaults fills unset optional settings with their defaults.
func (x PilotExtra) WithDefaults() PilotExtra {
	t := func(p *bool) *bool {
		if p == nil {
			v := true
			return &v
		}
		return p
	}
	x.PublicProfile, x.AutoLaps, x.AllowTeasing, x.UseBioInCommentary = t(x.PublicProfile), t(x.AutoLaps), t(x.AllowTeasing), t(x.UseBioInCommentary)
	if x.Goggles == nil {
		x.Goggles = &GoggleSettings{OSD: true, DVRNaming: true, SwitchChannel: true, LayoutID: "corners"}
	}
	if x.AllowedChannelIDs == nil {
		x.AllowedChannelIDs = []core.ID{}
	}
	if x.Links == nil {
		x.Links = map[string]string{}
	}
	if x.Aliases == nil {
		x.Aliases = []string{}
	}
	if x.VideoSystem == "" {
		x.VideoSystem = "analog"
	}
	return x
}

// FromPilot converts a pilot.
func FromPilot(p core.Pilot, extra PilotExtra) Pilot {
	extra = extra.WithDefaults()
	return Pilot{
		ID: p.ID, Created: p.Created, Modified: p.Modified, ExternalID: p.ExternalID,
		Name: p.Name, FirstName: p.FirstName, LastName: p.LastName, SillyName: p.SillyName,
		DiscordID: p.DiscordID, Aircraft: p.Aircraft, CatchPhrase: p.CatchPhrase, BestResult: p.BestResult,
		TimingSensitivityPercent: p.TimingSensitivityPercent, PracticePilot: p.PracticePilot, PhotoPath: p.PhotoPath,
		VideoFlipped: p.VideoFlipped, VideoMirrored: p.VideoMirrored, VelocidroneUID: p.VelocidroneUID,
		Pronunciation: p.Pronunciation, ELRSUID: p.ELRSUID, PilotExtra: extra,
	}
}

// ToPilot copies the API fields back onto a core pilot (id/timestamps kept).
func ToPilot(in Pilot, p *core.Pilot) {
	p.ExternalID = in.ExternalID
	p.Name, p.FirstName, p.LastName, p.SillyName = in.Name, in.FirstName, in.LastName, in.SillyName
	p.DiscordID, p.Aircraft, p.CatchPhrase, p.BestResult = in.DiscordID, in.Aircraft, in.CatchPhrase, in.BestResult
	p.TimingSensitivityPercent, p.PracticePilot = in.TimingSensitivityPercent, in.PracticePilot
	p.VideoFlipped, p.VideoMirrored, p.VelocidroneUID = in.VideoFlipped, in.VideoMirrored, in.VelocidroneUID
	p.Pronunciation, p.ELRSUID = in.Pronunciation, in.ELRSUID
}
