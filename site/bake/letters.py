"""
The outlines of the company name for the solid letters at the end of the page
(scripts/word.ts), drawn from the Inter font that the page uses. Needs fonttools,
brotli and skia-pathops: python bake/letters.py
"""
import json, os
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
font = instantiateVariableFont(TTFont(os.path.join(SITE, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")), {"wght": 740})
cmap, em = font.getBestCmap(), font["head"].unitsPerEm; removeOverlaps(font, [cmap[ord(c)] for c in set("Compass Nexus iQ")]); glyphs = font.getGlyphSet()

def outline(char):
    """Each loop as x, y, x, y ... in thousandths of the type size; curves become short straight steps."""
    pen = DecomposingRecordingPen(glyphs); glyphs[cmap[ord(char)]].draw(pen); loops, here = [], None
    for op, args in pen.value:
        if op == "moveTo": loops.append([args[0]]); here = args[0]
        elif op == "lineTo": loops[-1].append(args[0]); here = args[0]
        elif op == "qCurveTo":
            points = list(args)
            for i, c in enumerate(points[:-1]):
                end = points[-1] if i == len(points) - 2 else tuple((a + b) / 2 for a, b in zip(c, points[i + 1]))
                n = max(1, round((sum((a - 2 * b + d) ** 2 for a, b, d in zip(here, c, end)) ** 0.5 / 4 / em * 1000 / 0.5) ** 0.5 + 0.4))  # never further than half a thousandth from the curve
                for k in range(1, n + 1): t = k / n; loops[-1].append(tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * d for a, b, d in zip(here, c, end)))
                here = end
    out = []
    for loop in loops:
        p = [(round(x * 1000 / em), round(y * 1000 / em)) for x, y in loop]; p = [q for q, r in zip(p, p[-1:] + p[:-1]) if q != r]; out.append([v for q in p for v in q])
    return out

data = {c: {"w": round(glyphs[cmap[ord(c)]].width * 1000 / em), "loops": outline(c)} for c in sorted(set("Compass Nexus iQ"))}
json.dump(data, open(os.path.join(SITE, "src/data/letters.json"), "w"), separators=(",", ":")); print(sum(len(l) // 2 for g in data.values() for l in g["loops"]), "points", {c: (g["w"], len(g["loops"])) for c, g in data.items()})
