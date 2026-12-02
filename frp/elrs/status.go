package elrs

import (
	"context"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv/i18n"
)

// say is a field's text: its English, and the message for other languages.
func say(m i18n.Message) (string, i18n.Message) { return m.String(), m }

// SourceStatus builds a source's state with its detail readable in another language (In).
func SourceStatus(st CloudStatus, detail i18n.Message) CloudStatus {
	st.Detail, st.detail = say(detail)
	return st
}

// GoggleSource is a goggle source's line in the goggles setup guide ("AUFPV pilot sync"). In the plugin the guide
// shows it through the plugin's slot (elrs.setup.actions: its status and "Sync now" are plugin actions).
type GoggleSource struct {
	ID, Name  string
	Label     func(lang string) string
	Status    func(ctx context.Context) CloudStatus
	Sync      func(ctx context.Context) error
	NotLinked func(lang string) string
}
