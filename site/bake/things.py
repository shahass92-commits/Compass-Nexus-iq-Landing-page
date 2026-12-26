"""The other icons. One family: white porcelain, thick coloured glass, steel, a teal light, and beads wherever something is counted, joined or on the move."""
import json, math, os, random
from math import sin, cos, pi, radians
from kit import *
from studio import inter
import screens
from agent import iq, mark, outline, limb, cloth, WHITE, PEARL, STEEL, NAVY, BLUE, TEAL
HERE = os.path.dirname(os.path.abspath(__file__))
CORAL, AMBER, VIOLET, SKY, ROSE = 0xff5a2c, 0xffae1f, 0x6a3dff, 0x3aa8ff, 0xff3f74

def compass():
    """The company's instrument: blue enamel case, white dial, beads for the degrees."""
    g = group(); steel = metal(0xd3dcea, 0.14); case = enamel(0x0a47d8, 0.14)
    edge = [(0, -0.22), (0.86, -0.22), (0.99, -0.17), (1.07, -0.04), (1.075, 0.05), (1.03, 0.14), (0.985, 0.17), (0.94, 0.165), (0.915, 0.10), (0.90, 0.02)]
    add(g, lathe([(p.x, p.y) for p in smooth(edge, 10)], case))
    add(g, at(ring(0.965, 0.034, steel), 0, 0.17, 0), at(disc(0.91, 0.04, enamel(0xf2f6fd, 0.35), 0.005), 0, 0.02, 0))
    add(g, at(ring(0.52, 0.0065, enamel(0x9db2d8, 0.4), 160, 10), 0, 0.044, 0))
    navy = enamel(NAVY, 0.25); blue = enamel(BLUE, 0.2)
    for i in range(72):
        a = 2 * pi * i / 72; big = i % 18 == 0; mid = i % 6 == 0; r = 0.032 if big else 0.024 if mid else 0.0145
        add(g, at(ball(r, blue if big else navy, 24), 0.835 * sin(a), 0.05, -0.835 * cos(a)))
        if mid and not big: add(g, at(ball(0.012, navy, 24), 0.775 * sin(a), 0.05, -0.775 * cos(a)))
    font = bpy.data.fonts.load(inter(700))
    for t, x, z in (("N", 0, -0.655), ("E", 0.655, 0), ("S", 0, 0.655), ("W", -0.655, 0)):
        w = word(t, 0.27, blue if t == "N" else navy, font, 0.012); add(g, at(turn(w, -pi / 2), x, 0.052, z))
    needle = group()
    for d, a, b in ((1, 0xff6a35, 0xe33a10), (-1, 0x9fb2d6, 0x5d74a6)):
        T = (0, 0.012, -d * 0.62)
        for s, c in ((-1, a), (1, b)): add(needle, mesh([(0, 0.075, 0), (s * 0.115, 0.012, 0), T, (0, 0.012, 0)], [(0, 1, 2) if s * d < 0 else (0, 2, 1), (3, 2, 1) if s * d < 0 else (3, 1, 2), (0, 2, 3), (0, 3, 1)], enamel(c, 0.2), False))
    add(needle, at(disc(0.085, 0.07, steel, 0.02), 0, 0.06, 0), at(ball(0.036, lamp(TEAL, 1.4), 32), 0, 0.10, 0))
    add(g, at(turn(needle, 0, -0.62, 0), 0, 0.075, 0))
    add(g, at(box(0.22, 0.17, 0.16, 0.05, case), 0, 0, -1.13), at(ring(0.20, 0.042, steel, 120, 24), 0, 0, -1.36))
    return at(turn(g, 0.98, 0.10, -0.16), 0, -0.02, 0)

