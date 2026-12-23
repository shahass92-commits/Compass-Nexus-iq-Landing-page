/**
 * The objects the dots draw. Each is modelled here, lit in a white studio and
 * photographed once (see bake.mjs); the page only loads the small pictures.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const { Group, Mesh, Vector3 } = THREE;
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
const metal = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, metalness: 1, ...o });
const flat = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
const box = (w, h, d, r, m, s = 8) => new Mesh(new RoundedBoxGeometry(w, h, d, s, r), m);
const ball = (r, m) => new Mesh(new THREE.SphereGeometry(r, 64, 48), m);
const at = (o, x, y, z) => (o.position.set(x, y, z), o);
const turn = (o, x, y, z) => (o.rotation.set(x, y, z), o);
const group = (...a) => new Group().add(...a);
function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
const rod = (a, b, r, m) => {
  const A = new Vector3(...a);
  const B = new Vector3(...b);
  const o = new Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 24), m);
  o.position.copy(A).lerp(B, 0.5);
  o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
};

function compass() {
  const dial = paint(1024, 1024, (g, w) => {
    g.fillStyle = "#eef3fb";
    g.fillRect(0, 0, w, w);
    g.translate(w / 2, w / 2);
    for (let i = 0; i < 72; i++) {
      g.save();
      g.rotate((i / 72) * Math.PI * 2);
      const big = i % 18 === 0;
      const mid = i % 6 === 0;
      g.fillStyle = big ? "#0a5cff" : "#20304f";
      g.fillRect(big ? -9 : mid ? -6 : -3, -488, big ? 18 : mid ? 12 : 6, big ? 84 : mid ? 60 : 34);
      g.restore();
    }
    g.fillStyle = "#13213d";
    g.font = "700 118px Inter, Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    [["N", 0, -330], ["E", 330, 0], ["S", 0, 330], ["W", -330, 0]].forEach(([t, x, y]) => g.fillText(t, x, y));
  });
  const o = new Group();
  const edge = [[0, -0.2], [0.9, -0.2], [1.02, -0.14], [1.08, 0], [1.05, 0.12], [0.97, 0.18], [0.9, 0.16], [0.87, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
  o.add(new Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(edge).getPoints(60), 160), metal(0x2f62d8, { roughness: 0.2, clearcoat: 1 })));
  o.add(at(turn(new Mesh(new THREE.TorusGeometry(0.955, 0.045, 24, 160), metal(0xdfe6f2, { roughness: 0.12 })), Math.PI / 2, 0, 0), 0, 0.16, 0));
  const face = new Mesh(new THREE.CircleGeometry(0.9, 128), new THREE.MeshPhysicalMaterial({ map: dial, roughness: 0.5 }));
  o.add(at(turn(face, -Math.PI / 2, 0, 0), 0, 0.07, 0));
  const half = (color, dir) => {
    const s = new THREE.Shape([new THREE.Vector2(-0.13, 0), new THREE.Vector2(0, 0.76), new THREE.Vector2(0.13, 0)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.022, bevelSegments: 3 });
    const m = new Mesh(g, gloss(color));
    m.rotation.x = -Math.PI / 2;
    if (dir < 0) m.rotation.z = Math.PI;
    return m;
  };
  const needle = group(half(0xff4a1c, 1), half(0x24375f, -1), at(ball(0.085, metal(0xf0f3fa, { roughness: 0.1 })), 0, 0.04, 0));
  o.add(at(turn(needle, 0, -0.62, 0), 0, 0.13, 0));
  o.add(at(turn(new Mesh(new THREE.TorusGeometry(0.2, 0.05, 24, 80), metal(0xcfd8e8, { roughness: 0.14 })), Math.PI / 2, 0, 0), 0, 0, -1.26));
  o.add(at(box(0.2, 0.16, 0.18, 0.05, metal(0x2f62d8)), 0, 0, -1.08));
  return turn(o, 0.98, 0.1, -0.16);
}

function robot() {
  const shell = gloss(0xb9cbef, { roughness: 0.22 });
  const dark = gloss(0x070b16, { roughness: 0.06 });
  const blue = gloss(0x1259ff);
  const lamp = new THREE.MeshBasicMaterial({ color: 0x3fd8ff, toneMapped: false });
  const o = new Group();
  o.add(at(box(1.62, 1.22, 1.16, 0.46, shell, 16), 0, 0.3, 0));
  o.add(at(box(1.26, 0.76, 0.5, 0.24, dark, 12), 0, 0.29, 0.39));
  for (const s of [-1, 1]) {
    const eye = new Mesh(new THREE.CapsuleGeometry(0.085, 0.13, 12, 32), lamp);
    o.add(at(eye, s * 0.27, 0.32, 0.6));
    o.add(at(turn(new Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 64), blue), 0, 0, Math.PI / 2), s * 0.86, 0.3, 0));
    o.add(at(turn(new Mesh(new THREE.TorusGeometry(0.17, 0.03, 16, 64), metal(0xe8eefb)), 0, Math.PI / 2, 0), s * 0.965, 0.3, 0));
  }
  const smile = new Mesh(new THREE.TorusGeometry(0.13, 0.02, 12, 40, Math.PI), lamp);
  o.add(at(turn(smile, 0, 0, Math.PI), 0, 0.14, 0.645));
  o.add(rod([0, 0.88, 0], [0, 1.16, 0], 0.03, metal(0xaebcd8)), at(ball(0.1, gloss(0xff6a2c)), 0, 1.22, 0));
  o.add(at(new Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.26, 64), metal(0x7f93bd)), 0, -0.4, 0));
  const body = new Mesh(new THREE.SphereGeometry(0.96, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2), shell);
  body.scale.set(1, 0.72, 0.74);
  o.add(at(body, 0, -1.16, 0));
  o.add(at(new Mesh(new THREE.TorusGeometry(0.13, 0.035, 16, 64), blue), 0, -0.72, 0.62), at(ball(0.07, lamp), 0, -0.72, 0.62));
  return turn(at(o, 0, 0.02, 0), 0.08, -0.42, 0.03);
}

function laptop() {
  const screen = paint(1280, 800, (g, w, h) => {
    g.fillStyle = "#f4f7ff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#10276b";
    g.fillRect(0, 0, 210, h);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i === 1 ? "#4f8bff" : "#45598f";
      g.beginPath();
      g.roundRect(34, 90 + i * 92, 142, 40, 14);
      g.fill();
    }
    const card = (x, y, cw, ch, c) => ((g.fillStyle = c), g.beginPath(), g.roundRect(x, y, cw, ch, 26), g.fill());
    card(250, 40, 300, 170, "#0a5cff");
    card(590, 40, 300, 170, "#ff7a2f");
    card(930, 40, 300, 170, "#14a38f");
    g.fillStyle = "#ffffff";
    g.font = "700 78px Inter, Arial";
    g.fillText("128", 286, 156);
    g.fillText("94%", 626, 156);
    g.fillText("3.2k", 966, 156);
    card(250, 250, 640, 500, "#dfe8fb");
    [0.36, 0.5, 0.42, 0.66, 0.58, 0.82, 0.95].forEach((v, i) => card(290 + i * 84, 710 - v * 410, 52, v * 410, i > 4 ? "#0a5cff" : "#5f8dee"));
    card(930, 250, 300, 500, "#dfe8fb");
    g.lineWidth = 46;
    [["#0a5cff", 0, 3.7], ["#ff7a2f", 3.85, 5.1], ["#14a38f", 5.25, 6.13]].forEach(([c, a, b]) => ((g.strokeStyle = c), g.beginPath(), g.arc(1080, 440, 96, a - 1.57, b - 1.57), g.stroke()));
    for (let i = 0; i < 3; i++) card(970, 610 + i * 42, 220 - i * 46, 20, "#8fa6d8");
  });
  const keys = paint(1280, 860, (g, w, h) => {
    g.fillStyle = "#b9c3d6";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#1c2436";
    for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) (g.beginPath(), g.roundRect(74 + c * 82, 50 + r * 82, 70, 70, 12), g.fill());
    g.fillStyle = "#a3aec4";
    g.beginPath();
    g.roundRect(420, 510, 440, 290, 26);
    g.fill();
  });
  const alu = metal(0xaebbd2, { roughness: 0.3 });
  const o = new Group();
  o.add(box(2.3, 0.1, 1.56, 0.05, alu));
  o.add(at(turn(new Mesh(new THREE.PlaneGeometry(2.16, 1.44), new THREE.MeshPhysicalMaterial({ map: keys, roughness: 0.5, metalness: 0.2 })), -Math.PI / 2, 0, 0), 0, 0.052, 0));
  const lid = group(at(box(2.3, 1.5, 0.07, 0.034, gloss(0x141b2c)), 0, 0.75, 0), at(new Mesh(new THREE.PlaneGeometry(2.16, 1.35), flat(screen)), 0, 0.76, 0.037));
  o.add(at(turn(lid, -0.3, 0, 0), 0, 0.04, -0.76));
  return turn(at(o, 0, -0.56, 0.1), 0.3, -0.5, 0.02);
}

function phone() {
  const ui = paint(720, 1520, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, h);
    s.addColorStop(0, "#0a5cff");
    s.addColorStop(0.5, "#6d4bff");
    s.addColorStop(1, "#ff5f7e");
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff";
    g.font = "600 170px Inter, Arial";
    g.textAlign = "center";
    g.fillText("9:41", w / 2, 330);
    const c = ["#ffffff", "#0fd3a4", "#ffd23f", "#ff7a2f", "#10276b", "#ffffff", "#ff3d6e", "#35c4ff", "#0fd3a4", "#ffd23f", "#ffffff", "#10276b"];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) ((g.fillStyle = c[r * 3 + k]), g.beginPath(), g.roundRect(76 + k * 206, 470 + r * 206, 156, 156, 42), g.fill());
    g.fillStyle = "rgba(255,255,255,.4)";
    g.beginPath();
    g.roundRect(46, 1310, w - 92, 170, 60);
    g.fill();
    g.fillStyle = "#05070d";
    g.beginPath();
    g.roundRect(w / 2 - 112, 40, 224, 62, 31);
    g.fill();
  });
  const slab = (w, h, r, d, m) => {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r).lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
    const g = d ? new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 6, curveSegments: 24 }) : new THREE.ShapeGeometry(s, 24);
    if (!d) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    }
    return new Mesh(g, m);
  };
  const o = group(at(slab(1.1, 2.28, 0.2, 0.12, metal(0x4a5c86, { roughness: 0.22 })), 0, 0, -0.1), at(slab(1.08, 2.26, 0.19, 0, gloss(0x05070d)), 0, 0, 0.047), at(slab(1.02, 2.2, 0.16, 0, flat(ui)), 0, 0, 0.05));
  o.add(at(box(0.03, 0.3, 0.07, 0.014, metal(0x4a5c86)), 0.585, 0.35, -0.04));
  return turn(o, -0.16, -0.5, 0.13);
}

function headset() {
  /** A soft-cornered block with a notch for the nose, wrapped round the face. */
  const visor = (w, h, d, material, n = 4.4) => {
    const g = new THREE.SphereGeometry(1, 160, 96);
    const p = g.attributes.position;
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      v.multiplyScalar((Math.abs(v.x) ** n + Math.abs(v.y) ** n + Math.abs(v.z) ** n) ** (-1 / n));
      const notch = v.y < 0 ? 0.36 * Math.exp(-((v.x / 0.2) ** 2)) : 0;
      const a = v.x * w * 0.7;
      const r = 1.43 + v.z * d;
      p.setXYZ(i, Math.sin(a) * r, v.y * h * (1 - notch), Math.cos(a) * r - 1.43);
    }
    g.computeVertexNormals();
    return new Mesh(g, material);
  };
  const o = new Group();
  const glass = visor(1.2, 0.62, 0.22, gloss(0xffffff, { roughness: 0.05, vertexColors: true }));
  const spot = glass.geometry.attributes.position;
  const tint = new Float32Array(spot.count * 3);
  for (let i = 0; i < spot.count; i++) {
    const t = Math.min(1, Math.max(0, spot.getX(i) * 0.42 + spot.getY(i) * 0.25 + 0.5));
    new THREE.Color(0x0a5cff).lerp(new THREE.Color(0x7a1fff), t).multiplyScalar(0.34 + 0.4 * Math.max(0, spot.getY(i) + 0.3)).toArray(tint, i * 3);
  }
  glass.geometry.setAttribute("color", new THREE.BufferAttribute(tint, 3));
  o.add(glass);
  o.add(at(visor(1.23, 0.65, 0.16, metal(0xb9c6df, { roughness: 0.16 })), 0, 0, -0.14));
  o.add(at(visor(1.16, 0.6, 0.2, gloss(0x55658c, { roughness: 0.85, clearcoat: 0 })), 0, 0, -0.34));
  const loop = new THREE.CatmullRomCurve3([[-1.05, 0, -0.62], [-1.16, 0.04, -1.15], [-0.86, 0.12, -1.85], [0, 0.16, -2.2], [0.86, 0.12, -1.85], [1.16, 0.04, -1.15], [1.05, 0, -0.62]].map((p) => new Vector3(...p)));
  const strap = new THREE.Shape();
  strap.absellipse(0, 0, 0.27, 0.05, 0, Math.PI * 2);
  const band = new THREE.ExtrudeGeometry(strap, { steps: 160, extrudePath: loop, curveSegments: 24 });
  o.add(new Mesh(band, gloss(0xff6a2c, { roughness: 0.7, clearcoat: 0, side: THREE.DoubleSide })));
  o.add(at(new Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 48), metal(0xe3e9f4)), 0.66, 0.64, -0.24), at(box(0.34, 0.08, 0.12, 0.035, metal(0xe3e9f4)), -0.6, 0.64, -0.24));
  return turn(at(o, -0.16, 0, 0.5), 0.34, -0.42, 0.02);
}

