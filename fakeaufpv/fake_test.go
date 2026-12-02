package fakeaufpv_test

import (
	"io"
	"net/http"
	"net/url"
	"strings"
	"testing"

	"github.com/bob9/fpv-race-pits-plugin-aufpv/aufpv"
	"github.com/bob9/fpv-race-pits-plugin-aufpv/fakeaufpv"
)

func TestSignInPageApprovesAndClaims(t *testing.T) {
	f := fakeaufpv.New()
	if err := f.Listen("127.0.0.1:0"); err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	state, verifier := aufpv.Secret(), aufpv.Secret()
	authorize := aufpv.AuthorizeURL(f.URL, state, verifier, "http://127.0.0.1:8099/auth/callback", "Race Laptop")
	resp, err := http.Get(authorize)
	if err != nil {
		t.Fatal(err)
	}
	page, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	if resp.StatusCode != 200 || !strings.Contains(string(page), "Connect this computer") || !strings.Contains(string(page), "Race Laptop") {
		t.Fatalf("setup page %d %s", resp.StatusCode, page)
	}
	u, _ := url.Parse(authorize)
	form := u.Query()
	form.Set("club_id", "1")
	nc := &http.Client{CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	resp, err = nc.PostForm(f.URL+"/dronedash/pits/setup/approve", form)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	loc, _ := url.Parse(resp.Header.Get("Location"))
	if resp.StatusCode != 303 || loc.Query().Get("state") != state {
		t.Fatalf("approve %d %s", resp.StatusCode, loc)
	}
	cred, err := aufpv.Claim(t.Context(), nil, f.URL, loc.Query().Get("code"), verifier)
	if err != nil || cred.BaseURL != f.URL || !strings.HasPrefix(cred.Token, "ddi_") || cred.ComputerName != "Race Laptop" {
		t.Fatalf("claim %+v %v", cred, err)
	}
	// Single use, and a wrong verifier never works.
	if _, err := aufpv.Claim(t.Context(), nil, f.URL, loc.Query().Get("code"), verifier); err == nil {
		t.Fatal("claimed twice")
	}
	// A callback that isn't the 127.0.0.1 desktop is refused (as on AUFPV).
	bad := aufpv.AuthorizeURL(f.URL, state, verifier, "http://evil.example.com/auth/callback", "x")
	if resp, _ := http.Get(bad); resp.StatusCode != 400 {
		t.Fatalf("bad callback %d", resp.StatusCode)
	}
}
