"""A small modelling kit for the icons. Things are placed as on a page: x to the right, y up, z towards the eye."""
import math, bpy
from mathutils import Vector, Quaternion, Euler

def srgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)

# ------------------------------------------------------------------ materials
_made = {}
# Points the page needs to know the place of: name -> (object, point on it).
MARKS = {}
def _mat(key, **o):
    if key in _made: return _made[key]
    m = bpy.data.materials.new(str(key)); m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    for k, v in o.items(): p.inputs[k].default_value = v
    _made[key] = m
    return m

def enamel(h, rough=0.16, coat=1.0):
    """Opaque, deep, lacquered."""
    return _mat(("enamel", h, rough), **{"Base Color": srgb(h), "Roughness": rough, "Coat Weight": coat, "Coat Roughness": 0.03, "IOR": 1.5})

def metal(h, rough=0.16):
    return _mat(("metal", h, rough), **{"Base Color": srgb(h), "Metallic": 1.0, "Roughness": rough})

def lamp(h, k=1.6):
    return _mat(("lamp", h, k), **{"Base Color": (0, 0, 0, 1), "Emission Color": srgb(h), "Emission Strength": k})

def glass(h=0xffffff, density=0.0, rough=0.0, ior=1.45, film=0):
    """Clear glass; the colour comes from its thickness, as in real glass."""
    key = ("glass", h, density, rough, ior, film)
    if key in _made: return _made[key]
    m = _mat(key, **{"Base Color": (1, 1, 1, 1), "Roughness": rough, "IOR": ior, "Transmission Weight": 1.0})
    if film:
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Thin Film Thickness"].default_value = film
        p.inputs["Thin Film IOR"].default_value = 1.33
    if density:
        t = m.node_tree; a = t.nodes.new("ShaderNodeVolumeAbsorption")
        a.inputs["Color"].default_value = srgb(h); a.inputs["Density"].default_value = density
        t.links.new(a.outputs[0], t.nodes["Material Output"].inputs["Volume"])
    return m

def ramp(stops, axis="Y", kind="enamel", rough=0.16, lo=-1.0, hi=1.0, **o):
    """A colour that changes along the object's own axis."""
    m = bpy.data.materials.new("ramp"); m.use_nodes = True; t = m.node_tree; p = t.nodes["Principled BSDF"]
    c = t.nodes.new("ShaderNodeTexCoord"); s = t.nodes.new("ShaderNodeSeparateXYZ"); r = t.nodes.new("ShaderNodeMapRange"); q = t.nodes.new("ShaderNodeValToRGB")
    r.inputs["From Min"].default_value = lo; r.inputs["From Max"].default_value = hi
    t.links.new(c.outputs["Object"], s.inputs[0]); t.links.new(s.outputs[axis], r.inputs["Value"]); t.links.new(r.outputs[0], q.inputs[0])
    e = q.color_ramp.elements
    while len(e) < len(stops): e.new(0.5)
    for i, (at, h) in enumerate(sorted(stops)): e[i].position = at; e[i].color = srgb(h)
    p.inputs["Roughness"].default_value = rough
    if kind == "lamp":
        p.inputs["Base Color"].default_value = (0, 0, 0, 1); p.inputs["Emission Strength"].default_value = o.get("k", 1.0); t.links.new(q.outputs[0], p.inputs["Emission Color"])
    elif kind == "petal":
        t.links.new(q.outputs[0], p.inputs["Base Color"]); p.inputs["Coat Weight"].default_value = 0.6; p.inputs["Coat Roughness"].default_value = 0.08
        tr = t.nodes.new("ShaderNodeBsdfTranslucent"); mx = t.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = o.get("through", 0.45)
        t.links.new(q.outputs[0], tr.inputs[0]); t.links.new(p.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], t.nodes["Material Output"].inputs[0])
    else:
        t.links.new(q.outputs[0], p.inputs["Base Color"]); p.inputs["Coat Weight"].default_value = 1; p.inputs["Coat Roughness"].default_value = 0.03
        if kind == "metal": p.inputs["Metallic"].default_value = 1
    return m

# -------------------------------------------------------------------- objects
def _put(data, m=None, name="o"):
    o = bpy.data.objects.new(name, data); bpy.context.collection.objects.link(o)
    if m and not data.materials: data.materials.append(m)
    elif m: o.material_slots[0].link = "OBJECT"; o.material_slots[0].material = m
    return o

