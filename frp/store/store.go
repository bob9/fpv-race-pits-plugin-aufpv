// Package store is the plugin's view of fpv-race-pits' data, with the names the AUFPV code has always used:
//
//   - the app's documents (events, rounds, races, results, pilots) read over the plugin protocol (store.*), in the
//     app's own shapes (frp/core);
//   - the active event, read and set over the REST API;
//   - the plugin's own collections (Collection) in its KV storage (kv.*): the AUFPV link, its queue, its links to
//     AUFPV's events, brackets and pilots.
package store

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/core"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/protocol"
	"github.com/bob9/fpv-race-pits-plugins/sdk/go/rpc"
	"github.com/google/uuid"
)

// ErrNotFound is a missing document (frp.IsNotFound matches it too).
var ErrNotFound = frp.ErrNotFound

// Store reads fpv-race-pits' documents.
type Store struct{ h frp.Host }

// New is the store over a host.
func New(h frp.Host) *Store { return &Store{h: h} }

// Host is the host the store reads through.
func (s *Store) Host() frp.Host { return s.h }

func (s *Store) get(ctx context.Context, method string, id core.ID, out any) error {
	err := s.h.Call(ctx, method, protocol.IDParams{ID: id.String()}, out)
	if rpc.ErrorCode(err) == rpc.CodeNotFound {
		return fmt.Errorf("%w: %v", ErrNotFound, err)
	}
	return err
}

// ListEvents is every event.
func (s *Store) ListEvents(ctx context.Context) ([]core.Event, error) {
	var out []core.Event
	return out, s.h.Call(ctx, protocol.MethodStoreListEvents, nil, &out)
}

// GetEvent is one event.
func (s *Store) GetEvent(ctx context.Context, id core.ID) (core.Event, error) {
	var e core.Event
	return e, s.get(ctx, protocol.MethodStoreGetEvent, id, &e)
}

// ListStages is an event's stages.
func (s *Store) ListStages(ctx context.Context, eventID core.ID) ([]core.Stage, error) {
	var out []core.Stage
	return out, s.get(ctx, protocol.MethodStoreListStages, eventID, &out)
}

// ListPilots is every pilot.
func (s *Store) ListPilots(ctx context.Context) ([]core.Pilot, error) {
	var out []core.Pilot
	return out, s.h.Call(ctx, protocol.MethodStoreListPilots, nil, &out)
}

// GetPilot is one pilot.
func (s *Store) GetPilot(ctx context.Context, id core.ID) (core.Pilot, error) {
	var p core.Pilot
	return p, s.get(ctx, protocol.MethodStoreGetPilot, id, &p)
}

// ListRounds is an event's rounds.
func (s *Store) ListRounds(ctx context.Context, eventID core.ID) ([]core.Round, error) {
	var out []core.Round
	return out, s.get(ctx, protocol.MethodStoreListRounds, eventID, &out)
}

// ListRaces is an event's races.
func (s *Store) ListRaces(ctx context.Context, eventID core.ID) ([]core.Race, error) {
	var out []core.Race
	return out, s.get(ctx, protocol.MethodStoreListRaces, eventID, &out)
}

// GetRace is one race.
func (s *Store) GetRace(ctx context.Context, id core.ID) (core.Race, error) {
	var r core.Race
	return r, s.get(ctx, protocol.MethodStoreGetRace, id, &r)
}

// ListResults is an event's results.
func (s *Store) ListResults(ctx context.Context, eventID core.ID) ([]core.Result, error) {
	var out []core.Result
	return out, s.get(ctx, protocol.MethodStoreListResults, eventID, &out)
}

// ---- the active event --------------------------------------------------------

// ActiveEvent is the event race control works on.
type ActiveEvent struct {
	EventID uuid.UUID `json:"eventId"`
	Since   time.Time `json:"since"`
}

// GetActiveEvent is the active event (EventID nil when none).
func GetActiveEvent(ctx context.Context, s *Store) (ActiveEvent, error) {
	var a ActiveEvent
	err := s.h.API(ctx, "GET", "/active-event", nil, &a)
	if frp.IsNotFound(err) {
		return ActiveEvent{}, nil
	}
	return a, err
}

// SetActiveEvent makes id the active event.
func SetActiveEvent(ctx context.Context, s *Store, id uuid.UUID, _ time.Time) (ActiveEvent, error) {
	if err := s.h.API(ctx, "POST", "/events/"+id.String()+"/activate", nil, nil); err != nil {
		return ActiveEvent{}, err
	}
	return GetActiveEvent(ctx, s)
}

// ---- the plugin's own collections ---------------------------------------------

