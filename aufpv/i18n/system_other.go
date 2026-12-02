//go:build !darwin && !windows

package i18n

// osLanguages: Linux and the rest have only the environment (envLanguages).
func osLanguages() []string { return nil }
