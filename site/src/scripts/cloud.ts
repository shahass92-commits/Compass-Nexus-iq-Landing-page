/**
 * One cloud of dots for the whole page. It lies as a turning compass dial under
 * the headline, gathers into a photographed object for each section and ends as the
 * company name. A pointer or finger pushes the dots aside; springs bring them back.
 *
 * The dots are moved here rather than in a shader because each one carries its
 * own speed: that is what gives the hole its soft, late-closing edge.
 */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, OrthographicCamera, Points, Scene, ShaderMaterial, WebGLRenderer } from "three";
import { clearOf, dial, type Plane } from "./dial";
import { built, BUILD, DONE, height, spark, thrust, type Site } from "./launch";
import { barAt, barTint, TURN, type Place } from "./sign";

/** A shape: for each dot a place (0–1 in its box), a relief, a colour and a size. */
interface Shape {
  xy: Float32Array;
  z: Float32Array;
  rgb: Float32Array;
  /** Diameter in units of the dot pitch; 0 hides the dot. */
  size: Float32Array;
  /** Dots per unit of box width, so a dot keeps its look when the box is resized. */
  pitch: number;
  /** How many dots it shows; the rest wait unseen. */
  used: number;
  /** The dots from here on are the bar of the agent's iQ sign: they turn about its ear. */
  bar?: { from: number; uv: Float32Array; ring: Int32Array; rgb: Float32Array };
  /** A rocket that can leave: its own dots and where they belong, the dots of the pad it hides, and the first of the dots kept for its fire. */
  rocket?: { ship: Int32Array; home: Float32Array; under: Int32Array; full: Float32Array; from: number; fresh: boolean };
}
export interface StopSpec {
  kind: "dial" | "picture" | "text";
  /** The box to draw in. It can differ between a wide and a narrow screen. */
  box: () => HTMLElement;
  src?: string;
  /** Where the dial lies, for the first stop. */
  plane?: Plane;
  /** Where the iQ sign stands in the picture, if it has one. */
  sign?: Place;
  /** A rocket on its pad: `src` is the pad, `ship` the rocket. */
  launch?: Site & { ship: string };
}
interface Stop extends StopSpec {
  el: HTMLElement;
  shape: Shape | null;
  /** Where the box was when last drawn, and in which frame. */
  top: number;
  frame: number;
  /** The last frame in which it was drawn as a dial. */
  frame0: number;
  /** Seconds since the sign began to turn or the engine was lit; below nought it waits. */
  clock: number;
}

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** How deep a picture is, as a part of its width. */
const RELIEF = 0.36;
const ease = (t: number) => t * t * (3 - 2 * t);
/** How long the agent keeps its antenna up before the bar turns into the Q. */
const WAIT = 1;
/** Same dots, same order, every visit. */
const noise = (i: number, k: number) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

export interface Cloud {
  /** Where the page stands between stops: 2.25 is a quarter of the way from stop 2 to stop 3. */
  at(position: number): void;
  point(x: number, y: number, on: boolean): void;
  /** A click or a tap: the rocket goes again, or the sign. */
  press(x: number, y: number): void;
  measure(): void;
  /** The dial has moved. */
  turn(): void;
  dispose(): void;
}

