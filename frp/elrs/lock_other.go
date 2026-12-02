//go:build !unix

package elrs

import (
	"errors"
	"os"
)

// tryLock opens the lock file for exclusive use: on Windows an open file
// with no share flags can't be opened again, and the handle closes (freeing
// the lock) if the process dies. Elsewhere it falls back to an O_EXCL marker.
func tryLock(path string) (func(), error) {
	f, err := os.OpenFile(path, os.O_RDWR|os.O_CREATE|os.O_EXCL, 0o644)
	if errors.Is(err, os.ErrExist) {
		// A leftover marker from a crash: try to take it over.
		if rmErr := os.Remove(path); rmErr != nil {
			return nil, ErrLocked
		}
		f, err = os.OpenFile(path, os.O_RDWR|os.O_CREATE|os.O_EXCL, 0o644)
	}
	if err != nil {
		if errors.Is(err, os.ErrExist) {
			return nil, ErrLocked
		}
		return nil, err
	}
	return func() {
		f.Close()
		_ = os.Remove(path)
	}, nil
}
