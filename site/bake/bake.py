"""
Models and photographs the pictures of the page: python bake/bake.py [name ...]
Writes a colour picture and a depth picture of each to public/assets/home/dots/,
and the places of the agent's ear and the rocket's engine to src/data/places.json.
Needs Python 3.11 with bpy (Blender), pillow, fonttools and brotli; see the README.
"""
import json, math, os, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.dirname(HERE); OUT = os.path.join(SITE, "public/assets/home/dots"); PLACES = os.path.join(SITE, "src/data/places.json")
sys.path.insert(0, HERE)

# name: (model, distance of the camera, height and width of the shadow on the ground, height the camera looks at, its own height)
SHOTS = {
    "agent": ("agent", 7.6, -1.62, 0.62), "agent-card": ("agent", 5.25, None, 0, 0.42, 0.75), "desk": ("desk", 8.0, -1.16, 1.7), "phone": ("phone", 5.6, -1.34, 0.8),
    "headset": ("headset", 6.7, -1.02, 1.35), "globe": ("globe", 6.0, -1.34, 1.0), "bloom": ("bloom", 5.9, -1.36, 0.95), "chart": ("chart", 7.0, -1.46, 1.45),
    "rocket": ("rocket", 6.7, -1.52, 1.15), "rocket-ship": ("rocket_ship", 6.7, None, 0), "rocket-pad": ("rocket_pad", 6.7, -1.52, 1.15), "cloud": ("cloud", 6.5, -1.46, 1.15), "compass": ("compass", 5.7, -1.30, 1.05), "kit": ("kit", 6.9, -1.68, 1.1), "plane": ("plane", 6.9, -1.5, 0.9),
}

def soft(a, r):
    """Mean over a square of 2r + 1 pixels."""
    for _ in range(2):
        c = np.cumsum(np.pad(a, ((r + 1, r), (0, 0)), mode="edge"), axis=0); a = ((c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)).T
    return a
def relief(path, k=1.0):
    """The depth picture, filled out: clear glass, soft edges and the shadow take the depth of what stands beside them, so nothing frays when the dots turn."""
    im = Image.open(path).convert("RGBA").resize((160, 160), Image.LANCZOS)
    known = (np.asarray(im.getchannel("A").filter(ImageFilter.MinFilter(3))) > 250).astype("float64"); d = np.asarray(im.getchannel("R"), dtype="float64") * known; out, have = d.copy(), known.copy()
    mean = d.sum() / max(known.sum(), 1); d = (mean + (d - mean) * k) * known; out = d.copy()
    for r in (1, 2, 4, 8, 16, 32, 64, 160):
        w = soft(known, r); v = soft(d, r) / np.maximum(w, 1e-6); new = (have == 0) & (w > 1e-3); out[new] = v[new]; have[new] = 1
    return Image.fromarray(np.clip(soft(soft(out, 1), 1) * 0.75 + out * 0.25, 0, 255).astype("uint8")).convert("RGB")

def develop(folder, name):
    """Shrinks the photograph, puts a soft shadow under it in the object's own colour, and saves it for the page."""
    _, dist, floor, wide, *look = SHOTS[name]; aim, eye = (look + [-0.06, 0.35])[:2] if look else (-0.06, 0.35)
    im = Image.open(f"{folder}/{name}.png").convert("RGBA"); n = im.width
    if floor is not None:
        f = 0.5 / math.tan(math.radians(14)); pitch = math.atan2(eye - aim, dist)
        def at(y, z):  # a point on the ground, seen by the camera
            u, v = y - eye, dist - z; d = v * math.cos(pitch) - u * math.sin(pitch); return 0.5 - f * (u * math.cos(pitch) + v * math.sin(pitch)) / d, f / d
        # Under the foot of the object, wherever that is in the picture.
        a = im.getchannel("A").resize((100, 100), Image.BOX); box = a.getbbox(); foot = a.crop((0, box[3] - 8, 100, box[3])); row = foot.resize((100, 1), Image.BOX).getdata(); mean = sum((i + 0.5) * v for i, v in enumerate(row)) / (sum(row) or 1) / 100 * 0.5 + (box[0] + box[2]) / 400
        back, mid, front = at(floor, -wide * 0.72), at(floor, 0), at(floor, wide * 0.72); w = wide * mid[1] * n; box = [n * mean - w, back[0] * n, n * mean + w, front[0] * n]
        small = im.resize((40, 40), Image.BOX).getdata(); t = sum(p[3] for p in small) or 1; hue = [sum(p[k] * p[3] for p in small) / t for k in range(3)]; tone = tuple(round(h * 0.35 + b * 0.65) for h, b in zip(hue, (62, 86, 140)))
        spot = Image.new("L", (128, 128)); spot.putdata([round(158 * max(0, 1 - math.hypot(x - 63.5, y - 63.5) / 64) ** 1.5) for y in range(128) for x in range(128)])
        spot = spot.resize((round(box[2] - box[0]), max(2, round(box[3] - box[1]))), Image.BICUBIC); mask = Image.new("L", im.size); mask.paste(spot, (round(box[0]), round(box[1])))
        ground = Image.new("RGBA", im.size, tone + (0,)); ground.putalpha(mask); ground.alpha_composite(im); im = ground
    im = im.convert("RGBa").resize((640, 640), Image.LANCZOS).convert("RGBA").filter(ImageFilter.UnsharpMask(0.8, 40, 0))
    im.save(f"{OUT}/{name}.webp", quality=79, method=6, alpha_quality=85)
    if name not in ("agent-card", "rocket"): relief(f"{folder}/{name}-depth.png", 0.22 if name == "desk" else 1).save(f"{OUT}/{name}-depth.webp", quality=82, method=6)
    print(name, os.path.getsize(f"{OUT}/{name}.webp") // 1024, "KB")

if __name__ == "__main__":
    import agent, things, studio
    os.makedirs(OUT, exist_ok=True); places = json.load(open(PLACES)) if os.path.exists(PLACES) else {}
    with tempfile.TemporaryDirectory() as folder:
        for name in sys.argv[1:] or SHOTS:
            model, dist, _, _, *look = SHOTS[name]
            marks = studio.photograph(getattr(agent if model == "agent" else things, model), folder, name, dist, *look)
            if marks: places[name] = marks; json.dump(places, open(PLACES, "w"), indent=2)
            develop(folder, name)