function globe() {
  const map = paint(2048, 1024, (g, w, h) => {
    g.fillStyle = "#1466f0";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e9f2ff";
    g.lineWidth = 13;
    for (let i = 0; i < 16; i++) (g.beginPath(), g.moveTo((i / 16) * w, 0), g.lineTo((i / 16) * w, h), g.stroke());
    g.lineWidth = 11;
    for (let i = 1; i < 8; i++) (g.beginPath(), g.moveTo(0, (i / 8) * h), g.lineTo(w, (i / 8) * h), g.stroke());
  });
  const o = turn(new Mesh(new THREE.SphereGeometry(1.06, 96, 64), new THREE.MeshPhysicalMaterial({ map, roughness: 0.25, clearcoat: 1 })), 0.32, 0.2, -0.3);
  const s = new THREE.Shape([[0, 0], [0, -1.16], [0.27, -0.9], [0.45, -1.3], [0.64, -1.21], [0.47, -0.82], [0.84, -0.8]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrow = (grow, d, m) => new Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: grow, bevelThickness: 0.03, bevelSegments: 6 }), m);
  const cursor = group(arrow(0.075, 0.1, gloss(0xffffff)), at(arrow(0.012, 0.1, gloss(0x111a30)), 0, 0, 0.06));
  cursor.scale.setScalar(0.94);
  const ring = turn(new Mesh(new THREE.TorusGeometry(1.36, 0.022, 16, 200), metal(0x8fa7d6)), 1.22, 0.3, 0);
  return at(group(o, ring, at(turn(cursor, 0, -0.28, 0.06), 0.16, 0.08, 1.12)), -0.08, 0.05, -0.2);
}

