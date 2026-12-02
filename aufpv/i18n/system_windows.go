package i18n

import (
	"syscall"
	"unsafe"
)

const muiLanguageName = 0x8 // MUI_LANGUAGE_NAME: tags like "de-DE", not LANGIDs

// osLanguages reads the user's display languages (Settings → Time & language → Language), most preferred first,
// falling back to the regional format's locale.
func osLanguages() []string {
	k32 := syscall.NewLazyDLL("kernel32.dll")
	if p := k32.NewProc("GetUserPreferredUILanguages"); p.Find() == nil {
		var num, size uint32
		if r, _, _ := p.Call(muiLanguageName, uintptr(unsafe.Pointer(&num)), 0, uintptr(unsafe.Pointer(&size))); r != 0 && size > 0 {
			buf := make([]uint16, size)
			if r, _, _ := p.Call(muiLanguageName, uintptr(unsafe.Pointer(&num)), uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&size))); r != 0 {
				var tags []string
				start := 0
				for i, c := range buf {
					if c == 0 {
						if i > start {
							tags = append(tags, syscall.UTF16ToString(buf[start:i]))
						}
						start = i + 1
					}
				}
				if len(tags) > 0 {
					return tags
				}
			}
		}
	}
	if p := k32.NewProc("GetUserDefaultLocaleName"); p.Find() == nil {
		buf := make([]uint16, 85) // LOCALE_NAME_MAX_LENGTH
		if n, _, _ := p.Call(uintptr(unsafe.Pointer(&buf[0])), uintptr(len(buf))); n != 0 {
			return []string{syscall.UTF16ToString(buf)}
		}
	}
	return nil
}
