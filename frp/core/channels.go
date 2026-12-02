package core

// Video channels: bands, band types, the fixed channel table, channel presets
// and default lane colours. Channel IDs, numbers, prefixes and frequencies are
// the de-facto standard table used by event files, and must stay byte-for-byte
// stable so imported event files resolve to the same channels.

import (
	"encoding/binary"
	"encoding/json"
	"fmt"
	"math"
	"sort"
	"strconv"
	"strings"
)

// Band is the video band enum (numeric values as stored in event files).
type Band int

const (
	BandNone      Band = 0
	BandFatshark  Band = 1
	BandRaceband  Band = 2
	BandA         Band = 3
	BandB         Band = 4
	BandE         Band = 5
	BandDJIFPVHD  Band = 6
	BandSharkByte Band = 7
	BandHDZero    Band = 7 // alias of SharkByte
	BandLowBand   Band = 8
	BandDiatone   Band = 9
	BandDJIO3     Band = 10
	BandDJIO4     Band = 11
	BandWalkSnail Band = 12
)

// bandNames is the canonical name for each value, as C# Enum.ToString /
// Newtonsoft's StringEnumConverter emit it.
//
// Quirk: SharkByte=7 and HDZero=7 are aliases. SharkByte is declared
// first. On .NET 8/9 Enum.GetName/ToString keep the
// reflection (declaration) order when the values are already non-decreasing,
// and look small enums (<=32 members) up with a linear IndexOf, so the first
// declared alias wins: Band.HDZero.ToString() == "SharkByte". Newtonsoft's
// EnumUtils likewise returns the first field with a matching value, and
// files in the wild carry `SharkByte` (alias `HDZero`) as the emitted name.
// So value 7 serializes as "SharkByte"; ParseBand accepts both.
var bandNames = map[Band]string{
	BandNone:      "None",
	BandFatshark:  "Fatshark",
	BandRaceband:  "Raceband",
	BandA:         "A",
	BandB:         "B",
	BandE:         "E",
	BandDJIFPVHD:  "DJIFPVHD",
	BandSharkByte: "SharkByte",
	BandLowBand:   "LowBand",
	BandDiatone:   "Diatone",
	BandDJIO3:     "DJIO3",
	BandDJIO4:     "DJIO4",
	BandWalkSnail: "WalkSnail",
}

// bandAliases maps every band name (including aliases) to its value.
var bandAliases = map[string]Band{
	"None":      BandNone,
	"Fatshark":  BandFatshark,
	"Raceband":  BandRaceband,
	"A":         BandA,
	"B":         BandB,
	"E":         BandE,
	"DJIFPVHD":  BandDJIFPVHD,
	"SharkByte": BandSharkByte,
	"HDZero":    BandHDZero,
	"LowBand":   BandLowBand,
	"Diatone":   BandDiatone,
	"DJIO3":     BandDJIO3,
	"DJIO4":     BandDJIO4,
	"WalkSnail": BandWalkSnail,
}

// String returns the band's enum name (C# Band.ToString()). Unknown values render
// as the number, like C#.
func (b Band) String() string {
	if n, ok := bandNames[b]; ok {
		return n
	}
	return strconv.Itoa(int(b))
}

// ParseBand parses a band name (any alias, e.g. "HDZero" or "SharkByte"),
// case-insensitively, or a numeric value.
func ParseBand(s string) (Band, error) {
	s = strings.TrimSpace(s)
	if b, ok := bandAliases[s]; ok {
		return b, nil
	}
	for name, b := range bandAliases {
		if strings.EqualFold(name, s) {
			return b, nil
		}
	}
	if n, err := strconv.Atoi(s); err == nil {
		return Band(n), nil
	}
	return BandNone, fmt.Errorf("core: unknown band %q", s)
}

// MarshalJSON writes the enum name.
func (b Band) MarshalJSON() ([]byte, error) { return json.Marshal(b.String()) }

// UnmarshalJSON accepts an enum name (any alias) or a number.
func (b *Band) UnmarshalJSON(data []byte) error {
	var n int
	if err := json.Unmarshal(data, &n); err == nil {
		*b = Band(n)
		return nil
	}
	var s string
	if err := json.Unmarshal(data, &s); err != nil {
		return err
	}
	v, err := ParseBand(s)
	if err != nil {
		return err
	}
	*b = v
	return nil
}

