package dto

// EntityChange is the payload of *.updated topics (event.updated,
// pilot.updated, registration.updated, race.updated …).
type EntityChange struct {
	Kind          string   `json:"kind"`
	ID            string   `json:"id"`
	Op            string   `json:"op"` // created | updated | deleted
	ETag          string   `json:"etag,omitempty"`
	Href          string   `json:"href,omitempty"`
	ChangedFields []string `json:"changedFields,omitempty"`
	// PreviousName is the name before a rename (event.updated with "name" changed), so titles made from it
	// (stream broadcasts not yet live) can follow.
	PreviousName string `json:"previousName,omitempty"`
}
