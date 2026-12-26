"""The Compass Nexus iQ agent: white helmet, compass ear, white iQ jacket."""
import math, bpy
from math import sin, cos, pi
from mathutils import Vector, Matrix
from kit import *

WHITE, PEARL, STEEL, NAVY, BLUE, TEAL = 0xf3f6fb, 0xdfe6f1, 0x9aa9c4, 0x10276b, 0x0a5cff, 0x2ee6b8

def cloth(h, weave=150.0, bump=0.12):
    m = bpy.data.materials.new("cloth"); m.use_nodes = True; t = m.node_tree; p = t.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = srgb(h); p.inputs["Roughness"].default_value = 0.88; p.inputs["Sheen Weight"].default_value = 0.35; p.inputs["Sheen Roughness"].default_value = 0.5
    c = t.nodes.new("ShaderNodeTexCoord"); n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = weave; n.inputs["Detail"].default_value = 3
    b = t.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = 0.01
    t.links.new(c.outputs["Object"], n.inputs["Vector"]); t.links.new(n.outputs[0], b.inputs["Height"]); t.links.new(b.outputs[0], p.inputs["Normal"])
    return m

def shell_cloth(h):
    """The skin of a padded jacket: tight, a little shiny."""
    m = cloth(h, 220.0, 0.05); p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = 0.42; p.inputs["Sheen Weight"].default_value = 0.15; p.inputs["Coat Weight"].default_value = 0.25; p.inputs["Coat Roughness"].default_value = 0.3
    return m
def padded(k, rows):
    """Rows of padding: full between the seams, drawn in at each of them."""
    return abs(sin(k * rows * pi)) ** 0.55

def limb(path, radii, m, k=64, steps=16, fold=None, flat=1.0, bands=()):
    P = smooth(path, steps); R = [v.x for v in smooth([(r, 0, 0) for r in radii], steps)]; n = len(P)
    v, f = [], []; N = None; T0 = None
    for i in range(n):
        T = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        N = Vector((0, 0, 1)).cross(T).normalized() if N is None else (T0.rotation_difference(T) @ N).normalized()
        B = T.cross(N); T0 = T
        for j in range(k):
            a = 2 * pi * j / k; r = R[i] * (1 + (fold(i / (n - 1), a) if fold else 0))
            v.append(tuple(P[i] + N * cos(a) * r + B * sin(a) * r * flat))
    for i in range(n - 1):
        for j in range(k): f.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    f += [tuple(range(k - 1, -1, -1)), tuple(range((n - 1) * k, n * k))]
    o = mesh(v, f, m)
    for q, (a, b, other) in enumerate(bands):
        o.data.materials.append(other)
        for i in range(n - 1):
            if a <= i / (n - 1) < b:
                for j in range(k): o.data.polygons[i * k + j].material_index = q + 1
    return o

def outline(splines, depth, bevel, m, res=12):
    """A flat shape, holes and all, given thickness."""
    c = bpy.data.curves.new("o", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = depth / 2; c.bevel_depth = bevel; c.bevel_resolution = 5; c.resolution_u = res
    for pts, soft in splines:
        s = c.splines.new("POLY"); q = round_corners(pts, soft); s.points.add(len(q) - 1); s.use_cyclic_u = True
        for i, (x, y) in enumerate(q): s.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new("o", c); bpy.context.collection.objects.link(o); c.materials.append(m)
    return o
def round_corners(pts, r, k=8):
    out = []; n = len(pts)
    for i in range(n):
        p, a, b = Vector(pts[i]), Vector(pts[i - 1]), Vector(pts[(i + 1) % n])
        q = min(r, (a - p).length * 0.45, (b - p).length * 0.45); s = p + (a - p).normalized() * q; e = p + (b - p).normalized() * q
        for j in range(k + 1): t = j / k; out.append(tuple(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t))
    return out
def mark(size_, m, w=0.075, depth=0.012):
    """The company's compass arrow, as in the logo."""
    s = size_
    a, b, c, d = (-0.5 * s, 0.34 * s), (0.52 * s, 0.34 * s), (0.02 * s, -0.42 * s), (-0.08 * s, -0.02 * s)
    g = group()
    for path in ([a, b, c, d, a], [d, b]): add(g, tube([(x, y, depth) for x, y in path], w * s / 2, m, 16))
    for x, y in (a, b, c, d): add(g, at(ball(w * s / 2, m, 24), x, y, depth))
    return g

# The iQ sign, measured from the company's own drawing (1290 px wide). Q's middle is the origin; y runs down.
BAR = ((751 - 703.5, 292.5 - 258.5), (1014 - 703.5, 554 - 258.5), 69)
def rrect(x0, y0, x1, y1, r, k=40):
    out = []
    for cx, cy, a0 in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 1), (x0 + r, y0 + r, 2), (x1 - r, y0 + r, 3)):
        out += [(cx + r * cos((a0 + i / (k - 1)) * pi / 2), cy + r * sin((a0 + i / (k - 1)) * pi / 2)) for i in range(k)]
    P = []
    for p, q in zip(out, out[1:] + out[:1]):  # even steps, so the cut for the bar lands where it should
        n = max(1, int(math.dist(p, q) / 2)); P += [(p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n) for i in range(n)]
    return P
