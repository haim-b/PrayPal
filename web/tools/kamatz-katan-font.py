"""
Builds the app's prayer font: Noto Sans Hebrew with a kamatz katan (U+05C7) and a chataf kamatz (U+05B3) that are easy to
tell from a regular kamatz. Both are pronounced "o".

    npm run kamatz-katan-font     (from web/; needs Python with fonttools and brotli: pip install fonttools brotli)

Noto's own kamatz katan is a smaller kamatz. Here it is the regular kamatz with a longer and thicker stem, at every
weight. The chataf kamatz gets the same stem, and keeps its bar and its sheva.

Then all the niqqud and te'amim are made larger and bolder, as in Segoe UI Semilight, which draws them far clearer than
Noto does: dots grow most, bars less, and the niqqud less than the te'amim. Each mark keeps its distance from its letter, and those below the
letter come a little closer to it. The letters stay as they are.

Last, some te'amim move to where Segoe puts them, which is where they go (ravia, kadma and azla over the letter's
center, not its left edge), and the holam of a consonant vav (U+05BA, as in מִצְוֹת; see tools/holam-haser.ts) goes
left of the vav, not over it.

Output (committed): app/src/assets/fonts/praypal-hebrew.woff2, under the font's own license (OFL, beside it), which asks
nothing more of a changed copy than to keep it.
"""

import copy
import shutil
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables

WEB = Path(__file__).resolve().parent.parent
PACKAGE = WEB / "node_modules/@fontsource-variable/noto-sans-hebrew"
SOURCE = PACKAGE / "files/noto-sans-hebrew-hebrew-wght-normal.woff2"
OUTPUT = WEB / "app/src/assets/fonts"
FAMILY = "PrayPal Hebrew"

KAMATZ = 0x05B8
KAMATZ_KATAN = 0x05C7
CHATAF_KAMATZ = 0x05B3

# The stem against the regular kamatz's.
STEM_LENGTH = 2.0
STEM_THICKNESS = 1.85

# The niqqud and te'amim, against Noto's. A part of a mark (a contour) narrower than SMALL along an axis, such as a dot
# or a bar's thickness, grows by DOT along it; a longer one, such as a bar's length or a ta'am, by LONG. The space
# between a mark's parts grows as its parts do. The te'amim's dots are 1.75 times Noto's, as Segoe UI Semilight's are;
# the niqqud grows 15% less than the te'amim, so it doesn't weigh on the letters.
TEAMIM_DOT, TEAMIM_LONG = 1.75, 1.45
NIQQUD_DOT, NIQQUD_LONG = 1.49, 1.23
MARK_SMALL = 70  # in units of an em of 1000
# How much closer the marks below the letter come to it, in units of an em of 1000.
MARK_RAISE = 20
# The marks' code points: the te'amim and the niqqud, without the letter-like signs among them (maqaf, paseq, sof
# pasuq, nun hafukha). Other glyphs the font marks as marks (their forms in ligatures) are changed too.
MARKS = [*range(0x0591, 0x05BE), 0x05BF, 0x05C1, 0x05C2, 0x05C4, 0x05C5, 0x05C7]
# The niqqud among them: the vowels, the dagesh, and the shin's and sin's dots.
NIQQUD = [*range(0x05B0, 0x05BD), 0x05C1, 0x05C2, 0x05C7]

# Where the te'amim above the letter go. Noto puts these at the letter's left edge, as if they came after it, or past
# its edges: centered over the letter go ravia, kadma (and azla, its twin) and geresh, as in Segoe UI Semilight; at its
# right edge, before it, geresh muqdam and telisha gedola, as in Segoe. Segol (segolta), telisha ketana and zarka
# (U+05AE, zinor), which come after the letter, stand over its left half rather than half or wholly past it, as Noto
# and Segoe have them.
ABOVE_CENTER = [0x0597, 0x05A8, 0x059C]
ABOVE_LEFT_INSIDE = [0x0592, 0x05A9, 0x05AE]
ABOVE_RIGHT = [0x059D, 0x05A0]
# The two te'amim Noto has, by where they go: one at the letter's center, one at its left edge.
ABOVE_CENTER_SAMPLE = 0x05AB
ABOVE_LEFT_SAMPLE = 0x0599
# How far past the letter's right edge a ta'am there ends, in units of an em of 1000. It stands mostly over the letter,
# as in Segoe, so that it doesn't reach the letter before.
EDGE_OUTSIDE = 10
# The holam of a consonant vav (U+05BA, as in מִצְוֹת): left of the vav, not over it as the holam male is. Its dot ends
# this far before the vav, in units of an em of 1000.
VAV = 0x05D5
HOLAM_HASER = 0x05BA
HOLAM_HASER_GAP = 10

