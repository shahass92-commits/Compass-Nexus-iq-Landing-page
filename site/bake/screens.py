"""What stands on the glass of the laptop, the tablet and the phone. Drawn here, in the page's own type."""
import math, os, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from studio import inter
INK, MUTE, LINE, BLUE, VIOLET, CORAL, TEAL, AMBER = "#0e1a36", "#6b7a99", "#e3eafa", "#0a5cff", "#6a3dff", "#ff5a2c", "#0fb08d", "#ffae1f"

class Pane:
    def __init__(s, w, h, bg): s.im = Image.new("RGB", (w, h), bg); s.d = ImageDraw.Draw(s.im)
    def text(s, x, y, t, size, weight=500, fill=INK, anchor="la"): s.d.text((x, y), t, font=ImageFont.truetype(inter(weight), size), fill=fill, anchor=anchor)
    def box(s, x, y, w, h, r, fill): s.d.rounded_rectangle((x, y, x + w, y + h), r, fill=fill)
    def blend(s, x, y, w, h, r, a, b, slope=(1, 1), mask=None):
        """A box, or any mask, filled with a colour that changes across it."""
        g = Image.new("RGB", (64, 64)); A, B = (tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b)); n = 63 * (slope[0] + slope[1])
        g.putdata([tuple(round(p + (q - p) * (u * slope[0] + v * slope[1]) / n) for p, q in zip(A, B)) for v in range(64) for u in range(64)])
        if mask is None: mask = Image.new("L", (w, h)); ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
        s.im.paste(g.resize((w, h), Image.BICUBIC), (x, y), mask)
    def shade(s, x, y, w, h, r, blur=26, dy=12, strength=34):
        m = Image.new("L", s.im.size); ImageDraw.Draw(m).rounded_rectangle((x, y + dy, x + w, y + h + dy), r, fill=strength); s.im.paste(Image.new("RGB", s.im.size, "#3a5aa8"), (0, 0), m.filter(ImageFilter.GaussianBlur(blur))); s.d = ImageDraw.Draw(s.im)
    def card(s, x, y, w, h, r=34): s.shade(x, y, w, h, r); s.box(x, y, w, h, r, "#ffffff")
    def save(s, name): p = os.path.join(tempfile.gettempdir(), f"iq-{name}.png"); s.im.save(p); return p

def iq(p, x, y, h, letters, bar):
    k = 3; u = h / 471 * k; W, H = round(800 * u / k), round(570 * u / k); m = Image.new("L", (W * k, H * k)); d = ImageDraw.Draw(m); b = m.copy(); e = ImageDraw.Draw(b)
    for r, box, v in ((12, (0, 0, 75, 74), 255), (12, (0, 126, 75, 466), 255), (165, (167, 0, 744, 471), 255), (90, (242, 74, 669, 397), 0)): d.rounded_rectangle([c * u for c in box], r * u, fill=v)
    ax, ay, bx, by = 503, 269.5, 766, 531; L = math.hypot(bx - ax, by - ay); tx, ty = (bx - ax) / L, (by - ay) / L
    quad = lambda half, far: [((px + s * -ty * half) * u, (py + s * tx * half) * u) for px, py, s in ((ax, ay, 1), (bx + tx * far, by + ty * far, 1), (bx + tx * far, by + ty * far, -1), (ax, ay, -1))]
    d.polygon(quad(68, 60), fill=0); e.polygon(quad(34.5, 0), fill=255)
    for c, q in ((letters, m), (bar, b)): p.im.paste(Image.new("RGB", (W, H), c), (round(x), round(y)), q.resize((W, H), Image.LANCZOS))

def curve(points, n=24):
    out = []
    for i in range(len(points) - 1):
        a, b, c, d = points[max(i - 1, 0)], points[i], points[i + 1], points[min(i + 2, len(points) - 1)]
        for j in range(n): t = j / n; out.append(tuple(0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3) for p, q, r, s in zip(a, b, c, d)))
    return out + [points[-1]]
