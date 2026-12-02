// Package lanshare is where the app answers on this computer, as the plugin knows it.
package lanshare

import (
	"net/http"
	"net/url"
	"strconv"
	"sync/atomic"
)

var base atomic.Value // string: the app's address (initialize's host.api url)

// SetBase records the app's address (main.go, at initialize).
func SetBase(u string) { base.Store(u) }

// ServerPort is the port the app answers on (0 when unknown).
func ServerPort(*http.Request) int {
	s, _ := base.Load().(string)
	u, err := url.Parse(s)
	if err != nil {
		return 0
	}
	n, _ := strconv.Atoi(u.Port())
	return n
}