def q_ring(u, d, e, m, ox=0):
    """The Q without its bar: a ring with the gap the bar belongs in."""
    (ax, ay), (bx, by), w = BAR; L = math.hypot(bx - ax, by - ay); tx, ty = (bx - ax) / L, (by - ay) / L
    free = lambda p: abs((p[0] - ax) * ty - (p[1] - ay) * tx) > 68 or (p[0] - ax) * tx + (p[1] - ay) * ty < 0
    def arc(P):
        i = next(i for i in range(len(P)) if free(P[i]) and not free(P[i - 1])); P = P[i:] + P[:i]; return [p for p in P if free(p)]
    out, inn = arc(rrect(-288.5, -235.5, 288.5, 235.5, 165)), arc(rrect(-213.5, -161.5, 213.5, 161.5, 90))
    return outline([([((x + ox) * u, -y * u) for x, y in out + inn[::-1]], 0)], d, e, m)
def iq(h, letters, bar, thick=0.16):
    """h: height of the letters. The bar of the Q stands free of its ring, as in the sign."""
    u = h / 471.0; ox = 40; F = lambda P: [((x - 0 + ox) * u, -y * u) for x, y in P]; d = thick * h; e = 0.012 * h
    g = group(outline([(F([(-455.5, -230.5), (-380.5, -230.5), (-380.5, -156.5), (-455.5, -156.5)]), 10 * u)], d, e, letters), outline([(F([(-455.5, -104.5), (-380.5, -104.5), (-380.5, 235.5), (-455.5, 235.5)]), 10 * u)], d, e, letters))
    (ax, ay), (bx, by), w = BAR; L = math.hypot(bx - ax, by - ay); tx, ty = (bx - ax) / L, (by - ay) / L
    add(g, q_ring(u, d, e, letters, ox))
    c = [(ax + ty * w / 2, ay - tx * w / 2), (bx + ty * w / 2, by - tx * w / 2), (bx - ty * w / 2, by + tx * w / 2), (ax - ty * w / 2, ay + tx * w / 2)]
    add(g, at(outline([(F(c), 14 * u)], d, e, bar), 0, 0, 0.05 * h))
    return g

# ---------------------------------------------------------------------- head
EL = (0.70, 0.60, 0.70)
CUTS = [((0, 0.05, 1), 0.545), ((1, 0.02, 0.16), 0.600), ((-1, 0.02, 0.16), 0.600), ((0, -1, 0.30), 0.555), ((0.62, -0.62, 0.52), 0.625), ((-0.62, -0.62, 0.52), 0.625), ((0, 0.62, 0.80), 0.665), ((0, -0.55, -1), 0.66)]
CUTS = [(Vector(n).normalized(), d) for n, d in CUTS]
def skull(d, p=26, grow=0.0):
    q = ((d.x / EL[0]) ** 2 + (d.y / EL[1]) ** 2 + (d.z / EL[2]) ** 2) ** (p / 2)
    for n, dist in CUTS:
        k = n.dot(d) / dist
        if k > 0: q += k ** p
    return d * (q ** (-1 / p) + grow)