def group(*a):
    g = bpy.data.objects.new("g", None); bpy.context.collection.objects.link(g)
    for o in a: o.parent = g
    return g
def add(g, *a):
    for o in a: o.parent = g
    return g
def at(o, x, y, z): o.location = (x, y, z); return o
def turn(o, x=0, y=0, z=0): o.rotation_mode = "XYZ"; o.rotation_euler = (x, y, z); return o
def size(o, x, y=None, z=None): o.scale = (x, x if y is None else y, x if z is None else z); return o
def ghost(o): o["ghost"] = 1; return o

def mesh(v, f, m, smooth=True):
    d = bpy.data.meshes.new("m"); d.from_pydata(v, [], f); d.update()
    if smooth: d.polygons.foreach_set("use_smooth", [True] * len(d.polygons))
    return _put(d, m)

_ball = {}
def ball(r, m, n=48):
    """All beads share one mesh."""
    if (n, m.name) not in _ball:
        v, f = [], []
        for i in range(n // 2 + 1):
            a = math.pi * i / (n // 2)
            for j in range(n): b = 2 * math.pi * j / n; v.append((math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
        for i in range(n // 2):
            for j in range(n): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
        d = bpy.data.meshes.new("ball"); d.from_pydata(v, [], f); d.update(); d.validate(); d.polygons.foreach_set("use_smooth", [True] * len(d.polygons)); d.materials.append(m)
        _ball[(n, m.name)] = d
    return size(_put(_ball[(n, m.name)]), r)

def box(w, h, d, r, m, seg=10):
    x, y, z = w / 2, h / 2, d / 2
    o = mesh([(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)],
             [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
    return _round(o, r, seg)
def _round(o, r, seg):
    b = o.modifiers.new("b", "BEVEL"); b.width = r; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = 0.6
    w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = False; w.weight = 100
    return o

def squircle(w, h, r, n=4.0, k=24):
    """Outline of a card with corners that ease in, not plain quarter circles."""
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 1), (-w / 2 + r, -h / 2 + r, 2), (w / 2 - r, -h / 2 + r, 3)):
        for i in range(k):
            a = (a0 + i / (k - 1)) * math.pi / 2; c, s = math.cos(a), math.sin(a); q = 2 / n * 1.55
            out.append((cx + r * math.copysign(abs(c) ** q, c), cy + r * math.copysign(abs(s) ** q, s)))
    return out
def slab(outline, d, r, m, seg=8):
    """An outline given thickness, with soft edges. Stands facing the eye."""
    n = len(outline)
    v = [(x, y, -d / 2) for x, y in outline] + [(x, y, d / 2) for x, y in outline]
    f = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return _round(mesh(v, f, m), r, seg)
def card(w, h, d, r, m, edge=0.02, seg=6): return slab(squircle(w, h, r), d, edge, m, seg)

def lathe(profile, m, n=160):
    """Turned on the y axis. profile: (radius, y) from top to bottom."""
    k = len(profile); v = [(r * math.cos(2 * math.pi * j / n), y, r * math.sin(2 * math.pi * j / n)) for r, y in profile for j in range(n)]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)]
    return mesh(v, f, m)
def smooth(points, k=12):
    """A soft curve through the points (2D or 3D)."""
    P = [Vector(p).to_3d() for p in points]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for j in range(k):
            t = j / k
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    out.append(P[-1])
    return out
def disc(r, h, m, edge=0.02): return lathe([(0, h / 2)] + [(r - edge + edge * math.sin(a * math.pi / 16), h / 2 - edge + edge * math.cos(a * math.pi / 16)) for a in range(9)] + [(r - edge + edge * math.cos(a * math.pi / 16), -h / 2 + edge - edge * math.sin(a * math.pi / 16)) for a in range(9)] + [(0, -h / 2)], m)
def ring(R, r, m, n=200, k=32, arc=1.0):
    """Lies flat, round the y axis."""
    full = arc >= 1; N = n if full else n + 1
    v = [((R + r * math.cos(b)) * math.cos(a), r * math.sin(b), (R + r * math.cos(b)) * math.sin(a)) for a in (2 * math.pi * arc * i / n for i in range(N)) for b in (2 * math.pi * j / k for j in range(k))]
    f = [(i * k + j, i * k + (j + 1) % k, ((i + 1) % N) * k + (j + 1) % k, ((i + 1) % N) * k + j) for i in range(n) for j in range(k)]
    return mesh(v, f, m)
def tube(path, r, m, k=24, closed=False, flat=1.0):
    """A cord along a path; both ends are rounded by a ball where they are seen."""
    P = [Vector(p) for p in path]; n = len(P); v, f = [], []
    T = [(P[(i + 1) % n] - P[i - 1] if closed or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])).normalized() for i in range(n)]
    N = T[0].orthogonal().normalized()
    for i in range(n):
        if i: N = (T[i - 1].rotation_difference(T[i]) @ N).normalized()
        B = T[i].cross(N)
        for j in range(k): a = 2 * math.pi * j / k; v.append(tuple(P[i] + N * math.cos(a) * r + B * math.sin(a) * r * flat))
    for i in range(n if closed else n - 1):
        for j in range(k): f.append((i * k + j, i * k + (j + 1) % k, ((i + 1) % n) * k + (j + 1) % k, ((i + 1) % n) * k + j))
    return mesh(v, f, m)
def rod(a, b, r, m): return tube([a, b], r, m)
def beads(path, r, gap, m, mats=None):
    """Beads at equal steps along a path."""
    P = [Vector(p) for p in path]; out = []; need = 0.0; i = 0
    for a, b in zip(P, P[1:]):
        L = (b - a).length; s = need
        while s <= L:
            out.append(at(ball(r, mats[i % len(mats)] if mats else m, 32), *(a.lerp(b, s / L if L else 0)))); s += gap; i += 1
        need = s - L
    return out
def surface(fn, nu, nv, m, wrap=True):
    v = [fn(i / (nu if wrap else nu - 1), j / (nv - 1)) for j in range(nv) for i in range(nu)]
    f = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu if wrap else nu - 1)]
    return mesh(v, f, m)