function flower() {
  const petal = new THREE.SphereGeometry(1, 28, 20);
  const p = petal.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // Pointed at the tip, cupped along the middle.
    const t = p.getX(i) * 0.5 + 0.5;
    const w = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.8;
    p.setXYZ(i, t, p.getY(i) * 0.24 * w, p.getZ(i) * 0.035 + t * t * 0.24 + p.getY(i) ** 2 * 0.09);
  }
  petal.computeVertexNormals();
  const o = new Group();
  const inner = new THREE.Color(0xffa51f);
  const mid = new THREE.Color(0xff3f6e);
  const outer = new THREE.Color(0x7c2bf0);
  const N = 118;
  for (let i = 0; i < N; i++) {
    const k = i / N;
    const c = k < 0.5 ? inner.clone().lerp(mid, k * 2) : mid.clone().lerp(outer, k * 2 - 1);
    const m = new Mesh(petal, gloss(c, { roughness: 0.42, side: THREE.DoubleSide }));
    m.scale.setScalar(0.3 + 0.86 * Math.sqrt(k));
    const spin = group(turn(m, 0, -1.28 * (1 - k) ** 1.15 + 0.1, 0));
    spin.rotation.z = i * 2.39996;
    spin.position.z = (1 - k) * 0.34;
    o.add(spin);
  }
  const leaf = gloss(0x159a62, { roughness: 0.4, side: THREE.DoubleSide });
  for (const [a, s] of [[-0.7, 1.4], [-2.35, 1.3], [2.5, 1.1]]) {
    const m = new Mesh(petal, leaf);
    m.scale.set(s, s * 1.35, s);
    m.rotation.z = a;
    o.add(at(m, 0, 0, -0.32));
  }
  return turn(o, -0.38, 0.3, 0);
}