# The kamatz's outline, also the first one of the chataf kamatz's three: the stem's left end and right end, then the bar around it.
#   0 ─ 7   the stem's bottom (left, right)
#   1 ─ 6   where the stem meets the bar
#   2, 3, 4, 5   the bar
STEM_BOTTOM = (0, 7)
STEM_LEFT = (0, 1)
STEM_RIGHT = (6, 7)


def reshape(points, shift):
    """The kamatz's points (or their changes at another weight) as a kamatz katan's."""
    points = [list(p) for p in points]
    extra = (points[7][0] - points[0][0]) * (STEM_THICKNESS - 1) / 2
    length = points[0][1] - points[1][1]
    for i in STEM_LEFT:
        points[i][0] -= extra
    for i in STEM_RIGHT:
        points[i][0] += extra
    for i in STEM_BOTTOM:
        points[i][1] = points[1][1] + length * STEM_LENGTH
    return [(round(x + shift), round(y)) for x, y in points]


def center(points):
    return (min(x for x, _ in points) + max(x for x, _ in points)) / 2


def main():
    font = TTFont(SOURCE)
    cmap = font.getBestCmap()
    kamatz, katan = cmap[KAMATZ], cmap[KAMATZ_KATAN]
    glyf, gvar = font["glyf"], font["gvar"]

    source, target = glyf[kamatz], glyf[katan]
    points = list(source.coordinates)
    if len(points) != 8 or len(target.coordinates) != 8:
        raise SystemExit("The kamatz's outline isn't the one this script knows.")

    # Centered where Noto's own katan is, so the marks' positions under the letters hold.
    shift = center(list(target.coordinates)) - center(points)

    # The other weights, as changes from the default one. The katan's own shift between weights is kept with its width.
    own = {tuple(sorted(v.axes.items())): v for v in gvar.variations[katan]}
    variations = []
    for variation in gvar.variations[kamatz]:
        deltas = variation.coordinates
        if any(d is None for d in deltas):
            deltas = fill(variation, source)
        phantom = deltas[8:]
        other = own.get(tuple(sorted(variation.axes.items())))
        move = 0
        if other is not None:
            filled = fill(other, target)
            move = bar_center(filled) - bar_center(deltas)
            phantom = filled[8:]
        copy = type(variation)(variation.axes, reshape(deltas[:8], move) + list(phantom))
        variations.append(copy)

    target.coordinates = type(target.coordinates)(reshape(points, shift))
    target.recalcBounds(glyf)
    advance, _ = font["hmtx"][katan]
    font["hmtx"][katan] = (advance, target.xMin)
    gvar.variations[katan] = variations

    reshape_chataf(glyf, gvar, cmap[CHATAF_KAMATZ])
    enlarge_marks(font)
    place_marks(font)

    for record in font["name"].names:
        text = record.toUnicode()
        if record.nameID in (1, 3, 4, 16):
            record.string = text.replace("Noto Sans Hebrew", FAMILY)
        elif record.nameID in (6, 25):
            record.string = text.replace("NotoSansHebrew", FAMILY.replace(" ", ""))

    OUTPUT.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(OUTPUT / "praypal-hebrew.woff2")
    shutil.copyfile(PACKAGE / "LICENSE", OUTPUT / "OFL.txt")
    print(f"Kamatz {points}")
    print(f"Katan  {list(target.coordinates)}")


def reshape_chataf(glyf, gvar, name):
    """Gives the chataf kamatz the katan's stem, in place. The sheva's dots (the points after the first 8) stay."""
    glyph = glyf[name]
    points = list(glyph.coordinates)
    if len(glyph.endPtsOfContours) != 3 or glyph.endPtsOfContours[0] != 7:
        raise SystemExit("The chataf kamatz's outline isn't the one this script knows.")

    # Before the outline changes: the changes left out are worked out from it.
    for variation in gvar.variations[name]:
        deltas = fill(variation, glyph)
        variation.coordinates = reshape(deltas[:8], 0) + [(round(x), round(y)) for x, y in deltas[8:]]
    glyph.coordinates = type(glyph.coordinates)(reshape(points[:8], 0) + points[8:])
    glyph.recalcBounds(glyf)
    print(f"Chataf {list(glyph.coordinates)[:8]}")


