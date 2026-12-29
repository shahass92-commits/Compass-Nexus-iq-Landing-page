"""
The two robots of the page, made from their portraits: the agent in full height
(figure.webp: cut out, and without the blue bar of its ear, because the page draws
and turns that itself) and the helmet with its speech bubble (helmet.webp).
Writes their pictures, a relief map of each put together from simple bodies, and the
place of the agent's ear. Needs pillow, numpy and scipy: python bake/figure.py
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt, gaussian_filter
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(SITE, "public/assets/home/dots"); PLACES = os.path.join(SITE, "src/data/places.json")

class Portrait:
    """A cut-out, and simple bodies in its pixels that tell how far each part stands out."""
    def __init__(self, name, wide):
        self.im = np.asarray(Image.open(os.path.join(SITE, "bake", name)).convert("RGBA")) / 255.0; self.n = n = len(self.im)
        self.y, self.x = np.mgrid[0:n, 0:n].astype(float); self.px = 1 / wide / 0.36  # a pixel in the depth unit of scripts/cloud.ts
        self.bodies = []; self.shade = np.zeros((n, n))
    def egg(self, cx, cy, rx, ry, deep, back=0, left=0):
        """`deep`: how far its front stands out; `back`: how far off its middle is, minus for further away; `left`: how far it looks to the left."""
        u, v = (self.x - cx) / rx, (self.y - cy) / ry; q = 1 - u * u - v * v
        self.bodies.append(np.where(q > 0, back + deep * np.sqrt(np.maximum(q, 0)) - left * u, -1e4))
    def slab(self, x0, y0, x1, y1, at, slope=0.0):
        self.bodies.append(np.where((self.x > x0) & (self.x < x1) & (self.y > y0) & (self.y < y1), at + (self.x - (x0 + x1) / 2) * slope, -1e4))
    def limb(self, points, deep, back):
        for (x0, y0, r0), (x1, y1, r1) in zip(points, points[1:]):
            t = np.clip((self.y - y0) / (y1 - y0), 0, 1); r = r0 + (r1 - r0) * t; q = 1 - ((self.x - x0 - (x1 - x0) * t) / r) ** 2
            self.bodies.append(np.where((self.y >= y0 - 2) & (self.y <= y1 + 2) & (q > 0), back + deep * r / 60 * np.sqrt(np.maximum(q, 0)), -1e4))
    def shadow(self, cx, cy, rx, ry):
        self.shade = np.maximum(self.shade, np.clip(1.15 - np.hypot((self.x - cx) / rx, (self.y - cy) / ry), 0, 1))
    def save(self, name, x0, y0, side, card=None):
        n, k = self.n, self.n / 1254; a = self.im[..., 3]; s = gaussian_filter(np.clip(self.shade, 0, 1), 7 * k) * 0.42 * (1 - a)
        full = np.dstack([self.im[..., :3] * a[..., None] + np.array([0.13, 0.2, 0.42]) * s[..., None], a + s])
        develop(full, x0, y0, side).save(f"{OUT}/{name}.webp", quality=88, method=6, alpha_quality=95)
        z = np.max(self.bodies, 0); z[z < -1e3] = -12; near = distance_transform_edt(a <= 0.5, return_distances=False, return_indices=True)
        z = np.clip(0.45 + gaussian_filter(z[near[0], near[1]], 7 * k) * self.px * 0.8, 0, 1)
        d = np.pad(z, n // 5, mode="edge"); o = n // 5
        Image.fromarray((d * 255).astype("float32")).resize((160, 160), Image.BOX, box=(x0 + o, y0 + o, x0 + o + side, y0 + o + side)).convert("L").convert("RGB").save(f"{OUT}/{name}-depth.webp", quality=90, method=6)
        return full

def develop(full, x0, y0, side):
    """Shrinks a square of the portrait to the size the page uses, and brings back the edges that this softens."""
    o = len(full) // 5; im = np.pad(full, ((o, o), (o, o), (0, 0)))
    c = [np.asarray(Image.fromarray(im[..., k].astype("float32")).resize((640, 640), Image.LANCZOS, box=(x0 + o, y0 + o, x0 + o + side, y0 + o + side))) for k in range(4)]
    a = np.clip(c[3], 0, 1); rgb = np.clip(np.dstack(c[:3]) / np.maximum(a, 1e-4)[..., None], 0, 1); out = np.dstack([rgb, a]); out[a < 0.004] = 0
    i = Image.fromarray((out * 255 + 0.5).astype("uint8"), "RGBA"); s = i.convert("RGB").filter(ImageFilter.UnsharpMask(0.8, 45, 2)); s.putalpha(i.getchannel("A")); return s

def agent():
    p = Portrait("figure.webp", 1254)
    p.egg(600, 225, 262, 205, 190, 0, 60); p.egg(530, 260, 200, 140, 215, 0, 50); p.slab(742, 125, 935, 365, 70, -0.12)  # helmet, visor, ear
    p.egg(595, 585, 190, 215, 120, -10, 20); p.egg(630, 440, 185, 80, 125, -15)  # jacket, hood
    p.egg(420, 650, 75, 130, 70, -30); p.egg(410, 770, 50, 75, 60, -10); p.egg(775, 610, 85, 170, 85, 45); p.egg(745, 775, 65, 75, 70, 65)  # arms, hands
    p.limb([(560, 740, 120), (530, 880, 75), (515, 1050, 62)], 70, -25); p.limb([(640, 740, 120), (675, 880, 82), (690, 1050, 62)], 75, 15)
    p.egg(485, 1115, 130, 95, 95, -10, 45); p.egg(690, 1125, 105, 95, 100, 35, 30); p.shadow(485, 1168, 135, 22); p.shadow(692, 1186, 110, 20)
    full = p.save("agent", -8, -14, 1262); develop(full, 37, 18, 1190).save(f"{OUT}/agent-card.webp", quality=88, method=6, alpha_quality=95)
    # The ring of the Q on the ear: its middle, and the points 300 units to its right and below it.
    o, x, y = (np.array(v, float) for v in ((840, 247), (940, 241), (841, 356))); unit = np.linalg.inv(np.column_stack([x - o, y - o]) / 300)
    # The bar as it stood in the portrait, in those units: where it starts and ends, and its width.
    a, b, w = unit @ (np.array([857, 277.5]) - o), unit @ (np.array([917.5, 339.5]) - o), unit @ np.array([21.0, -20.0])
    bar = dict(x=round(a[0], 1), y=round(a[1], 1), slant=round(float(np.degrees(np.arctan2(*(b - a)[::-1]))), 2), long=round(float(np.hypot(*(b - a))), 1), wide=round(float(np.hypot(*w)), 1))
    at = lambda q, x0, y0, side: [round(float(q[0] - x0) / side, 5), round(float(q[1] - y0) / side, 5)]
    return {name: dict(o=at(o, *box), x=at(x, *box), y=at(y, *box), bar=bar) for name, box in (("agent", (-8, -14, 1262)), ("agent-card", (37, 18, 1190)))}

def helmet():
    p = Portrait("helmet.webp", 520)
    p.egg(300, 300, 200, 185, 130, 0, 45); p.egg(250, 350, 145, 130, 150, 0, 40); p.slab(455, 235, 575, 425, 45, -0.15); p.slab(440, 85, 580, 192, 20)
    p.egg(318, 497, 156, 72, 60, 10); p.shadow(325, 560, 175, 26); p.save("helmet", 83, 68, 520)

if __name__ == "__main__":
    places = json.load(open(PLACES)); places.update(agent()); helmet(); json.dump(places, open(PLACES, "w"), indent=2); print(places["agent"])
