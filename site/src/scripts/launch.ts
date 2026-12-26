/**
 * The launch, told by the dots: the engine lights, smoke rolls over the pad, the
 * rocket leaves through the top of the page, and the dots build the next one
 * from the ground up. Everything is a function of the clock, so it can be
 * stopped, repeated or scrolled away at any moment.
 * Lengths are parts of the picture's box; y runs down.
 */
export interface Site {
  nozzle: [number, number];
  pad: [number, number];
  top: [number, number];
}
/** Seconds: the engine lights at 0, the rocket leaves, the next one is begun, and all is still. */
export const LIFT = 0.95;
export const GONE = 2.75;
export const BUILD = 3.05;
export const DONE = 4.7;

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const soft = (t: number) => t * t * (3 - 2 * t);

/** How far the rocket has risen. */
export const height = (t: number) => (t <= LIFT || t >= BUILD ? 0 : 1.95 * clamp((t - LIFT) / (GONE - LIFT)) ** 2.5);
export const thrust = (t: number) => (t <= 0 || t >= GONE ? 0 : soft(clamp(t / 0.55)));
/** The line up to which the rocket has been built, from the engine to the tip. */
export const built = (t: number, site: Site) => (t < BUILD ? 2 : t >= DONE ? -1 : site.pad[1] + (site.top[1] - 0.03 - site.pad[1]) * soft(clamp((t - BUILD) / (DONE - 0.25 - BUILD))));

const FIRE = [
  [1, 0.78, 0.2],
  [1, 0.5, 0.08],
  [0.98, 0.25, 0.16],
  [0.56, 0.42, 0.96],
  [0.6, 0.69, 0.9],
] as const;

/** Billows of smoke: how far out, how high, how wide, and when they start. */
const BILLOWS = Array.from({ length: 22 }, (_, i) => {
  const r = (k: number) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1;
  const out = 0.05 + 0.36 * ((i % 11) / 10) + 0.03 * r(1);
  return [out * (i % 2 ? 1 : -1), (0.05 + 0.17 * Math.abs(r(2))) * (1.3 - out * 1.9), 0.085 + 0.055 * Math.abs(r(3)) - out * 0.04, 0.12 + 0.55 * Math.abs(r(4)) + out * 0.7] as const;
});

/** One dot of flame or smoke: x, y, size, r, g, b. `n` are four fixed random numbers of that dot. */
export function spark(out: Float32Array, site: Site, t: number, rise: number, push: number, burn: number, n: readonly [number, number, number, number], smoke: boolean) {
  const [nx, ny] = site.nozzle;
  const [px, py] = site.pad;
  const side = n[1] < 0.5 ? -1 : 1;
  out[2] = 0;
  if (smoke) {
    // Smoke is made of round billows. Each rolls out over the pad, swells, rises a little and thins.
    const [far, tall, wide, from] = BILLOWS[(n[0] * BILLOWS.length) | 0]!;
    const age = t - from;
    if (age <= 0 || age >= 2.4) return;
    const e = 1 - Math.exp(-age * 2.3);
    const turn = n[1] * 6.283 + t * (far > 0 ? 0.7 : -0.7);
    const r = wide * (0.25 + 0.95 * e) * Math.sqrt(n[2]);
    const lift = Math.sin(turn);
    out[0] = px + far * e + Math.cos(turn) * r;
    out[1] = Math.min(py + 0.05, py + 0.03 - (tall + age * 0.014) * e + lift * r * 0.86);
    out[2] = (1.5 + 1.7 * n[3]) * clamp(age * 6) * (1 - clamp((age - 0.9) / 1.5)) ** 0.8;
    // Lit from the fire while it burns, pale on top, blue in the folds.
    const warm = clamp(1 - Math.abs(out[0]! - px) * 5) * clamp(1.5 - age) * 0.85;
    const shade = 0.5 + 0.5 * lift * Math.sqrt(n[2]);
    out[3] = 0.76 - 0.28 * shade + (0.24 + 0.28 * shade) * warm;
    out[4] = 0.83 - 0.25 * shade - 0.18 * warm;
    out[5] = 0.98 - 0.12 * shade - 0.6 * warm;
    return;
  }
  // Leaves the engine where the engine was when the dot was born, so a climbing rocket draws its own trail.
  const life = 0.38 + 0.42 * n[3];
  const a = (burn / life + n[0]) % 1;
  const born = t - a * life;
  const power = push || thrust(born);
  if (power <= 0.02) return;
  const throat = (n[1] - 0.5) * 0.07;
  out[0] = nx + throat * (1 + a * 1.6) + (n[2] - 0.5) * 0.15 * a * a + Math.sin(burn * 31 + n[2] * 40) * 0.004;
  out[1] = ny - height(born) - rise + (0.1 + 0.34 * (1 - Math.abs(n[1] - 0.5) * 1.5) * (0.5 + n[2])) * a ** 0.8 * power;
  const over = out[1]! - py;
  if (over > 0) {
    // The pad turns the flame aside.
    out[0]! += side * over * (0.35 + 0.95 * n[2]);
    out[1] = py + 0.022 - over * (0.05 + 0.42 * n[3] * n[2]);
  }
  out[2] = (0.9 + 1.3 * n[2]) * Math.min(1, a * 9 + 0.25) * (1 - a) ** 0.55 * power;
  const c = clamp(a * 1.1) * 3.999;
  const i = c | 0;
  for (let k = 0; k < 3; k++) out[3 + k] = FIRE[i]![k]! + (FIRE[i + 1]![k]! - FIRE[i]![k]!) * (c - i);
}
