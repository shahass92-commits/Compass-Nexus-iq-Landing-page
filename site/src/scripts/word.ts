/**
 * The company name at the end of the page: solid letters that stand on a floor of
 * dots. The cloud (cloud.ts) gathers into their shape; then they fill from the ground
 * up, and open into dots again under a pointer or a finger.
 *
 * The letters have a canvas of their own inside the page, so they scroll with it.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, ShapeUtils, Vector2, WebGLRenderer } from "three";
import letters from "../data/letters.json";

/** All lengths here are in type sizes: 1 is the size of the font. */
const DEEP = 0.15;
const EDGE = 0.011;
const TIGHT = -0.018;
const FOV = 13;
const LIFT = (8.5 * Math.PI) / 180;
const STEP = 0.112;
/** One row on a wide screen, two on a narrow one: the style sheet decides, for the plain words too. */
const ROWS = { wide: ["Compass Nexus iQ"], narrow: ["Compass", "Nexus iQ"] };
const LEAD = 0.98;

type Letter = { w: number; loops: number[][] };
interface Placed extends Letter {
  x: number;
  y: number;
  blue: boolean;
}
export interface Touch {
  x: number;
  y: number;
  force: number;
  reach: number;
}
export interface Word {
  /** Where each dot belongs on the face of the letters, and how high that is, 0 to 1. */
  place: Float32Array;
  high: Float32Array;
  /** How many dots the letters need. */
  used: number;
  /** From a place to the canvas: the same matrix the letters are drawn with, by columns. */
  matrix: number[];
  /** Size of a cell of the grid of dots, in page pixels. */
  grain: number;
  /** Whether solid letters can be drawn. */
  solid: boolean;
  measure(): void;
  pose(yaw: number, pitch: number): void;
  draw(rise: number, touch: Touch): void;
  dispose(): void;
}

const setting = (rows: string[]) => {
  const list: Placed[] = [];
  let wide = 0;
  rows.forEach((row, r) => {
    const all = [...row].map((c) => ({ c, ...(letters as Record<string, Letter>)[c]! }));
    const span = all.reduce((s, l) => s + l.w / 1000 + TIGHT, -TIGHT);
    wide = Math.max(wide, span);
    let x = -span / 2;
    for (const { c, w, loops } of all) {
      list.push({ w, loops, x, y: (rows.length - 1 - r) * LEAD, blue: c === "Q" });
      x += w / 1000 + TIGHT;
    }
  });
  const ys = list.flatMap((l) => l.loops.flatMap((p) => p.filter((_v, i) => i % 2).map((v) => v / 1000 + l.y)));
  return { list, wide, low: Math.min(...ys), top: Math.max(...ys) };
};
const area = (p: number[]) => {
  let s = 0;
  for (let i = 0, n = p.length; i < n; i += 2) s += p[i]! * p[(i + 3) % n]! - p[(i + 2) % n]! * p[i + 1]!;
  return s / 2;
};

