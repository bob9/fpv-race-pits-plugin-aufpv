package eventfile

import (
	"fmt"
	"strings"
	"time"
)

// FormatTimeSpan formats a duration exactly as .NET TimeSpan.ToString() ("c").
// Sub-tick (sub-100ns) precision is truncated.
func FormatTimeSpan(d time.Duration) string {
	ticks := int64(d / 100)
	neg := ticks < 0
	var u uint64
	if neg {
		u = uint64(-ticks)
	} else {
		u = uint64(ticks)
	}
	const tps = 10_000_000
	frac := u % tps
	totalSec := u / tps
	sec := totalSec % 60
	min := (totalSec / 60) % 60
	hour := (totalSec / 3600) % 24
	days := totalSec / 86400
	var sb strings.Builder
	if neg {
		sb.WriteByte('-')
	}
	if days > 0 {
		fmt.Fprintf(&sb, "%d.", days)
	}
	fmt.Fprintf(&sb, "%02d:%02d:%02d", hour, min, sec)
	if frac != 0 {
		fmt.Fprintf(&sb, ".%07d", frac)
	}
	return sb.String()
}
