package i18n

import (
	"os"
	"strings"
	"sync"
)

var (
	systemOnce sync.Once
	systemTags []string
)

// SystemLanguages are this computer's languages, most preferred first (macOS AppleLanguages, Windows' UI
// language, or LANGUAGE/LC_ALL/LC_MESSAGES/LANG elsewhere). Read once.
func SystemLanguages() []string {
	systemOnce.Do(func() {
		systemTags = append(osLanguages(), envLanguages()...)
	})
	return systemTags
}

// System is the shipped locale for this computer's language: what the announcer and the desktop window speak
// unless the club picks one.
func System() string { return Pick(SystemLanguages()...) }

func envLanguages() []string {
	var out []string
	if v := os.Getenv("LANGUAGE"); v != "" {
		out = append(out, strings.Split(v, ":")...)
	}
	for _, k := range []string{"LC_ALL", "LC_MESSAGES", "LANG"} {
		if v := os.Getenv(k); v != "" && v != "C" && v != "POSIX" && !strings.HasPrefix(v, "C.") {
			out = append(out, v)
		}
	}
	return out
}

// Resolve turns a language setting into a shipped locale: "" or "auto" is this computer's language.
func Resolve(setting string) string {
	if setting == "" || setting == "auto" {
		return System()
	}
	return Pick(setting)
}
