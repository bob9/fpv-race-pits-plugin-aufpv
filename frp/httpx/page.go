package httpx

import (
	"encoding/base64"
	"encoding/json"
	"net/http"
	"strconv"
)

// Page is the standard list envelope: {items, nextCursor, total}.
type Page[T any] struct {
	Items      []T     `json:"items"`
	NextCursor *string `json:"nextCursor"`
	Total      int     `json:"total"`
	// ETags maps each item's own API path (relative to /api/v1, e.g.
	// "/classes/<id>") to the ETag of the representation its write endpoints
	// check, so a client can send If-Match for an item it saw in a list
	// (ListTagged). Omitted by plain List.
	ETags map[string]string `json:"etags,omitempty"`
}

// PageParams are the parsed `limit` and `cursor` query parameters.
type PageParams struct {
	Limit  int
	Cursor string
}

const (
	defaultLimit = 50
	maxLimit     = 500
)

// ParsePage reads limit (1–500, default 50) and cursor from the query.
func ParsePage(r *http.Request) (PageParams, error) {
	p := PageParams{Limit: defaultLimit, Cursor: r.URL.Query().Get("cursor")}
	if s := r.URL.Query().Get("limit"); s != "" {
		n, err := strconv.Atoi(s)
		if err != nil || n < 1 || n > maxLimit {
			return p, Validation(FieldIssue{Field: "limit", Message: "must be an integer from 1 to 500", Code: "range"})
		}
		p.Limit = n
	}
	return p, nil
}

type cursor struct {
	Offset int    `json:"o"`
	Key    string `json:"k,omitempty"`
}

// Paginate slices an already filtered and sorted list. key returns each
// item's stable identity (usually its id): the cursor resumes after that item
// even if earlier items were inserted or deleted, falling back to the offset
// when the item itself is gone.
func Paginate[T any](items []T, p PageParams, key func(T) string) (Page[T], error) {
	start := 0
	if p.Cursor != "" {
		raw, err := base64.RawURLEncoding.DecodeString(p.Cursor)
		var c cursor
		if err != nil || json.Unmarshal(raw, &c) != nil || c.Offset < 0 {
			return Page[T]{}, Validation(FieldIssue{Field: "cursor", Message: "invalid cursor", Code: "invalid"})
		}
		start = c.Offset
		if c.Key != "" && key != nil {
			for i, it := range items {
				if key(it) == c.Key {
					start = i + 1
					break
				}
			}
		}
	}
	if start > len(items) {
		start = len(items)
	}
	end := start + p.Limit
	if end > len(items) {
		end = len(items)
	}
	page := Page[T]{Items: items[start:end], Total: len(items)}
	if page.Items == nil {
		page.Items = []T{}
	}
	if end < len(items) {
		c := cursor{Offset: end}
		if key != nil && end > 0 {
			c.Key = key(items[end-1])
		}
		b, _ := json.Marshal(c)
		s := base64.RawURLEncoding.EncodeToString(b)
		page.NextCursor = &s
	}
	return page, nil
}

// List is a convenience: parse paging params, paginate, write 200.
func List[T any](w http.ResponseWriter, r *http.Request, items []T, key func(T) string) error {
	p, err := ParsePage(r)
	if err != nil {
		return err
	}
	page, err := Paginate(items, p, key)
	if err != nil {
		return err
	}
	WriteCached(w, r, page)
	return nil
}

// ListTagged is List plus per-item ETags: path(item) is the item's API path
// (relative to /api/v1) and the ETag is that of item itself — which must be
// the representation the item's PATCH/PUT/DELETE handlers pass to
// CheckIfMatch. Use tag to hash a different representation (nil = item).
func ListTagged[T any](w http.ResponseWriter, r *http.Request, items []T, key func(T) string, path func(T) string, tag func(T) any) error {
	p, err := ParsePage(r)
	if err != nil {
		return err
	}
	page, err := Paginate(items, p, key)
	if err != nil {
		return err
	}
	page.ETags = make(map[string]string, len(page.Items))
	for _, it := range page.Items {
		var v any = it
		if tag != nil {
			v = tag(it)
		}
		page.ETags[path(it)] = ETagOf(v)
	}
	WriteCached(w, r, page)
	return nil
}

// ItemETags returns path → ETag for items (for list responses that are not a
// Page): embed it as "etags" next to the items.
func ItemETags[T any](items []T, path func(T) string, tag func(T) any) map[string]string {
	out := make(map[string]string, len(items))
	for _, it := range items {
		var v any = it
		if tag != nil {
			v = tag(it)
		}
		out[path(it)] = ETagOf(v)
	}
	return out
}

// ItemETagsHeader carries per-item ETags for list responses that are plain
// JSON arrays (no envelope to put "etags" in): a JSON object path → ETag.
const ItemETagsHeader = "X-Item-ETags"

// SetItemETags sets the X-Item-ETags header (call before writing the body).
func SetItemETags(w http.ResponseWriter, tags map[string]string) {
	if len(tags) == 0 {
		return
	}
	b, err := json.Marshal(tags)
	if err != nil {
		return
	}
	w.Header().Set(ItemETagsHeader, string(b))
}