def enlarge_marks(font):
    """Makes the niqqud and te'amim larger, in place, at every weight."""
    glyf, gvar = font["glyf"], font["gvar"]
    unit = font["head"].unitsPerEm / 1000
    cmap = font.getBestCmap()
    names = {cmap[c] for c in MARKS if c in cmap}
    if "GDEF" in font and font["GDEF"].table.GlyphClassDef:
        names |= {n for n, c in font["GDEF"].table.GlyphClassDef.classDefs.items() if c == 3}
    # Marks of other scripts (the Latin ones the font has) stay.
    names -= {g for c, g in cmap.items() if not 0x0591 <= c <= 0x05C7}
    # By how a glyph's name starts: a chataf joined with a meteg (uni05B2200D05BD) is niqqud too.
    niqqud = tuple(cmap[c] for c in NIQQUD if c in cmap)

    changed = 0
    for name in sorted(names):
        glyph = glyf[name]
        if glyph.isComposite():
            raise SystemExit(f"{name} is made of other glyphs, which this script doesn't change.")
        if glyph.numberOfContours <= 0:
            continue
        points = list(glyph.coordinates)
        ends = list(glyph.endPtsOfContours)
        dot, long = (NIQQUD_DOT, NIQQUD_LONG) if name.startswith(niqqud) else (TEAMIM_DOT, TEAMIM_LONG)
        plan = mark_plan(points, ends, unit, dot, long)
        new = enlarge(points, ends, unit, plan)

        # The other weights: each one's outline enlarged as the default one is, kept as its change from the new default.
        for variation in gvar.variations.get(name, []):
            deltas = fill(variation, glyph)
            other = [(x + dx, y + dy) for (x, y), (dx, dy) in zip(points, deltas)]
            moved = enlarge(other, ends, unit, plan)
            variation.coordinates = [(round(a - c), round(b - d)) for (a, b), (c, d) in zip(moved, new)] + [
                (round(x), round(y)) for x, y in deltas[len(points):]
            ]
        glyph.coordinates = type(glyph.coordinates)([(round(x), round(y)) for x, y in new])
        glyph.recalcBounds(glyf)
        advance, _ = font["hmtx"][name]
        font["hmtx"][name] = (advance, glyph.xMin)
        changed += 1
    print(f"Marks  {changed} enlarged")


def place_marks(font):
    """Moves the te'amim above the letter to their places (see ABOVE_CENTER), and the holam of a consonant vav to its."""
    glyf = font["glyf"]
    unit = font["head"].unitsPerEm / 1000
    cmap = font.getBestCmap()
    lookups = mark_lookups(font)
    center = next(s for s in lookups if cmap[ABOVE_CENTER_SAMPLE] in s.MarkCoverage.glyphs)
    left = next(s for s in lookups if cmap[ABOVE_LEFT_SAMPLE] in s.MarkCoverage.glyphs)

    def mark_box(code):
        glyph = glyf[cmap[code]]
        return glyph.xMin, glyph.xMax

    # A mark's anchor is where it meets the letter's: its center over the letter's center, its right end at the
    # letter's right edge, or its left end at the letter's left edge.
    right = add_class(center, lambda name, anchor: glyf[name].xMax + EDGE_OUTSIDE * unit)
    left_inside = add_class(center, lambda name, anchor: glyf[name].xMin)
    for code in ABOVE_CENTER:
        x0, x1 = mark_box(code)
        move_mark(font, lookups, center, 0, cmap[code], (x0 + x1) / 2)
    for code in ABOVE_RIGHT:
        move_mark(font, lookups, center, right, cmap[code], mark_box(code)[1])
    for code in ABOVE_LEFT_INSIDE:
        move_mark(font, lookups, center, left_inside, cmap[code], mark_box(code)[0])

    # The holam haser keeps its anchor; the vav's moves so the dot ends HOLAM_HASER_GAP before the vav's left side.
    haser, vav = cmap[HOLAM_HASER], cmap[VAV]
    record = left.MarkArray.MarkRecord[left.MarkCoverage.glyphs.index(haser)]
    dot_right = record.MarkAnchor.XCoordinate - glyf[haser].xMax
    beside = add_class(
        left, lambda name, anchor: glyf[vav].xMin - HOLAM_HASER_GAP * unit + dot_right if name == vav else anchor.XCoordinate
    )
    move_mark(font, lookups, left, beside, haser, record.MarkAnchor.XCoordinate)
    print(f"Places {len(ABOVE_CENTER) + len(ABOVE_RIGHT) + len(ABOVE_LEFT_INSIDE) + 1} marks moved")


