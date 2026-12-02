package httpx

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"strings"
)

// ETagOf returns a strong ETag (quoted) for the JSON form of v.
func ETagOf(v any) string {
	b, err := json.Marshal(v)
	if err != nil {
		return ""
	}
	sum := sha256.Sum256(b)
	return `"` + hex.EncodeToString(sum[:12]) + `"`
}

// matchesETag reports whether a If-Match / If-None-Match header lists etag.
func matchesETag(header, etag string) bool {
	if header == "" || etag == "" {
		return false
	}
	for _, part := range strings.Split(header, ",") {
		part = strings.TrimSpace(part)
		if part == "*" {
			return true
		}
		part = strings.TrimPrefix(part, "W/")
		if part == strings.TrimPrefix(etag, "W/") {
			return true
		}
	}
	return false
}

// WriteCached writes v with its ETag, or 304 Not Modified when the request's
// If-None-Match already names it.
func WriteCached(w http.ResponseWriter, r *http.Request, v any) {
	etag := ETagOf(v)
	if etag != "" {
		w.Header().Set("ETag", etag)
		w.Header().Set("Cache-Control", "no-cache")
	}
	if matchesETag(r.Header.Get("If-None-Match"), etag) {
		w.WriteHeader(http.StatusNotModified)
		return
	}
	OK(w, v)
}

// CheckIfMatch enforces an If-Match precondition against the current
// representation. No header = no check (If-Match is optional in this API).
func CheckIfMatch(r *http.Request, current any) error {
	h := r.Header.Get("If-Match")
	if h == "" {
		return nil
	}
	if !matchesETag(h, ETagOf(current)) {
		return PreconditionFailed()
	}
	return nil
}

// CheckIfMatchFor is CheckIfMatch for a request that acts on another
// resource than its own path (POST /rounds/{id}/reorder-races checks the
// round): a 412 names whoever last changed any of paths (relative to /api/v1).
func CheckIfMatchFor(r *http.Request, current any, paths ...string) error {
	if err := CheckIfMatch(r, current); err != nil {
		return StaleFor("", paths...)
	}
	return nil
}

// HasIfMatch reports whether the request carries an If-Match precondition.
func HasIfMatch(r *http.Request) bool { return r.Header.Get("If-Match") != "" }

// SetETag sets the ETag header for v (use on mutation responses).
func SetETag(w http.ResponseWriter, v any) {
	if etag := ETagOf(v); etag != "" {
		w.Header().Set("ETag", etag)
	}
}