def area(p, x, y, w, h, vals, a, b, width, fade="#ffffff"):
    pts = [(x + w * i / (len(vals) - 1), y + h * (1 - v)) for i, v in enumerate(vals)]; line = curve(pts); m = Image.new("L", (w, h)); ImageDraw.Draw(m).polygon([(px - x, py - y) for px, py in line] + [(w, h), (0, h)], fill=255)
    g = Image.linear_gradient("L").resize((w, h)); m = ImageChops.multiply(m, g.point(lambda v: round((255 - v) * 0.62))); p.blend(x, y, w, h, 0, a, b, (1, 0), m)
    for i, (q, r) in enumerate(zip(line, line[1:])):
        t = i / len(line); c = tuple(round(int(a[k:k + 2], 16) * (1 - t) + int(b[k:k + 2], 16) * t) for k in (1, 3, 5)); p.d.line((q, r), fill=c, width=width); p.d.ellipse((r[0] - width / 2, r[1] - width / 2, r[0] + width / 2, r[1] + width / 2), fill=c)
    return pts
def donut(p, cx, cy, r, width, parts):
    k = 2; im = Image.new("RGBA", (2 * r * k, 2 * r * k)); d = ImageDraw.Draw(im); a = -90
    for share, c in parts: d.arc((0, 0, 2 * r * k - 1, 2 * r * k - 1), a + 2.5, a + share * 3.6 - 2.5, fill=c, width=width * k); a += share * 3.6
    im = im.resize((2 * r, 2 * r), Image.LANCZOS); p.im.paste(im, (cx - r, cy - r), im)

def dashboard():
    p = Pane(2880, 1800, "#eef3fe"); p.blend(0, 0, 2880, 1800, 0, "#f6f9ff", "#e2ebff")
    p.blend(0, 0, 470, 1800, 0, "#0f4dff", "#0b1f6e", (0, 1)); iq(p, 70, 84, 92, "#ffffff", "#8fd0ff")
    for i, t in enumerate(("Overview", "Customers", "Orders", "Finance", "People", "Agents")):
        y = 330 + i * 142
        if i == 0: p.box(36, y - 40, 398, 108, 34, "#3d73ff")
        p.box(74, y - 8, 44, 44, 14, "#ffffff" if i == 0 else "#7f9df0"); p.text(148, y + 14, t, 46, 600 if i == 0 else 500, "#ffffff" if i == 0 else "#c5d4ff", "lm")
    p.text(560, 92, "Good morning", 78, 700); p.text(560, 196, "Everything that moves today, in one place", 40, 500, MUTE)
    p.card(2130, 92, 560, 104, 52); p.d.ellipse((2162, 122, 2206, 166), outline=MUTE, width=7); p.d.line((2200, 160, 2222, 182), fill=MUTE, width=8); p.text(2250, 144, "Search", 40, 500, MUTE, "lm")
    for i, (t, v, c, d, vals) in enumerate((("Active users", "12,480", BLUE, "#6fa3ff", (.2, .35, .3, .55, .5, .8, .95)), ("Orders today", "3,216", CORAL, "#ffb08f", (.3, .25, .5, .45, .7, .62, .9)), ("On time", "98.6%", TEAL, "#7fe0c8", (.6, .7, .65, .8, .78, .9, .94)))):
        x = 560 + i * 724; p.card(x, 296, 680, 330); p.text(x + 48, 346, t, 40, 500, MUTE); p.text(x + 48, 420, v, 92, 700); area(p, x + 420, 430, 212, 130, vals, c, d, 12)
    p.card(560, 690, 1404, 640); p.text(612, 742, "Revenue", 50, 700); p.text(1912, 752, "This year", 38, 500, MUTE, "ra")
    for i in range(4): p.d.line((612, 880 + i * 118, 1912, 880 + i * 118), fill=LINE, width=4)
    pts = area(p, 612, 850, 1300, 400, (.18, .3, .26, .42, .38, .55, .5, .7, .66, .84, .96), BLUE, VIOLET, 18); x, y = pts[-2]; p.d.ellipse((x - 30, y - 30, x + 30, y + 30), fill="#ffffff"); p.d.ellipse((x - 19, y - 19, x + 19, y + 19), fill=VIOLET)
    p.card(2008, 690, 680, 640); p.text(2056, 742, "Plans", 50, 700); donut(p, 2348, 1010, 176, 62, ((46, BLUE), (27, VIOLET), (17, CORAL), (10, TEAL))); p.text(2348, 1000, "46%", 84, 700, INK, "mm"); p.text(2348, 1068, "Business", 36, 500, MUTE, "mm")
    for i, c in enumerate((BLUE, VIOLET, CORAL, TEAL)): p.box(2090 + i * 146, 1252, 116, 20, 10, c)
    p.card(560, 1390, 2128, 330)
    for i, (t, s, c, w) in enumerate((("Invoice agent", "Reading 24 new documents", BLUE, .82), ("Support agent", "Waiting for your approval", AMBER, .55))):
        y = 1432 + i * 142; p.box(612, y, 104, 104, 32, c); p.box(642, y + 38, 14, 28, 7, "#ffffff"); p.box(676, y + 38, 14, 28, 7, "#ffffff"); p.text(752, y + 8, t, 44, 650); p.text(752, y + 60, s, 36, 500, MUTE); p.box(1560, y + 40, 1070, 24, 12, LINE); p.blend(1560, y + 40, round(1070 * w), 24, 12, c, VIOLET if i == 0 else CORAL, (1, 0))
    return p.save("dashboard")