def puff(w, h, d, m, n=3.2, nu=160, nv=96):
    """Between a ball and a box."""
    def fn(u, t):
        a = u * 2 * math.pi; b = t * math.pi; x, y, z = math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)
        q = (abs(x) ** n + abs(y) ** n + abs(z) ** n) ** (-1 / n)
        return (x * q * w / 2, y * q * h / 2, z * q * d / 2)
    return surface(fn, nu, nv, m)
def blend(balls, m, voxel=0.03, polish=14):
    """Balls and capsules melted into one smooth body."""
    v, f = [], []
    from math import pi, sin, cos
    for (x, y, z, r) in balls:
        b = len(v); n = 40
        for i in range(n // 2 + 1):
            for j in range(n): a = pi * i / (n // 2); c = 2 * pi * j / n; v.append((x + r * sin(a) * cos(c), y + r * cos(a), z + r * sin(a) * sin(c)))
        for i in range(n // 2):
            for j in range(n): f.append((b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j))
    o = mesh(v, f, m)
    q = o.modifiers.new("r", "REMESH"); q.mode = "VOXEL"; q.voxel_size = voxel; q.use_smooth_shade = True
    s = o.modifiers.new("s", "SMOOTH"); s.factor = 0.5; s.iterations = polish
    u = o.modifiers.new("u", "SUBSURF"); u.levels = u.render_levels = 1
    return o
def word(t, h, m, font, depth=0.01):
    c = bpy.data.curves.new("t", "FONT"); c.body = t; c.font = font; c.size = h; c.align_x = "CENTER"; c.align_y = "CENTER"; c.extrude = depth; c.materials.append(m)
    return _put(c)

def pane(w, h, r, image, d=0.004, k=0.92, gloss=0.06):
    """A lit screen: the picture shines through a sheet of glass."""
    o = slab(squircle(w, h, r, k=16), d, d * 0.3, bpy.data.materials.new("screen"), 1); m = o.data.materials[0]; m.use_nodes = True; t = m.node_tree; p = t.nodes["Principled BSDF"]
    c = t.nodes.new("ShaderNodeTexCoord"); g = t.nodes.new("ShaderNodeMapping"); i = t.nodes.new("ShaderNodeTexImage"); i.image = bpy.data.images.load(image); i.extension = "EXTEND"; i.interpolation = "Cubic"
    g.inputs["Location"].default_value = (0.5, 0.5, 0); g.inputs["Scale"].default_value = (1 / w, 1 / h, 1)
    t.links.new(c.outputs["Object"], g.inputs[0]); t.links.new(g.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], p.inputs["Emission Color"])
    p.inputs["Emission Strength"].default_value = k; p.inputs["Base Color"].default_value = (0, 0, 0, 1); p.inputs["Roughness"].default_value = gloss; p.inputs["Specular IOR Level"].default_value = 0.35
    return o