function chart() {
  const o = new Group();
  o.add(at(box(2.5, 0.12, 1.1, 0.06, gloss(0x1b2b52)), 0, -0.98, 0));
  const c = [0x9cc0ff, 0x5f9bff, 0x0a5cff, 0x6a3dff, 0xff4f7a];
  const hts = [0.5, 0.86, 0.7, 1.24, 1.66];
  const tops = hts.map((h, i) => {
    const x = -0.94 + i * 0.47;
    o.add(at(box(0.34, h, 0.42, 0.07, gloss(c[i], { roughness: 0.18 })), x, -0.92 + h / 2, -0.12));
    return [x, -0.92 + h + 0.2, 0.18];
  });
  const line = gloss(0xff8a24);
  tops.forEach((t, i) => (o.add(at(ball(0.09, line), ...t)), i && o.add(rod(tops[i - 1], t, 0.03, line))));
  return turn(at(o, 0, 0.02, 0), 0.24, -0.46, 0);
}

function cloud() {
  const white = gloss(0x9cc3ff, { roughness: 0.38 });
  const o = new Group();
  for (const [x, y, z, r] of [[-0.74, 0.18, 0, 0.42], [-0.3, 0.5, -0.05, 0.56], [0.32, 0.4, 0, 0.62], [0.84, 0.12, 0, 0.4], [0.02, 0.08, 0.18, 0.5], [-0.42, 0.02, 0.12, 0.38], [0.5, 0, 0.14, 0.38]]) o.add(at(ball(r, white), x, y, z));
  o.add(at(turn(new Mesh(new THREE.CapsuleGeometry(0.32, 1.46, 16, 48), white), 0, 0, Math.PI / 2), 0.04, -0.06, 0));
  const wire = metal(0x5570a8);
  const spots = [[-0.86, -0.98, 0.1, 0x0a5cff], [0, -1.16, 0.3, 0xff6a2c], [0.88, -0.98, 0.1, 0x12a594]];
  for (const [x, y, z, c] of spots) {
    o.add(at(box(0.46, 0.46, 0.46, 0.13, gloss(c)), x, y, z));
    o.add(rod([x * 0.62, -0.3, 0.05], [x, y + 0.2, z], 0.032, wire));
  }
  o.add(rod([-0.7, -1, 0.14], [-0.1, -1.14, 0.28], 0.032, wire), rod([0.7, -1, 0.14], [0.1, -1.14, 0.28], 0.032, wire));
  return turn(at(o, 0, 0.26, 0), 0.12, -0.34, 0);
}