PLATE = [(0.70, 0.20), (0.44, 0.29), (0.12, 0.27), (0.02, 0.05), (0.0, -0.42), (0.30, -0.46), (0.72, -0.20)]
def inside(z, y):
    c = False
    for (a, b), (d, e) in zip(PLATE, PLATE[1:] + PLATE[:1]):
        if (b > y) != (e > y) and z < (d - a) * (y - b) / (e - b) + a: c = not c
    return c
def flank(z, y, s, grow=0.0):
    """The point of the shell straight out to the side of (z, y)."""
    lo, hi = 0.0, 0.8
    for _ in range(26):
        x = (lo + hi) / 2; p = Vector((s * x, y, z))
        if p.length < skull(p.normalized()).length: lo = x
        else: hi = x
    p = Vector((s * lo, y, z)); return p + p.normalized() * grow
def on(x, y, z, grow=0.0): return skull(Vector((x, y, z)).normalized(), grow=grow)

def head():
    g = group(); shell = enamel(WHITE, 0.2); trim = enamel(BLUE, 0.2); steel = metal(0xb9c4d8, 0.22); dark = enamel(0x1a2336, 0.35)
    def fn(u, t):
        a = u * 2 * pi; b = t * pi; return tuple(skull(Vector((sin(b) * cos(a), cos(b), sin(b) * sin(a)))))
    hull = surface(fn, 900, 520, shell); hull.data.materials.append(enamel(0xc3cfe2, 0.24)); add(g, hull)
    for f in hull.data.polygons:
        c = f.center
        if abs(c.x) > 0.33 and c.z < 0.60 and inside(c.z, c.y): f.material_index = 1
    for s in (-1, 1):
        edge = [flank(a + (d - a) * t / 14, b + (e - b) * t / 14, s, 0.001) for (a, b), (d, e) in zip(PLATE[:-1], PLATE[1:]) for t in range(14) if a + (d - a) * t / 14 < 0.50]
        add(g, tube(edge, 0.0075, enamel(0x7f8fae, 0.4), 10))
    # The face: one dark pane with a thin blue lip.
    face = [(-0.525, 0.235), (0.525, 0.235), (0.555, 0.10), (0.43, -0.32), (0.20, -0.425), (-0.20, -0.425), (-0.43, -0.32), (-0.555, 0.10)]
    pane = group(outline([([(x * 1.035, y * 1.04) for x, y in face], 0.05)], 0.05, 0.012, trim), at(outline([(face, 0.045)], 0.06, 0.016, enamel(0x05070d, 0.05)), 0, 0, 0.018))
    lit = lamp(TEAL, 1.7); off = enamel(0x14264f, 0.4, 0.2); P = 0.0385
    eye = {(i, j) for i in range(-2, 2) for j in range(-1, 5)} - {(-2, -1), (1, -1), (-2, 4), (1, 4)}
    on_ = {(i + c, j) for c in (-6, 7) for i, j in eye} | {(-3, -4), (3, -4), (-2, -5), (-1, -5), (0, -5), (1, -5), (2, -5)}
    for i in range(-13, 14):
        for j in range(-10, 7):
            x, y = i * P, j * P; edge = 0.525 - 0.02 if y > 0.1 else 0.545 - (0.1 - y) * 0.31 if y > -0.32 else 0.43 - (-0.32 - y) * 2.2
            if abs(x) > edge - 0.035 or y > 0.205 or y < -0.395: continue
            on_now = (i, j) in on_; add(pane, at(ball(0.0168 if on_now else 0.0062, lit if on_now else off, 20), x, y, 0.064))
    add(g, at(turn(pane, -0.05), 0, 0.005, 0.508))
    # Seams follow the shell: over the brow, along the cheeks, round the crown plate.
    def seam(dirs, r, m, grow=0.0): return tube([on(*d, grow=grow) for d in smooth(dirs, 24)], r, m, 12)
    for s in (-1, 1):
        add(g, seam([(s * 0.60, 0.33, 0.60), (s * 0.58, 0.62, 0.30), (s * 0.55, 0.72, -0.05), (s * 0.52, 0.66, -0.45)], 0.011, trim))
        add(g, seam([(s * 0.30, 0.36, 0.60), (s * 0.27, 0.62, 0.42), (s * 0.25, 0.80, 0.1), (s * 0.22, 0.80, -0.3)], 0.007, enamel(STEEL, 0.4)))
    add(g, seam([(-0.30, 0.36, 0.60), (0, 0.36, 0.60), (0.30, 0.36, 0.60)], 0.007, enamel(STEEL, 0.4)))
    # The ear: a compass in a bearing, with the fin behind it.
    for s in (-1, 1):
        ear = group()
        k = 0.00112; lay = lambda o, y: at(turn(o, -pi / 2, 0, 0), 0, y, 0)
        add(ear, disc(0.33, 0.16, steel, 0.03), lay(card(0.80, 0.68, 0.10, 0.25, enamel(WHITE, 0.18), 0.03), 0.075), lay(card(0.72, 0.60, 0.10, 0.215, enamel(0x0b2f8f, 0.45, 0.15), 0.02), 0.095))
        ring3 = q_ring(k, 0.085, 0.010, metal(0xe6ebf5, 0.22)); add(ear, lay(ring3, 0.175), at(disc(0.045, 0.07, steel, 0.015), 0, 0.15, 0), at(ball(0.018, lamp(0x3f8bff, 1.4), 24), 0, 0.186, 0))
        if s > 0: MARKS.update(o=(ear, (0, 0.225, 0)), x=(ear, (k * 300, 0.225, 0)), y=(ear, (0, 0.225, k * 300)))
        e = group(ear); ear.rotation_mode = "XYZ"
        # The ear's own y axis points out of the head; its x runs to the back, its -z to the sky.
        M = Matrix(((0, s, 0, 0), (0, 0, -1, 0), (-1, 0, 0, 0), (0, 0, 0, 1))) if s > 0 else Matrix(((0, -1, 0, 0), (0, 0, -1, 0), (-1, 0, 0, 0), (0, 0, 0, 1)))
        ear.matrix_basis = M
        add(g, at(turn(e, 0.08, -0.33 * s, 0), s * 0.560, -0.03, -0.08))
        add(g, at(turn(outline([([(-0.055, -0.013), (0.055, -0.013), (0.055, 0.013), (-0.055, 0.013)], 0.012)], 0.02, 0.003, dark), 0, s * (pi / 2 - 0.16), 0.55 * s), s * 0.592, 0.22, 0.22))
    return g