// Character is the band's one-letter code: "Z" for HDZero/SharkByte, otherwise
// the first letter of the enum name (so DJIFPVHD, DJIO3, DJIO4 and Diatone
// are all "D"). This is also a channel's ShortBand.
func (b Band) Character() string {
	if b == BandHDZero {
		return "Z"
	}
	n, ok := bandNames[b]
	if !ok || n == "" {
		// Undefined values have no name (C# Enum.GetName returns null);
		// return "" instead.
		return ""
	}
	return n[:1]
}

// ShortBand is an alias for Character (a channel's ShortBand).
func (b Band) ShortBand() string { return b.Character() }

// BandType returns the band's type (analogue, digital …).
func (b Band) BandType() BandType {
	switch b {
	case BandDJIFPVHD:
		return BandTypeDJIDigital
	case BandDJIO3:
		return BandTypeDJIO3Digital
	case BandDJIO4:
		return BandTypeDJIO4Digital
	case BandWalkSnail:
		return BandTypeWalkSnailDigital
	case BandHDZero:
		return BandTypeHDZeroDigital
	default:
		return BandTypeAnalogue
	}
}

// Bands returns every distinct band except None, in enum
// order.
func Bands() []Band {
	return []Band{BandFatshark, BandRaceband, BandA, BandB, BandE, BandDJIFPVHD,
		BandHDZero, BandLowBand, BandDiatone, BandDJIO3, BandDJIO4, BandWalkSnail}
}

// BandType is the band-type enum.
type BandType int

const (
	BandTypeAnalogue BandType = iota
	BandTypeDJIDigital
	BandTypeHDZeroDigital
	BandTypeDJIO3Digital
	BandTypeDJIO4Digital
	BandTypeWalkSnailDigital
)

var bandTypeNames = []string{"Analogue", "DJIDigital", "HDZeroDigital", "DJIO3Digital", "DJIO4Digital", "WalkSnailDigital"}

// String returns the BandType enum name (used e.g. as Lua "band_type").
func (t BandType) String() string {
	if t >= 0 && int(t) < len(bandTypeNames) {
		return bandTypeNames[t]
	}
	return strconv.Itoa(int(t))
}

// ParseBandType parses a BandType name (case-insensitive).
func ParseBandType(s string) (BandType, error) {
	for i, n := range bandTypeNames {
		if strings.EqualFold(n, strings.TrimSpace(s)) {
			return BandType(i), nil
		}
	}
	return BandTypeAnalogue, fmt.Errorf("core: unknown band type %q", s)
}

// MarshalJSON writes the enum name.
func (t BandType) MarshalJSON() ([]byte, error) { return json.Marshal(t.String()) }

// UnmarshalJSON accepts an enum name or a number.
func (t *BandType) UnmarshalJSON(data []byte) error {
	var n int
	if err := json.Unmarshal(data, &n); err == nil {
		*t = BandType(n)
		return nil
	}
	var s string
	if err := json.Unmarshal(data, &s); err != nil {
		return err
	}
	v, err := ParseBandType(s)
	if err != nil {
		return err
	}
	*t = v
	return nil
}

// Channel is a video channel.
type Channel struct {
	ID     ID   `json:"id"`
	Number int  `json:"number"`
	Band   Band `json:"band"`
	// Prefix is the ChannelPrefix (e.g. 'R'/'F' for HDZero); 0 = none.
	Prefix      rune   `json:"prefix,omitempty"`
	Frequency   int    `json:"frequency"`
	DisplayName string `json:"displayName,omitempty"`
}

// newChannel builds a table entry (int id, prefix, number, band).
func newChannel(id int, prefix rune, number int, band Band) Channel {
	c := Channel{ID: ChannelGUID(id), Number: number, Band: band, Prefix: prefix}
	c.Frequency = FrequencyLookup(band, prefix, number)
	c.DisplayName = c.BandChannelText()
	return c
}

// ChannelGUID reproduces the standard channel id: new Guid(bytes) where bytes[0:4] =
// BitConverter.GetBytes(id) (little-endian) and the rest are zero. .NET reads
// those first 4 bytes as the little-endian Data1, so the canonical string
// starts with id as 8 hex digits. uuid.UUID stores the canonical
// (big-endian) order, so the id goes in big-endian here.
// e.g. 9 → 00000009-0000-0000-0000-000000000000.
func ChannelGUID(id int) ID {
	var u ID
	binary.BigEndian.PutUint32(u[0:4], uint32(int32(id)))
	return u
}

