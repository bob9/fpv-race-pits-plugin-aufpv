package i18n

import (
	"context"
	"os/exec"
	"regexp"
	"time"
)

var appleLang = regexp.MustCompile(`"?([A-Za-z]{2,3}(?:-[A-Za-z0-9]+)*)"?,?`)

// osLanguages reads the user's preferred languages (System Settings → Language & Region).
func osLanguages() []string {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	out, err := exec.CommandContext(ctx, "defaults", "read", "-g", "AppleLanguages").Output()
	if err != nil {
		return nil
	}
	var tags []string
	for _, m := range appleLang.FindAllStringSubmatch(string(out), -1) {
		tags = append(tags, m[1])
	}
	return tags
}