def desk():
    """The product people log in to: a thin laptop with the whole business on its screen, and the same thing on a tablet beside it."""
    g = group(); alu = metal(0xd9dfea, 0.26); edge = metal(0xb9c3d4, 0.2); black = enamel(0x080b14, 0.08); W, D = 3.0, 2.02
    flat = lambda o, y: at(turn(o, -pi / 2), 0, y, 0)
    lap = group(flat(card(W, D, 0.062, 0.13, alu, 0.022), 0.0), flat(card(W - 0.05, D - 0.05, 0.02, 0.11, edge, 0.006), -0.036))
    add(lap, at(turn(card(2.52, 0.92, 0.006, 0.05, enamel(0x9aa6bb, 0.5, 0.1), 0.002), -pi / 2), 0, 0.0315, -0.32))
    key = enamel(0x141925, 0.45, 0.2); rows = [(0.075, [1] * 14), (0.15, [1] * 13 + [1.6]), (0.15, [1.6] + [1] * 13), (0.15, [1.9] + [1] * 11 + [1.7]), (0.15, [2.4] + [1] * 10 + [2.2]), (0.15, [1, 1, 1, 1.25, 5.6, 1.25, 1, 1, 1, 1])]; z = -0.755
    for deep, keys in rows:
        gap = 0.018; unit = (2.46 - gap * (len(keys) - 1)) / sum(keys); x = -1.23
        for w in keys: add(lap, at(turn(card(w * unit, deep - gap, 0.016, 0.018, key, 0.005, 2), -pi / 2), x + w * unit / 2, 0.040, z + deep / 2)); x += w * unit + gap
        z += deep + 0.004
    add(lap, at(turn(card(1.18, 0.70, 0.004, 0.05, metal(0xcdd5e3, 0.32), 0.0015), -pi / 2), 0, 0.0318, 0.60))
    for s in (-1, 1):  # the speakers, in dots
        for i in range(4):
            for j in range(19): add(lap, at(ball(0.0085, enamel(0x3a4560, 0.5), 10), s * (1.325 + i * 0.030), 0.0305, -0.74 + j * 0.046))
    lid = group(at(card(W, 1.96, 0.036, 0.13, alu, 0.014), 0, 0.98, -0.018), at(card(W - 0.03, 1.93, 0.006, 0.115, black, 0.002), 0, 0.98, 0.002), at(pane(W - 0.13, 1.80, 0.075, screens.dashboard()), 0, 0.985, 0.0065), at(ball(0.011, enamel(0x26304a, 0.1), 16), 0, 1.918, 0.0055))
    add(lap, at(turn(lid, -0.33), 0, 0.045, -D / 2 + 0.03), at(turn(disc(0.030, 2.2, edge, 0.004), 0, 0, pi / 2), 0, 0.022, -D / 2 + 0.018))
    add(g, at(turn(lap, 0, 0, 0), 0, 0, 0))
    T, H = 1.10, 1.52; tab = group(card(T, H, 0.040, 0.095, alu, 0.015), at(card(T - 0.02, H - 0.02, 0.006, 0.086, black, 0.002), 0, 0, 0.020), at(pane(T - 0.09, H - 0.09, 0.055, screens.tablet()), 0, 0, 0.0245))
    pen = group(at(turn(lathe([(0.0, 0.60), (0.022, 0.595), (0.026, 0.57), (0.026, -0.48), (0.009, -0.585), (0.0, -0.60)], enamel(WHITE, 0.2), 32), 0, 0, 0), T / 2 + 0.03, 0.02, 0.0)); add(tab, pen)
    add(g, at(size(turn(tab, -0.26, -0.20, 0.0), 0.90), 1.36, 0.665, 1.02))
    return at(turn(g, 0.20, -0.36, 0.0), -0.09, -0.88, -0.1)