/** The letters as a solid: a face, a rounded edge and walls. Their backs are never seen. */
function solids(list: Placed[]) {
  const at: number[] = [];
  const out: number[] = [];
  const tint: number[] = [];
  const index: number[] = [];
  // The rounded edge: how far in, how far back, and which way it looks.
  const turn = [0, 0.5, 1].map((t) => (t * Math.PI) / 2);
  const rim = [...turn.map((a) => [EDGE * (1 - Math.sin(a)), DEEP / 2 - EDGE * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)] as const), [0, -DEEP / 2, 1, 0] as const];
  for (const { loops, x: ox, y: oy, blue } of list) {
    const faces: { p: Vector2[]; hole: boolean }[] = [];
    for (const loop of loops) {
      const n = loop.length / 2;
      const p = Array.from({ length: n }, (_v, i) => [loop[i * 2]! / 1000 + ox, loop[i * 2 + 1]! / 1000 + oy] as const);
      // Ink lies to the right of every stroke, so out is to its left.
      const side = p.map((a, i) => {
        const b = p[(i + 1) % n]!;
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d] as const;
      });
      const mitre = p.map((_a, i) => {
        const a = side[(i + n - 1) % n]!;
        const b = side[i]!;
        const k = Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
        return [(a[0] + b[0]) / k, (a[1] + b[1]) / k] as const;
      });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const first = at.length / 3;
        for (const [k, before] of [[i, side[(i + n - 1) % n]!], [j, side[j]!]] as const) {
          // Curves are smooth; corners stay sharp.
          const own = side[i]!;
          const soft = own[0] * before[0] + own[1] * before[1] > 0.86;
          const nx = soft ? own[0] + before[0] : own[0];
          const ny = soft ? own[1] + before[1] : own[1];
          const len = Math.hypot(nx, ny);
          for (const [inset, z, s, c] of rim) {
            at.push(p[k]![0] - mitre[k]![0] * inset, p[k]![1] - mitre[k]![1] * inset, z);
            out.push((nx / len) * s, (ny / len) * s, c);
            tint.push(blue ? 1 : 0);
          }
        }
        for (let r = 0; r < rim.length - 1; r++) index.push(first + r, first + r + 1, first + rim.length + r, first + rim.length + r, first + r + 1, first + rim.length + r + 1);
      }
      faces.push({ p: p.map((a, i) => new Vector2(a[0] - mitre[i]![0] * EDGE, a[1] - mitre[i]![1] * EDGE)), hole: area(loop) > 0 });
    }
    const holes = faces.filter((f) => f.hole).map((f) => f.p);
    for (const f of faces.filter((v) => !v.hole)) {
      // Only the i has two parts, and it has no hole.
      const all = [...f.p, ...holes.flat()];
      const first = at.length / 3;
      for (const v of all) {
        at.push(v.x, v.y, DEEP / 2);
        out.push(0, 0, 1);
        tint.push(blue ? 1 : 0);
      }
      for (const t of ShapeUtils.triangulateShape(f.p, holes)) index.push(...t.map((v) => v + first));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(out), 3));
  g.setAttribute("blue", new BufferAttribute(new Float32Array(tint), 1));
  g.setIndex(index);
  return g;
}

const SHADOW = `
  uniform float wide;
  float under(vec2 p, float soft) {
    vec2 q = abs(p) - vec2(wide * .5, .05);
    float e = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
    float v = 1. - smoothstep(-soft * .5, soft, e);
    return v * v;
  }`;