// ChannelIntID returns the table int id encoded in a channel GUID, and false if
// the GUID isn't of that shape.
func ChannelIntID(id ID) (int, bool) {
	for _, b := range id[4:] {
		if b != 0 {
			return 0, false
		}
	}
	return int(int32(binary.BigEndian.Uint32(id[0:4]))), true
}

// BandChannelText is "--" for no band, else band
// character + prefix + number, e.g. "R1", "F4", "ZR1" (HDZero), "DO3" (O3),
// "DR2" (O4), "WR5" (Walksnail).
func (c Channel) BandChannelText() string {
	if c.Band == BandNone {
		return "--"
	}
	if c.Prefix != 0 {
		return c.Band.Character() + string(c.Prefix) + strconv.Itoa(c.Number)
	}
	return c.Band.Character() + strconv.Itoa(c.Number)
}

// Name returns DisplayName, falling back to BandChannelText.
func (c Channel) Name() string {
	if c.DisplayName == "" {
		return c.BandChannelText()
	}
	return c.DisplayName
}

// FrequencyText is the frequency label, e.g. "5658MHz".
func (c Channel) FrequencyText() string { return strconv.Itoa(c.Frequency) + "MHz" }

// String is "No Channel" or "Raceband 1 (5658MHz)".
func (c Channel) String() string {
	if c.Band == BandNone {
		return "No Channel"
	}
	return c.ShortString() + " (" + c.FrequencyText() + ")"
}

// ShortString is the short label: "None", "Raceband 1", "SharkByte R1".
func (c Channel) ShortString() string {
	if c.Band == BandNone {
		return "None"
	}
	if c.Prefix != 0 {
		return c.Band.String() + " " + string(c.Prefix) + strconv.Itoa(c.Number)
	}
	return c.Band.String() + " " + strconv.Itoa(c.Number)
}

// SpokenBandLetter is the letter announced for the band: the prefix if set,
// otherwise the band character.
func (c Channel) SpokenBandLetter() string {
	if c.Prefix != 0 {
		return string(c.Prefix)
	}
	return c.Band.Character()
}

// BandType returns the channel's band type.
func (c Channel) BandType() BandType { return c.Band.BandType() }

// InterferenceRangeMHz is the interference threshold: channels interfere when
// their frequencies differ by strictly less than this.
const InterferenceRangeMHz = 15

// InterferesWith reports whether two channels interfere. It compares only
// frequencies, so a channel interferes with itself, and Band None (0 MHz)
// interferes with other None channels.
func (c Channel) InterferesWith(o Channel) bool {
	return int(math.Abs(float64(c.Frequency-o.Frequency))) < InterferenceRangeMHz
}

// InterferesWithAny reports whether c interferes with any of the channels.
func (c Channel) InterferesWithAny(channels []Channel) bool {
	for _, o := range channels {
		if c.InterferesWith(o) {
			return true
		}
	}
	return false
}

// InterferingChannels returns the channels in pool that interfere with c.
func (c Channel) InterferingChannels(pool []Channel) []Channel {
	var out []Channel
	for _, o := range pool {
		if c.InterferesWith(o) {
			out = append(out, o)
		}
	}
	return out
}

// Equal reports same band, number, frequency and prefix
// (ID and DisplayName are ignored).
func (c Channel) Equal(o Channel) bool {
	return c.Band == o.Band && c.Number == o.Number && c.Frequency == o.Frequency && c.Prefix == o.Prefix
}