def tablet():
    p = Pane(1500, 2080, "#eef3fe"); p.blend(0, 0, 1500, 2080, 0, "#f8faff", "#dfe8ff"); iq(p, 96, 110, 84, INK, BLUE); p.box(1290, 104, 104, 104, 52, "#cfdcfb"); p.d.ellipse((1322, 124, 1362, 164), fill=BLUE); p.d.pieslice((1306, 168, 1378, 240), 180, 360, fill=BLUE)
    p.text(96, 290, "Live routes", 92, 700); p.blend(96, 430, 1308, 820, 64, "#0f55ff", "#5a2be0")
    way = curve([(190, 1090), (430, 980), (560, 760), (820, 830), (980, 640), (1290, 560)], 40)
    for r in range(13):
        for c in range(21): p.d.ellipse((160 + c * 60 - 5, 490 + r * 58 - 5, 160 + c * 60 + 5, 490 + r * 58 + 5), fill="#4c78ff")
    p.d.line(way, fill="#ffffff", width=20, joint="curve")
    for q, c in ((way[0], TEAL), (way[80], AMBER), (way[-1], CORAL)): p.d.ellipse((q[0] - 40, q[1] - 40, q[0] + 40, q[1] + 40), fill="#ffffff"); p.d.ellipse((q[0] - 25, q[1] - 25, q[0] + 25, q[1] + 25), fill=c)
    for i, (t, v, c) in enumerate((("Running", "38", BLUE), ("Charging", "12", TEAL))):
        x = 96 + i * 674; p.card(x, 1320, 634, 300, 56); p.text(x + 56, 1370, t, 48, 500, MUTE); p.text(x + 56, 1430, v, 130, 700); p.box(x + 440, 1420, 130, 130, 44, c); p.d.line([(x + 474, 1488), (x + 498, 1512), (x + 540, 1462)], fill="#ffffff", width=16, joint="curve")
    p.card(96, 1690, 1308, 290, 56)
    for i, h in enumerate((.35, .5, .42, .62, .55, .78, .7, .9, .82, 1)): p.blend(166 + i * 120, round(1930 - 190 * h), 76, round(190 * h), 26, VIOLET if i > 6 else BLUE, "#7fb0ff", (0, 1))
    return p.save("tablet")

def phone():
    p = Pane(1010, 2210, "#0a5cff"); p.blend(0, 0, 1010, 2210, 0, "#0a5cff", "#8a35ff", (1, 2)); glow = Image.new("L", (1010, 2210)); ImageDraw.Draw(glow).ellipse((150, 1300, 1300, 2500), fill=210); p.blend(0, 0, 1010, 2210, 0, "#ff5f8a", "#ff9a5c", (1, 1), glow.filter(ImageFilter.GaussianBlur(190)))
    p.text(505, 330, "Thiruvananthapuram  28°", 50, 600, "#e6eeff", "mm"); p.text(505, 490, "9:41", 250, 600, "#ffffff", "mm")
    return p.save("phone")
def app(name, a, b, glyph):
    p = Pane(512, 512, a); p.blend(0, 0, 512, 512, 0, a, b, (0, 1)); glyph(p); return p.save("app-" + name)