# ---------------------------------------------------------------------- body
def key(t, table):
    for (a, *x), (b, *y) in zip(table, table[1:]):
        if t <= b:
            q = (t - a) / (b - a); q = q * q * (3 - 2 * q); return [p + (r - p) * q for p, r in zip(x, y)]
    return table[-1][1:]
TOP, HEM = 0.30, -0.70
CUT = [(0.0, 0.15, 0.15), (0.07, 0.24, 0.20), (0.18, 0.37, 0.265), (0.45, 0.405, 0.315), (0.72, 0.435, 0.345), (0.86, 0.445, 0.35), (0.885, 0.405, 0.32), (1.0, 0.40, 0.315)]
def torso(a, t, grow=0.0):
    """a: angle, 0 to the front; t: 0 at the collar, 1 at the hem."""
    w, d = key(t, CUT); n = 2.35; x, z = sin(a), cos(a)
    r = (abs(x) ** n + abs(z) ** n) ** (-1 / n)
    fold = 0.034 * padded((t - 0.56) / 0.32, 3) * min(1, (t - 0.56) * 14) if 0.56 < t < 0.88 else 0.012 * sin(max(0, min(1, (t - 0.14) / 0.42)) * pi)
    fold += 0.004 * sin(a * 9 + t * 30) * (0.56 < t < 0.88)
    rib = 0.006 * sin(a * 64) if t > 0.89 else 0
    return Vector((x * r * (w + grow + fold + rib), TOP + (HEM - TOP) * t, z * r * (d + grow + fold + rib)))
