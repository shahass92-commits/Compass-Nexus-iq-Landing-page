/**
 * The iQ sign on the agent's ear. The ear is the ring of the Q, with its gap; the
 * blue bar that belongs there stands up as an antenna, and turns into the gap.
 * Measured on the agent's portrait, with the middle of the Q as the origin (bake/figure.py).
 */

/** The bar: where it starts, its slant in degrees, its length and its width. */
export interface Bar {
  x: number;
  y: number;
  slant: number;
  long: number;
  wide: number;
}
/** Where the sign stands in a picture, 0 to 1: its middle, and the points 300 units to its right and below it. */
export interface Place {
  o: [number, number];
  x: [number, number];
  y: [number, number];
  bar: Bar;
}
/** The antenna: how far back it is turned from the gap, and how much longer it is there. */
export const UP = { turn: -105, long: 1.55 };
/** Seconds from antenna to Q. */
export const TURN = 1.7;

const TINTS = [
  [0.12, 0.38, 1],
  [0.05, 0.72, 0.95],
  [0.04, 0.78, 0.6],
  [0.5, 0.28, 1],
  [0.12, 0.38, 1],
] as const;

/** Start and both edges of the bar in the picture, at a moment (0 to 1) of its turn: x, y, along x, along y, across x, across y. */
export function barAt({ o, x, y, bar }: Place, t: number): [number, number, number, number, number, number] {
  const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const turn = ((UP.turn + (360 - UP.turn) * e) * Math.PI) / 180;
  const long = bar.long * (UP.long + (1 - UP.long) * e);
  const slant = turn + (bar.slant * Math.PI) / 180;
  const at = (u: number, v: number, base: boolean): [number, number] => [
    (base ? o[0] : 0) + ((x[0] - o[0]) * u + (y[0] - o[0]) * v) / 300,
    (base ? o[1] : 0) + ((x[1] - o[1]) * u + (y[1] - o[1]) * v) / 300,
  ];
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return [
    ...at(bar.x * c - bar.y * s, bar.x * s + bar.y * c, true),
    ...at(Math.cos(slant) * long, Math.sin(slant) * long, false),
    ...at(-Math.sin(slant) * bar.wide, Math.cos(slant) * bar.wide, false),
  ];
}
export function barTint(t: number): [number, number, number] {
  const at = t * (TINTS.length - 1);
  const i = Math.min(TINTS.length - 2, Math.floor(at));
  return [0, 1, 2].map((k) => TINTS[i]![k]! + (TINTS[i + 1]![k]! - TINTS[i]![k]!) * (at - i)) as [number, number, number];
}
