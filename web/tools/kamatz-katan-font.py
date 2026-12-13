"""
Builds the app's prayer font: Noto Sans Hebrew with a kamatz katan (U+05C7) and a chataf kamatz (U+05B3) that are easy to
tell from a regular kamatz. Both are pronounced "o".

    npm run kamatz-katan-font     (from web/; needs Python with fonttools and brotli: pip install fonttools brotli)

Noto's own kamatz katan is a smaller kamatz. Here it is the regular kamatz with a longer and thicker stem, at every
weight. The chataf kamatz gets the same stem, and keeps its bar and its sheva. Everything else in the font stays.

Output (committed): app/src/assets/fonts/praypal-hebrew.woff2, under the font's own license (OFL, beside it), which asks
nothing more of a changed copy than to keep it.
"""

import shutil
from pathlib import Path

from fontTools.ttLib import TTFont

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
