package i18n

import (
	"fmt"
	"sort"
	"strconv"
	"strings"
	"sync"
	"unicode"

	"golang.org/x/text/feature/plural"
	"golang.org/x/text/language"
)

// The message syntax is the web app's (web/src/i18n/format.ts), an ICU MessageFormat subset:
//
//	{name}                                          a value
//	{count, plural, =0 {No laps} one {# lap} other {# laps}}
//	{place, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}
//	{kind, select, heat {Heat} other {Round}}
//
// Apostrophes never quote ("Delete '{name}'?" fills in the name); '' reads as one apostrophe. Numbers print as
// strconv would ("5800", "19.48"). Tags (<b>…</b>) keep their inner text: the server has no markup.

type nodeKind int

const (
	nText nodeKind = iota
	nArg
	nHash
	nPlural
	nSelect
	nTag
)

type node struct {
	kind     nodeKind
	text     string // nText; the name for nArg/nPlural/nSelect/nTag
	ordinal  bool
	offset   int
	cases    map[string][]node
	children []node
}

// SyntaxError is a message that doesn't parse.
type SyntaxError struct {
	Msg, Why string
	At       int
}

func (e *SyntaxError) Error() string { return fmt.Sprintf("%s at %d in %q", e.Why, e.At, e.Msg) }

type parser struct {
	src string
	i   int
}

func (p *parser) fail(why string) { panic(&SyntaxError{Msg: p.src, Why: why, At: p.i}) }

func (p *parser) ws() {
	for p.i < len(p.src) && unicode.IsSpace(rune(p.src[p.i])) {
		p.i++
	}
}

func (p *parser) ident() string {
	p.ws()
	start := p.i
	for p.i < len(p.src) && !strings.ContainsRune(" \t\n{},#<>", rune(p.src[p.i])) {
		p.i++
	}
	if p.i == start {
		p.fail("expected a name")
	}
	s := p.src[start:p.i]
	p.ws()
	return s
}

func isTagStart(s string) (string, bool) {
	if len(s) < 3 || s[0] != '<' || !(s[1] >= 'a' && s[1] <= 'z' || s[1] >= 'A' && s[1] <= 'Z') {
		return "", false
	}
	end := strings.IndexByte(s, '>')
	if end < 0 {
		return "", false
	}
	name := s[1:end]
	for _, r := range name {
		if !(unicode.IsLetter(r) || unicode.IsDigit(r) || r == '_' || r == '-') {
			return "", false
		}
	}
	return name, true
}

func (p *parser) nodes(inPlural bool, inTag bool) []node {
	var out []node
	var text strings.Builder
	flush := func() {
		if text.Len() > 0 {
			out = append(out, node{kind: nText, text: text.String()})
			text.Reset()
		}
	}
	for p.i < len(p.src) {
		c := p.src[p.i]
		switch {
		case c == '\'' && p.i+1 < len(p.src) && p.src[p.i+1] == '\'':
			text.WriteByte('\'')
			p.i += 2
		case c == '}':
			flush()
			return out
		case c == '<' && strings.HasPrefix(p.src[p.i:], "</"):
			if !inTag {
				p.fail("unexpected closing tag")
			}
			flush()
			return out
		case c == '<':
			name, ok := isTagStart(p.src[p.i:])
			if !ok {
				text.WriteByte(c)
				p.i++
				continue
			}
			flush()
			p.i += len(name) + 2
			children := p.nodes(inPlural, true)
			closing := "</" + name + ">"
			if !strings.HasPrefix(p.src[p.i:], closing) {
				p.fail("expected " + closing)
			}
			p.i += len(closing)
			out = append(out, node{kind: nTag, text: name, children: children})
		case c == '#' && inPlural:
			flush()
			out = append(out, node{kind: nHash})
			p.i++
		case c == '{':
			flush()
			p.i++
			out = append(out, p.placeholder())
		default:
			text.WriteByte(c)
			p.i++
		}
	}
	flush()
	return out
}

func (p *parser) cases(inPlural, allowOffset bool) (int, map[string][]node) {
	out := map[string][]node{}
	offset := 0
	p.ws()
	if allowOffset && strings.HasPrefix(p.src[p.i:], "offset:") {
		p.i += len("offset:")
		start := p.i
		for p.i < len(p.src) && p.src[p.i] >= '0' && p.src[p.i] <= '9' {
			p.i++
		}
		n, err := strconv.Atoi(p.src[start:p.i])
		if err != nil {
			p.fail("expected an offset")
		}
		offset = n
	}
	for {
		p.ws()
		if p.i >= len(p.src) {
			p.fail("unclosed placeholder")
		}
		if p.src[p.i] == '}' {
			break
		}
		key := p.ident()
		if p.i >= len(p.src) || p.src[p.i] != '{' {
			p.fail("expected { after " + key)
		}
		p.i++
		out[key] = p.nodes(inPlural, false)
		if p.i >= len(p.src) || p.src[p.i] != '}' {
			p.fail("unclosed case")
		}
		p.i++
	}
	if _, ok := out["other"]; !ok {
		p.fail("plural and select need an `other` case")
	}
	return offset, out
}

func (p *parser) placeholder() node {
	name := p.ident()
	if p.i < len(p.src) && p.src[p.i] == '}' {
		p.i++
		return node{kind: nArg, text: name}
	}
	if p.i >= len(p.src) || p.src[p.i] != ',' {
		p.fail("expected , or }")
	}
	p.i++
	typ := p.ident()
	if p.i >= len(p.src) || p.src[p.i] != ',' {
		p.fail("expected , after the type")
	}
	p.i++
	var n node
	switch typ {
	case "plural", "selectordinal":
		off, cs := p.cases(true, true)
		n = node{kind: nPlural, text: name, ordinal: typ == "selectordinal", offset: off, cases: cs}
	case "select":
		_, cs := p.cases(false, false)
		n = node{kind: nSelect, text: name, cases: cs}
	default:
		p.fail("unknown type " + typ)
	}
	if p.i >= len(p.src) || p.src[p.i] != '}' {
		p.fail("unclosed placeholder")
	}
	p.i++
	return n
}