// FrequencyLookup returns the frequency of a band/number. Returns 0 for unknown
// combinations.
func FrequencyLookup(band Band, prefix rune, channel int) int {
	switch band {
	case BandFatshark:
		return 5740 + (channel-1)*20
	case BandRaceband, BandWalkSnail:
		return 5658 + (channel-1)*37
	case BandA:
		return 5865 + (channel-1)*-20
	case BandB:
		return 5733 + (channel-1)*19
	case BandDJIFPVHD:
		switch channel {
		case 1:
			return 5660
		case 2:
			return 5695
		case 3:
			return 5735
		case 4:
			return 5770
		case 5:
			return 5805
		case 8:
			return 5839
		case 6:
			return 5878
		case 7:
			return 5914
		}
	case BandDJIO3:
		switch channel {
		case 1:
			return 5669
		case 2:
			return 5705
		case 3:
			return 5768
		case 4:
			return 5804
		case 5:
			return 5839
		case 6:
			return 5876
		case 7:
			return 5912
		}
	case BandDJIO4:
		return FrequencyLookup(BandRaceband, prefix, channel)
	case BandE:
		switch channel {
		case 1:
			return 5705
		case 2:
			return 5685
		case 3:
			return 5665
		case 4:
			return 5645
		case 5:
			return 5885
		case 6:
			return 5905
		case 7:
			return 5925
		case 8:
			return 5945
		}
	case BandHDZero:
		// HDZero VTX firmware channel table (FREQ_* in
		// https://github.com/hd-zero/hdzero-vtx/blob/main/src/common.h):
		// R1–R8 = Raceband, E1 = 5705, F1/F2/F4 = Fatshark, L1–L8 = low band
		// 5362–5621 (VTX Rev 20230822+, low band must be unlocked).
		switch prefix {
		case 'R':
			return FrequencyLookup(BandRaceband, prefix, channel)
		case 'F':
			return FrequencyLookup(BandFatshark, prefix, channel)
		case 'E':
			if channel == 1 {
				return FrequencyLookup(BandE, prefix, channel)
			}
		case 'L':
			return FrequencyLookup(BandLowBand, prefix, channel)
		}
	case BandLowBand, BandDiatone:
		return 5362 + (channel-1)*37
	}
	return 0
}