def patch(a0, a1, t0, t1, grow, thick, m, edge=lambda s: (0, 0), nu=40, nv=30):
    """A second layer of cloth on the jacket. edge(s) draws its two sides in, s running down."""
    v, f = [], []
    for g in (grow + thick, grow - 0.02):
        for j in range(nv):
            s = j / (nv - 1); l, r = edge(s)
            for i in range(nu):
                q = i / (nu - 1); a = a0 + l + (a1 - r - a0 - l) * q
                soft = min(1, min(i, nu - 1 - i, j, nv - 1 - j) / 2.0); v.append(tuple(torso(a, t0 + (t1 - t0) * s, g - (thick * 0.6 * (1 - soft) if g > grow else 0))))
    N = nu * nv
    for j in range(nv - 1):
        for i in range(nu - 1): f += [(j * nu + i, (j + 1) * nu + i, (j + 1) * nu + i + 1, j * nu + i + 1)]
    ring_ = [i for i in range(nu)] + [j * nu + nu - 1 for j in range(1, nv)] + [(nv - 1) * nu + i for i in range(nu - 2, -1, -1)] + [j * nu for j in range(nv - 2, 0, -1)]
    for p, q in zip(ring_, ring_[1:] + ring_[:1]): f.append((p, q, q + N, p + N))
    return mesh(v, f, m)

