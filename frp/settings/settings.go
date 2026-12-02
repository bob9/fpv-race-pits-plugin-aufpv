// Package settings is the plugin's own settings documents (in its KV storage), and the club's language as the app
// tells the plugin when it starts.
package settings

import (
	"context"
	"encoding/json"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/rpc"
)

// Collection is the KV collection the documents are kept in.
const Collection = "settings"

// ErrNotFound is a document that was never written.
var ErrNotFound = frp.ErrNotFound

// Settings reads and writes the plugin's settings documents.
type Settings struct {
	h frp.Host
	// ClubLang is the club's language (initialize's host.clubLanguage; "" = English).
	ClubLang func() string
}

// New is the settings over h.
func New(h frp.Host, clubLang func() string) *Settings { return &Settings{h: h, ClubLang: clubLang} }

// Get reads the document key into v (ErrNotFound when there is none).
func (s *Settings) Get(ctx context.Context, key string, v any) error {
	var d protocol.KVDoc
	if err := s.h.Call(ctx, protocol.MethodKVGet, protocol.KVKey{Collection: Collection, ID: key}, &d); err != nil {
		if rpc.ErrorCode(err) == rpc.CodeNotFound {
			return ErrNotFound
		}
		return err
	}
	return json.Unmarshal(d.Data, v)
}

// Put writes v as the document key.
func (s *Settings) Put(ctx context.Context, key string, v any) error {
	raw, err := json.Marshal(v)
	if err != nil {
		return err
	}
	return s.h.Call(ctx, protocol.MethodKVPut, protocol.KVPutParams{Collection: Collection, ID: key, Data: raw}, nil)
}

// ClubLanguage is the club's language (English when the app didn't say).
func ClubLanguage(_ context.Context, s *Settings) string {
	if s != nil && s.ClubLang != nil {
		if l := s.ClubLang(); l != "" {
			return l
		}
	}
	return "en"
}