export function createWord(host: HTMLElement, count: number, small: boolean, noise: (i: number, k: number) => number): Word {
  const canvas = document.createElement("canvas");
  let renderer: WebGLRenderer | null = null;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    host.prepend(canvas);
  } catch {
    // The dots keep the shape of the name by themselves.
  }
  const place = new Float32Array(count * 3);
  const high = new Float32Array(count);
  const scene = new Scene();
  const group = new Group();
  scene.add(group);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const shared = {
    rise: { value: 0 },
    low: { value: 0 },
    tall: { value: 1 },
    wide: { value: 1 },
    view: { value: 1 },
    px: { value: 1 },
    dpr: { value: 1 },
    base: { value: 1 },
    touch: { value: [0, 0, 0, 1] },
  };
  const ink = new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    uniforms: shared,
    vertexShader: `
      attribute float blue; uniform float low, tall;
      varying vec3 n, eye; varying float q, h, x;
      void main() {
        q = blue; h = (position.y - low) / tall; x = position.x;
        n = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.);
        eye = cameraPosition - w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float rise, dpr, base; uniform vec4 touch;
      varying vec3 n, eye; varying float q, h, x;
      void main() {
        // They fill from the ground up, along a line that is not quite level.
        float line = rise * 1.3 - .12 - h + .035 * sin(x * 5.) + .02 * sin(x * 13. + 2.);
        if (line < 0.) discard;
        // Under a finger the letter breaks into round grains that shrink away.
        vec2 at = vec2(gl_FragCoord.x, base - gl_FragCoord.y) / dpr;
        float open = touch.z * (1. - smoothstep(touch.w * .12, touch.w * .8, distance(at, touch.xy)));
        float whole = 1.;
        if (open > .01) {
          vec2 cell = mod(at, 5.) - 2.5;
          float r = 4.2 * (1. - open) - .2;
          whole = 1. - smoothstep(r - .6, r + .6, length(cell));
          if (whole < .02) discard;
        }
        vec3 N = normalize(n), V = normalize(eye), R = reflect(-V, N);
        vec3 ink = mix(vec3(.082, .165, .345), vec3(.09, .33, .97), q);
        float sun = max(dot(N, normalize(vec3(-.45, .8, .6))), 0.);
        vec3 c = ink * (.72 + .42 * sun + .1 * h);
        // A tall soft window and the bright sky, mirrored in the polish.
        float pane = smoothstep(.16, .02, abs(R.x + R.y * .35 + .22)) * smoothstep(-.35, .3, R.y + .3);
        c += vec3(.42, .56, .95) * pane * mix(.2, .28, q);
        c += vec3(.62, .76, 1.) * pow(max(dot(R, normalize(vec3(-.5, .85, .35))), 0.), 18.) * .55;
        c += vec3(.35, .52, 1.) * pow(1. - max(dot(N, V), 0.), 3.) * .3;
        c = mix(c, vec3(.16, .5, 1.), .85 * (1. - smoothstep(0., .13, line)) * step(rise, .999));
        gl_FragColor = vec4(c, whole);
      }`,
  });
  const floor = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: shared,
    vertexShader: `
      uniform float px, dpr, view, rise; varying float a, r, s; ${SHADOW}
      void main() {
        vec4 v = viewMatrix * vec4(position, 1.);
        s = under(position.xz, .3) * rise;
        float far = length(position.xz * vec2(1., 1.45)) / view;
        r = ${STEP.toFixed(3)} * (.13 + .2 * s) * px / -v.z;
        a = (1. - smoothstep(.1, .52, far)) * (.42 + .5 * s) * smoothstep(0., .5, rise + .25);
        gl_Position = a < .008 ? vec4(2., 2., 2., 1.) : projectionMatrix * v;
        r = max(r, .55 * dpr);
        gl_PointSize = 2. * r + 2.;
      }`,
    fragmentShader: `
      varying float a, r, s;
      void main() {
        float d = length(gl_PointCoord - .5) * (2. * r + 2.);
        gl_FragColor = vec4(mix(vec3(.58, .67, .84), vec3(.13, .22, .46), s), a * smoothstep(r + .7, r - .7, d));
      }`,
  });
  const shade = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: DoubleSide,
    uniforms: shared,
    vertexShader: `varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform float rise; varying vec2 p; ${SHADOW}
      void main() { gl_FragColor = vec4(.1, .17, .38, (under(p, .16) * .3 + under(p, .55) * .13) * rise); }`,
  });
  const mesh = new Mesh(new BufferGeometry(), ink);
  const ground = new Points(new BufferGeometry(), floor);
  const below = new Mesh(new BufferGeometry(), shade);
  [below, ground, mesh].forEach((o, i) => {
    o.frustumCulled = false;
    o.renderOrder = i;
  });
  group.add(mesh);
  scene.add(below, ground);
  const view = new Matrix4();
  const all = new Matrix4();
  let rows: string[] = [];
  let laid = "";

  /** Spread the dots over an upright grid laid on the face of the letters. */
  function sow(list: Placed[], wide: number, low: number, tall: number, em: number) {
    const K = Math.min(220, Math.round(em * 2));
    const c = document.createElement("canvas");
    c.width = Math.ceil(wide * K) + 2;
    c.height = Math.ceil(tall * K) + 2;
    const g = c.getContext("2d", { willReadFrequently: true })!;
    for (const l of list) {
      g.beginPath();
      for (const p of l.loops) {
        for (let i = 0; i < p.length; i += 2) g.lineTo(1 + (p[i]! / 1000 + l.x + wide / 2) * K, 1 + (low + tall - p[i + 1]! / 1000 - l.y) * K);
        g.closePath();
      }
      g.fill();
    }
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const walk = (cell: number, visit?: (x: number, y: number) => void) => {
      let n = 0;
      const step = cell * K;
      for (let y = step / 2; y < c.height; y += step)
        for (let x = step / 2; x < c.width; x += step) {
          if (data[((y | 0) * c.width + (x | 0)) * 4 + 3]! < 110) continue;
          visit?.((x - 1) / K - wide / 2, low + tall - (y - 1) / K);
          n++;
        }
      return n;
    };
    // As fine as the number of dots allows, but the grid itself stays readable.
    let cell = (small ? 2.6 : 3.4) / em;
    while (walk(cell) > count) cell *= 1.04;
    const found: number[] = [];
    walk(cell, (x, y) => found.push(x, y));
    const n = found.length / 2;
    const order = Array.from({ length: n }, (_v, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = (noise(i, 7) * (i + 1)) | 0;
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    for (let k = 0; k < count; k++) {
      const j = order[k % n]! * 2;
      place[k * 3] = found[j]!;
      place[k * 3 + 1] = found[j + 1]!;
      place[k * 3 + 2] = DEEP / 2;
      high[k] = (found[j + 1]! - low) / tall;
    }
    word.used = n;
    word.grain = cell * em;
  }

  const word: Word = {
    place,
    high,
    used: 0,
    matrix: all.elements,
    grain: 1,
    solid: !!renderer,
    measure() {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      const two = getComputedStyle(host.querySelector("span")!).display === "block";
      const next = two ? ROWS.narrow : ROWS.wide;
      const { list, wide, low, top } = setting(next);
      const tall = top - low;
      const seen = wide / (two ? 0.86 : 0.9);
      const em = w / seen;
      if (next !== rows) {
        rows = next;
        mesh.geometry.dispose();
        if (renderer) mesh.geometry = solids(list);
      }
      const now = `${w} ${h}`;
      if (now === laid) return;
      laid = now;
      sow(list, wide, low, tall, em);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const far = seen / (2 * Math.tan((FOV * Math.PI) / 360) * camera.aspect);
      // The name stands a little above the middle: the floor needs room in front of it.
      const mid = low + tall / 2 - (h / em - tall) * 0.12;
      camera.position.set(0, mid + Math.sin(LIFT) * far, Math.cos(LIFT) * far);
      camera.lookAt(0, mid, 0);
      camera.updateMatrixWorld();
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      renderer?.setPixelRatio(dpr);
      renderer?.setSize(w, h, false);
      shared.low.value = low;
      shared.tall.value = tall;
      shared.wide.value = wide - 0.1;
      shared.view.value = seen;
      shared.dpr.value = dpr;
      shared.base.value = h * dpr;
      shared.px.value = (h * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
      const nx = Math.ceil((seen * 0.62) / STEP);
      const nz = Math.ceil((seen * 0.42) / STEP);
      const grid = new Float32Array((nx * 2 + 1) * (nz * 2 + 1) * 3);
      let k = 0;
      for (let z = -nz; z <= nz; z++)
        for (let x = -nx; x <= nx; x++) {
          grid[k++] = (x + (z & 1) / 2) * STEP;
          grid[k++] = low;
          grid[k++] = z * STEP;
        }
      ground.geometry.dispose();
      ground.geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(grid, 3));
      below.geometry.dispose();
      below.geometry = new PlaneGeometry(wide + 2.4, 2.4).rotateX(Math.PI / 2).translate(0, low, 0);
    },
    pose(yaw, pitch) {
      group.rotation.set(pitch, yaw, 0);
      group.updateMatrixWorld();
      all.multiplyMatrices(view, group.matrixWorld);
    },
    draw(rise, touch) {
      shared.rise.value = rise;
      shared.touch.value = [touch.x, touch.y, touch.force, touch.reach];
      renderer?.render(scene, camera);
    },
    dispose() {
      for (const o of [mesh, ground, below]) {
        o.geometry.dispose();
        o.material.dispose();
      }
      renderer?.dispose();
      canvas.remove();
    },
  };
  return word;
}