def body():
    g = group(); white = shell_cloth(0xf4f7fc); soft = shell_cloth(0xe3e9f4); rib = cloth(0x16295f, 90, 0.2); navy = shell_cloth(0x16295f); cobalt = shell_cloth(0x0a4bea); blue = enamel(BLUE, 0.35); steel = metal(0xb4c0d6, 0.25); dark = enamel(0x232d42, 0.35)
    coat = surface(lambda u, t: tuple(torso(u * 2 * pi, t)), 320, 260, white); coat.data.materials.append(rib); add(g, coat)
    for q in coat.data.polygons:
        if q.center.y < TOP + (HEM - TOP) * 0.886: q.material_index = 1
    add(g, at(lathe([(0.13, 0.16), (0.13, 0)], dark), 0, 0.24, 0), *[at(ring(0.132, 0.012, steel, 80, 12), 0, 0.30 + i * 0.045, 0) for i in range(3)])
    # Zip: a tape, teeth as beads, and a slider.
    front = [torso(0, t / 60, 0.012) for t in range(9, 61)]
    add(g, tube(front, 0.017, navy, 12, flat=0.6)); add(g, *beads([p + Vector((0, 0, 0.012)) for p in front], 0.0098, 0.0215, steel))
    z = torso(0, 0.19, 0.03); add(g, at(box(0.042, 0.055, 0.03, 0.01, steel, 5), *z), at(box(0.026, 0.085, 0.012, 0.006, steel, 5), z.x, z.y - 0.065, z.z + 0.012))
    # Two slanted pockets, closed with zips.
    for s in (-1, 1):
        line = [torso(s * (0.50 + 0.36 * k / 20), 0.60 + 0.20 * k / 20, 0.012) for k in range(21)]
        add(g, tube(line, 0.012, navy, 12), *beads([p + Vector((s * 0.004, 0, 0.009)) for p in line], 0.0065, 0.017, steel), at(box(0.018, 0.055, 0.014, 0.006, lamp(TEAL, 1.2), 5), *(line[0] + Vector((0, -0.02, 0.018)))))
    # Hood: a heavy roll of cloth that falls behind the shoulders and opens in a V at the front.
    roll = []; rad = []
    for i in range(41):
        a = 0.30 + (2 * pi - 0.60) * i / 40; back = (1 - cos(a)) / 2
        roll.append((sin(a) * (0.205 + 0.10 * back), 0.165 + 0.13 * back ** 0.7 + 0.02 * sin(a * 2) ** 2, cos(a) * (0.235 + 0.06 * back) - 0.055 * back)); rad.append(0.052 + 0.085 * back)
    add(g, limb(roll, rad, white, 48, 4, lambda t, a: 0.05 * sin(a * 2 + t * 17) * sin(t * pi)))
    add(g, limb([(-0.23, 0.16, -0.18), (-0.15, 0.0, -0.34), (0, -0.09, -0.39), (0.15, 0.0, -0.34), (0.23, 0.16, -0.18)], [0.07, 0.13, 0.16, 0.13, 0.07], soft, 40, 12))
    lip = [(p[0] * 0.80, p[1] + 0.052 + 0.055 * (1 - cos(0.30 + (2 * pi - 0.60) * i / 40)) / 2, p[2] * 0.80 + 0.012) for i, p in enumerate(roll)]
    add(g, tube(smooth(lip, 4), 0.016, navy, 12))
    for s in (-1, 1):
        cord = smooth([(s * 0.085, 0.165, 0.285), tuple(torso(s * 0.25, 0.19, 0.035)), tuple(torso(s * 0.235, 0.215, 0.03)), tuple(torso(s * 0.215, 0.24, 0.03))], 10)
        add(g, tube(cord, 0.0125, cloth(0x2a56d8, 200), 14), tube([cord[-1], cord[-1] - Vector((0, 0.06, 0))], 0.015, steel, 14), at(ball(0.015, steel, 16), *(cord[-1] - Vector((0, 0.06, 0)))))
    # iQ on the chest, over the heart.
    p = torso(0.68, 0.41, 0.0); n = (torso(0.68, 0.41, 0.1) - p).normalized()
    t = iq(0.222, enamel(NAVY, 0.3), lamp(0x0a55ff, 1.0), 0.12); t.rotation_mode = "QUATERNION"; t.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector((n.x, 0, n.z)).normalized()); add(g, at(t, *(p + n * 0.016)))
    # Arms
    for s in (-1, 1):
        crease = lambda k, a: 0.15 * padded(k, 5) - 0.09 + 0.012 * sin(a * 7 + k * 30)
        add(g, limb([(s * 0.27, 0.13, -0.02), (s * 0.44, 0.02, -0.01), (s * 0.56, -0.20, 0.02), (s * 0.60, -0.42, 0.07)], [0.13, 0.170, 0.178, 0.168], white, 72, 30, crease, bands=[(0.6, 0.8, cobalt)]))
        add(g, limb([(s * 0.598, -0.40, 0.066), (s * 0.601, -0.43, 0.073), (s * 0.606, -0.50, 0.09), (s * 0.607, -0.53, 0.096)], [0.150, 0.158, 0.152, 0.138], rib, 72, 8, lambda k, a: 0.02 * sin(a * 40)))
        add(g, *hand(s))
    # The sleeve badge carries the company's arrow.
    badge = group(card(0.155, 0.155, 0.022, 0.035, enamel(NAVY, 0.3), 0.007), at(mark(0.105, lamp(0x8fc0ff, 1.2), 0.12), -0.002, 0.004, 0.006))
    add(g, at(turn(badge, 0.0, 0.98, 0.16), 0.592, -0.055, 0.075))
    # Trousers, cuffs, shoes
    for s in (-1, 1):
        fold = lambda k, a: 0.040 * sin(k * 15 + 1.8 * sin(a * 1.0 + s)) * k + 0.02 * sin(a * 4 + k * 5)
        add(g, limb([(s * 0.185, -0.62, 0), (s * 0.20, -0.80, 0.005), (s * 0.225, -1.02, 0.01), (s * 0.24, -1.25, 0.0)], [0.205, 0.215, 0.215, 0.200], navy, 72, 24, fold))
        stripe = [(s * (0.185 + 0.212 + 0.046 * k / 12), -0.68 - 0.50 * k / 12, 0.03) for k in range(13)]
        add(g, tube(stripe, 0.013, lamp(TEAL, 1.2), 10), tube([(x - s * 0.006, y, z + 0.034) for x, y, z in stripe], 0.010, white, 10))
        add(g, limb([(s * 0.24, -1.19, 0), (s * 0.24, -1.21, 0), (s * 0.242, -1.31, 0), (s * 0.242, -1.335, 0)], [0.196, 0.212, 0.208, 0.186], cobalt, 72, 8, lambda k, a: 0.02 * sin(a * 36)))
        add(g, at(turn(shoe(blue), 0, s * 0.16, 0), s * 0.255, -1.545, 0.06))
    return g