def mark_lookups(font):
    """The mark-to-base subtables of the font's 'mark' feature."""
    gpos = font["GPOS"].table
    found = []
    for record in gpos.FeatureList.FeatureRecord:
        if record.FeatureTag != "mark":
            continue
        for index in record.Feature.LookupListIndex:
            lookup = gpos.LookupList.Lookup[index]
            for table in lookup.SubTable:
                kind = lookup.LookupType
                if kind == 9:
                    kind, table = table.ExtensionLookupType, table.ExtSubTable
                if kind == 4 and table not in found:
                    found.append(table)
    return found


def add_class(table, x_of):
    """Adds a mark class to a mark-to-base subtable: each letter's anchor for it is a copy of its first class's, at x_of."""
    for name, record in zip(table.BaseCoverage.glyphs, table.BaseArray.BaseRecord):
        anchor = copy.deepcopy(record.BaseAnchor[0])
        if anchor is not None:
            anchor.XCoordinate = round(x_of(name, anchor))
        record.BaseAnchor.append(anchor)
    table.ClassCount += 1
    return table.ClassCount - 1


def move_mark(font, tables, target, mark_class, name, x):
    """Takes the mark out of every subtable it is in, and puts it in target's mark_class, its anchor at x."""
    anchor = None
    for table in tables:
        glyphs = table.MarkCoverage.glyphs
        if name in glyphs:
            index = glyphs.index(name)
            anchor = anchor or table.MarkArray.MarkRecord[index].MarkAnchor
            del glyphs[index]
            del table.MarkArray.MarkRecord[index]
            table.MarkArray.MarkCount -= 1
    if anchor is None:
        raise SystemExit(f"{name} isn't placed over letters in this font.")
    anchor = copy.deepcopy(anchor)
    anchor.XCoordinate = round(x)
    record = otTables.MarkRecord()
    record.Class, record.MarkAnchor = mark_class, anchor
    marks = list(zip(target.MarkCoverage.glyphs, target.MarkArray.MarkRecord)) + [(name, record)]
    marks.sort(key=lambda m: font.getGlyphID(m[0]))
    target.MarkCoverage.glyphs = [m[0] for m in marks]
    target.MarkArray.MarkRecord = [m[1] for m in marks]
    target.MarkArray.MarkCount = len(marks)


def contours(ends):
    start = 0
    for end in ends:
        yield range(start, end + 1)
        start = end + 1


def box(points):
    xs, ys = [x for x, _ in points], [y for _, y in points]
    return min(xs), min(ys), max(xs), max(ys)


def mark_plan(points, ends, unit, dot, long):
    """Where the mark is against its letter (below, above or inside), how much each of its contours grows along x and y, and
    how much the space between them does."""
    _, bottom, _, top = box(points)
    where = "below" if top <= 0 else "above" if bottom >= 400 * unit else "inside"
    scales = []
    for part in contours(ends):
        x0, y0, x1, y1 = box([points[i] for i in part])
        scales.append(tuple(dot if size < MARK_SMALL * unit else long for size in (x1 - x0, y1 - y0)))
    return where, scales, long


def enlarge(points, ends, unit, plan):
    """The mark's points, enlarged by plan around the side that faces the letter."""
    where, scales, spread = plan
    x0, y0, x1, y1 = box(points)
    ax = (x0 + x1) / 2
    ay = {"below": y1, "above": y0, "inside": (y0 + y1) / 2}[where]
    out = list(points)
    for part, (sx, sy) in zip(contours(ends), scales):
        px0, py0, px1, py1 = box([points[i] for i in part])
        cx, cy = (px0 + px1) / 2, (py0 + py1) / 2
        nx, ny = ax + (cx - ax) * spread, ay + (cy - ay) * spread
        for i in part:
            x, y = points[i]
            out[i] = (nx + (x - cx) * sx, ny + (y - cy) * sy)

    # Back against the letter: the same distance from it (a little closer below it), and the same center.
    nx0, ny0, nx1, ny1 = box(out)
    dx = ax - (nx0 + nx1) / 2
    dy = {"below": y1 + MARK_RAISE * unit - ny1, "above": y0 - ny0, "inside": (y0 + y1 - ny0 - ny1) / 2}[where]
    return [(x + dx, y + dy) for x, y in out]


def bar_center(deltas):
    """How far the bar's center moves (points 2-5 are the bar's corners)."""
    return sum(deltas[i][0] for i in (2, 3, 4, 5)) / 4


def fill(variation, glyph):
    """The changes of all points, with those the font leaves out (None) worked out as a renderer does."""
    from fontTools.varLib.iup import iup_delta

    coordinates = list(glyph.coordinates) + [(0, 0)] * 4
    return list(iup_delta(variation.coordinates, coordinates, list(glyph.endPtsOfContours)))


if __name__ == "__main__":
    main()