function plane() {
  const V = { nose: [1.5, 0.62, 0], left: [-1.16, 0.5, 0.98], right: [-1.0, 0.72, -1.0], foldL: [-0.92, 0.1, 0.15], foldR: [-0.92, 0.14, -0.13], keel: [-0.78, -0.62, 0.02] };
  const face = (a, b, c, color) => {
    const g = new THREE.BufferGeometry().setFromPoints([V[a], V[b], V[c]].map((p) => new Vector3(...p)));
    g.computeVertexNormals();
    return new Mesh(g, new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }));
  };
  const o = group(face("nose", "left", "foldL", 0x4d8dff), face("nose", "foldL", "keel", 0x0b3fc4), face("nose", "keel", "foldR", 0x0a37ad), face("nose", "foldR", "right", 0x7fb0ff));
  const path = new THREE.CatmullRomCurve3([[-1.0, -0.4, 0], [-1.25, -0.86, 0.1], [-0.85, -1.2, 0.1], [-0.35, -1.02, 0.1], [-0.55, -0.7, 0.1], [-1.1, -0.95, 0.1], [-1.7, -1.32, 0.1]].map((p) => new Vector3(...p)));
  for (let i = 0; i < 26; i++) o.add(at(ball(0.036, gloss(0xff6a2c)), ...path.getPoint(i / 25).toArray()));
  return turn(at(o, 0.05, 0.2, 0), 0.5, -0.32, 0.22);
}

