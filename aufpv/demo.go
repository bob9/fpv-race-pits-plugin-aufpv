package aufpv

import (
	"context"
	"net/url"
)

// SeedDemo points sign-in at a local stand-in for AUFPV (the --demo fake on
// a loopback port) so the Website & sharing page can link and unlink for real
// without touching the internet. A demo that was linked on an earlier run
// keeps its link: the fake is told to accept the stored laptop key and the
// club address moves to the fake's new port. accept may be nil.
func (s *Service) SeedDemo(ctx context.Context, authBase string, accept func(token string)) error {
	base, err := NormalizeBase(authBase)
	if err != nil {
		return err
	}
	_, err = s.update(ctx, func(st *linkState) error {
		st.AuthBase = base
		if st.Credential != nil && isLoopbackURL(st.Credential.BaseURL) {
			st.Credential.BaseURL = base
			st.Rejected, st.Offline, st.LastError = false, false, ""
			if accept != nil {
				accept(st.Credential.Token)
			}
		}
		return nil
	})
	return err
}

func isLoopbackURL(raw string) bool {
	u, err := url.Parse(raw)
	return err == nil && isLoopbackHost(u.Hostname())
}