W = "#ffffff"
def ring_(p, x, y, r, w, c=W): p.d.ellipse((x - r, y - r, x + r, y + r), outline=c, width=w)
GLYPHS = {
    "iq": ("#ffffff", "#e6eeff", lambda p: iq(p, 96, 166, 176, INK, BLUE)),
    "map": ("#1fd1a5", "#0a9f86", lambda p: (p.d.polygon([(388, 118), (112, 238), (232, 282), (276, 400)], fill=W))),
    "sun": ("#ffc83a", "#ff9b1a", lambda p: (p.d.ellipse((176, 176, 336, 336), fill=W), [p.d.line((256 + 118 * math.cos(a), 256 + 118 * math.sin(a), 256 + 160 * math.cos(a), 256 + 160 * math.sin(a)), fill=W, width=28) for a in (k * math.pi / 4 for k in range(8))])),
    "chat": ("#ff7a4a", "#ff4a2a", lambda p: (p.d.rounded_rectangle((104, 130, 408, 342), 84, fill=W), p.d.polygon([(166, 320), (156, 412), (258, 338)], fill=W), [p.d.ellipse((168 + k * 72, 218, 204 + k * 72, 254), fill="#ff5a2c") for k in range(3)])),
    "agent": ("#1a2f7a", "#0b1640", lambda p: (p.d.rounded_rectangle((108, 142, 404, 372), 92, fill=W), p.d.rounded_rectangle((144, 180, 368, 330), 58, fill="#0b1640"), [p.d.rounded_rectangle((192 + k * 88, 220, 222 + k * 88, 286), 14, fill="#2ee6b8") for k in range(2)])),
    "play": ("#f7f9ff", "#dbe5ff", lambda p: p.d.polygon([(190, 136), (394, 256), (190, 376)], fill=BLUE)),
    "heart": ("#ff5f8a", "#e8286a", lambda p: (p.d.ellipse((118, 146, 272, 300), fill=W), p.d.ellipse((240, 146, 394, 300), fill=W), p.d.polygon([(132, 262), (380, 262), (256, 398)], fill=W))),
    "cloud": ("#5cc0ff", "#1f8dff", lambda p: (p.d.ellipse((108, 226, 252, 370), fill=W), p.d.ellipse((184, 148, 344, 308), fill=W), p.d.ellipse((282, 232, 414, 370), fill=W), p.d.rectangle((180, 280, 348, 370), fill=W))),
    "cal": ("#9a6bff", "#6a2fe8", lambda p: (p.d.rounded_rectangle((118, 134, 394, 390), 52, fill=W), [p.d.rounded_rectangle((162 + (k % 3) * 74, 236 + (k // 3) * 66, 202 + (k % 3) * 74, 276 + (k // 3) * 66), 12, fill="#6a2fe8" if k != 4 else "#ff5a2c") for k in range(6)])),
    "call": ("#2be08c", "#0db45f", lambda p: ([p.d.ellipse((x - 33, y - 33, x + 33, y + 33), fill=W) for x, y in curve([(172, 176), (190, 268), (246, 326), (336, 344)], 40)], [p.d.rounded_rectangle((x - 50, y - 50, x + 50, y + 50), 36, fill=W) for x, y in ((180, 166), (346, 334))])),
    "mail": ("#4aa0ff", "#1560ff", lambda p: (p.d.rounded_rectangle((100, 154, 412, 362), 44, fill=W), p.d.line([(124, 186), (256, 286), (388, 186)], fill="#1f6bff", width=26, joint="curve"))),
    "web": ("#ffffff", "#e4ecff", lambda p: (ring_(p, 256, 256, 142, 26, BLUE), p.d.polygon([(332, 180), (278, 292), (180, 332), (234, 220)], fill=CORAL))),
    "music": ("#ff6a5c", "#ff2f55", lambda p: (p.d.ellipse((136, 306, 232, 390), fill=W), p.d.ellipse((290, 274, 386, 358), fill=W), p.d.rectangle((206, 146, 232, 346), fill=W), p.d.rectangle((360, 114, 386, 314), fill=W), p.d.polygon([(206, 146), (386, 104), (386, 168), (206, 210)], fill=W))),
}
