package jobs

import (
	"context"
	"errors"
	"time"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/frp/httpx"
)

const KindPlatformPsh = "platform-push"

const StatusQueued = "queued"

// Job is the API Job. Its stage, message and error are written in the club's language (Settings → General →
// Language): a job runs in the background and everyone watching it reads the same text.
type Job struct {
	ID          string            `json:"id"`
	Kind        string            `json:"kind"`
	Status      string            `json:"status"`
	Progress    float64           `json:"progress"`
	Stage       string            `json:"stage,omitempty"`
	Message     string            `json:"message,omitempty"`
	CreatedAt   time.Time         `json:"createdAt"`
	StartedAt   *time.Time        `json:"startedAt"`
	FinishedAt  *time.Time        `json:"finishedAt"`
	Result      map[string]any    `json:"result,omitempty"`
	DownloadURL *string           `json:"downloadUrl"`
	Error       *httpx.Problem    `json:"error"`
	Links       map[string]string `json:"links,omitempty"`
}

// Jobs runs jobs the app's Jobs list shows; a plugin has none of its own (Shared is nil), so its pushes are
// described from their queue item instead.
type Jobs struct{}

// Handle is a running job's handle.
type Handle struct{}

// Shared is the app's job runner: none in a plugin.
func Shared() *Jobs { return nil }

// Start runs fn as a job (never called: Shared is nil).
func (j *Jobs) Start(ctx context.Context, kind string, fn func(ctx context.Context, h *Handle) error) (Job, error) {
	return Job{}, errors.New("jobs: not available to a plugin")
}

// Progress, SetMessage, SetResult and Lang mirror the app's job handle.
func (h *Handle) Progress(float64, string) {}
func (h *Handle) SetMessage(string)        {}
func (h *Handle) SetResult(any)            {}
func (h *Handle) Lang() string             { return "en" }