// Predefined channel tables (fixed int ids).
var (
	ChannelNone = newChannel(0, 0, 0, BandNone)

	ChannelsFatshark = []Channel{
		newChannel(1, 0, 1, BandFatshark), newChannel(2, 0, 2, BandFatshark),
		newChannel(3, 0, 3, BandFatshark), newChannel(4, 0, 4, BandFatshark),
		newChannel(5, 0, 5, BandFatshark), newChannel(6, 0, 6, BandFatshark),
		newChannel(7, 0, 7, BandFatshark), newChannel(8, 0, 8, BandFatshark),
	}

	ChannelsRaceBand = []Channel{
		newChannel(9, 0, 1, BandRaceband), newChannel(10, 0, 2, BandRaceband),
		newChannel(11, 0, 3, BandRaceband), newChannel(12, 0, 4, BandRaceband),
		newChannel(13, 0, 5, BandRaceband), newChannel(14, 0, 6, BandRaceband),
		newChannel(15, 0, 7, BandRaceband), newChannel(16, 0, 8, BandRaceband),
	}

	ChannelsBoscamA = []Channel{
		newChannel(17, 0, 1, BandA), newChannel(18, 0, 2, BandA),
		newChannel(19, 0, 3, BandA), newChannel(20, 0, 4, BandA),
		newChannel(21, 0, 5, BandA), newChannel(22, 0, 6, BandA),
		newChannel(23, 0, 7, BandA), newChannel(24, 0, 8, BandA),
	}

	ChannelsBoscamB = []Channel{
		newChannel(25, 0, 1, BandB), newChannel(26, 0, 2, BandB),
		newChannel(27, 0, 3, BandB), newChannel(28, 0, 4, BandB),
		newChannel(29, 0, 5, BandB), newChannel(30, 0, 6, BandB),
		newChannel(31, 0, 7, BandB), newChannel(32, 0, 8, BandB),
	}

	ChannelsDJIFPVHD = []Channel{
		newChannel(33, 0, 1, BandDJIFPVHD), newChannel(34, 0, 2, BandDJIFPVHD),
		newChannel(35, 0, 3, BandDJIFPVHD), newChannel(36, 0, 4, BandDJIFPVHD),
		newChannel(37, 0, 5, BandDJIFPVHD), newChannel(38, 0, 6, BandDJIFPVHD),
		newChannel(39, 0, 7, BandDJIFPVHD), newChannel(40, 0, 8, BandDJIFPVHD),
	}

	ChannelsDJIO3 = []Channel{
		newChannel(75, 'O', 1, BandDJIO3), newChannel(76, 'O', 2, BandDJIO3),
		newChannel(77, 'O', 3, BandDJIO3), newChannel(78, 'O', 4, BandDJIO3),
		newChannel(79, 'O', 5, BandDJIO3), newChannel(80, 'O', 6, BandDJIO3),
		newChannel(81, 'O', 7, BandDJIO3),
	}

	ChannelsDJIO4 = []Channel{
		newChannel(100, 'R', 1, BandDJIO4), newChannel(101, 'R', 2, BandDJIO4),
		newChannel(102, 'R', 3, BandDJIO4), newChannel(103, 'R', 4, BandDJIO4),
		newChannel(104, 'R', 5, BandDJIO4), newChannel(105, 'R', 6, BandDJIO4),
		newChannel(106, 'R', 7, BandDJIO4), newChannel(107, 'R', 8, BandDJIO4),
	}

	ChannelsE = []Channel{
		newChannel(41, 0, 1, BandE), newChannel(42, 0, 2, BandE),
		newChannel(43, 0, 3, BandE), newChannel(44, 0, 4, BandE),
		newChannel(45, 0, 5, BandE), newChannel(46, 0, 6, BandE),
		newChannel(47, 0, 7, BandE), newChannel(48, 0, 8, BandE),
	}

	ChannelsHDZero = []Channel{
		newChannel(49, 'R', 1, BandHDZero), newChannel(50, 'R', 2, BandHDZero),
		newChannel(51, 'R', 3, BandHDZero), newChannel(52, 'R', 4, BandHDZero),
		newChannel(53, 'R', 5, BandHDZero), newChannel(54, 'R', 6, BandHDZero),
		newChannel(55, 'R', 7, BandHDZero), newChannel(56, 'R', 8, BandHDZero),
		newChannel(57, 'F', 2, BandHDZero), newChannel(58, 'F', 4, BandHDZero),
	}

	// ChannelsHDZeroExtra are the HDZero channels added by newer VTX
	// firmware (E1, F1 in Rev 20231113; low band L1–L8 in Rev 20230822):
	// see FREQ_* in https://github.com/hd-zero/hdzero-vtx/blob/main/src/common.h.
	// They are fpv-race-pits extensions to the standard table (ids 120–129 aren't
	// used by event files), labelled ZE1, ZF1, ZL1…ZL8.
	ChannelsHDZeroExtra = []Channel{
		newChannel(120, 'E', 1, BandHDZero), newChannel(121, 'F', 1, BandHDZero),
		newChannel(122, 'L', 1, BandHDZero), newChannel(123, 'L', 2, BandHDZero),
		newChannel(124, 'L', 3, BandHDZero), newChannel(125, 'L', 4, BandHDZero),
		newChannel(126, 'L', 5, BandHDZero), newChannel(127, 'L', 6, BandHDZero),
		newChannel(128, 'L', 7, BandHDZero), newChannel(129, 'L', 8, BandHDZero),
	}

	// ChannelsHDZeroLow is HDZero low band L1–L8 (5362–5621 MHz).
	ChannelsHDZeroLow = ChannelsHDZeroExtra[2:]

	// ChannelsHDZeroRace is HDZero R1-R8.
	ChannelsHDZeroRace = []Channel{
		ChannelsHDZero[0], ChannelsHDZero[1],
		ChannelsHDZero[2], ChannelsHDZero[3],
		ChannelsHDZero[4], ChannelsHDZero[5],
		ChannelsHDZero[6], ChannelsHDZero[7],
	}

	// ChannelsHDZeroIMD6C is HDZero R1, R2, F2, F4, R7, R8.
	ChannelsHDZeroIMD6C = []Channel{
		ChannelsHDZero[0], ChannelsHDZero[1],
		ChannelsHDZero[8], ChannelsHDZero[9],
		ChannelsHDZero[6], ChannelsHDZero[7],
	}

	ChannelsLowBand = []Channel{
		newChannel(59, 0, 1, BandLowBand), newChannel(60, 0, 2, BandLowBand),
		newChannel(61, 0, 3, BandLowBand), newChannel(62, 0, 4, BandLowBand),
		newChannel(63, 0, 5, BandLowBand), newChannel(64, 0, 6, BandLowBand),
		newChannel(65, 0, 7, BandLowBand), newChannel(66, 0, 8, BandLowBand),
	}

	ChannelsDiatone = []Channel{
		newChannel(67, 0, 1, BandDiatone), newChannel(68, 0, 2, BandDiatone),
		newChannel(69, 0, 3, BandDiatone), newChannel(70, 0, 4, BandDiatone),
		newChannel(71, 0, 5, BandDiatone), newChannel(72, 0, 6, BandDiatone),
		newChannel(73, 0, 7, BandDiatone), newChannel(74, 0, 8, BandDiatone),
	}

	// ChannelsIMD6C is R1, R2, F2, F4, R7, R8 — the default channel set when
	// a profile has no channel list.
	ChannelsIMD6C = []Channel{
		ChannelsRaceBand[0], ChannelsRaceBand[1],
		ChannelsFatshark[1], ChannelsFatshark[3],
		ChannelsRaceBand[6], ChannelsRaceBand[7],
	}

	ChannelsWalkSnail = []Channel{
		newChannel(110, 'R', 1, BandWalkSnail), newChannel(111, 'R', 2, BandWalkSnail),
		newChannel(112, 'R', 3, BandWalkSnail), newChannel(113, 'R', 4, BandWalkSnail),
		newChannel(114, 'R', 5, BandWalkSnail), newChannel(115, 'R', 6, BandWalkSnail),
		newChannel(116, 'R', 7, BandWalkSnail), newChannel(117, 'R', 8, BandWalkSnail),
	}
)