/** An agent pulled apart: the core, and the parts that plug into it. */
function kit() {
  const o = new Group();
  const steel = metal(0x5d74a6, { roughness: 0.2 });
  o.add(box(1.02, 1.02, 1.02, 0.26, gloss(0x1257ff), 16));
  o.add(at(box(0.7, 0.44, 0.1, 0.05, gloss(0x070b16, { roughness: 0.06 }), 12), 0, 0.04, 0.49));
  const lamp = new THREE.MeshBasicMaterial({ color: 0x3fd8ff, toneMapped: false });
  for (const s of [-1, 1]) o.add(at(new Mesh(new THREE.CapsuleGeometry(0.055, 0.08, 12, 32), lamp), s * 0.15, 0.05, 0.545));
  const parts = [[1.24, 0.1, 0, 0xff6a2c], [-1.24, -0.04, 0, 0x12a594], [0.06, 1.18, 0, 0x7a3dff], [-0.04, -1.16, 0, 0xffb020], [0.72, 0.72, -1.0, 0xff4f7a], [-0.8, 0.78, 0.55, 0x35b4ff]];
  parts.forEach(([x, y, z, c], i) => {
    const v = new Vector3(x, y, z).normalize();
    const m = i % 2 ? new Mesh(new THREE.SphereGeometry(0.27, 64, 48), gloss(c)) : box(0.48, 0.48, 0.48, 0.13, gloss(c), 10);
    o.add(at(m, x, y, z));
    o.add(rod(v.clone().multiplyScalar(0.5).toArray(), [x, y, z], 0.05, steel));
    const ring = new Mesh(new THREE.TorusGeometry(0.1, 0.034, 16, 48), metal(0xe8eefb));
    ring.position.copy(v).multiplyScalar(0.72);
    ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), v);
    o.add(ring);
  });
  return turn(at(o, 0, 0.06, 0), 0.26, -0.5, 0.04);
}

/** [model, distance of the camera, ground shadow: y, width] */
export const MODELS = {
  compass: [compass, 5.5, -1.24, 1.0],
  robot: [robot, 6.3, -1.22, 1.1],
  kit: [kit, 6.7, -1.62, 1.0],
  laptop: [laptop, 6.5, -0.86, 1.5],
  phone: [phone, 5.5, -1.3, 0.72],
  headset: [headset, 6.7, -1.0, 1.3],
  globe: [globe, 5.9, -1.3, 0.9],
  flower: [flower, 5.6, -1.34, 0.8],
  chart: [chart, 6, -1.16, 1.4],
  cloud: [cloud, 6.5, -1.3, 1.2],
  plane: [plane, 6.9, -1.5, 0.9],
};
