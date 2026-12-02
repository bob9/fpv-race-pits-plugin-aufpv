package elrs

import (
	"os"
	"path/filepath"
)

// Single-instance locks. Two fpv-race-pits on one computer must never both drive
// goggles: one per data folder may own the backpack (and a goggle source's
// transport takes one per key, so two pollers never each run half of its
// commands: LockFile).

// LockFile takes an exclusive lock on path, returning its release (ErrLocked when another holds it).
func LockFile(path string) (func(), error) { return lockFile(path) }

// lockFile takes an exclusive lock on path, returning its release.
func lockFile(path string) (func(), error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, err
	}
	return tryLock(path)
}
