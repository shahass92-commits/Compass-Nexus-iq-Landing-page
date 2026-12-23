/**
 * The compass the hero is built on: a dial lying flat, seen from the front, with
 * the headline above its centre and the eight services standing around its rim.
 * The cards (ring.ts) and the dots (cloud.ts) read the same plane, so they turn as one.
 */
export interface Plane {
  /** Centre of the dial in the hero, its radius across and into the screen, and how strongly near things grow. */
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  q: number;
  spin: number;
  /** The words: no dot is drawn over them. */
  copy: { x: number; y: number; w: number; h: number };
}
export const FRONT = Math.PI / 2;
const POINTS = ["N", "E", "S", "W"];

/** u, v on the flat dial (the cards stand at radius 1), size in px, 1 for an engraved mark, colour. */
export type DialDot = [u: number, v: number, size: number, mark: number, rgb: [number, number, number]];

export function dial(small: boolean): DialDot[] {
  const dots: DialDot[] = [];
  const ink: DialDot[4] = [0.27, 0.34, 0.5];
  const paper: DialDot[4] = [0.6, 0.67, 0.8];
  const polar = (r: number, deg: number, size: number, mark: number, rgb: DialDot[4]) => {
    const a = FRONT + (deg * Math.PI) / 180;
    dots.push([Math.cos(a) * r, Math.sin(a) * r, size, mark, rgb]);
  };
  // The scale: a tick for every degree, longer at 5 and 15, on a fine double line.
  for (let d = 0; d < 360; d++) {
    const long = d % 15 === 0 ? 7 : d % 5 === 0 ? 5 : 3;
    for (let i = 0; i < long; i++) polar(0.935 - i * 0.0125, d, d % 15 ? 1.55 : 1.9, 1, ink);
  }
  for (let d = 0; d < 360; d += 0.5) polar(0.955, d, 1.35, 1, ink);
  // Polar paper, running out past the edges of the screen.
  for (let r = 1.08; r < 2.7; r += r < 1.5 ? 0.085 : 0.12) for (let d = 0; d < 360; d += small ? 2 : 1.5) polar(r, d, 1.75, 0, paper);

  // The four points, engraved in gaps between the cards so that they read from the front.
  const c = document.createElement("canvas");
  const side = 200;
  c.width = c.height = side;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = '600 150px "Inter Variable", sans-serif';
  g.textAlign = "center";
  const cell = 10.5;
  POINTS.forEach((name, i) => {
    g.clearRect(0, 0, side, side);
    g.fillText(name, side / 2, side * 0.76);
    const data = g.getImageData(0, 0, side, side).data;
    const a = FRONT + ((i * 2 + 0.5) * Math.PI) / 4;
    for (let y = cell / 2; y < side; y += cell)
      for (let x = cell / 2; x < side; x += cell) {
        if (data[((y | 0) * side + (x | 0)) * 4 + 3]! < 120) continue;
        const right = (x / side - 0.5) * 0.125;
        const out = 0.8 + (y / side - 0.5) * 0.15;
        dots.push([Math.cos(a) * out + Math.sin(a) * right, Math.sin(a) * out - Math.cos(a) * right, 2.4, 1, i ? [0.2, 0.25, 0.38] : [0.04, 0.36, 1]]);
      }
  });
  return dots;
}

/** Where a spot on the dial stands in the hero. `d` is how much nearer than the centre it is. */
export function project(p: Plane, u: number, v: number, c: number, s: number) {
  const x = u * c - v * s;
  const y = u * s + v * c;
  const d = 1 / Math.max(0.28, 1 - p.q * y);
  return { x: p.cx + x * p.rx * d, y: p.cy + y * p.ry * d, d, near: y };
}
/** 0 over the words, 1 clear of them. */
export function clearOf(p: Plane, x: number, y: number) {
  const a = (x - p.copy.x) / p.copy.w;
  const b = (y - p.copy.y) / p.copy.h;
  const e = (a * a * a * a + b * b * b * b - 1) * 1.6;
  return e < 0 ? 0 : e > 1 ? 1 : e;
}

/** The same dial on a plain canvas, for a page that stands still or has no WebGL. */
export function paintDial(canvas: HTMLCanvasElement, p: Plane, dots: DialDot[]) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const g = canvas.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const c = Math.cos(p.spin);
  const s = Math.sin(p.spin);
  for (const [u, v, size, , rgb] of dots) {
    const at = project(p, u, v, c, s);
    const r = (size * at.d * clearOf(p, at.x, at.y)) / 2;
    if (r < 0.2 || at.x < 0 || at.x > w || at.y < 0 || at.y > h || p.q * at.near > 0.7) continue;
    g.globalAlpha = 1 - 0.45 * Math.min(1, Math.max(0, -at.near));
    g.fillStyle = `rgb(${rgb.map((n) => Math.round(n * 255)).join()})`;
    g.beginPath();
    g.arc(at.x, at.y, r, 0, 7);
    g.fill();
  }
}
