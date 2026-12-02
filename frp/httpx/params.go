package httpx

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/google/uuid"
)

// PathID parses the UUID path value name (404 when malformed, since no
// resource can have that id).
func PathID(r *http.Request, name string) (uuid.UUID, error) {
	s := r.PathValue(name)
	id, err := uuid.Parse(s)
	if err != nil {
		return uuid.Nil, NotFound("%s %q is not a valid id", name, s)
	}
	return id, nil
}

// QueryID parses an optional UUID query parameter (uuid.Nil when absent).
func QueryID(r *http.Request, name string) (uuid.UUID, error) {
	s := r.URL.Query().Get(name)
	if s == "" {
		return uuid.Nil, nil
	}
	id, err := uuid.Parse(s)
	if err != nil {
		return uuid.Nil, Validation(FieldIssue{Field: name, Message: "must be a UUID", Code: "format"})
	}
	return id, nil
}

// QueryBool parses an optional boolean query parameter.
func QueryBool(r *http.Request, name string) (*bool, error) {
	s := r.URL.Query().Get(name)
	if s == "" {
		return nil, nil
	}
	b, err := strconv.ParseBool(s)
	if err != nil {
		return nil, Validation(FieldIssue{Field: name, Message: "must be true or false", Code: "format"})
	}
	return &b, nil
}

// QueryInt parses an optional integer query parameter.
func QueryInt(r *http.Request, name string) (*int64, error) {
	s := r.URL.Query().Get(name)
	if s == "" {
		return nil, nil
	}
	n, err := strconv.ParseInt(s, 10, 64)
	if err != nil {
		return nil, Validation(FieldIssue{Field: name, Message: "must be an integer", Code: "format"})
	}
	return &n, nil
}

// QueryTime parses an optional RFC 3339 query parameter.
func QueryTime(r *http.Request, name string) (time.Time, error) {
	s := r.URL.Query().Get(name)
	if s == "" {
		return time.Time{}, nil
	}
	t, err := time.Parse(time.RFC3339Nano, s)
	if err != nil {
		return time.Time{}, Validation(FieldIssue{Field: name, Message: "must be an RFC 3339 time", Code: "format"})
	}
	return t, nil
}

// QueryList splits a comma-separated (form, explode=false) query parameter;
// repeated parameters are accepted too.
func QueryList(r *http.Request, name string) []string {
	var out []string
	for _, v := range r.URL.Query()[name] {
		for _, part := range strings.Split(v, ",") {
			if part = strings.TrimSpace(part); part != "" {
				out = append(out, part)
			}
		}
	}
	return out
}
