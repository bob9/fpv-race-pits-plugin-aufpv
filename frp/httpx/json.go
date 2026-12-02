package httpx

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"strconv"
	"strings"
)

// MaxBodyBytes is the default request body limit for JSON bodies.
const MaxBodyBytes = 1 << 20

func writeJSON(w http.ResponseWriter, status int, contentType string, v any) {
	var buf bytes.Buffer
	enc := json.NewEncoder(&buf)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(v); err != nil {
		http.Error(w, `{"status":500,"code":"internal","title":"encode failed"}`, http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Content-Length", strconv.Itoa(buf.Len()))
	// Bodies may hold text in the reader's language (internal/i18n), so caches keep one per language.
	if !strings.Contains(w.Header().Get("Vary"), "Accept-Language") {
		w.Header().Add("Vary", "Accept-Language")
	}
	w.WriteHeader(status)
	_, _ = w.Write(buf.Bytes())
}

// JSON writes v as application/json with status.
func JSON(w http.ResponseWriter, status int, v any) {
	writeJSON(w, status, "application/json", v)
}

// OK writes v with 200.
func OK(w http.ResponseWriter, v any) { JSON(w, http.StatusOK, v) }

// Created writes v with 201 and a Location header (when location != "").
func Created(w http.ResponseWriter, location string, v any) {
	if location != "" {
		w.Header().Set("Location", location)
	}
	JSON(w, http.StatusCreated, v)
}

// NoContent writes 204.
func NoContent(w http.ResponseWriter) { w.WriteHeader(http.StatusNoContent) }

// Decode strictly decodes a JSON request body into dst: the content type must
// be JSON (or merge-patch JSON), unknown fields are rejected, the body is
// limited to MaxBodyBytes and must hold exactly one JSON value.
func Decode(r *http.Request, dst any) error {
	body, err := ReadBody(r)
	if err != nil {
		return err
	}
	return DecodeBytes(body, dst)
}

// DecodeOptional is Decode but treats an empty body as "no fields set".
func DecodeOptional(r *http.Request, dst any) error {
	body, err := ReadBody(r)
	if err != nil {
		return err
	}
	if len(bytes.TrimSpace(body)) == 0 {
		return nil
	}
	return DecodeBytes(body, dst)
}

// ReadBody reads a JSON body with the size limit and content-type check.
func ReadBody(r *http.Request) ([]byte, error) { return ReadBodyLimit(r, MaxBodyBytes) }

// ReadBodyLimit is ReadBody with a custom size limit (e.g. themes carrying
// data-URL logos).
func ReadBodyLimit(r *http.Request, limit int64) ([]byte, error) {
	if ct := r.Header.Get("Content-Type"); ct != "" {
		mt, _, err := mime.ParseMediaType(ct)
		if err != nil || !(mt == "application/json" || mt == "application/merge-patch+json" || strings.HasSuffix(mt, "+json")) {
			return nil, NewProblem(http.StatusUnsupportedMediaType, "unsupported-media-type",
				"Unsupported media type", "Send application/json.")
		}
	}
	if r.Body == nil {
		return nil, nil
	}
	b, err := io.ReadAll(http.MaxBytesReader(nil, r.Body, limit))
	if err != nil {
		var mbe *http.MaxBytesError
		if errors.As(err, &mbe) {
			return nil, NewProblem(http.StatusRequestEntityTooLarge, "too-large", "Body too large",
				fmt.Sprintf("Request bodies are limited to %d bytes.", limit))
		}
		return nil, BadRequest("could not read body: %v", err)
	}
	return b, nil
}

// DecodeBytes strictly decodes b into dst (see Decode).
func DecodeBytes(b []byte, dst any) error {
	if len(bytes.TrimSpace(b)) == 0 {
		return BadRequest("request body is empty")
	}
	dec := json.NewDecoder(bytes.NewReader(b))
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return decodeProblem(err)
	}
	if dec.More() {
		return BadRequest("body must contain a single JSON value")
	}
	var extra json.RawMessage
	if err := dec.Decode(&extra); err != io.EOF {
		return BadRequest("body must contain a single JSON value")
	}
	return nil
}

func decodeProblem(err error) error {
	var se *json.SyntaxError
	var te *json.UnmarshalTypeError
	switch {
	case errors.As(err, &se):
		return BadRequest("malformed JSON at byte %d", se.Offset)
	case errors.As(err, &te):
		field := "/" + strings.ReplaceAll(te.Field, ".", "/")
		return Validation(FieldIssue{Field: field, Message: fmt.Sprintf("must be %s", jsonKind(te.Type.Kind().String())), Code: "type"})
	case strings.HasPrefix(err.Error(), "json: unknown field "):
		name := strings.Trim(strings.TrimPrefix(err.Error(), "json: unknown field "), `"`)
		return Validation(FieldIssue{Field: "/" + name, Message: "unknown field", Code: "unknown-field"})
	case errors.Is(err, io.ErrUnexpectedEOF):
		return BadRequest("truncated JSON body")
	default:
		// Typed errors from custom UnmarshalJSON (UUIDs, enums, times).
		return Validation(FieldIssue{Field: "", Message: err.Error(), Code: "invalid"})
	}
}

func jsonKind(k string) string {
	switch k {
	case "string":
		return "a string"
	case "bool":
		return "a boolean"
	case "slice", "array":
		return "an array"
	case "map", "struct":
		return "an object"
	default:
		return "a number"
	}
}
