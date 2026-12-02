package core

import (
	"regexp"
	"sort"
	"strconv"
	"strings"
)

var roundSeriesName = regexp.MustCompile(`^(.*?)(\d+)(\D*)$`)

// RoundSeries splits a round's display name into its series ("qualifying ",
// per class) and number in that series ("Qualifying 10" → 10). ok is false
// for a name without a number. It is for naming (the next "Qualifying N");
// running order never uses it.
func RoundSeries(r Round) (key string, n int, ok bool) {
	name := strings.TrimSpace(r.Name)
	if name == "" {
		name = "Round " + strconv.Itoa(r.Number)
	}
	m := roundSeriesName.FindStringSubmatch(name)
	if m == nil {
		return "", 0, false
	}
	n, err := strconv.Atoi(m[2])
	if err != nil {
		return "", 0, false
	}
	return r.ClassID.String() + "\x00" + strings.ToLower(m[1]) + "\x00" + strings.ToLower(m[3]), n, true
}

// SortRounds puts rounds in running order: the stored Order, then when the
// round was made, then Number. Never by the number in a round's name: a round
// renamed or switched to another kind ("Qualifying 11" → "Time trial 1") stays
// where it ran, and a new round added last stays last whatever it is called.
func SortRounds(rs []Round) {
	sort.SliceStable(rs, func(i, j int) bool {
		a, b := rs[i], rs[j]
		if a.Order != b.Order {
			return a.Order < b.Order
		}
		if !a.Created.Equal(b.Created) {
			return a.Created.Before(b.Created)
		}
		return a.Number < b.Number
	})
}
