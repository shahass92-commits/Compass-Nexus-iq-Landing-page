/** Shared between the GSAP side (writes) and the three.js side (reads). */
export const STATIONS = [
  "hero",
  "words",
  "dots",
  "orbit",
  "ai-agents",
  "saas",
  "mobile",
  "immersive",
  "more",
  "contact",
] as const;
export type Station = (typeof STATIONS)[number];

export const state = {
  /** 0 to STATIONS.length - 1; a whole number means that station fills the view. */
  progress: 0,
  /** 0 to 1 through each station's own scroll length. */
  local: Object.fromEntries(STATIONS.map((s) => [s, 0])) as Record<Station, number>,
  /** How many screens each station scrolls past once it has filled the view. */
  travel: Object.fromEntries(STATIONS.map((s) => [s, 0])) as Record<Station, number>,
  /** Which of the four agent patterns is showing. */
  agent: 0,
  /** Index of the lit card in the shared scene, or -1. */
  card: -1,
  /** 0 is night, 1 is day. Tweened by the sky switch. */
  day: document.documentElement.dataset.sky === "night" ? 0 : 1,
  pointer: { x: 0, y: 0 },
  /** Mouse or finger over the dots, from -1 to 1 with y up. `on` is 1 while it is there. */
  finger: { x: 0, y: 0, on: 0, taps: 0 },
  /** False when the visitor pauses motion or asks for reduced motion. */
  moving: true,
};

const DOTS = STATIONS.indexOf("dots");
const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How dark the page is at a given progress: the dots are light, so their section is deep space. */
export const deepAt = (p: number) => ramp(DOTS - 0.85, DOTS - 0.35, p) * (1 - ramp(DOTS + 0.3, DOTS + 0.8, p));