// Parse checks a message's syntax.
func Parse(src string) (err error) {
	_, err = parse(src)
	return err
}

func parse(src string) (ns []node, err error) {
	defer func() {
		if r := recover(); r != nil {
			se, ok := r.(*SyntaxError)
			if !ok {
				panic(r)
			}
			err = se
		}
	}()
	p := &parser{src: src}
	ns = p.nodes(false, false)
	if p.i < len(src) {
		p.fail("unexpected }")
	}
	return ns, nil
}

var compiled sync.Map // string → []node

func compile(src string) []node {
	if v, ok := compiled.Load(src); ok {
		return v.([]node)
	}
	ns, err := parse(src)
	if err != nil {
		ns = []node{{kind: nText, text: src}}
	}
	compiled.Store(src, ns)
	return ns
}

// ArgNames lists the value names a message uses, sorted (a translation must keep every one).
func ArgNames(src string) []string {
	ns, err := parse(src)
	if err != nil {
		return nil
	}
	seen := map[string]bool{}
	var walk func([]node)
	walk = func(ns []node) {
		for _, n := range ns {
			switch n.kind {
			case nArg:
				seen[n.text] = true
			case nPlural, nSelect:
				seen[n.text] = true
				for _, c := range n.cases {
					walk(c)
				}
			case nTag:
				walk(n.children)
			}
		}
	}
	walk(ns)
	out := make([]string, 0, len(seen))
	for k := range seen {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
}

func stringify(v any) string {
	switch x := v.(type) {
	case nil:
		return ""
	case string:
		return x
	case float64:
		return strconv.FormatFloat(x, 'f', -1, 64)
	case float32:
		return strconv.FormatFloat(float64(x), 'f', -1, 32)
	case Localizer:
		return x.Localize("en")
	case fmt.Stringer:
		return x.String()
	default:
		return fmt.Sprint(x)
	}
}

func toFloat(v any) float64 {
	switch x := v.(type) {
	case int:
		return float64(x)
	case int8:
		return float64(x)
	case int16:
		return float64(x)
	case int32:
		return float64(x)
	case int64:
		return float64(x)
	case uint:
		return float64(x)
	case uint8:
		return float64(x)
	case uint16:
		return float64(x)
	case uint32:
		return float64(x)
	case uint64:
		return float64(x)
	case float32:
		return float64(x)
	case float64:
		return x
	case string:
		f, _ := strconv.ParseFloat(x, 64)
		return f
	}
	return 0
}

var formNames = map[plural.Form]string{
	plural.Other: "other", plural.Zero: "zero", plural.One: "one", plural.Two: "two", plural.Few: "few", plural.Many: "many",
}

// PluralCategory is the CLDR plural category ("one", "few", "other"…) of n in lang.
func PluralCategory(lang string, n float64, ordinal bool) string {
	tag := language.Make(lang)
	// CLDR operands: i integer digits, v visible fraction digit count, f visible fraction digits (as an integer),
	// w and t the same without trailing zeros.
	s := strconv.FormatFloat(absf(n), 'f', -1, 64)
	ip, fp, _ := strings.Cut(s, ".")
	i, _ := strconv.Atoi(ip)
	f, _ := strconv.Atoi(fp)
	v := len(fp)
	tfp := strings.TrimRight(fp, "0")
	t, _ := strconv.Atoi(tfp)
	w := len(tfp)
	rules := plural.Cardinal
	if ordinal {
		rules = plural.Ordinal
	}
	if v > 4 {
		v, w, f, t = 4, 4, f/pow10(len(fp)-4), t/pow10(len(fp)-4)
	}
	return formNames[rules.MatchPlural(tag, i, v, w, f, t)]
}

func absf(x float64) float64 {
	if x < 0 {
		return -x
	}
	return x
}

func pow10(n int) int {
	p := 1
	for ; n > 0; n-- {
		p *= 10
	}
	return p
}

func render(b *strings.Builder, ns []node, values map[string]any, lang string, hash *float64) {
	for _, n := range ns {
		switch n.kind {
		case nText:
			b.WriteString(n.text)
		case nHash:
			if hash == nil {
				b.WriteByte('#')
			} else {
				b.WriteString(strconv.FormatFloat(*hash, 'f', -1, 64))
			}
		case nArg:
			v := values[n.text]
			if l, ok := v.(Localizer); ok {
				b.WriteString(l.Localize(lang))
			} else {
				b.WriteString(stringify(v))
			}
		case nPlural:
			raw := toFloat(values[n.text])
			num := raw - float64(n.offset)
			branch, ok := n.cases["="+strconv.FormatFloat(raw, 'f', -1, 64)]
			if !ok {
				branch, ok = n.cases[PluralCategory(lang, num, n.ordinal)]
			}
			if !ok {
				branch = n.cases["other"]
			}
			render(b, branch, values, lang, &num)
		case nSelect:
			branch, ok := n.cases[stringify(values[n.text])]
			if !ok {
				branch = n.cases["other"]
			}
			render(b, branch, values, lang, hash)
		case nTag:
			render(b, n.children, values, lang, hash)
		}
	}
}

// Format fills a message (already translated) with values.
func Format(lang, msg string, values map[string]any) string {
	if !strings.ContainsAny(msg, "{<'") {
		return msg
	}
	var b strings.Builder
	render(&b, compile(msg), values, lang, nil)
	return b.String()
}
