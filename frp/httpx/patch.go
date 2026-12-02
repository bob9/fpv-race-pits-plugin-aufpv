package httpx

import (
	"bytes"
	"encoding/json"
	"net/http"
	"reflect"
)

// MergePatch applies an RFC 7386 JSON Merge Patch from the request to current.
//
// The patch body is first validated by strictly decoding it into a fresh
// value of patchSchema's type (pass a pointer to the operation's *Patch struct),
// so unknown and read-only fields are rejected. It is then merged into the
// JSON form of current and decoded back into current. It returns the list of
// top-level fields that were present in the patch.
func MergePatch(r *http.Request, current any, patchSchema any) ([]string, error) {
	body, err := ReadBody(r)
	if err != nil {
		return nil, err
	}
	return MergePatchBytes(body, current, patchSchema)
}

// MergePatchBytes is MergePatch on a raw body.
func MergePatchBytes(body []byte, current any, patchSchema any) ([]string, error) {
	if patchSchema != nil {
		if err := DecodeBytes(body, patchSchema); err != nil {
			return nil, err
		}
	}
	var patch map[string]any
	if err := json.Unmarshal(body, &patch); err != nil || patch == nil {
		return nil, BadRequest("a merge patch must be a JSON object")
	}
	curJSON, err := json.Marshal(current)
	if err != nil {
		return nil, err
	}
	var doc map[string]any
	if err := json.Unmarshal(curJSON, &doc); err != nil {
		return nil, err
	}
	merged := mergeValue(doc, patch)
	out, err := json.Marshal(merged)
	if err != nil {
		return nil, err
	}
	// Decode into a zeroed value so fields removed by the patch (null) clear.
	if rv := reflect.ValueOf(current); rv.Kind() == reflect.Pointer && !rv.IsNil() {
		rv.Elem().Set(reflect.Zero(rv.Elem().Type()))
	}
	dec := json.NewDecoder(bytes.NewReader(out))
	if err := dec.Decode(current); err != nil {
		return nil, decodeProblem(err)
	}
	fields := make([]string, 0, len(patch))
	for k := range patch {
		fields = append(fields, k)
	}
	return fields, nil
}

func mergeValue(target any, patch any) any {
	pm, ok := patch.(map[string]any)
	if !ok {
		return patch
	}
	tm, ok := target.(map[string]any)
	if !ok {
		tm = map[string]any{}
	}
	for k, v := range pm {
		if v == nil {
			delete(tm, k)
			continue
		}
		tm[k] = mergeValue(tm[k], v)
	}
	return tm
}