export async function createCloud(canvas: HTMLCanvasElement, specs: StopSpec[]): Promise<Cloud | null> {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  const small = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const COUNT = small ? 11000 : 24000;

  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT);
  const vel = new Float32Array(COUNT * 2);
  const heat = new Float32Array(COUNT);
  const lag = new Float32Array(COUNT);
  const swirl = new Float32Array(COUNT * 2);
  /** Where each dot of the dial stood in the last frame. */
  const was = new Float32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    lag[i] = noise(i, 1);
    const a = noise(i, 2) * Math.PI * 2;
    const r = 0.25 + noise(i, 3) * 0.75;
    swirl[i * 2] = Math.cos(a) * r;
    swirl[i * 2 + 1] = Math.sin(a) * r;
  }

  const geometry = new BufferGeometry();
  const attribute = (name: string, array: Float32Array, n: number) => {
    const a = new BufferAttribute(array, n).setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, a);
    return a;
  };
  const aPos = attribute("position", pos, 3);
  const aCol = attribute("tint", col, 3);
  const aSize = attribute("size", size, 1);
  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { dpr: { value: 1 } },
    vertexShader: `
      attribute vec3 tint; attribute float size; uniform float dpr;
      varying vec3 v; varying float px;
      void main() {
        v = tint; px = size * dpr;
        gl_Position = projectionMatrix * vec4(position.xy, 0., 1.);
        gl_PointSize = px + 1.5;
      }`,
    fragmentShader: `
      varying vec3 v; varying float px;
      void main() {
        float d = length(gl_PointCoord - .5) * (px + 1.5);
        float a = smoothstep(px * .5 + .6, px * .5 - .6, d);
        if (a < .02) discard;
        gl_FragColor = vec4(v, a);
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  const scene = new Scene();
  scene.add(points);
  const camera = new OrthographicCamera(0, 1, 0, 1, -1, 1);

  const stops: Stop[] = specs.map((s) => ({ ...s, el: s.box(), shape: null, top: 0, frame: -9, frame0: -9, clock: -WAIT }));

  /* ------------------------------------------------------------- the shapes */
  const pixels = (source: CanvasImageSource, w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingQuality = "high";
    g.drawImage(source, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  };
  const load = async (src: string) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  };

  /**
   * Lay a grid over the picture, tilted like a printer's screen, and keep the
   * squares that hold ink. The grid is made finer or coarser until the picture
   * uses every dot there is.
   */
  async function fromPicture({ src, sign, launch }: StopSpec): Promise<Shape> {
    const N = 640;
    const M = 160;
    const names = launch ? [src!, launch.ship] : [src!];
    const files = await Promise.all(names.flatMap((n) => [load(n), load(n.replace(".webp", "-depth.webp"))]));
    const layers = names.map((_n, i) => ({ image: files[i * 2]!, ink: pixels(files[i * 2]!, N, N), depth: pixels(files[i * 2 + 1]!, M, M) }));
    let { depth } = layers[0]!;
    /** Relief at a place in the picture, 0 (far) to 1 (near). */
    const deep = (x: number, y: number) => {
      const u = clamp(x * M - 0.5, 0, M - 1.001);
      const v = clamp(y * M - 0.5, 0, M - 1.001);
      const i = (v | 0) * M + (u | 0);
      const at = (k: number) => depth[k * 4]!;
      const top = at(i) + (at(i + 1) - at(i)) * (u % 1);
      const low = at(i + M) + (at(i + M + 1) - at(i + M)) * (u % 1);
      return (top + (low - top) * (v % 1)) / 255;
    };
    const c = Math.cos(0.26);
    const s = Math.sin(0.26);
    const walk = (cells: number, p: Uint8ClampedArray, visit?: (x: number, y: number, i: number) => void) => {
      let n = 0;
      const R = Math.ceil(cells * 0.72);
      for (let v = -R; v <= R; v++)
        for (let u = -R; u <= R; u++) {
          const x = 0.5 + (u * c - v * s) / cells;
          const y = 0.5 + (u * s + v * c) / cells;
          if (x < 0 || y < 0 || x >= 1 || y >= 1) continue;
          const i = (((y * N) | 0) * N + ((x * N) | 0)) * 4;
          if (p[i + 3]! < 20) continue;
          visit?.(x, y, i);
          n++;
        }
      return n;
    };
    // Six rows of dots, as long as the bar is.
    const ROWS = 6;
    const COLS = 32;
    const own = COUNT - (sign ? ROWS * COLS : 0) - (launch ? Math.round(COUNT * 0.2) : 0);
    let lo = 40;
    let hi = 420;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (layers.reduce((n, l) => n + walk(mid, l.ink), 0) > own) hi = mid;
      else lo = mid;
    }
    const shape = empty(lo);
    // Each dot takes the mean colour of its square, not that of one pixel in it: shrink the picture to the grid first.
    const F = Math.min(N, Math.round(lo * 1.35));
    const fines = layers.map((l) => (F < N ? pixels(l.image, F, F) : l.ink));
    let fine = fines[0]!;
    const spot = [0, 0, 0, 0];
    const blend = (x: number, y: number) => {
      const u = clamp(x * F - 0.5, 0, F - 1.001);
      const v = clamp(y * F - 0.5, 0, F - 1.001);
      const i = (v | 0) * F + (u | 0);
      const fu = u % 1;
      const fv = v % 1;
      spot.fill(0);
      for (const [j, w] of [[i, (1 - fu) * (1 - fv)], [i + 1, fu * (1 - fv)], [i + F, (1 - fu) * fv], [i + F + 1, fu * fv]] as const) {
        const q = (fine[j * 4 + 3]! / 255) * w;
        for (let k = 0; k < 3; k++) spot[k]! += (fine[j * 4 + k]! / 255) * q;
        spot[3]! += q;
      }
      return spot[3]! || 1;
    };
    const found: number[] = [];
    layers.forEach((l, q) => walk(lo, l.ink, (x, y) => found.push(x, y, q)));
    const order = shuffle(found.length / 3);
    const ship: number[] = [];
    const under: number[] = [];
    for (let k = 0; k < order.length; k++) {
      const j = order[k]! * 3;
      const x = found[j]!;
      const y = found[j + 1]!;
      const layer = found[j + 2]!;
      fine = fines[layer]!;
      depth = layers[layer]!.depth;
      if (layer) ship.push(k);
      else if (launch) {
        // Hidden behind the rocket, and well inside its outline: it may sway a little before it leaves.
        const over = (u: number, v: number) => layers[1]!.ink[((clamp(y + v) * (N - 1)) | 0) * N * 4 + ((clamp(x + u) * (N - 1)) | 0) * 4 + 3]! > 60;
        if (over(0, 0) && over(0.014, 0) && over(-0.014, 0) && over(0, 0.014) && over(0, -0.014)) under.push(k);
      }
      const alpha = blend(x, y);
      const r = spot[0]! / alpha;
      const g = spot[1]! / alpha;
      const bl = spot[2]! / alpha;
      const light = r * 0.3 + g * 0.59 + bl * 0.11;
      shape.xy[k * 2] = x;
      shape.xy[k * 2 + 1] = y;
      shape.z[k] = deep(x, y) - 0.5;
      // Ink on white: the darker the spot, the wider the dot. Pale spots are also deepened a little so they hold on the page.
      shape.size[k] = Math.sqrt(alpha) * (1.16 - 0.56 * light ** 1.8);
      // White paper shows between the dots and washes the picture out; stronger colour makes up for it.
      const dim = 1.02 - 0.24 * light * light;
      const full = (v: number) => clamp((light + (v - light) * 1.38) * dim);
      // White things are drawn in a cool, clear blue: plain grey dots would make them look dull.
      const white = clamp((light - 0.5) * 2.4) * clamp(1 - (Math.max(r, g, bl) - Math.min(r, g, bl)) * 3.2);
      shape.rgb.set([full(r) - 0.075 * white, full(g) + 0.005 * white, full(bl) + 0.12 * white], k * 3);
    }
    if (launch) {
      const home = new Float32Array(ship.flatMap((k) => [shape.xy[k * 2]!, shape.xy[k * 2 + 1]!]));
      shape.rocket = { ship: Int32Array.from(ship), home, under: Int32Array.from(under), full: Float32Array.from(under, (k) => shape.size[k]!), from: own, fresh: false };
      for (const k of under) shape.size[k] = 0;
    }
    if (sign) {
      const uv = new Float32Array(ROWS * COLS * 2);
      const d = deep(sign.o[0], sign.o[1]);
      for (let k = 0; k < ROWS * COLS; k++) {
        uv[k * 2] = ((k % COLS) + 0.5) / COLS;
        uv[k * 2 + 1] = (((k / COLS) | 0) + 0.5) / ROWS - 0.5;
        shape.size[own + k] = 1;
        shape.z[own + k] = d - 0.45;
      }
      const ring: number[] = [];
      for (let k = 0; k < own; k++) if (Math.hypot(shape.xy[k * 2]! - sign.o[0], shape.xy[k * 2 + 1]! - sign.o[1]) < 0.115) ring.push(k);
      shape.bar = { from: own, uv, ring: Int32Array.from(ring), rgb: Float32Array.from(ring.flatMap((k) => [...shape.rgb.subarray(k * 3, k * 3 + 3)])) };
    }
    return shape;
  }

  /** Lay the bar of the sign where it is at this moment. */
  function layBar(s: Stop) {
    const { from, uv, ring, rgb: calm } = s.shape!.bar!;
    const { xy, rgb, size } = s.shape!;
    const t = clamp(s.clock / TURN);
    const place = barAt(s.sign!, t);
    const tint = barTint(t);
    // It locks into the gap with a flash that runs round the ring of the Q; the bar keeps its light.
    const late = (s.clock - TURN * 0.86) / 1.15;
    const flash = late > 0 && late < 1 ? Math.sin(Math.PI * late ** 0.45) : 0;
    for (let j = 0; j < ring.length; j++) {
      const k = ring[j]!;
      const dx = xy[k * 2]! - s.sign!.o[0];
      const dy = xy[k * 2 + 1]! - s.sign!.o[1];
      const run = flash * clamp(1.2 - Math.abs(Math.hypot(dx, dy) / 0.115 - late * 1.5) * 1.6);
      rgb[k * 3] = calm[j * 3]! + (0.2 - calm[j * 3]!) * run;
      rgb[k * 3 + 1] = calm[j * 3 + 1]! + (0.78 - calm[j * 3 + 1]!) * run;
      rgb[k * 3 + 2] = calm[j * 3 + 2]! + (1 - calm[j * 3 + 2]!) * run;
    }
    for (let k = 0; k < uv.length / 2; k++) {
      const u = uv[k * 2]!;
      const v = uv[k * 2 + 1]!;
      xy[(from + k) * 2] = place[0] + place[2] * u + place[4] * v;
      xy[(from + k) * 2 + 1] = place[1] + place[3] * u + place[5] * v;
      // The light in the middle of the bar comes on as it settles.
      const lit = clamp(t ** 3 * Math.max(0, 1 - Math.abs(u - 0.55) * 2.6) * 0.75 + flash * 0.6);
      size[from + k] = 1 + flash * 0.55;
      for (let c = 0; c < 3; c++) rgb[(from + k) * 3 + c] = tint[c]! + ((c ? 0.96 : 0.5) - tint[c]!) * lit;
    }
  }

  /** Lay out the rocket, its pad, its fire and its smoke for this moment. `leaving`: how far the page has gone on to the next picture. */
  const one = new Float32Array(6);
  let burn = 0;
  function layLaunch(s: Stop, box: DOMRect, leaving: number, dt: number) {
    const site = s.launch!;
    const { ship, home, under, full, from } = s.shape!.rocket!;
    const { xy, size, rgb } = s.shape!;
    const t = clamp(s.clock, 0, DONE);
    const idle = t === 0 || t >= DONE;
    burn += dt;
    // Scrolling on sends off a rocket that is still standing there.
    const rise = idle ? 1.5 * leaving ** 1.7 : 0;
    const push = idle ? clamp(leaving * 7) : 0;
    const up = height(t) + rise;
    const shake = Math.max(push, thrust(t)) * (up < 0.4 ? 0.0032 : 0.0012);
    const dx = Math.sin(burn * 71) * shake;
    const dy = Math.cos(burn * 83) * shake;
    const line = idle ? -1 : built(t, site);
    const building = !idle && t >= BUILD;
    const r = s.shape!.rocket!;
    if (building && !r.fresh)
      // The dots of the rocket that left come back out of the smoke.
      for (const k of ship) {
        pos[k * 3] = box.left + (site.pad[0] + (noise(k, 5) - 0.5) * 0.9) * box.width;
        pos[k * 3 + 1] = box.top + (site.pad[1] + 0.02 - noise(k, 6) * 0.1) * box.height;
        vel[k * 2] = vel[k * 2 + 1] = 0;
      }
    r.fresh = building;
    for (let j = 0; j < ship.length; j++) {
      const k = ship[j]! * 2;
      const x = home[j * 2]!;
      const y = home[j * 2 + 1]!;
      const waits = building && y < line;
      // What is not built yet circles on the line that climbs the rocket.
      xy[k] = waits ? site.nozzle[0] + Math.sin(burn * 5 + lag[ship[j]!]! * 6.3) * (0.17 + 0.1 * swirl[k]!) : x + dx;
      xy[k + 1] = waits ? line + Math.cos(burn * 5 + lag[ship[j]!]! * 6.3) * 0.03 : y - up + dy;
    }
    const open = building ? 1 - clamp((t - BUILD) * 2) : clamp(up * 7);
    for (let j = 0; j < under.length; j++) size[under[j]!] = full[j]! * open;
    const quietly = idle && !push;
    for (let k = from; k < COUNT; k++) {
      if (quietly) {
        size[k] = 0;
        xy[k * 2] = site.nozzle[0];
        xy[k * 2 + 1] = site.nozzle[1];
        continue;
      }
      spark(one, site, idle ? leaving * 2.6 : t, rise, push, burn, [noise(k, 11), noise(k, 12), noise(k, 13), noise(k, 14)], k % 2 > 0);
      size[k] = one[2]!;
      xy[k * 2] = one[0]!;
      xy[k * 2 + 1] = one[1]!;
      rgb.set(one.subarray(3), k * 3);
    }
  }

  /** The dial, in its own flat measure; it is laid down afresh in every frame. */
  function fromDial(): Shape {
    const dots = dial(small);
    const shape = empty(1);
    shape.used = Math.min(COUNT, dots.length);
    for (let k = 0; k < COUNT; k++) {
      const [u, v, size, mark, rgb] = dots[k % dots.length]!;
      shape.xy[k * 2] = u;
      shape.xy[k * 2 + 1] = v;
      shape.z[k] = mark;
      shape.size[k] = k < dots.length ? size : 0;
      shape.rgb.set(rgb, k * 3);
    }
    return shape;
  }

  /** The company name on an upright grid, taken from the real text on the page. */
  function fromText(stop: Stop): Shape {
    const box = stop.el.getBoundingClientRect();
    const scale = 2;
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.round(box.width * scale));
    c.height = Math.max(2, Math.round(box.height * scale));
    const g = c.getContext("2d", { willReadFrequently: true })!;
    const style = getComputedStyle(stop.el);
    g.font = `${style.fontWeight} ${parseFloat(style.fontSize) * scale}px ${style.fontFamily}`;
    if ("letterSpacing" in g) g.letterSpacing = `${(parseFloat(style.letterSpacing) || 0) * scale}px`;
    g.textBaseline = "alphabetic";
    stop.el.querySelectorAll("span").forEach((line) => {
      const r = line.getBoundingClientRect();
      const m = g.measureText(line.textContent!);
      const mid = (r.top + r.height / 2 - box.top) * scale;
      g.fillText(line.textContent!, (r.left - box.left) * scale, mid + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    });
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const walk = (cells: number, visit?: (x: number, y: number, a: number) => void) => {
      const step = c.width / cells;
      let n = 0;
      for (let y = step / 2; y < c.height; y += step)
        for (let x = step / 2; x < c.width; x += step) {
          // How much of the square the letter covers: small dots round off its curves and slants.
          let a = 0;
          for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) a += data[(clamp((y + v * step * 0.33) | 0, 0, c.height - 1) * c.width + clamp((x + u * step * 0.33) | 0, 0, c.width - 1)) * 4 + 3]!;
          a /= 9 * 255;
          if (a < 0.16) continue;
          visit?.(x / c.width, y / c.height, a);
          n++;
        }
      return n;
    };
    let lo = 40;
    // Never finer than four pixels: the grid itself should be readable.
    let hi = Math.max(42, Math.round(box.width / (small ? 2.9 : 4.3)));
    if (walk(hi) > COUNT)
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (walk(mid) > COUNT) hi = mid;
        else lo = mid;
      }
    else lo = hi;
    const shape = empty(lo);
    const found: number[] = [];
    walk(lo, (x, y, a) => found.push(x, y, a));
    const order = shuffle(found.length / 3);
    for (let k = 0; k < COUNT; k++) {
      // Dots the name does not need wait, unseen, behind the ones it does.
      const j = order[k % order.length]! * 3;
      shape.xy[k * 2] = found[j]!;
      shape.xy[k * 2 + 1] = found[j + 1]!;
      shape.size[k] = k < order.length ? 0.74 * Math.sqrt(found[j + 2]!) : 0;
      // From the ink of the text to the blue of the sign, along the name.
      const q = ease(clamp(found[j]! * 1.25 - 0.2));
      shape.rgb.set([0.08 - 0.04 * q, 0.13 + 0.23 * q, 0.32 + 0.68 * q], k * 3);
    }
    return shape;
  }
  const empty = (pitch: number): Shape => ({
    xy: new Float32Array(COUNT * 2).fill(0.5),
    z: new Float32Array(COUNT),
    rgb: new Float32Array(COUNT * 3),
    size: new Float32Array(COUNT),
    pitch,
    used: COUNT,
  });
  const shuffle = (n: number) => {
    const a = Array.from({ length: Math.min(n, COUNT) }, (_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = (noise(i, 7) * (i + 1)) | 0;
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  };

  /* ------------------------------------------------------------------ state */
  let W = 1;
  let H = 1;
  let place = 0;
  let goal = 0;
  let asked = 0;
  let count = 0;
  let raf = 0;
  let last = 0;
  let quiet = 0;
  /** When the page was last scrolled or touched, and how lively a resting picture is. */
  let stirred = 0;
  let life = 0;
  let gone = false;
  const turn = { x: 0, y: 0 };
  const hand = { x: -9999, y: -9999, on: false, px: -9999, py: -9999, force: 0 };

  function measure() {
    const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    material.uniforms.dpr!.value = dpr;
    camera.right = W;
    camera.bottom = H;
    camera.updateProjectionMatrix();
    for (const s of stops) {
      s.el = s.box();
      if (s.shape && s.kind === "text") s.shape = fromText(s);
    }
    wake();
  }
  const wake = () => {
    quiet = 0;
    if (!raf && !gone && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  /* ------------------------------------------------------------------ frame */
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    // Half-way between two pictures is only ever passed through: when the page rests, so do the dots.
    if (now - asked > 160) goal = Math.round(goal);
    if (Math.abs(goal - place) > 1.6) place = goal - Math.sign(goal - place) * 1.6;
    place += (goal - place) * (1 - Math.exp(-dt * 7));
    if (Math.abs(goal - place) < 0.001) place = goal;
    const i0 = clamp(Math.floor(place), 0, stops.length - 1);
    const i1 = Math.min(i0 + 1, stops.length - 1);
    const A = stops[i0]!;
    const B = stops[i1]!;
    const sa = A.shape ?? B.shape;
    const sb = B.shape ?? A.shape;
    if (!sa || !sb) return;
    const m = place - i0;
    const ra = A.el.getBoundingClientRect();
    const rb = B.el.getBoundingClientRect();
    // Dots ride with their box at once; only the change of shape is sprung.
    count++;
    const rideA = A.frame === count - 1 ? ra.top - A.top : 0;
    const rideB = B.frame === count - 1 ? rb.top - B.top : 0;
    A.top = ra.top;
    B.top = rb.top;
    A.frame = B.frame = count;

    hand.force += ((hand.on ? 1 : 0) - hand.force) * (1 - Math.exp(-dt * 9));
    const kind = m < 0.5 ? A.kind : B.kind;
    const onText = kind !== "picture";
    const reach = (onText ? 0.115 : 0.085) * Math.min(1500, Math.max(W, 760)) * (small ? 0.8 : 1);
    const hx = hand.x;
    const hy = hand.y;
    // Only the first stop is a dial, so it can only be the one being left.
    const plane = A.kind === "dial" && m < 1 ? A.plane! : null;
    const turnC = plane ? Math.cos(plane.spin) : 1;
    const turnS = plane ? Math.sin(plane.spin) : 0;
    const unit = plane ? clamp(plane.rx / 560, 0.78, 1.3) : 1;
    const joined = A.frame0 === count - 1;
    if (plane) A.frame0 = count;
    const N = plane && m === 0 ? sa.used : COUNT;
    geometry.setDrawRange(0, N);
    const speed = Math.min(1, Math.hypot(hx - hand.px, hy - hand.py) / 26);
    hand.px = hx;
    hand.py = hy;
    const dayA = ra.width / sa.pitch;
    const dayB = rb.width / sb.pitch;
    // A picture has depth, so it can turn: it looks towards the pointer, and sways by itself for a few
    // seconds after the page was last scrolled or touched. Then it comes to rest and the drawing stops.
    const solidA = A.kind === "picture";
    const solidB = B.kind === "picture";
    const lively = now - stirred < 3600 && (m < 0.5 ? solidA : solidB);
    life += ((lively ? 1 : 0) - life) * (1 - Math.exp(-dt * (lively ? 1.8 : 2.6)));
    if (life < 0.004) life = 0;
    const t = now / 1000;
    turn.x += ((hand.on ? clamp((hx / W - 0.5) * 2, -1, 1) : 0) - turn.x) * (1 - Math.exp(-dt * 6));
    turn.y += ((hand.on ? clamp((hy / H - 0.5) * 2, -1, 1) : 0) - turn.y) * (1 - Math.exp(-dt * 6));
    const yaw = turn.x * 0.3 + Math.sin(t * 0.95) * 0.36 * life;
    const pitch = turn.y * 0.16 + Math.sin(t * 0.7 + 1) * 0.15 * life;
    const yc = Math.cos(yaw);
    const ys = Math.sin(yaw);
    const pc = Math.cos(pitch);
    const ps = Math.sin(pitch);
    const midAx = ra.left + (plane ? plane.cx : ra.width / 2);
    const midAy = ra.top + (plane ? plane.cy : ra.height / 2);
    const midBx = rb.left + rb.width / 2;
    const midBy = rb.top + rb.height / 2;
    // A box that the layout has just hidden has no width; dividing by it would lose the dots for good.
    const wideA = ra.width || 1;
    const wideB = rb.width || 1;
    const flying = m > 0 && m < 1;
    // The sign on the agent's ear: its bar waits as an antenna, then turns into the gap of the Q. A touch of the ear sends it round again.
    let turning = false;
    for (const [s, away, r] of [[A, m, ra], [B, 1 - m, rb]] as const) {
      if (s.shape?.rocket) {
        if (away > 0.5 && s === B) s.clock = -WAIT;
        else if (s.clock < DONE && (away < 0.06 || s.clock > 0)) {
          s.clock += dt;
          turning = true;
        }
        layLaunch(s, r, s === A ? m : 0, dt);
      }
      if (!s.shape?.bar) continue;
      if (away > 0.5) s.clock = -WAIT;
      else if (away < 0.06) {
        const near = Math.hypot(hx - r.left - s.sign!.o[0] * r.width, hy - r.top - s.sign!.o[1] * r.height) < r.width * 0.11;
        if (near && s.clock > TURN + 0.9) s.clock = -0.25;
        if (s.clock < TURN + 1) {
          s.clock += dt;
          turning = true;
        }
      }
      layBar(s);
    }
    const whirl = solidA && solidB ? 1.9 : 1.1;
    const spread = Math.min(W, H) * 0.34;
    const sparks = sa.rocket?.from ?? COUNT;
    const stiff = sa.bar && turning ? sa.bar.from : COUNT;
    const drag = Math.exp(-dt * 11);
    const cool = Math.exp(-dt * 3.4);
    let moving = 0;

    for (let i = 0; i < N; i++) {
      const i2 = i * 2;
      const i3 = i * 3;
      // The next picture opens from its heart outwards, like the flower.
      const own = flying ? ease(clamp(m * 1.55 - (lag[i]! * 0.35 + clamp(Math.hypot(sb.xy[i2]! - 0.5, sb.xy[i2 + 1]! - 0.5) * 2.1) * 0.65) * 0.55)) : m;
      let ax: number;
      let ay: number;
      let inkA = sa.size[i]!;
      let far = 0;
      let lit = 0;
      if (plane) {
        const u = sa.xy[i2]!;
        const v = sa.xy[i2 + 1]!;
        const X = u * turnC - v * turnS;
        const Y = u * turnS + v * turnC;
        const d = 1 / Math.max(0.28, 1 - plane.q * Y);
        const sx = plane.cx + X * plane.rx * d;
        const sy = plane.cy + Y * plane.ry * d;
        inkA *= d * unit * clearOf(plane, sx, sy) * clamp((ra.height - sy) / 70) * (plane.q * Y > 0.7 ? 0 : 1);
        far = clamp(-Y) * 0.45;
        // The scale lights up where it passes the front, like the heading on an instrument.
        if (Y > 0 && sa.z[i]! > 0) lit = clamp(1 - Math.abs(X) / Y / 0.3);
        ax = ra.left + sx;
        ay = ra.top + sy;
      } else {
        ax = ra.left + sa.xy[i2]! * ra.width;
        ay = ra.top + sa.xy[i2 + 1]! * ra.height;
        inkA *= dayA;
      }
      let bx = rb.left + sb.xy[i2]! * rb.width;
      let by = rb.top + sb.xy[i2 + 1]! * rb.height;
      let swell = 1;
      if (solidA && own < 1) {
        const x = ax - midAx;
        const y = ay - midAy;
        const z = sa.z[i]! * ra.width * RELIEF;
        const z1 = z * yc - x * ys;
        const near = 1 + ((z1 * pc + y * ps) / wideA) * 0.42;
        // A slow wave runs outwards through the dots while the picture is awake.
        const wave = life ? Math.sin(Math.hypot(x, y) * (26 / wideA) - t * 3.1 + sa.z[i]! * 3) * life : 0;
        ax = midAx + (x * yc + z * ys) * near * (1 + wave * 0.006);
        ay = midAy + (y * pc - z1 * ps) * near * (1 + wave * 0.006);
        swell = near * (1 + wave * 0.13);
      }
      if (solidB && own > 0) {
        const x = bx - midBx;
        const y = by - midBy;
        const z = sb.z[i]! * rb.width * RELIEF;
        const z1 = z * yc - x * ys;
        const near = 1 + ((z1 * pc + y * ps) / wideB) * 0.42;
        bx = midBx + (x * yc + z * ys) * near;
        by = midBy + (y * pc - z1 * ps) * near;
        swell += (near - swell) * own;
      }
      let tx = ax + (bx - ax) * own;
      let ty = ay + (by - ay) * own;
      if (flying && own > 0 && own < 1) {
        // On the way the dots wheel round the middle on many levels, some near the eye, some far behind.
        const up = Math.sin(own * Math.PI);
        const level = swirl[i2]!;
        const a = up * whirl * (0.55 + lag[i]! * 0.7);
        const wide = 1 + up * (0.3 + level * 0.42);
        const cx = midAx + (midBx - midAx) * own;
        const cy = midAy + (midBy - midAy) * own;
        const c = Math.cos(a) * wide;
        const s = Math.sin(a) * wide;
        const x = tx - cx;
        const y = ty - cy;
        tx = cx + x * c - y * s + level * up * spread * 0.4;
        ty = cy + x * s + y * c + swirl[i2 + 1]! * up * spread * 0.4;
        swell *= 1 + up * level * 0.75;
      }

      let x = pos[i3]!;
      let y = pos[i3 + 1]!;
      if (i >= sparks && own === 0) {
        // Fire is too quick for springs.
        pos[i3] = tx;
        pos[i3 + 1] = ty;
        vel[i2] = vel[i2 + 1] = 0;
        size[i] = inkA * swell;
        col[i3] = sa.rgb[i3]!;
        col[i3 + 1] = sa.rgb[i3 + 1]!;
        col[i3 + 2] = sa.rgb[i3 + 2]!;
        continue;
      }
      if (i >= stiff && own === 0) {
        // The bar keeps its shape while it turns.
        x += (tx - x) * 0.5;
        y += (ty - y) * 0.5;
      }
      if (plane) {
        // Turning carries the dots along; only what a hand does to them is sprung.
        if (joined) {
          x += (ax - was[i2]!) * (1 - own);
          y += (ay - was[i2 + 1]!) * (1 - own) + rideB * own;
        }
        was[i2] = ax;
        was[i2 + 1] = ay;
      } else y += rideA + (rideB - rideA) * own;
      const k = 46 + lag[i]! * 64;
      let fx = (tx - x) * k;
      let fy = (ty - y) * k;
      if (hand.force > 0.01) {
        const dx = x - hx;
        const dy = y - hy;
        const d2 = dx * dx + dy * dy;
        if (d2 < reach * reach) {
          const d = Math.sqrt(d2) || 1;
          const q = 1 - d / reach;
          const push = q * hand.force * reach * k * (onText ? 0.78 : 0.95) * (0.7 + lag[i]! * 0.6);
          fx += (dx / d) * push;
          fy += (dy / d) * push;
          const warm = q * (0.35 + speed * 0.65);
          if (warm > heat[i]!) heat[i] = warm;
        }
      }
      const vx = (vel[i2]! + fx * dt) * drag;
      const vy = (vel[i2 + 1]! + fy * dt) * drag;
      vel[i2] = vx;
      vel[i2 + 1] = vy;
      x += vx * dt;
      y += vy * dt;
      pos[i3] = x;
      pos[i3 + 1] = y;
      const v = Math.abs(vx) + Math.abs(vy);
      if (v > moving) moving = v;

      const h = (heat[i] = heat[i]! * cool);
      const glow = h * (onText ? 1 : 0.4);
      size[i] = Math.max(0, inkA * (1 + lit * 0.3) * (1 - own) + sb.size[i]! * dayB * own) * swell * (1 + glow * 0.5) + (kind === "dial" && inkA > 0.4 ? Math.min(1, glow * 2) * 3 : 0);
      let r = sa.rgb[i3]!;
      let g = sa.rgb[i3 + 1]!;
      let b = sa.rgb[i3 + 2]!;
      if (plane) {
        r += (0.04 - r) * lit + (1 - r) * far;
        g += (0.36 - g) * lit + (1 - g) * far;
        b += (1 - b) * Math.max(lit, far);
      }
      r += (sb.rgb[i3]! - r) * own;
      g += (sb.rgb[i3 + 1]! - g) * own;
      b += (sb.rgb[i3 + 2]! - b) * own;
      if (glow > 0.02) {
        // The hue turns with the place on the page, so a stroke leaves a rainbow behind it.
        const a = (x + y * 0.6) * 0.011;
        const w = Math.min(1, glow * (onText ? 3.4 : 1.7));
        r += (0.56 + 0.44 * Math.cos(a) - r) * w;
        g += (0.42 + 0.34 * Math.cos(a - 2.1) - g) * w;
        b += (0.64 + 0.36 * Math.cos(a - 4.2) - b) * w;
      }
      col[i3] = r;
      col[i3 + 1] = g;
      col[i3 + 2] = b;
    }
    aPos.needsUpdate = aCol.needsUpdate = aSize.needsUpdate = true;
    renderer.render(scene, camera);
    // Nothing left to move: stop drawing until something is touched or scrolled.
    quiet = moving < 1.2 && place === goal && Number.isInteger(goal) && !life && !lively && !turning ? quiet + 1 : 0;
    if (quiet < 14) raf = requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ start */
  await document.fonts.ready;
  const fill = async (s: Stop) => {
    s.shape = s.kind === "text" ? fromText(s) : s.kind === "dial" ? fromDial() : await fromPicture(s);
  };
  try {
    await fill(stops[0]!);
    if (stops[1]) await fill(stops[1]);
  } catch {
    renderer.dispose();
    return null;
  }
  measure();
  // Begin gathered in the middle, so arriving opens the dial out over the page.
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = W * (0.5 + swirl[i * 2]! * 0.2);
    pos[i * 3 + 1] = H * (0.5 + swirl[i * 2 + 1]! * 0.2);
  }
  void (async () => {
    for (const s of stops.slice(2)) {
      if (gone) return;
      try {
        await fill(s);
      } catch {
        s.shape = null;
      }
      wake();
    }
  })();
  const seen = () => wake();
  document.addEventListener("visibilitychange", seen);
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", measure);

  return {
    at(position) {
      goal = clamp(position, 0, stops.length - 1);
      stirred = asked = performance.now();
      wake();
    },
    point(x, y, on) {
      if (on && !hand.on) {
        hand.px = x;
        hand.py = y;
      }
      hand.x = x;
      hand.y = y;
      hand.on = on;
      stirred = performance.now();
      wake();
    },
    press(x, y) {
      const s = stops[Math.round(place)]!;
      if (!s.shape || Math.abs(place - goal) > 0.1) return;
      const r = s.el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return;
      if ((s.shape.rocket && s.clock >= DONE) || (s.shape.bar && s.clock > TURN)) s.clock = s.shape.rocket ? 0 : -0.25;
      wake();
    },
    measure,
    turn() {
      if (place < 1 || goal < 1) wake();
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", seen);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
