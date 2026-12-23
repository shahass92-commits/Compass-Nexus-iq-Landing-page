import {
  BufferAttribute, BufferGeometry, Color, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector3, Vector4,
  type WebGLRenderer,
} from "three";
import { state } from "../state";
import * as S from "./dots.glsl";

/**
 * One cloud of dots that takes four shapes as its section scrolls: an arrow on
 * a grid, a burst of light, a sphere and a beam. Every shape is worked out on
 * the graphics card from the same few numbers per dot, so scrolling back plays
 * it in reverse and nothing is stored between frames.
 *
 * World units: the view is 2 high at z = 0, with its centre at the origin.
 */
const MOST = 16000;
const FOV = 40;
const DIST = 1 / Math.tan((FOV * Math.PI) / 360);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Is this cell of the grid part of the arrow? Rows count down from its tip. */
const inArrow = (c: number, r: number) => {
  const a = Math.abs(c);
  return (a <= 2 && r >= a && r <= 30) || (a <= 13 && r >= a && r <= a + 5);
};

/** How far the cloud is towards burst, sphere and beam, and how close the sphere has come. */
const shapes = (l: number, out: Vector4) => out.set(smooth(0.13, 0.35, l), smooth(0.4, 0.56, l), smooth(0.74, 0.92, l), smooth(0.61, 0.76, l));

export function buildDots() {
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.05, 20);
  camera.position.z = DIST;

  const dir = new Float32Array(MOST * 3);
  const seed = new Float32Array(MOST * 4);
  const cell = new Float32Array(MOST * 3);
  const v = new Vector3();
  for (let i = 0; i < MOST; i++) {
    v.randomDirection();
    dir.set([v.x, v.y, v.z], i * 3);
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(dir, 3));
  geo.setAttribute("aSeed", new BufferAttribute(seed, 4));
  geo.setAttribute("aCell", new BufferAttribute(cell, 3));

  const u = {
    uTime: { value: 0 },
    /** The four shape amounts now, and a moment ago: the gap between them is the streak. */
    uNow: { value: new Vector4() },
    uWas: { value: new Vector4() },
    /** Centre and radius of the subject; w is 1 on wide screens. */
    uAt: { value: new Vector4(0, 0, 0.7, 1) },
    /** Aspect, half the view height in pixels, grid pitch, size of a small dot in pixels. */
    uView: { value: new Vector4(1, 450, 0.045, 1) },
    uShow: { value: new Vector2(0, 1) },
    uPtr: { value: new Vector3() },
    uTap: { value: new Vector3(0, 0, 9) },
  };
  const cloud = new Points(geo, new ShaderMaterial({ vertexShader: S.dotVert, fragmentShader: S.dotFrag, uniforms: u, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
  cloud.frustumCulled = false;

  const c = { uCore: { value: new Vector4() }, uRays: { value: 0 }, uTime: u.uTime, uTint: { value: new Color(0.16, 0.5, 1) } };
  const core = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: S.coreVert, fragmentShader: S.coreFrag, uniforms: c, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
  core.frustumCulled = false;
  scene.add(core, cloud);

  let l = 0;
  let trail = 0;
  let tap = 0;
  let aspect = 1;

  return {
    /** `enter` and `leave` run 0 to 1 as the section arrives and goes. */
    render(renderer: WebGLRenderer, dt: number, enter: number, leave: number) {
      const live = state.moving;
      const k = (rate: number) => (live ? 1 - Math.exp(-dt * rate) : 1);
      if (live) u.uTime.value += dt;
      l += (state.local.dots - l) * k(7);
      trail += (l - trail) * k(9);
      shapes(l, u.uNow.value);
      const n = u.uNow.value;
      // A dot in mid-burst keeps a short streak even when the scroll stops there.
      shapes(trail - 0.012 * 4 * n.x * (1 - n.x), u.uWas.value);
      u.uShow.value.set(enter, 1 - leave);

      const f = state.finger;
      const p = u.uPtr.value;
      if (p.z < 0.02) p.set(f.x, f.y, p.z);
      p.x += (f.x - p.x) * k(14);
      p.y += (f.y - p.y) * k(14);
      p.z += ((live ? f.on : 0) - p.z) * k(f.on ? 9 : 2.6);
      const t = u.uTap.value;
      if (f.taps !== tap) {
        tap = f.taps;
        if (live) t.set(f.x, f.y, 0);
      } else t.z += dt;

      const at = u.uAt.value;
      const burst = smooth(0.2, 1, n.x) * (1 - smooth(0.1, 0.75, n.y));
      const beam = smooth(0.35, 0.7, n.z);
      const heart = S.beamCore(at.w);
      c.uCore.value.set(beam > 0 ? heart[0] : at.x, beam > 0 ? heart[1] : at.y, 0, (burst * 0.9 + beam * 0.8) * enter * (1 - leave));
      c.uRays.value = burst;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },

    resize(w: number, h: number, ratio: number) {
      aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      // Text beside the dots, or below them; the same test as in global.css.
      const wide = aspect > 1.2;
      const count = w < 720 ? 9000 : MOST;
      geo.setDrawRange(0, count);

      const pitch = Math.min(wide ? 2 / 44 : 2 / 62, (2 * aspect) / 35);
      // The arrow stands on whole cells, as near to the subject's centre as the grid allows.
      const cx = wide ? Math.round((aspect * 0.34) / pitch) : 0;
      const cy = wide ? 0 : Math.round(0.3 / pitch);
      u.uAt.value.set(cx * pitch, cy * pitch, wide ? 0.72 : Math.min(0.43, aspect * 0.82), wide ? 1 : 0);
      u.uView.value.set(aspect, (h * ratio) / 2, pitch, ratio * clamp(h / 900, 0.85, 1.3));

      const cols = Math.ceil(aspect / pitch);
      const rows = Math.ceil(1 / pitch);
      const across = cols * 2 + 1;
      const cells = across * (rows * 2 + 1);
      for (let i = 0; i < MOST; i++) {
        // More dots than cells: the rest wait, unseen, inside the arrow.
        const n = i < cells ? i : Math.floor(seed[i * 4]! * cells);
        const x = (n % across) - cols;
        const y = rows - Math.floor(n / across);
        const lit = inArrow(x - cx, cy + 15 - y);
        if (i < cells) cell.set([x * pitch, y * pitch, lit ? 1 : 0], i * 3);
        else cell.set([(cx + ((n % 5) - 2)) * pitch, (cy + 13 - (n % 28)) * pitch, -1], i * 3);
      }
      geo.attributes.aCell!.needsUpdate = true;
    },
  };
}