// allChannels is the canonical table order (union of the band arrays).
var allChannels = func() []Channel {
	var out []Channel
	for _, set := range [][]Channel{
		ChannelsFatshark, ChannelsRaceBand, ChannelsBoscamA, ChannelsBoscamB,
		ChannelsDJIFPVHD, ChannelsDJIO3, ChannelsDJIO4, ChannelsE, ChannelsHDZero,
		ChannelsLowBand, ChannelsDiatone, ChannelsWalkSnail, ChannelsHDZeroExtra,
	} {
	next:
		for _, c := range set {
			for _, e := range out { // union dedups by Equal
				if e.Equal(c) {
					continue next
				}
			}
			out = append(out, c)
		}
	}
	return out
}()

var channelsByID = func() map[ID]Channel {
	m := make(map[ID]Channel, len(allChannels)+1)
	m[ChannelNone.ID] = ChannelNone
	for _, c := range allChannels {
		m[c.ID] = c
	}
	return m
}()

// AllChannels returns a copy of every predefined channel in table order (97
// standard channels plus the 10 newer HDZero channels; excludes ChannelNone).
func AllChannels() []Channel { return append([]Channel(nil), allChannels...) }

// DefaultChannels is the default event channel set (IMD6C).
func DefaultChannels() []Channel { return append([]Channel(nil), ChannelsIMD6C...) }

// ChannelByID looks up a predefined channel (including ChannelNone) by GUID.
func ChannelByID(id ID) (Channel, bool) {
	c, ok := channelsByID[id]
	return c, ok
}

// ChannelByIntID looks up a predefined channel by its table int id.
func ChannelByIntID(id int) (Channel, bool) { return ChannelByID(ChannelGUID(id)) }

// LookupChannel finds the predefined channel for (band, number, prefix).
func LookupChannel(band Band, number int, prefix rune) (Channel, bool) {
	for _, c := range allChannels {
		if c.Band == band && c.Number == number && c.Prefix == prefix {
			return c, true
		}
	}
	return Channel{}, false
}

// ChannelByShortString finds a channel by its ShortString().
func ChannelByShortString(channels []Channel, s string) (Channel, bool) {
	for _, c := range channels {
		if c.ShortString() == s {
			return c, true
		}
	}
	return Channel{}, false
}

// ChannelsByBand returns the predefined channels of a band in table order.
func ChannelsByBand(b Band) []Channel {
	var out []Channel
	for _, c := range allChannels {
		if c.Band == b {
			out = append(out, c)
		}
	}
	return out
}

// ChannelPreset is a named channel set offered in the channel editor.
type ChannelPreset struct {
	Name     string `json:"name"`
	Channels []ID   `json:"channels"`
	// Group is the menu section (0 = analogue race sets,
	// 1 = digital, 2 = low band, 3 = other analogue bands).
	Group int `json:"group"`
}