def phone():
    """The newest kind of phone: a steel edge, glass to the rim, and apps that stand a little off the screen."""
    g = group(); steel = metal(0xdfe5ef, 0.13); add(g, card(1.16, 2.36, 0.15, 0.25, steel, 0.045), at(card(1.10, 2.30, 0.02, 0.225, enamel(0x04060c, 0.03), 0.008), 0, 0, 0.068), at(pane(1.045, 2.245, 0.20, screens.phone()), 0, 0, 0.0795))
    add(g, at(card(0.30, 0.082, 0.006, 0.041, enamel(0x030408, 0.04), 0.002), 0, 1.0, 0.084), at(ball(0.014, enamel(0x1b2a5c, 0.05), 20), 0.10, 1.0, 0.082))
    apps = ["map", "sun", "chat", "iq", "agent", "play", "heart", "cloud", "cal", "call", "mail", "web", "music"]; s = 0.205
    def tile(n, x, y, z): o = card(s, s, 0.030, 0.062, metal(0xffffff, 0.3), 0.008); a, b, f = screens.GLYPHS[n]; add(g, at(group(o, at(pane(s - 0.004, s - 0.004, 0.060, screens.app(n, a, b, f), 0.003, 0.95, 0.1), 0, 0, 0.0165)), x, y, z))
    order = ["iq", "map", "sun", "chat", "play", "agent", "heart", "cal", "cloud"]
    for i, n in enumerate(order): tile(n, (i % 3 - 1) * 0.305, 0.17 - (i // 3) * 0.305, 0.125 + (0.05 if n in ("iq", "agent") else 0))
    add(g, ghost(at(card(0.94, 0.29, 0.03, 0.12, glass(0xffffff, 0, 0.22), 0.012), 0, -0.90, 0.10)))
    for i, n in enumerate(("call", "mail", "web", "music")): tile(n, -0.33 + i * 0.22, -0.90, 0.135)
    for x, y, h in ((0.583, 0.42, 0.30), (-0.583, 0.62, 0.10), (-0.583, 0.42, 0.18), (-0.583, 0.18, 0.18)): add(g, at(box(0.022, h, 0.060, 0.010, steel, 4), x, y, 0))
    return at(turn(g, -0.14, -0.50, 0.13), 0.0, 0, 0)

def headset():
    """White porcelain round a deep pane of glass; behind it a landscape stands in beads of light."""
    g = group()
    def visor(w, h, d, n=4.4, back=0.0):
        def fn(u, t):
            a = u * 2 * pi; b = t * pi; v = Vector((sin(b) * cos(a), cos(b), sin(b) * sin(a)))
            v *= (abs(v.x) ** n + abs(v.y) ** n + abs(v.z) ** n) ** (-1 / n)
            notch = 0.36 * math.exp(-((v.x / 0.2) ** 2)) if v.y < 0 else 0; q = v.x * w * 0.7; r = 1.43 + v.z * d
            return (sin(q) * r, v.y * h * (1 - notch), cos(q) * r - 1.43 + back)
        return fn
    add(g, surface(visor(1.23, 0.66, 0.20, back=-0.10), 260, 150, enamel(WHITE, 0.16)))
    add(g, surface(visor(1.16, 0.60, 0.13, back=0.085), 260, 150, ramp([(0, 0x1238c8), (0.5, 0x4a16d8), (1, 0xc02a8a)], "X", "enamel", 0.05, -1.1, 1.1)))
    add(g, surface(visor(1.17, 0.61, 0.10, back=0.055), 260, 150, metal(0xc4cede, 0.15)))
    for j in range(9):
        for i in range(33):
            u = (i - 16) / 16; q = u * 0.70; y = -0.30 + j * 0.052 + 0.17 * math.exp(-((u - 0.30) / 0.24) ** 2) * (1 - j / 14) + 0.10 * math.exp(-((u + 0.42) / 0.2) ** 2) * (1 - j / 14)
            if (abs(u) < 0.2 and y < -0.24) or u < -0.90: continue
            edge = 1 - max(0, abs(u) - 0.8) * 3; R = 1.43 + 0.225; c = (TEAL, 0x55d8ff, 0x7fb6ff, 0xc9b4ff)[min(3, j // 2)]
            add(g, at(ball(0.0125 * (1.25 - j * 0.07) * edge, lamp(c, 1.5), 12), sin(q) * R, y, cos(q) * R - 1.43))
    add(g, surface(visor(1.12, 0.60, 0.22, back=-0.33), 200, 120, cloth(0x8393b3, 160)))
    loop = smooth([(-1.05, 0, -0.55), (-1.17, 0.04, -1.10), (-0.88, 0.12, -1.82), (0, 0.16, -2.16), (0.88, 0.12, -1.82), (1.17, 0.04, -1.10), (1.05, 0, -0.55)], 26); n = len(loop); v, f = [], []
    for i, p in enumerate(loop):
        t = (loop[min(i + 1, n - 1)] - loop[max(i - 1, 0)]).normalized(); out = t.cross(Vector((0, 1, 0))).normalized(); rib = 0.012 * sin(i * 1.9)
        for k in range(28): a = 2 * pi * k / 28; v.append(tuple(p + Vector((0, 1, 0)) * cos(a) * 0.27 + out * sin(a) * (0.055 + rib)))
    for i in range(n - 1):
        for k in range(28): f.append((i * 28 + k, i * 28 + (k + 1) % 28, (i + 1) * 28 + (k + 1) % 28, (i + 1) * 28 + k))
    add(g, mesh(v, f, cloth(0xff6a35, 120, 0.2)))
    add(g, at(turn(disc(0.085, 0.10, metal(0xe3e9f4, 0.15), 0.02), 0, 0, 0), 0.62, 0.66, -0.14), at(box(0.32, 0.07, 0.11, 0.032, metal(0xe3e9f4, 0.15)), -0.55, 0.655, -0.14))
    badge = iq(0.115, enamel(NAVY, 0.2), lamp(0x1f6bff, 1.1))
    add(g, at(turn(badge, 0, 1.0, 0), 1.150, 0.0, -0.285))
    return at(turn(g, 0.32, -0.46, 0.02), -0.14, 0.02, 0.5)

def land():
    d = json.load(open(os.path.join(HERE, "land-110m.json"))); s, t = d["transform"]["scale"], d["transform"]["translate"]; arcs = []
    for a in d["arcs"]:
        x = y = 0; q = []
        for dx, dy in a: x += dx; y += dy; q.append((x * s[0] + t[0], y * s[1] + t[1]))
        arcs.append(q)
    rings = []
    for geo in d["objects"]["land"]["geometries"]:
        for poly in geo["arcs"]:
            for r in poly:
                q = []
                for i in r: q += arcs[i] if i >= 0 else arcs[~i][::-1]
                rings.append(q)
    from PIL import Image, ImageDraw
    im = Image.new("1", (1440, 720)); dr = ImageDraw.Draw(im)
    for q in rings: dr.polygon([((x + 180) * 4, (90 - y) * 4) for x, y in q], fill=1)
    return lambda lon, lat: im.getpixel((int((lon + 180) * 4) % 1440, min(719, int((90 - lat) * 4))))

def globe():
    """The world in beads round blue glass; one bead is lit, where the company works."""
    g = group(); R = 1.06; w = group(); isle = land(); p = lambda lon, lat, r: (r * cos(radians(lat)) * sin(radians(lon)), r * sin(radians(lat)), r * cos(radians(lat)) * cos(radians(lon)))
    add(w, ball(R, enamel(0x1259f2, 0.12), 128))
    white = enamel(0xf4f8ff, 0.25); step = 4.6
    for i in range(-16, 18):
        lat = i * step; n = max(1, round(360 * cos(radians(lat)) / step))
        for k in range(n):
            lon = -180 + 360 * (k + 0.5 * (i % 2)) / n
            if isle(lon, lat): add(w, at(ball(0.0335, white, 24), *p(lon, lat, R + 0.004)))
    home = p(76.9, 8.6, R + 0.02); add(w, at(ball(0.075, enamel(CORAL, 0.12), 40), *home))
    n = Vector(home).normalized(); halo = ring(0.135, 0.014, lamp(CORAL, 1.2), 80, 12); halo.rotation_mode = "QUATERNION"; halo.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(n); add(w, at(halo, *(n * (R + 0.012))))
    w.rotation_mode = "XYZ"; add(g, turn(w, radians(16), radians(-88), 0))
    orbit = group(ring(1.40, 0.014, metal(0xaebdd8, 0.15), 240, 16))
    for a, r, c in ((0.5, 0.075, TEAL), (2.6, 0.055, AMBER), (4.4, 0.065, VIOLET)): add(orbit, at(ball(r, enamel(c, 0.12), 40), 1.40 * cos(a), 0, 1.40 * sin(a)))
    add(g, turn(orbit, 0.34, 0, -0.36))
    A = [(0, 0), (0, -0.98), (0.225, -0.765), (0.375, -1.10), (0.545, -1.025), (0.395, -0.70), (0.70, -0.68)]
    cur = group(outline([(A, 0.035)], 0.10, 0.055, enamel(WHITE, 0.14)), at(outline([(A, 0.02)], 0.10, 0.004, enamel(NAVY, 0.14)), 0, 0, 0.062))
    add(g, at(size(turn(cur, 0.0, -0.22, 0.10), 0.88), -0.13, 0.05, 1.24))
    return at(turn(g, 0, 0, 0), -0.05, 0.02, -0.2)

def bloom():
    """Design as something that opens: petals of coloured porcelain round a heart of beads."""
    g = group(); rows = [(11, 1.20, 0.30, 0.02, [(0, 0x3d1fd6), (0.5, 0x8a35ff), (1, 0xd58bff)]), (10, 1.0, 0.52, 0.10, [(0, 0x8a1fe0), (0.5, 0xe33fc4), (1, 0xffa0dc)]), (8, 0.78, 0.80, 0.18, [(0, 0xd01f7a), (0.5, 0xff4f78), (1, 0xffb39c)]), (6, 0.55, 1.08, 0.24, [(0, 0xff4a2c), (0.6, 0xff8a3a), (1, 0xffd08a)])]
    for q, (n, L, tilt, z, cols) in enumerate(rows):
        m = ramp(cols, "X", "petal", 0.3, 0.05, 1.0, through=0.35)
        def fn(u, q, L=L, row=q):
            t = 0.02 + 0.98 * sin(q * pi / 2)
            # Broad and round at the tip, with a crease down the middle and a rolled rim.
            wide = (0.31, 0.33, 0.36, 0.40)[row] * (0.22 + 0.78 * sin(pi / 2 * t / 0.60) if t < 0.60 else max(0.0, 1 - ((t - 0.60) / 0.40) ** 2.3) ** 0.5) + 0.002
            y = (u - 0.5) * 2; x = t
            return (x, y * wide, 0.20 * t * t - 0.14 * t + 0.42 * (y * wide) ** 2 + 0.010 * math.exp(-(y * 5) ** 2) * sin(pi * t))
        for i in range(n):
            o = surface(fn, 44, 72, m, False); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = 0.022; s.offset = 0; size(o, L); arm = group(turn(o, 0, -tilt, 0)); arm.rotation_mode = "XYZ"
            add(g, at(turn(arm, 0, 0, 2 * pi * (i + 0.5 * (q % 2)) / n + q * 0.13), 0, 0, z))
    for i in range(46):
        r = 0.030 * math.sqrt(i) * 1.02; a = i * 2.39996; add(g, at(ball(0.036, enamel(AMBER if i > 14 else 0xffd76a, 0.12), 32), r * cos(a), r * sin(a), 0.50 + 0.10 * (1 - (r / 0.2) ** 2)))
    for i in range(10):
        a = i * 2 * pi / 10 + 0.1; stem = smooth([(0.12 * cos(a), 0.12 * sin(a), 0.42), (0.23 * cos(a), 0.23 * sin(a), 0.66), (0.31 * cos(a), 0.31 * sin(a), 0.76)], 8); add(g, tube(stem, 0.008, enamel(0xffb14a, 0.3), 10), at(ball(0.036, enamel(TEAL if i % 5 == 0 else 0xffe08a, 0.12), 32), *stem[-1]))
    return at(turn(g, -0.50, 0.40, 0.1), 0, 0.02, -0.1)

def chart():
    """Every bead is one thing counted. The tubes are glass, so the amounts can be read from any side."""
    g = group(); add(g, at(card(2.62, 0.98, 0.17, 0.30, enamel(WHITE, 0.18), 0.05), 0, 0, 0)); base = g.children[0]; turn(base, -pi / 2); base.location = (0, -1.02, 0)
    add(g, at(turn(card(2.40, 0.76, 0.02, 0.22, enamel(NAVY, 0.15), 0.006), -pi / 2), 0, -0.93, 0))
    col = (0x8fc0ff, 0x3f8bff, BLUE, VIOLET, ROSE); r = 0.168; tops = []
    for i, (n, room) in enumerate(((2, 3), (3, 4), (3, 4), (5, 6), (6, 7))):
        x = -0.94 + i * 0.47
        for k in range(n): add(g, at(ball(r, enamel(col[i], 0.10), 64), x, -0.755 + k * r * 1.985, 0))
        h = room * r * 1.985 + 0.02
        shell = [(0.196, 0), (0.196, h - 0.10)] + [(0.196 * cos(a * pi / 20), h - 0.10 + 0.13 * sin(a * pi / 20)) for a in range(1, 11)]
        add(g, ghost(at(lathe([(max(0, p), y) for p, y in reversed(shell)] + [(max(0, p - 0.014), min(y, h + 0.012)) for p, y in shell], glass(ior=1.18), 96), x, -0.93, 0)))
        add(g, at(ring(0.203, 0.024, metal(0xd6deec, 0.12), 96, 16), x, -0.915, 0)); tops.append((x, -0.93 + h + 0.20, 0.0))
    path = smooth(tops, 20); add(g, *beads(path, 0.026, 0.075, enamel(CORAL, 0.12)))
    for t in tops: add(g, at(ball(0.082, enamel(CORAL, 0.10), 48), *t))
    add(g, at(turn(ring(0.13, 0.014, lamp(TEAL, 1.3), 80, 12), pi / 2), *tops[-1]))
    return at(turn(g, 0.22, -0.44, 0), 0, -0.22, 0)

def cloud():
    """A cloud of clear blue glass with the traffic inside it, let down on strings of beads to the things it joins."""
    g = group(); lumps = [(-0.78, 0.20, 0, 0.40), (-0.34, 0.50, -0.04, 0.55), (0.32, 0.44, 0, 0.60), (0.86, 0.16, 0, 0.40), (0.02, 0.08, 0.14, 0.46), (-0.44, 0.02, 0.10, 0.36), (0.48, 0.02, 0.12, 0.38)] + [(-0.62 + 0.27 * i, -0.02, 0, 0.29) for i in range(6)]
    add(g, blend(lumps, glass(0x3f9dff, 1.25, 0.03, 1.22), 0.03, 46)); random.seed(4); done = []
    while len(done) < 54:
        x, y, z = random.uniform(-0.95, 0.95), random.uniform(-0.12, 0.85), random.uniform(-0.25, 0.3); r = random.choice((0.05, 0.065, 0.085))
        if any((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2 < (q - 0.15) ** 2 for a, b, c, q in lumps) and all((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2 > (r + q + 0.015) ** 2 for a, b, c, q in done): done.append((x, y, z, r)); add(g, at(ball(r, enamel((BLUE, 0x2f7bff, WHITE, BLUE, NAVY, TEAL)[len(done) % 6], 0.12), 40), x, y, z))
    for (x, y, z), top, c in (((-0.88, -0.98, 0.12), (-0.52, -0.24, 0.05), BLUE), ((0.02, -1.20, 0.30), (0.02, -0.26, 0.10), CORAL), ((0.92, -0.98, 0.12), (0.56, -0.24, 0.05), 0x0fb08d)):
        add(g, *beads(smooth([top, ((x + top[0]) / 2 - x * 0.05, (y + top[1]) / 2 + 0.03, z), (x, y + 0.27, z)], 16), 0.036, 0.088, metal(0xc6d1e4, 0.12)))
        add(g, at(box(0.47, 0.47, 0.47, 0.13, enamel(c, 0.13), 12), x, y, z), at(turn(disc(0.095, 0.05, enamel(WHITE, 0.2), 0.015), pi / 2), x, y, z + 0.235), at(ball(0.04, lamp(TEAL, 1.3), 32), x, y, z + 0.262))
    add(g, *beads(smooth([(-0.62, -1.0, 0.16), (-0.42, -1.10, 0.24), (-0.24, -1.17, 0.3)], 10), 0.03, 0.08, metal(0xc6d1e4, 0.12)), *beads(smooth([(0.28, -1.17, 0.3), (0.46, -1.10, 0.24), (0.66, -1.0, 0.16)], 10), 0.03, 0.08, metal(0xc6d1e4, 0.12)))
    return at(turn(g, 0.10, -0.32, 0), 0, 0.24, 0)

def kit():
    """An agent taken apart: its core, and the tools that plug into it."""
    g = group(); s = 1.0
    add(g, puff(1.12, 1.06, 1.06, enamel(WHITE, 0.16), 4.6, 200, 120))
    face = outline([([(-0.41, 0.24), (0.41, 0.24), (0.43, 0.08), (0.33, -0.24), (0.14, -0.31), (-0.14, -0.31), (-0.33, -0.24), (-0.43, 0.08)], 0.045)], 0.06, 0.014, enamel(0x05070d, 0.05))
    lip = outline([([(-0.43, 0.26), (0.43, 0.26), (0.455, 0.08), (0.35, -0.26), (0.15, -0.33), (-0.15, -0.33), (-0.35, -0.26), (-0.455, 0.08)], 0.05)], 0.04, 0.012, enamel(BLUE, 0.2))
    add(g, at(lip, 0, 0.02, 0.515), at(face, 0, 0.02, 0.530))
    for e in (-1, 1):
        for i in range(7): add(g, at(outline([([(-0.06, -0.008), (0.06, -0.008), (0.06, 0.008), (-0.06, 0.008)], 0.004)], 0.006, 0.002, lamp(TEAL, 1.5)), e * 0.19 - 0.012 + i * 0.004, 0.09 - i * 0.026, 0.578))
    parts = [((1.30, 0.06, 0.05), CORAL, 0), ((-1.30, -0.05, 0.05), 0x0fb08d, 1), ((0.05, 1.24, 0), VIOLET, 0), ((-0.04, -1.24, 0), AMBER, 1), ((0.80, 0.80, -0.75), ROSE, 1), ((-0.82, 0.84, 0.42), SKY, 0), ((0.80, -0.82, 0.42), BLUE, 0), ((-0.96, -0.90, 0.20), NAVY, 1)]
    for (x, y, z), c, kind in parts:
        v = Vector((x, y, z)); n = v.normalized(); start = 0.62
        socket = group(disc(0.13, 0.09, metal(0xc9d3e4, 0.14), 0.02), at(ring(0.085, 0.014, lamp(TEAL, 1.2), 60, 12), 0, 0.05, 0)); socket.rotation_mode = "QUATERNION"; socket.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(n); add(g, at(socket, *(n * (0.575 + 0.05 * (abs(n.z) > 0.3)))))
        add(g, *beads([n * 0.70, v - n * 0.27], 0.036, 0.086, metal(0xb9c6dc, 0.12)))
        add(g, at(ball(0.255, enamel(c, 0.10), 64) if kind else box(0.44, 0.44, 0.44, 0.12, enamel(c, 0.12), 12), x, y, z))
        if not kind: add(g, at(turn(disc(0.09, 0.03, enamel(WHITE, 0.2), 0.01), pi / 2), x, y, z + 0.222))
    return at(turn(g, 0.22, -0.46, 0.04), 0, 0.04, 0)

def plane():
    """A message on its way, its path set in beads."""
    g = group(); V = {"nose": (1.5, 0.62, 0), "left": (-1.16, 0.5, 0.98), "right": (-1.0, 0.72, -1.0), "foldL": (-0.92, 0.1, 0.15), "foldR": (-0.92, 0.14, -0.13), "keel": (-0.78, -0.62, 0.02)}
    for a, b, c, m in (("nose", "left", "foldL", 0xeef4ff), ("nose", "foldL", "keel", 0x1c5cff), ("nose", "keel", "foldR", 0x0a37ad), ("nose", "foldR", "right", 0xc9dbfb)):
        o = mesh([V[a], V[b], V[c]], [(0, 1, 2)], enamel(m, 0.18), False); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = 0.028; s.offset = 0; e = o.modifiers.new("b", "BEVEL"); e.width = 0.008; e.segments = 3; add(g, o)
    add(g, tube([Vector(V["left"]) + Vector((0, 0.012, 0)), Vector(V["nose"]) + Vector((0, 0.012, 0))], 0.013, enamel(BLUE, 0.2), 12))
    path = smooth([(-0.80, -0.50, 0.02), (-1.20, -0.82, 0.1), (-0.85, -1.2, 0.1), (-0.35, -1.02, 0.1), (-0.55, -0.70, 0.1), (-1.1, -0.95, 0.1), (-1.7, -1.32, 0.1)], 16)
    row = beads(path, 0.042, 0.115, enamel(CORAL, 0.12)); add(g, *row)
    for i, o in enumerate(row): size(o, 0.05 - 0.026 * i / len(row))
    badge = iq(0.24, enamel(WHITE, 0.2), lamp(0x8fd0ff, 1.2)); a, b, c = (Vector(V[k]) for k in ("nose", "foldL", "keel")); n = (b - a).cross(c - a).normalized(); n = n if n.z > 0 else -n
    along = (a - (b + c) / 2).normalized(); badge.rotation_mode = "QUATERNION"; from mathutils import Matrix; up = n.cross(along); badge.rotation_quaternion = Matrix((along, up, n)).transposed().to_quaternion()
    add(g, at(badge, *(b * 0.42 + c * 0.36 + a * 0.22 + n * 0.022)))
    return at(turn(g, 0.5, -0.32, 0.22), 0.05, 0.2, 0)

def rocket(ship=True, stand=True):
    """Launch day: a white rocket on its pad. Nothing touches between the two, so the dots can let it go."""
    g = group(); steel = metal(0xc9d3e4, 0.16); navy = enamel(NAVY, 0.2); blue = enamel(BLUE, 0.14); white = enamel(WHITE, 0.15)
    hull = smooth([(0.30, -0.78), (0.40, -0.52), (0.455, -0.12), (0.445, 0.28), (0.385, 0.62), (0.29, 0.90)], 14); nose = smooth([(0.29, 0.90), (0.19, 1.13), (0.095, 1.28), (0.03, 1.355), (0.0, 1.37)], 12)
    wide = lambda y: next((a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y) for a, b in zip(hull, hull[1:]) if a.y <= y <= b.y), 0.3)
    add(g, lathe([(p.x, p.y) for p in reversed(hull)], white), lathe([(max(0, p.x), p.y) for p in reversed(nose)], blue))
    add(g, at(ring(0.292, 0.020, steel, 120, 16), 0, 0.90, 0), at(ring(wide(-0.44) + 0.002, 0.018, enamel(CORAL, 0.14), 120, 16), 0, -0.44, 0), at(ball(0.036, lamp(TEAL, 1.4), 32), 0, 1.385, 0))
    for y, n in ((0.80, 22), (-0.36, 30)):
        for i in range(n): a = 2 * pi * i / n; r = wide(y); add(g, at(ball(0.0125, enamel(0x7f93bb, 0.2), 16), r * sin(a), y, r * cos(a)))
    # Window, sign, fins, engine.
    port = group(at(turn(ring(0.175, 0.040, steel, 100, 24), pi / 2), 0, 0, 0.0), turn(disc(0.165, 0.05, enamel(0x0a1f5c, 0.05), 0.01), pi / 2), at(turn(ring(0.118, 0.011, lamp(TEAL, 1.3), 80, 12), pi / 2), 0, 0, 0.034)); tilt = 0.16
    add(g, at(turn(port, -tilt, 0, 0), 0, 0.42, wide(0.42) - 0.005))
    add(g, at(turn(iq(0.155, enamel(NAVY, 0.25), lamp(0x1f6bff, 1.15), 0.12), 0.05, 0, 0), 0, -0.10, 0.462))
    F = [(0.26, 0.12), (0.52, -0.16), (0.70, -0.62), (0.70, -1.02), (0.60, -0.98), (0.44, -0.80), (0.22, -0.70)]
    for a in (0.62, 0.62 + 2 * pi / 3, 0.62 + 4 * pi / 3):
        fin = group(outline([(F, 0.09)], 0.035, 0.026, blue)); rim = tube(smooth([(0.545, -0.20, 0), (0.725, -0.64, 0), (0.722, -1.0, 0)], 10), 0.014, enamel(0x9cc4ff, 0.2), 12); add(fin, rim); add(g, turn(fin, 0, a - pi / 2, 0))
    add(g, lathe([(0.0, -0.74), (0.23, -0.74), (0.25, -0.80), (0.20, -0.86), (0.25, -0.98), (0.285, -1.05), (0.27, -1.06), (0.235, -0.99), (0.17, -0.88), (0.0, -0.88)], steel), at(ring(0.245, 0.014, enamel(CORAL, 0.2), 100, 12), 0, -0.955, 0))
    pad = group(at(disc(0.98, 0.10, white, 0.04), 0, -1.42, 0), at(disc(0.80, 0.02, navy, 0.006), 0, -1.362, 0), at(ring(0.52, 0.012, lamp(TEAL, 1.2), 160, 12), 0, -1.35, 0), at(ring(0.982, 0.016, blue, 160, 12), 0, -1.42, 0))
    for i in range(24): a = 2 * pi * i / 24; add(pad, at(ball(0.026, lamp(0x8fd0ff, 1.1) if i % 2 else enamel(CORAL, 0.15), 24), 0.68 * sin(a), -1.345, 0.68 * cos(a)))
    whole = group(g, pad); MARKS.update(nozzle=(whole, (0, -1.05, 0)), pad=(whole, (0, -1.36, 0)), top=(whole, (0, 1.40, 0)))
    for part, wanted in ((g, ship), (pad, stand)):
        if not wanted:
            for o in part.children_recursive: o.hide_render = True
    return at(turn(whole, 0.10, -0.34, 0), 0, 0.06, 0)
def rocket_ship(): return rocket(stand=False)
def rocket_pad(): return rocket(ship=False)