// Collection is one of the plugin's own collections of T, in its KV storage.
type Collection[T any] struct {
	h    frp.Host
	name string
}

// NewCollection is the plugin's collection name of T.
func NewCollection[T any](s *Store, name string) *Collection[T] {
	return &Collection[T]{h: s.h, name: name}
}

// Name is the collection's name.
func (c *Collection[T]) Name() string { return c.name }

func kvErr(err error) error {
	switch rpc.ErrorCode(err) {
	case rpc.CodeNotFound:
		return fmt.Errorf("%w: %v", ErrNotFound, err)
	case rpc.CodeInvalidState:
		return fmt.Errorf("%w: %v", errConflict, err)
	}
	return err
}

var errConflict = errors.New("changed meanwhile")

func (c *Collection[T]) getDoc(ctx context.Context, id string) (protocol.KVDoc, error) {
	var d protocol.KVDoc
	err := c.h.Call(ctx, protocol.MethodKVGet, protocol.KVKey{Collection: c.name, ID: id}, &d)
	return d, kvErr(err)
}

// Get reads one document.
func (c *Collection[T]) Get(ctx context.Context, id string) (T, error) {
	var v T
	d, err := c.getDoc(ctx, id)
	if err != nil {
		return v, err
	}
	return v, json.Unmarshal(d.Data, &v)
}

// Put writes a document; eventID ("" for none) scopes it to an event, so it goes with the event.
func (c *Collection[T]) Put(ctx context.Context, id, eventID string, v T) error {
	raw, err := json.Marshal(v)
	if err != nil {
		return err
	}
	return kvErr(c.h.Call(ctx, protocol.MethodKVPut, protocol.KVPutParams{Collection: c.name, ID: id, EventID: eventID, Data: raw}, nil))
}

// Update reads, changes and writes back a document, again if it changed meanwhile (as the app's store: ErrNotFound
// when there is none). fn returning an error writes nothing.
func (c *Collection[T]) Update(ctx context.Context, id string, fn func(v *T) error) (T, error) {
	for attempt := 0; ; attempt++ {
		var v T
		d, err := c.getDoc(ctx, id)
		if err != nil {
			return v, err
		}
		if err := json.Unmarshal(d.Data, &v); err != nil {
			return v, fmt.Errorf("store: decode %s/%s: %w", c.name, id, err)
		}
		ver, eventID := d.Version, d.EventID
		if err := fn(&v); err != nil {
			return v, err
		}
		raw, err := json.Marshal(v)
		if err != nil {
			return v, err
		}
		err = kvErr(c.h.Call(ctx, protocol.MethodKVPut, protocol.KVPutParams{Collection: c.name, ID: id, EventID: eventID, Version: &ver, Data: raw}, nil))
		if errors.Is(err, errConflict) && attempt < 20 {
			continue
		}
		return v, err
	}
}

// Delete removes a document (as the app's store: ErrNotFound when it isn't there; kv.delete itself doesn't say).
func (c *Collection[T]) Delete(ctx context.Context, id string) error {
	d, err := c.getDoc(ctx, id)
	if err != nil {
		return err
	}
	ver := d.Version
	err = kvErr(c.h.Call(ctx, protocol.MethodKVDelete, protocol.KVKey{Collection: c.name, ID: id, Version: &ver}, nil))
	if errors.Is(err, errConflict) { // changed meanwhile: still there, delete whatever it is now
		err = kvErr(c.h.Call(ctx, protocol.MethodKVDelete, protocol.KVKey{Collection: c.name, ID: id}, nil))
	}
	return err
}

// List is the collection's documents, or only one event's ("" for all), in id order.
func (c *Collection[T]) List(ctx context.Context, eventID string) ([]T, error) {
	return c.ListWhere(ctx, eventID, nil)
}

// ListWhere is List keeping only what keep accepts (nil: everything).
func (c *Collection[T]) ListWhere(ctx context.Context, eventID string, keep func(T) bool) ([]T, error) {
	var out []T
	after := ""
	for {
		var res protocol.KVListResult
		if err := c.h.Call(ctx, protocol.MethodKVList, protocol.KVListParams{Collection: c.name, EventID: eventID, After: after}, &res); err != nil {
			return out, kvErr(err)
		}
		for _, d := range res.Docs {
			var v T
			if err := json.Unmarshal(d.Data, &v); err != nil {
				return out, fmt.Errorf("%s/%s: %w", c.name, d.ID, err)
			}
			if keep == nil || keep(v) {
				out = append(out, v)
			}
		}
		if res.Next == "" {
			return out, nil
		}
		after = res.Next
	}
}