def hand(s):
    pale = enamel(PEARL, 0.25); joint = enamel(0x5b6a86, 0.35); out = []
    x, y, z = s * 0.612, -0.615, 0.115
    out += [at(turn(puff(0.13, 0.17, 0.19, pale, 3.6, 64, 40), 0.15), x, y, z), at(turn(puff(0.145, 0.06, 0.15, joint, 3, 48, 32), 0.15), x, y + 0.085, z - 0.01)]
    for i in range(4):
        zz = z + 0.066 - i * 0.045; L = (0.95, 1.05, 1.0, 0.8)[i]; a = Vector((x, y - 0.085, zz)); b = a + Vector((-s * 0.012, -0.06 * L, 0.004)); c = b + Vector((-s * 0.045, -0.055 * L, 0.004))
        out += [at(ball(0.021, joint, 24), *a), rod(a, b, 0.0215, pale), at(ball(0.0225, joint, 24), *b), rod(b, c, 0.02, pale), at(ball(0.02, pale, 24), *c)]
    a = Vector((x - s * 0.02, y + 0.02, z + 0.10)); b = a + Vector((-s * 0.02, -0.07, 0.035)); c = b + Vector((-s * 0.02, -0.06, 0.0))
    return out + [at(ball(0.026, joint, 24), *a), rod(a, b, 0.024, pale), at(ball(0.025, joint, 24), *b), rod(b, c, 0.022, pale), at(ball(0.022, pale, 24), *c)]

def shoe(blue):
    g = group(); white = enamel(0xf4f7fc, 0.35, 0.4); grey = shell_cloth(0xeaf0f9); steel = enamel(0xaebbd2, 0.4)
    foot = [(sin(a) * (0.135 + 0.022 * cos(a) + 0.012 * sin(a)), cos(a) * 0.27 + 0.06) for a in (2 * pi * i / 72 for i in range(72))]
    def base(k, y0, y1, m, e):
        o = slab([(x * k, -z * k) for x, z in foot], y1 - y0, e, m, 6); return at(turn(o, -pi / 2), 0, (y0 + y1) / 2, 0)
    add(g, base(1.10, 0.0, 0.028, steel, 0.006), base(1.12, 0.022, 0.085, white, 0.018), base(1.132, 0.044, 0.062, lamp(0x2f7bff, 1.1), 0.004))
    def up(u, t):
        a = u * 2 * pi; q = t * pi / 2; x, z = foot[int(u * 72) % 72]; x2, z2 = foot[(int(u * 72) + 1) % 72]; k = u * 72 % 1; x, z = x + (x2 - x) * k, z + (z2 - z) * k
        r = cos(q) ** 0.45; lift = 0.115 + 0.13 * max(0, min(1, (0.14 - z * r) / 0.34)); return (x * r, 0.075 + sin(q) * lift, z * r)
    add(g, surface(up, 144, 60, grey))
    def toe(u, t):
        x, y, z = up((u - 0.5) * 0.44 % 1, t * 0.62); return (x * 1.02, y + 0.004, 0.06 + (z - 0.06) * 1.025)
    add(g, surface(toe, 60, 40, white, False))
    for i in range(4):
        z = 0.155 - i * 0.052; y = 0.183 + i * 0.021
        add(g, tube(smooth([(-0.072, y - 0.018, z + 0.004), (-0.03, y + 0.017, z), (0.03, y + 0.017, z), (0.072, y - 0.018, z + 0.004)], 8), 0.0115, white, 12))
    return g

def agent():
    h = at(turn(head(), 0.13, -0.16, 0.10), 0.0, 0.915, 0.03)
    return at(turn(group(h, body()), 0.05, -0.52, 0), -0.15, -0.07, 0)