// Presets returns the channel presets in menu order.
func Presets() []ChannelPreset {
	ids := func(cs []Channel) []ID {
		out := make([]ID, len(cs))
		for i, c := range cs {
			out[i] = c.ID
		}
		return out
	}
	return []ChannelPreset{
		{"Fatshark", ids(ChannelsFatshark), 0},
		{"RaceBand", ids(ChannelsRaceBand), 0},
		{"IMD6C", ids(ChannelsIMD6C), 0},
		{"HDZero", ids(ChannelsHDZero), 1},
		{"HDZero Race", ids(ChannelsHDZeroRace), 1},
		{"HDZero IMD6C", ids(ChannelsHDZeroIMD6C), 1},
		{"DJI", ids(ChannelsDJIFPVHD), 1},
		{"DJIO3", ids(ChannelsDJIO3), 1},
		{"DJIO4", ids(ChannelsDJIO4), 1},
		{"Walksnail Race", ids(ChannelsWalkSnail), 1},
		{"LowBand", ids(ChannelsLowBand), 2},
		{"BoscamA", ids(ChannelsBoscamA), 3},
		{"BoscamB", ids(ChannelsBoscamB), 3},
		{"E", ids(ChannelsE), 3},
		{"Diatone", ids(ChannelsDiatone), 3},
	}
}

// DefaultLaneColors are the default lane colours, in the "#RRGGBB" form
// stored in Event.ChannelColors.
var DefaultLaneColors = []string{
	"#FF0000", // red
	"#0000FF", // blue
	"#FFFF00", // yellow
	"#FF00FF", // magenta
	"#32F000", // green
	"#FFFFFF", // white
	"#00F0F0", // cyan
	"#FFA800", // orange
}

// AssignChannelColors colours lanes: channels are
// ordered by frequency then band; each channel that doesn't interfere with
// the previous one advances to the next colour (wrapping), so mutually
// interfering channels (e.g. R1 and DJI 1) share a colour. Returns colour by
// channel ID (first assignment wins).
func AssignChannelColors(channels []Channel, colors []string) map[ID]string {
	out := map[ID]string{}
	if len(channels) == 0 || len(colors) == 0 {
		return out
	}
	ordered := append([]Channel(nil), channels...)
	sort.SliceStable(ordered, func(i, j int) bool {
		if ordered[i].Frequency != ordered[j].Frequency {
			return ordered[i].Frequency < ordered[j].Frequency
		}
		return ordered[i].Band < ordered[j].Band
	})
	idx := -1
	var last *Channel
	for i := range ordered {
		c := ordered[i]
		if last == nil || !c.InterferesWith(*last) {
			idx = (idx + 1) % len(colors)
		}
		if _, ok := out[c.ID]; !ok {
			out[c.ID] = colors[idx]
		}
		last = &ordered[i]
	}
	return out
}

// SameVideo reports whether two channel ids carry the same picture: the same
// channel, or channels of two bands on one frequency (Raceband 7 and HDZero
// R7 are both 5880 MHz). Unknown ids and Band None only match themselves.
func SameVideo(a, b ID) bool {
	if a == b {
		return true
	}
	ca, okA := ChannelByID(a)
	cb, okB := ChannelByID(b)
	return okA && okB && ca.Frequency > 0 && ca.Frequency == cb.Frequency
}

// MatchChannel finds the entry of candidates that carries channel id's
// picture: the exact channel first, else one on the same frequency.
func MatchChannel(id ID, candidates []ID) (ID, bool) {
	for _, c := range candidates {
		if c == id {
			return c, true
		}
	}
	for _, c := range candidates {
		if SameVideo(id, c) {
			return c, true
		}
	}
	return ID{}, false
}

// HDZeroChannels returns every channel an HDZero VTX can tune: the standard
// table's R1–R8, F2, F4 plus E1, F1 and (when lowBand, i.e. unlocked) L1–L8.
func HDZeroChannels(lowBand bool) []Channel {
	out := append([]Channel(nil), ChannelsHDZero...)
	out = append(out, ChannelsHDZeroExtra[:2]...)
	if lowBand {
		out = append(out, ChannelsHDZeroLow...)
	}
	return out
}

// HDZeroBandwidthMHz is HDZero's occupied bandwidth: 27 MHz in its standard
// mode, 17 MHz in narrow mode (DM6300 "bw27" / "bw17" register sets in
// https://github.com/hd-zero/hdzero-vtx/blob/main/src/dm6300.c).
const (
	HDZeroBandwidthMHz       = 27
	HDZeroNarrowBandwidthMHz = 17
)
