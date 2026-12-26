// The live 3D: the agent, its parts, the dots they are drawn with, and the camera.
// It knows nothing of the page. The page changes `state` and calls draw().
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const FLOOR = -1.6;

// Where each part turns: the neck, the shoulders, the elbows (the same numbers as in parts.py).
const PIVOT = { Head: [0, 0.33, 0], Jacket: [0, 0, 0], ArmUp_R: [-0.33, 0.06, -0.015], ArmUp_L: [0.33, 0.06, -0.015], ArmLow_R: [-0.56, -0.2, 0.02], ArmLow_L: [0.56, -0.2, 0.02], Legs: [0, -0.6, 0], Pack: [0, -0.44, -0.515] };
const BODY = Object.keys(PIVOT);
export const MODULES = ['Skills', 'MCP', 'Memory', 'Fields', 'Approve', 'PDF', 'Tool', 'Code', 'Clock', 'Team', 'Search', 'Check'];

/*
 * The pieces, as they leave Blender (parts.py). home: where a piece turns, in the whole agent. out: how far it goes, on top of
 * what its part does. plug: what it fits on to; the dotted line runs there. order: its turn in the build, 0 to 0.93.
 */
export const PIECES = {
  "Hips": {"part": "Legs", "home": [0, -0.7, 0], "out": [0, 0.5, 0], "tilt": [0, 0, 0], "plug": "Core", "order": 0.16},
  "Shoe_R": {"part": "Legs", "home": [-0.255, -1.45, 0.06], "out": [-0.2, 0, 0.06], "tilt": [0, 0, 0], "plug": "Cuff_R", "order": 0.0},
  "Cuff_R": {"part": "Legs", "home": [-0.24, -1.26, 0], "out": [-0.17, 0.12, 0], "tilt": [0, 0, 0], "plug": "Leg_R", "order": 0.05},
  "Leg_R": {"part": "Legs", "home": [-0.2, -0.9, 0], "out": [-0.13, 0.28, 0], "tilt": [0, 0, 0], "plug": "Hips", "order": 0.1},
  "ArmUp_R": {"part": "ArmUp_R", "home": [-0.33, 0.06, -0.015], "out": [0, 0, 0], "tilt": [0, 0, 0], "plug": "Core", "order": 0.28},
  "Joint_R": {"part": "ArmLow_R", "home": [-0.56, -0.2, 0.02], "out": [-0.4, -0.2, 0.02], "tilt": [0, 0, 0], "plug": "ArmUp_R", "order": 0.33},
  "ArmLow_R": {"part": "ArmLow_R", "home": [-0.56, -0.2, 0.02], "out": [-0.74, -0.28, 0.04], "tilt": [0, 0, 0], "plug": "Joint_R", "order": 0.38},
  "Hand_R": {"part": "ArmLow_R", "home": [-0.612, -0.56, 0.11], "out": [-0.92, -0.52, 0.08], "tilt": [0, 0, 0], "plug": "ArmLow_R", "order": 0.43},
  "Ear_R": {"part": "Head", "home": [-0.62, 0.885, -0.05], "out": [-0.62, 0, -0.05], "tilt": [0, 0, 0], "plug": "Base", "order": 0.86},
  "Shoe_L": {"part": "Legs", "home": [0.255, -1.45, 0.06], "out": [0.2, 0, 0.06], "tilt": [0, 0, 0], "plug": "Cuff_L", "order": 0.025},
  "Cuff_L": {"part": "Legs", "home": [0.24, -1.26, 0], "out": [0.17, 0.12, 0], "tilt": [0, 0, 0], "plug": "Leg_L", "order": 0.07500000000000001},
  "Leg_L": {"part": "Legs", "home": [0.2, -0.9, 0], "out": [0.13, 0.28, 0], "tilt": [0, 0, 0], "plug": "Hips", "order": 0.125},
  "ArmUp_L": {"part": "ArmUp_L", "home": [0.33, 0.06, -0.015], "out": [0, 0, 0], "tilt": [0, 0, 0], "plug": "Core", "order": 0.30500000000000005},
  "Joint_L": {"part": "ArmLow_L", "home": [0.56, -0.2, 0.02], "out": [0.4, -0.2, 0.02], "tilt": [0, 0, 0], "plug": "ArmUp_L", "order": 0.35500000000000004},
  "ArmLow_L": {"part": "ArmLow_L", "home": [0.56, -0.2, 0.02], "out": [0.74, -0.28, 0.04], "tilt": [0, 0, 0], "plug": "Joint_L", "order": 0.405},
  "Hand_L": {"part": "ArmLow_L", "home": [0.612, -0.56, 0.11], "out": [0.92, -0.52, 0.08], "tilt": [0, 0, 0], "plug": "ArmLow_L", "order": 0.455},
  "Ear_L": {"part": "Head", "home": [0.62, 0.885, -0.05], "out": [0.62, 0, -0.05], "tilt": [0, 0, 0], "plug": "Base", "order": 0.885},
  "Core": {"part": "Jacket", "home": [0, -0.2, 0], "out": [0, 0, 0], "tilt": [0, 0, 0], "plug": "", "order": 0.22},
  "Back": {"part": "Jacket", "home": [0, -0.2, -0.3], "out": [0, 0, -0.85], "tilt": [0, 0, 0], "plug": "Core", "order": 0.48},
  "Front": {"part": "Jacket", "home": [0, -0.2, 0.3], "out": [0, 0, 1.05], "tilt": [0, 0, 0], "plug": "Core", "order": 0.52},
  "Sign": {"part": "Jacket", "home": [0.21, -0.11, 0.3], "out": [0.1, 0.03, 1.55], "tilt": [0, 0, 0], "plug": "Front", "order": 0.57},
  "Pack": {"part": "Pack", "home": [0, -0.44, -0.515], "out": [0, 0, 0], "tilt": [0, 0, 0], "plug": "Back", "order": 0.6},
  "Neck": {"part": "Jacket", "home": [0, 0.32, 0], "out": [0, 0.74, 0], "tilt": [0, 0, 0], "plug": "Core", "order": 0.7},
  "Hood": {"part": "Jacket", "home": [0, 0.24, -0.06], "out": [0, 0.38, -0.1], "tilt": [0, 0, 0], "plug": "Core", "order": 0.73},
  "Base": {"part": "Head", "home": [0, 0.8, 0], "out": [0, 0, 0], "tilt": [0, 0, 0], "plug": "Neck", "order": 0.77},
  "Mind": {"part": "Head", "home": [0, 0.865, 0.03], "out": [0, 0.6, 0], "tilt": [0, 0, 0], "plug": "Base", "order": 0.8},
  "Crown": {"part": "Head", "home": [0, 1.32, 0], "out": [0, 1.0, 0], "tilt": [-0.05, 0, 0.05], "plug": "Mind", "order": 0.83},
  "Visor": {"part": "Head", "home": [0, 0.85, 0.54], "out": [0, 0.02, 0.95], "tilt": [0, 0, 0], "plug": "Base", "order": 0.93}
};
const NAMES = Object.keys(PIECES), INNER = ['Mind', 'Core', 'Hips', 'Joint_R', 'Joint_L'];
export const COUNT = NAMES.length + 5; // and the five records in the pack
// How far each part stands from the others when the agent is taken apart.
const ARM = { R: [-0.80, 0.88, 0], L: [0.80, 0.88, 0] };
const APART = { Head: [0, 1.86, 0], Jacket: [0, 0.80, 0], ArmUp_R: ARM.R, ArmUp_L: ARM.L, ArmLow_R: ARM.R, ArmLow_L: ARM.L, Legs: [0, 0, 0], Pack: [0.1, 1.55, -1.75] };
const LAND = 0.10; // how much of the build one piece takes
/** How far piece number `order` has come when the build stands at b (0 to 1). Goes past 1 once it is in place. */
const turnOf = (b, order, w = LAND) => (b * (0.93 + w) - order) / w;

/*
 * The film, one entry for each step of the page.
 *   az, el   where the camera stands around the agent (radians)
 *   at       the point in the middle of the picture; w, h: half of what must fit
 *   apart    0 whole, 1 taken apart into its parts; burst: the pieces of each part too (one number, or one for each part)
 *   solid    the parts that are real; every other part is drawn in dots (dim: how strong)
 *   arms     [right shoulder, right elbow, left shoulder, left elbow]
 */
const ALL = BODY.join(' ');
export const STEPS = [
  { az: 0.5, el: 0.05, at: [0, -0.02, 0], w: 1.12, h: 1.68, apart: 0, solid: ALL, arms: [0.06, -0.16, 0.06, -0.16] },
  { az: 0.36, el: 0.34, at: [0, -0.34, 0], w: 2.0, h: 1.98, apart: 0, solid: ALL, ring: 1, arms: [-0.15, -0.6, -0.15, -0.6] },
  { az: 0.66, el: 0.13, at: [0, 1.36, 0], w: 2.5, h: 3.24, apart: 1, solid: ALL, arms: [0, 0, 0, 0] },
  { az: 0.44, el: 0.13, at: [0.02, 3.24, 0.2], w: 1.42, h: 1.16, apart: 1, burst: { Head: 0.8 }, dim: 0.5, solid: 'Head', arms: [0, 0, 0, 0], face: 'think' },
  { az: 0.5, el: 0.2, at: [0.05, 0.80, 0.35], w: 1.72, h: 1.18, apart: 0.9, burst: { ArmUp_R: 0, ArmUp_L: 0, ArmLow_R: 0.26, ArmLow_L: 0.26, Jacket: 0 }, dim: 0.5, solid: 'ArmUp_R ArmLow_R ArmUp_L ArmLow_L', arms: [-0.5, -0.72, -0.5, -0.72], tools: 1 },
  { az: 0.42, el: 0.06, at: [0.1, 0.78, 0.1], w: 1.3, h: 0.90, apart: 1, burst: { Jacket: 0 }, dim: 0.5, solid: 'Jacket', arms: [0, 0, 0, 0], rules: 1 },
  { az: 2.62, el: 0.14, at: [0.06, 1.21, -2.0], w: 0.98, h: 0.84, apart: 1, dim: 0.5, solid: 'Pack', arms: [0, 0, 0, 0], memory: 1 },
  { az: 3.9, el: 0.20, at: [0, 1.36, 0], w: 2.5, h: 3.24, apart: 1, solid: '', arms: [0, 0, 0, 0], fan: 1, face: 'off' },
  { az: 6.283 + 0.10, el: 0.06, at: [0, 0.02, 0], w: 1.5, h: 1.82, apart: 0, solid: ALL, arms: [0.03, -0.1, 0.03, -0.1] },
  { az: 6.283 + 0.36, el: 0.16, at: [0.55, -0.04, 0.2], w: 1.8, h: 1.78, apart: 0, solid: ALL, arms: [0.06, -0.2, -0.55, -0.95], ask: 1, face: 'ask' },
  { az: 6.283 + 0.3, el: 0.06, at: [0, 0.36, 0], w: 2.36, h: 2.1, apart: 0, solid: ALL, arms: [0.05, -0.3, 0.05, -0.3], bench: 1 },
];
/** Two stretches where the pieces go one after another: coming apart (from 1 to 2) and the build (from 7 to 8). */
const BREAK = 1, BUILD = 7;

/* ------------------------------------------------------------------- the face: 27 x 17 lamps */
const COLS = 27, ROWS = 17, STEP = 0.0385;
const EDGE = (x, y) => (y > 0.1 ? 0.505 : y > -0.32 ? 0.545 - (0.1 - y) * 0.31 : 0.43 - (-0.32 - y) * 2.2) - 0.035;
const cell = (i, j) => (j + 10) * COLS + (i + 13); // i -13..13, j -10..6
const EYES = (h = 6, dx = 0, dy = 0) => { const o = []; for (const c of [-6, 7]) for (let i = -2; i < 2; i++) for (let j = -1; j < 5; j++) { const top = (j === -1 || j === 4) && (i === -2 || i === 1); if (!top && Math.abs(j - 1.5) <= h / 2) o.push([i + c + dx, j + dy]); } return o; };
const SMILE = [[-3, -4], [3, -4], [-2, -5], [-1, -5], [0, -5], [1, -5], [2, -5]];
const LINE = [[-2, -5], [-1, -5], [0, -5], [1, -5], [2, -5]];
const MARK = { '?': [[-2, 3], [-1, 4], [0, 4], [1, 4], [2, 3], [2, 2], [1, 1], [0, 0], [0, -1], [0, -4], [-2, 2]], tick: [[-6, -1], [-5, -2], [-4, -3], [-3, -4], [-2, -3], [-1, -2], [0, -1], [1, 0], [2, 1], [3, 2], [4, 3], [5, 4], [-6, 0], [-5, -1], [-4, -2], [-3, -3], [-2, -2], [-1, -1], [0, 0], [1, 1], [2, 2], [3, 3], [4, 4]] };
export const FACES = {
  smile: (t, dx = 0, dy = 0) => [...EYES(6, dx, dy), ...SMILE],
  blink: () => [...EYES(1), ...SMILE],
  think: (t) => { const o = []; for (let k = 0; k < 3; k++) { const up = Math.round(1.4 * Math.max(0, Math.sin(t * 3.2 - k * 0.9))); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) o.push([k * 6 - 6 + i, j - 2 + up]); } return o; },
  ask: (t) => [...(Math.floor(t / 1.7) % 2 ? MARK['?'].flatMap(([i, j]) => [[i, j], [i + (i < 2 ? 1 : 0), j]]) : [...EYES(6, 1, 0), ...LINE])],
  yes: () => MARK.tick,
  off: () => [],
  no: () => [...EYES(3, 0, -1), ...LINE],
};

export async function createStage({ canvas, model, ao, small = false, fetchModel }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.setClearColor(0xffffff, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.5, 60);

  /* ------------------------------------------------ light: a white studio with cool sides, which draws the edge of a white thing on a white page */
  {
    const room = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 d; void main(){ vec3 n = normalize(d); vec3 side = vec3(.36,.44,.62), low = vec3(.20,.26,.42), top = vec3(1.18,1.2,1.24); vec3 c = mix(side, top, smoothstep(-.05, .85, n.y)); c = mix(c, low, smoothstep(-.02, -.9, n.y)); c = mix(c, vec3(.95,.98,1.05), .55 * smoothstep(.35, 1., -n.z)); c = mix(c, vec3(.70,.76,.88), .5 * smoothstep(.5, 1., n.z)); gl_FragColor = vec4(c, 1.); }' }));
    room.add(sky);
    const panel = (w, h, x, y, z, r, g, b) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(8, 4.5, -4, 10, 5, 9, 9, 9.2); panel(2.6, 9, -10, 2.5, 4, 4.2, 4.3, 4.6); panel(1.8, 8, 10, 2, 2, 3.4, 3, 2.7); panel(1.4, 7, 7, 1, -8, 4.5, 6, 9); panel(1.4, 7, -8, 1, -7, 6, 6.6, 8);
    const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(room, 0.015).texture; p.dispose(); scene.environmentIntensity = 0.78;
  }
  const key = new THREE.DirectionalLight(0xfff4e6, 1.55), aimKey = new THREE.Object3D(); scene.add(key, aimKey); key.target = aimKey; key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048); key.shadow.normalBias = 0.03; key.shadow.bias = -0.0006; key.shadow.radius = 4; key.shadow.intensity = 0.62;
  Object.assign(key.shadow.camera, { left: -2.7, right: 2.7, top: 2.7, bottom: -2.7, near: 0.5, far: 16 });

  /* ------------------------------------------------------------------------------ the model */
  // Where the page may not use WebAssembly, the same decoder in plain script does the work.
  let decoder = MeshoptDecoder; try { if (!decoder.supported) throw 0; await decoder.ready; } catch { decoder = (await import('three/addons/libs/meshopt_decoder_plain.js')).MeshoptDecoder; }
  const loader = new GLTFLoader().setMeshoptDecoder(decoder);
  const picture = async (url) => { try { const r = await fetch(url); if (!r.ok) throw 0; const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.needsUpdate = true; return t; } catch { return new THREE.TextureLoader().loadAsync(url); } };
  const [gltf, aoBody, aoTools, aoAlone] = await Promise.all([
    fetchModel ? fetchModel(model).then((b) => loader.parseAsync(b, '')) : loader.loadAsync(model), picture(ao[0]), picture(ao[1]), picture(ao[2])]);
  for (const t of [aoBody, aoTools, aoAlone]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; }

  // One look for each kind of surface. The colour and the roughness sit on the vertices.
  const cutVertex = 'varying float vCutY; varying vec3 vCutP;', cutFragment = 'uniform float uCut, uDim; varying float vCutY; varying vec3 vCutP;';
  const aoTwo = THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r', 'mix(texture2D(aoMap, vAoMapUv).r, texture2D(uAlone, vAoMapUv).r, uFree)');
  const surface = (kind, cut, aoMap, alone, free, flash) => {
    const m = kind === 'Enamel' ? new THREE.MeshPhysicalMaterial({ clearcoat: small ? 0.7 : 0.9, clearcoatRoughness: 0.06, metalness: 0 }) : kind === 'Lamp' ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({ metalness: kind === 'Metal' ? 1 : 0 });
    m.vertexColors = true; if (kind !== 'Lamp') { m.aoMap = aoMap; m.aoMapIntensity = 0.9; }
    m.onBeforeCompile = (s) => {
      s.uniforms.uCut = cut; s.uniforms.uFlash = flash; if (kind !== 'Lamp') { s.uniforms.uAlone = { value: alone }; s.uniforms.uFree = free; }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + cutVertex).replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutY = position.y; vCutP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + cutFragment.replace(', uDim', ', uFlash') + (kind === 'Lamp' ? '' : '\nuniform sampler2D uAlone; uniform float uFree;'))
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat cutN = fract(sin(dot(floor(vCutP * 70.), vec3(12.9898, 78.233, 37.719))) * 43758.5453); float cutE = uCut - vCutY - cutN * .07; if (cutE < 0.) discard;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vColor.a, .05, 1.);')
        .replace('#include <aomap_fragment>', aoTwo + '\n#ifdef USE_AOMAP\nreflectedLight.directDiffuse *= mix(.62, 1., ambientOcclusion); reflectedLight.directSpecular *= mix(.4, 1., ambientOcclusion);\n#endif')
        .replace('#include <opaque_fragment>', kind === 'Lamp' ? 'outgoingLight *= 1.25;\n#include <opaque_fragment>' : '#include <opaque_fragment>')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.12, .42, 1.), smoothstep(.10, .0, cutE) * .9);' + (kind === 'Lamp' ? '' : '\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.10, .40, 1.), uFlash * (.16 + .84 * pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 1.6)));'));
    };
    m.customProgramCacheKey = () => 'agent-' + kind; return m;
  };
  const shade = (cut) => { const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uCut = cut; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vCutY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutY = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCut; varying float vCutY;').replace('#include <clipping_planes_fragment>', 'if (vCutY > uCut) discard;'); }; m.customProgramCacheKey = () => 'agent-shade'; return m; };

  // Dots: the same drawing by moving points as in the pictures of the home page.
  const size = { value: 2 }, clock = { value: 0 };
  const dotMaterial = (cut, fade) => new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { uCut: cut, uFade: fade, uSize: size, uTime: clock },
    vertexShader: `attribute vec3 tint; attribute float seed; uniform float uCut, uSize, uTime, uFade; varying vec3 vTint; varying float vA;
      void main() { float free = smoothstep(uCut - .06, uCut + .12, position.y); vec3 p = position + normal * (.004 + .014 * sin(uTime * .9 + seed * 40.) * free);
        vec4 mv = modelViewMatrix * vec4(p, 1.); vec3 n = normalize(normalMatrix * normal); float facing = dot(n, normalize(-mv.xyz));
        vA = free * uFade * smoothstep(-.05, .35, facing); vTint = tint; gl_Position = projectionMatrix * mv; gl_PointSize = uSize * (.72 + .5 * seed) * (vA > .02 ? 1. : 0.); if (vA <= .02) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `varying vec3 vTint; varying float vA; void main() { float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .32, d); if (a < .05) discard; gl_FragColor = vec4(vTint, a * vA); \n#include <colorspace_fragment>\n }` });
  const rnd = (() => { let seed = 7; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; })();
  /** Points over a surface, none closer to another than `gap`, each in the colour of its place. */
  const dotsOf = (geos, gap) => {
    const tris = [], a = V(), b = V(), c = V(), n = V(), q = V(), co = new THREE.Color(), pale = new THREE.Color(0x86a9e8); let area = 0;
    for (const g of geos) { const p = g.attributes.position, ix = g.index; const col = g.attributes.color; for (let i = 0; i < ix.count; i += 3) { if (Math.abs(col.getW(ix.getX(i)) - 0.93) < 0.012) continue; a.fromBufferAttribute(p, ix.getX(i)); b.fromBufferAttribute(p, ix.getX(i + 1)).sub(a); c.fromBufferAttribute(p, ix.getX(i + 2)).sub(a); area += b.cross(c).length() / 2; tris.push([g, i, area]); } }
    const tries = Math.min(60000, Math.round((area / (gap * gap)) * 2.6)), grid = new Map(), P = [], N = [], C = [], S = [], key = (x, y, z) => ((x + 200) * 400 + y + 200) * 400 + z + 200;
    // Tries in a shuffled order, so that no side of the part is favoured.
    const order = Uint32Array.from({ length: tries }, (_, i) => i); for (let i = tries - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    for (const i of order) {
      const want = ((i + rnd()) / tries) * area; let lo = 0, hi = tris.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m][2] < want) lo = m + 1; else hi = m; }
      const [g, t] = tris[lo], ix = g.index, at_ = g.attributes; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, A = ix.getX(t), B = ix.getX(t + 1), D = ix.getX(t + 2);
      q.fromBufferAttribute(at_.position, A).multiplyScalar(w).addScaledVector(b.fromBufferAttribute(at_.position, B), u).addScaledVector(c.fromBufferAttribute(at_.position, D), v);
      const gx = Math.floor(q.x / gap), gy = Math.floor(q.y / gap), gz = Math.floor(q.z / gap); let free = true;
      for (let x = gx - 1; x < gx + 2 && free; x++) for (let y = gy - 1; y < gy + 2 && free; y++) for (let z = gz - 1; z < gz + 2 && free; z++) { const near = grid.get(key(x, y, z)); if (near) for (const k of near) { const dx = P[k] - q.x, dy = P[k + 1] - q.y, dz = P[k + 2] - q.z; if (dx * dx + dy * dy + dz * dz < gap * gap) { free = false; break; } } }
      if (!free) continue;
      const id = key(gx, gy, gz), cellOf = grid.get(id); if (cellOf) cellOf.push(P.length); else grid.set(id, [P.length]);
      n.fromBufferAttribute(at_.normal, A).multiplyScalar(w).addScaledVector(b.fromBufferAttribute(at_.normal, B), u).addScaledVector(c.fromBufferAttribute(at_.normal, D), v).normalize();
      const K = at_.color; co.setRGB(K.getX(A), K.getY(A), K.getZ(A));
      // White parts would vanish on the white page, so their dots take the pale blue of the site.
      const light = Math.min(co.r, co.g, co.b); if (light > 0.25) co.lerp(pale, clamp((light - 0.25) * 2.2, 0, 0.94));
      P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); C.push(co.r, co.g, co.b); S.push(rnd());
    }
    const g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', P, 3], ['normal', N, 3], ['tint', C, 3], ['seed', S, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, m)); return g;
  };

  const robot = new THREE.Group(); scene.add(robot);
  const float = (attr, n) => { const o = new Float32Array(attr.count * n); for (let i = 0; i < attr.count; i++) { o[i * n] = attr.getX(i); o[i * n + 1] = attr.getY(i); if (n > 2) o[i * n + 2] = attr.getZ(i); if (n > 3) o[i * n + 3] = attr.getW(i); } return new THREE.BufferAttribute(o, n); };
  const parts = {};
  gltf.scene.updateMatrixWorld(true);
  const GAP = small ? 0.034 : 0.026; // how far apart the dots stand
  const make = (name, aoMap, dots = true, home = [0, 0, 0], alone = aoMap) => {
    const node = gltf.scene.getObjectByName(name); if (!node) throw new Error('Missing part: ' + name);
    const group = new THREE.Group(), geos = [], cut = { value: 99 }, fade = { value: 1 }, free = { value: 0 }, flash = { value: 0 }, off = V(...home).negate(); let lo = Infinity, hi = -Infinity; const meshes = [];
    node.traverse((o) => { if (!o.isMesh) return; const s = o.geometry, g = new THREE.BufferGeometry(); g.setAttribute('position', float(s.attributes.position, 3)); g.setAttribute('normal', float(s.attributes.normal, 3)); g.setAttribute('uv', float(s.attributes.uv, 2)); g.setAttribute('color', float(s.attributes.color, 4)); g.setIndex(s.index); g.applyMatrix4(o.matrixWorld); g.translate(off.x, off.y, off.z); g.computeBoundingBox(); lo = Math.min(lo, g.boundingBox.min.y); hi = Math.max(hi, g.boundingBox.max.y);
      const kind = o.material.name, m = new THREE.Mesh(g, surface(kind, cut, aoMap, alone, free, flash)); m.castShadow = m.receiveShadow = kind !== 'Lamp'; m.customDepthMaterial = shade(cut); geos.push(g); meshes.push(m); group.add(m); });
    let cloud = null; if (dots) { cloud = new THREE.Points(dotsOf(geos, GAP), dotMaterial(cut, fade)); cloud.renderOrder = 2; group.add(cloud); }
    const part = { group, cut, fade, free, flash, lo, hi, meshes, cloud, solid(k) { cut.value = k > 0.999 ? 99 : lerp(lo - 0.13, hi + 0.09, k); const seen = k > 0.001; for (const m of meshes) m.visible = seen; if (cloud) cloud.visible = k < 0.999 && fade.value > 0.01; } };
    return part;
  };
  for (const n of BODY) { const group = new THREE.Group(); group.position.set(...PIVOT[n]); parts[n] = { group, bits: [] }; }
  for (const s of 'RL') { const up = parts['ArmUp_' + s].group, low = parts['ArmLow_' + s].group; low.position.sub(up.position); up.add(low); }
  for (const n of ['Head', 'Jacket', 'ArmUp_R', 'ArmUp_L', 'Legs', 'Pack']) robot.add(parts[n].group);
  const bits = {};
  for (const n of NAMES) { const d = PIECES[n], q = PIVOT[d.part], b = make(n, aoBody, true, d.home, aoAlone); Object.assign(b, d, { seat: V(d.home[0] - q[0], d.home[1] - q[1], d.home[2] - q[2]), out: V(...d.out), apart: V(...APART[d.part]), seed: NAMES.indexOf(n) * 1.7, k: 0, e: 0, inner: INNER.includes(n) }); parts[d.part].bits.push(b); parts[d.part].group.add(b.group); bits[n] = b; }
  const books = [0, 1, 2, 3, 4].map((i) => { const b = make('Book_' + i, aoTools); parts.Pack.group.add(b.group); return b; });
  const btn = { base: make('Btn_Base', aoTools, false), cap: make('Btn_Cap', aoTools, false), halo: make('Btn_Halo', aoTools, false), root: new THREE.Group() };
  btn.root.add(btn.base.group, btn.cap.group, btn.halo.group); scene.add(btn.root);
  const haloMat = btn.halo.meshes[0].material; haloMat.vertexColors = false; haloMat.color = new THREE.Color(0xffb02e);
  const mods = {}; for (const n of MODULES) { const m = make('Mod_' + n, aoTools); scene.add(m.group); mods[n] = { ...m, on: 0, x: 0, y: 0, z: 0, s: 0.8, spin: 0 }; m.solid(0); }

  /* ------------------------------------------------------------------------------- the face */
  const lamps = new Uint8Array(COLS * ROWS), lampTex = new THREE.DataTexture(lamps, COLS, ROWS, THREE.RedFormat); lampTex.unpackAlignment = 1; lampTex.magFilter = lampTex.minFilter = THREE.NearestFilter;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(COLS * STEP, ROWS * STEP), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { lamps: { value: lampTex }, uCut: bits.Visor.cut, glow: { value: 1 } },
    vertexShader: 'varying vec2 vUv; varying float y; void main(){ vUv = uv; y = position.y - .006; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D lamps; uniform float uCut, glow; varying vec2 vUv; varying float y; void main(){ if (y > uCut) discard; vec2 g = vUv * vec2(${COLS}., ${ROWS}.); float v = texture2D(lamps, (floor(g) + .5) / vec2(${COLS}., ${ROWS}.)).r; if (v < .01) discard; float d = length(fract(g) - .5), w = fwidth(g.x) * .75; float on = smoothstep(.3, .9, v); float r = mix(.15, .45, on); float a = smoothstep(r + w, r - w, d); vec3 c = mix(vec3(.030, .065, .20), vec3(.06, 1.02, .62) * glow, on); c += on * vec3(.25, .3, .3) * smoothstep(.3, .0, d); gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n }` }));
  face.position.set(0, 0.33 + 0.585 + 0.005 - 2 * STEP - PIECES.Visor.home[1], 0.03 + 0.508 + 0.0745 - PIECES.Visor.home[2]); face.rotation.x = -0.05; face.renderOrder = 1; bits.Visor.group.add(face);
  const lit = new Float32Array(COLS * ROWS), can = new Uint8Array(COLS * ROWS);
  for (let j = -10; j < 7; j++) for (let i = -13; i < 14; i++) { const x = i * STEP, y = j * STEP; can[cell(i, j)] = Math.abs(x) > EDGE(x, y) || y > 0.205 || y < -0.395 ? 0 : 1; }
  const setFace = (cells, k) => { const want = new Uint8Array(COLS * ROWS); for (const [i, j] of cells) if (i > -14 && i < 14 && j > -11 && j < 7) want[cell(i, j)] = 1; for (let n = 0; n < lit.length; n++) { lit[n] += (want[n] - lit[n]) * k; lamps[n] = can[n] ? 40 + lit[n] * 215 : 0; } lampTex.needsUpdate = true; };

  /* -------------------------------------------------------- the ground, the loop, the wires */
  const soft = (() => { const n = 128, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x - 63.5, y - 63.5) / 63.5), i = (y * n + x) * 4; d[i] = 62; d[i + 1] = 86; d[i + 2] = 140; d[i + 3] = 255 * (1 - r) ** 2.1; } const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const blob = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = FLOOR + 0.004; scene.add(m); return m; };
  const under = blob(2.5, 1.9), underBtn = blob(2.1, 1.9);
  const RING = 120, STOPS = 6, R0 = 1.62, START = 0.36 + Math.PI / 6; // no stop falls behind the agent
  const ringGeo = new THREE.BufferGeometry(), rp = new Float32Array(RING * 3), rk = new Float32Array(RING), rs = new Float32Array(RING);
  for (let i = 0; i < RING; i++) { const a = START + (i / RING) * Math.PI * 2; rp.set([Math.sin(a) * R0, 0, Math.cos(a) * R0], i * 3); rk[i] = i / RING; rs[i] = i % (RING / STOPS) === 0 ? 1 : 0; }
  ringGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); ringGeo.setAttribute('at', new THREE.BufferAttribute(rk, 1)); ringGeo.setAttribute('stop', new THREE.BufferAttribute(rs, 1));
  const ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSize: size, uOn: { value: 0 }, uRun: { value: 0 } },
    vertexShader: 'attribute float at, stop; uniform float uSize, uOn, uRun; varying float vDone, vA; void main(){ vDone = smoothstep(.006, -.006, at - uRun); vA = smoothstep(0., .25, uOn * 1.25 - at); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = uSize * mix(1.25, 3.6, stop) * mix(1., 1.2, vDone); }',
    fragmentShader: 'varying float vDone, vA; void main(){ float d = length(gl_PointCoord - .5), a = smoothstep(.5, .36, d); vec3 c = mix(vec3(.42, .53, .76), vec3(.003, .107, 1.), vDone); gl_FragColor = vec4(c, a * vA * mix(.8, 1., vDone));\n#include <colorspace_fragment>\n }' });
  const ring = new THREE.Points(ringGeo, ringMat); ring.position.y = FLOOR + 0.02; scene.add(ring);
  const token = new THREE.Mesh(new THREE.SphereGeometry(0.085, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0xff6f59, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 })); token.castShadow = true; scene.add(token);
  const WIRE = 16, wirePos = new Float32Array(5 * WIRE * 3), wireA = new Float32Array(5 * WIRE), wireGeo = new THREE.BufferGeometry(); wireGeo.setAttribute('position', new THREE.BufferAttribute(wirePos, 3)); wireGeo.setAttribute('a', new THREE.BufferAttribute(wireA, 1));
  const wires = new THREE.Points(wireGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSize: size }, vertexShader: 'attribute float a; uniform float uSize; varying float vA; void main(){ vA = min(a, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = uSize * (1.1 + max(0., a - 1.) * 1.6); }', fragmentShader: 'varying float vA; void main(){ float a = smoothstep(.5, .34, length(gl_PointCoord - .5)); gl_FragColor = vec4(.003, .107, 1., a * vA);\n#include <colorspace_fragment>\n }' })); wires.frustumCulled = false; scene.add(wires);

  // The fitting lines of the exploded view: dots from each piece to the one it plugs into.
  const G = 13, joins = NAMES.filter((n) => PIECES[n].plug), gPos = new Float32Array(joins.length * G * 3), gA = new Float32Array(joins.length * G), guideGeo = new THREE.BufferGeometry(); guideGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3)); guideGeo.setAttribute('a', new THREE.BufferAttribute(gA, 1));
  const guides = new THREE.Points(guideGeo, wires.material); guides.frustumCulled = false; scene.add(guides); const from = V(), to = V();

  /* ------------------------------------------------------ the request the agent holds out */
  const paper = document.createElement('canvas'); paper.width = 384; paper.height = 496; const paperTex = new THREE.CanvasTexture(paper); paperTex.colorSpace = THREE.SRGBColorSpace; paperTex.anisotropy = 4;
  const write = (mood) => { const x = paper.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 384, 496); x.fillStyle = '#1d1d1f'; x.textAlign = 'left'; x.font = '44px "Libertinus Sans", Optima, sans-serif'; x.fillText('Refund', 36, 78); x.fillText('request', 36, 124); x.fillStyle = '#c3cfe2'; for (const [y, w] of [[168, 300], [200, 312], [232, 248], [282, 300], [314, 190]]) { x.beginPath(); x.roundRect(36, y, w, 14, 7); x.fill(); }
    const [c, t] = mood === 'yes' ? ['#0b8f6b', 'Approved'] : mood === 'no' ? ['#c2412d', 'Sent back'] : ['#0a5cff', 'Waiting for you']; x.fillStyle = c; x.beginPath(); x.roundRect(36, 388, 312, 66, 33); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 30px "Inter Variable", Inter, sans-serif'; x.fillText(t, 192, 432); paperTex.needsUpdate = true; };
  write('wait');
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.8, 1, 12), new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 1.15 })); { const p = sheet.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.cos(p.getY(i) * 3.2)); sheet.geometry.computeVertexNormals(); } sheet.castShadow = true; scene.add(sheet);

  /* ------------------------------------------------------------------------------- drawing */
  const state = { p: 0, lookX: 0, lookY: 0, turn: 0, press: 0, answer: 0, fly: 0, benchIn: 0, mood: '', blink: 0, idle: 1, pull: 1, placed: 0 };
  const job = { list: [], active: 0 };
  const view = { W: 1, H: 1, zone: { x: 0, y: 0, w: 1, h: 1 }, tall: false };
  const solidOf = STEPS.map((s) => Object.fromEntries(BODY.map((n) => [n, s.solid.split(' ').includes(n) ? 1 : 0])));
  const at = V(), dir = V(), right = V(), upv = V(), tmp = V(), tmp2 = V(), quat = new THREE.Quaternion();
  const mix = (a, b, k, f, d = 0) => lerp(a[f] ?? d, b[f] ?? d, k);
  let faceNow = '';

  function pose(time) {
    const p = clamp(state.p, 0, STEPS.length - 1), i = Math.min(STEPS.length - 2, Math.floor(p)), A = STEPS[i], B = STEPS[i + 1], f = p - i;
    // Still for a third of the way on each side of a step, so that there is time to read.
    const k = smooth((f - 0.2) / 0.6), early = smooth((f - 0.14) / 0.4), late = smooth((f - 0.46) / 0.42);
    const idle = state.idle, breathe = Math.sin(time * 1.5) * idle;
    const apart = lerp(A.apart, B.apart, k);
    const building = i === BUILD, breaking = i === BREAK, b01 = clamp((f - 0.05) / 0.87, 0, 1), c01 = clamp((f - 0.10) / 0.78, 0, 1);
    const pull = state.pull, spread = (S, n) => S.apart ? (typeof S.burst === 'object' ? S.burst[n] ?? 1 : S.burst ?? 1) : 0, reach = view.tall ? 0.94 : 1;
    let open = 0; state.placed = 0; const dim = lerp(A.dim ?? 1, B.dim ?? 1, k);
    // Each piece: how far out (k: with its part, e: on its own), how solid, and a flash of blue as it clicks into place.
    const settle = (q, group, order) => {
      const a = solidOf[i][group], c = solidOf[i + 1][group]; let k_, e_, on = a === c ? a : a > c ? 1 - early : late, spark = 0;
      if (building) { const t = turnOf(b01, order); k_ = e_ = 1 - smooth(t); on = clamp((t + 0.35) / 0.75, 0, 1); spark = t < 0.8 ? 0 : t < 1 ? (t - 0.8) / 0.2 : Math.max(0, 1 - (t - 1) / 1.1); if (t >= 0.995) state.placed++; }
      else if (breaking) k_ = e_ = smooth(turnOf(c01, 0.93 - order, 0.55));
      else { k_ = apart; e_ = lerp(spread(A, group), spread(B, group), k); }
      if (pull < 1 && !building) { const m = 1 - smooth(turnOf(1 - pull, order, 0.35)); k_ *= m; e_ *= m; }
      q.fade.value = dim; q.solid(on); q.on = on; q.flash.value = spark; q.k = k_; q.e = e_; open = Math.max(open, k_, e_); q.free.value = smooth(Math.max(k_, e_) * 2.2); return q;
    };
    // While pieces go one by one each carries its own way; otherwise a part moves as one, so that a bent arm stays together.
    const ganged = building || breaking || pull < 0.999 ? 0 : apart;
    for (const n of BODY) for (const q of parts[n].bits) { settle(q, n, q.order); const hover = Math.sin(time * 0.9 + q.seed) * 0.014 * idle * Math.max(q.k, q.e); q.group.position.copy(q.seat).addScaledVector(q.apart, (q.k - ganged) * reach).addScaledVector(q.out, q.e * reach); q.group.position.y += hover; q.group.rotation.set(q.tilt[0] * q.e, q.tilt[1] * q.e, q.tilt[2] * q.e); }
    for (const n of INNER) bits[n].group.visible = open > 0.004;
    const whole = 1 - clamp(open * 3, 0, 1), lift = whole * 0.012 * breathe; for (const n of BODY) if (!n.startsWith('ArmLow')) { const q = PIVOT[n]; const o = APART[n], g_ = ganged * reach; parts[n].group.position.set(q[0] + o[0] * g_, q[1] + o[1] * g_ + (n === 'Head' ? 1.6 * lift : n === 'Legs' ? 0 : lift), q[2] + o[2] * g_); }
    { const close = 0.34 * mix(A, B, k, 'tools'); parts.ArmUp_R.group.position.x += close; parts.ArmUp_L.group.position.x -= close; } // the hands come to the plug
    const arm = (n) => lerp(A.arms[n], B.arms[n], k); const swing = 0.02 * breathe;
    parts.ArmUp_R.group.rotation.set(arm(0) + swing, 0, 0); parts.ArmLow_R.group.rotation.set(arm(1) - swing, 0, 0); parts.ArmUp_L.group.rotation.set(arm(2) - swing, 0, 0.42 * mix(A, B, k, 'ask')); parts.ArmLow_L.group.rotation.set(arm(3) + swing, 0, 0);
    // In the tools step the hands come together around the plug.
    const tools = mix(A, B, k, 'tools'); parts.ArmUp_R.group.rotation.y = 0.0 * tools; parts.ArmUp_L.group.rotation.y = 0; parts.ArmLow_R.group.rotation.z = 0.28 * tools; parts.ArmLow_L.group.rotation.z = -0.28 * tools;
    const ask = mix(A, B, k, 'ask'), bench = mix(A, B, k, 'bench');
    // The head: it follows the pointer a little, thinks, and looks at what is being talked about.
    const nod = (n) => (A.face === n ? 1 - k : 0) + (B.face === n ? k : 0);
    const act = job.list[job.active] && mods[job.list[job.active]], gaze = bench && act ? clamp(act.x * 0.24, -0.45, 0.45) * bench : 0, gazeY = bench && act ? clamp((act.y - 0.7) * -0.16, -0.22, 0.22) * bench : 0;
    parts.Head.group.rotation.set(0.05 + state.lookY * 0.16 + nod('think') * -0.10 + ask * 0.10 + gazeY + 0.012 * breathe, state.lookX * 0.34 + gaze + ask * 0.28 + nod('think') * 0.18 * Math.sin(time * 0.6) * idle, nod('think') * 0.10 + ask * 0.05 + (state.answer < 0 ? 0.08 : 0));
    robot.rotation.y = state.turn + (1 - whole) * 0.10 * Math.sin(time * 0.42) * idle;

    // The camera.
    const near = building ? smooth((f - 0.74) / 0.26) : breaking ? smooth((f - 0.06) / 0.56) : k, az = lerp(A.az, B.az, building ? smooth(f * 1.02) : k), el = lerp(A.el, B.el, near), shut = smooth((0.32 - pull) / 0.32), w = lerp(lerp(A.w, B.w, near), 1.5, shut), h = lerp(lerp(A.h, B.h, near), 1.86, shut); at.set(...A.at).lerp(tmp.set(...B.at), near).lerp(tmp.set(0, 0.02, 0), shut); // the slider brings the camera closer too
    const half = THREE.MathUtils.degToRad(camera.fov / 2), z = view.zone, far = Math.max((h / Math.tan(half)) * (view.H / z.h), (w / Math.tan(half)) * (view.H / z.w)) * 1.03;
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); camera.position.copy(at).addScaledVector(dir, far); camera.lookAt(at); camera.setViewOffset(view.W, view.H, view.W / 2 - (z.x + z.w / 2), view.H / 2 - (z.y + z.h / 2), view.W, view.H); camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0); upv.setFromMatrixColumn(camera.matrixWorld, 1);
    // The light stays to the left of the camera, so that a part is lit well from every side.
    aimKey.position.copy(at); key.position.copy(at).addScaledVector(right, -4.2).addScaledVector(dir, 4.6).add(tmp.set(0, 6.2, 0));

    // The ground.
    const shown = A.solid === ALL && B.solid === ALL ? 1 : building ? clamp(b01 * 4, 0, 1) : A.solid === ALL ? 1 - early : B.solid === ALL ? late : 0;
    under.material.opacity = 0.62 * Math.max(shown, 0.25); underBtn.material.opacity = 0.6 * ask;

    // The loop: what an agent does with a goal.
    const loop = mix(A, B, k, 'ring'); ring.visible = token.visible = loop > 0.01; const run = clamp((p - 0.78) / 0.52, 0, 1) * 0.9999; ringMat.uniforms.uOn.value = loop; ringMat.uniforms.uRun.value = run;
    { const a = START + run * Math.PI * 2; token.position.set(Math.sin(a) * R0, FLOOR + 0.11 + Math.abs(Math.sin(run * Math.PI * STOPS)) * 0.10, Math.cos(a) * R0); token.scale.setScalar(smooth(loop * 1.4)); }

    // The memory pack: one record slides out.
    const mem = mix(A, B, k, 'memory');
    books.forEach((q, n) => { settle(q, 'Pack', 0.64 + n * 0.015); const out = n === 2 ? smooth(mem * 1.25 - 0.25) : 0, fan = q.e * (1 - mem); q.group.position.set((n - 2) * (0.108 + 0.075 * fan), out * 0.02 + fan * 0.05 * Math.sin(time * 0.9 + n), -0.02 - out * 0.24 - fan * (0.42 + 0.10 * Math.abs(n - 2))); q.group.position.addScaledVector(bits.Pack.apart, (q.k - ganged) * reach); q.free.value = 0; });
    // Where each piece came from, in dots.
    guides.visible = open > 0.02;
    if (guides.visible) { robot.updateMatrixWorld(true); joins.forEach((n, j) => { const q = bits[n], far_ = Math.max(q.k, q.e); q.group.getWorldPosition(from); bits[q.plug].group.getWorldPosition(to); const a_ = clamp((far_ - 0.08) * 1.6, 0, 1) * (0.12 + 0.48 * Math.max(building ? 1 : 0, Math.min(q.on, bits[q.plug].on))); for (let t = 0; t < G; t++) { const u = (t + 0.5) / G, m = j * G + t; gPos[m * 3] = lerp(from.x, to.x, u); gPos[m * 3 + 1] = lerp(from.y, to.y, u); gPos[m * 3 + 2] = lerp(from.z, to.z, u); gA[m] = a_; } }); guideGeo.attributes.position.needsUpdate = guideGeo.attributes.a.needsUpdate = true; }

    // Tools for the steps, and for the bench.
    const show = (n, on, x, y, zz, s, spin) => { const m = mods[n]; m.solid(on); m.fade.value = clamp(on * 3, 0, 1); m.group.visible = on > 0.004; m.group.position.set(x, y, zz); m.group.scale.setScalar(s); m.group.quaternion.copy(camera.quaternion); m.group.rotateY(spin); };
    for (const n of MODULES) mods[n].group.visible = false;
    const rules = mix(A, B, k, 'rules'), bob = (n) => Math.sin(time * 1.1 + n * 1.7) * 0.018 * idle;
    if (tools > 0.01 && !bench) { const on = B.tools ? late : 1 - early; show('MCP', on, 0, 0.72 + bob(0), 0.98, 0.95, 0.1 * Math.sin(time * 0.5) * idle); show('Search', on, -0.92, 1.40 + bob(1), 0.75, 0.7, 0.12); show('Tool', on, 1.02, 1.40 + bob(2), 0.55, 0.64, -0.05); }
    if (rules > 0.01) { const on = B.rules ? late : 1 - early; tmp.copy(at).addScaledVector(right, 0.98).addScaledVector(upv, 0.02 + bob(1)).addScaledVector(dir, 0.75); show('Skills', on, tmp.x, tmp.y, tmp.z, 0.86, -0.1 + 0.1 * Math.sin(time * 0.6) * idle); }
    wires.visible = bench > 0.02;
    if (bench > 0.01) {
      for (const n of MODULES) { const m = mods[n]; if (m.on < 0.003) continue; tmp.set(0, 0.36, 0).addScaledVector(right, m.x).addScaledVector(upv, m.y - 0.36 + bob(n.length)).addScaledVector(dir, 0.35 + m.z); show(n, Math.min(m.on, bench > 0.98 ? 1 : late), tmp.x, tmp.y, tmp.z, m.s, m.spin + 0.10 * Math.sin(time * 0.7 + n.length) * idle); }
      job.list.forEach((n, q) => { const m = mods[n], hot = q === job.active; tmp.set(0, 0.36, 0).addScaledVector(right, m.x).addScaledVector(upv, m.y - 0.36).addScaledVector(dir, 0.3); tmp2.set(0, -0.12, 0).addScaledVector(right, m.x * 0.24).addScaledVector(dir, 0.3); for (let t = 0; t < WIRE; t++) { const u = (t + 0.5) / WIRE, r = 0.24 + u * 0.50; const j = (q * WIRE + t); wirePos[j * 3] = lerp(tmp2.x, tmp.x, r); wirePos[j * 3 + 1] = lerp(tmp2.y, tmp.y, r); wirePos[j * 3 + 2] = lerp(tmp2.z, tmp.z, r); const pulse = hot ? Math.max(0, 1 - Math.abs(((time * 0.55) % 1) * 1.4 - 0.2 - (1 - u)) * 5) : 0; wireA[j] = Math.min(m.on, bench) * (hot ? 0.75 : 0.22) + pulse * bench * 1.2; } }); wireGeo.attributes.position.needsUpdate = wireGeo.attributes.a.needsUpdate = true;
    }

    // The person's button and the request.
    btn.root.visible = sheet.visible = ask > 0.01; underBtn.visible = ask > 0.01;
    if (ask > 0.01) {
      btn.root.position.set(1.5, FLOOR + 0.215 * smooth(ask * 1.3), 0.62); btn.root.scale.setScalar(1.45 * smooth(ask * 1.3) + 0.001); underBtn.position.set(1.5, FLOOR + 0.006, 0.62); btn.cap.group.position.y = -0.075 * state.press;
      haloMat.color.set(state.answer > 0 ? 0x18d99a : state.answer < 0 ? 0xff6f59 : 0xffb02e).multiplyScalar(state.answer ? 1.15 : 0.9 + 0.35 * (0.5 + 0.5 * Math.sin(time * 3)) * idle);
      robot.updateMatrixWorld(true); tmp.set(0.055, -0.62, 0.20); parts.ArmLow_L.group.localToWorld(tmp); const on = smooth(ask * 1.4 - 0.4), fly = state.fly;
      sheet.position.copy(tmp).addScaledVector(right, 0.16).addScaledVector(upv, 0.36).addScaledVector(dir, 0.08); sheet.quaternion.copy(camera.quaternion); sheet.rotateY(-0.16); sheet.rotateZ(-0.05); sheet.scale.setScalar(Math.max(0.001, on) * 1.02);
      if (fly) { sheet.position.addScaledVector(right, fly * 1.0).addScaledVector(upv, Math.sin(fly * Math.PI * 0.5) * 1.9); sheet.rotateZ(-fly * 0.7); sheet.scale.multiplyScalar(1 - 0.9 * smooth(fly * 1.4 - 0.4)); }
    }

    // The face.
    const lit_ = building ? turnOf(b01, PIECES.Visor.order) : i > BUILD || i < BUILD - 1 ? 9 : 0; let want = lit_ < 1 ? 'off' : building && lit_ < 1.5 ? 'blink' : state.mood || (k < 0.5 || building ? (building ? '' : A.face) : B.face) || 'smile'; if (state.blink && want === 'smile') want = 'blink';
    const dx = Math.round((state.lookX + gaze * 1.2) * 1.6), dy = Math.round(-state.lookY * 1.1 - gazeY * 3); setFace(FACES[want](idle ? time : 0.5, dx, dy), want === faceNow ? (idle ? 0.35 : 1) : idle ? 0.35 : 1); faceNow = want;
    clock.value = time * idle;
  }

  const draw = (time = 0) => { pose(time); renderer.render(scene, camera); };
  const resize = (W, H, ratio, zone, tall = false) => { Object.assign(view, { W, H, zone, tall }); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); size.value = (small ? 2.5 : 2.6) * ratio; };
  /** Where a point of the scene falls on the canvas, in CSS pixels. */
  const project = (p) => { tmp2.copy(p).project(camera); return [(tmp2.x * 0.5 + 0.5) * view.W, (-tmp2.y * 0.5 + 0.5) * view.H]; };
  const anchors = {
    loop: () => Array.from({ length: STOPS }, (_, n) => { const a = START + (n / STOPS) * Math.PI * 2; return project(V(Math.sin(a) * R0, FLOOR + 0.02, Math.cos(a) * R0)); }),
    parts: () => [['Mind', V(0.27, 0.05, 0)], ['Hand_R', V(0, -0.05, 0.02)], ['Front', V(-0.30, 0.02, 0.05)], ['Pack', V(0.33, 0.16, -0.02)], ['Core', V(0.05, -0.02, 0.17)], ['Joint_L', V(0.09, 0, 0.03)]].map(([n, v]) => project(bits[n].group.localToWorld(v))),
  };
  /** The five places around the agent on the bench. */
  const SLOTS = [[-1.62, 0.02], [-1.42, 1.22], [0, 2.06], [1.42, 1.22], [1.62, 0.02]];
  /** Which of the named pieces are in place, while the agent is being built. */
  const built = (n) => state.p >= BUILD + 1 || (state.p > BUILD && turnOf(clamp((state.p - BUILD - 0.05) / 0.87, 0, 1), PIECES[n].order) >= 0.995);
  renderer.compile(scene, camera);
  return { state, job, mods, bits, COUNT, SLOTS, draw, resize, project, anchors, built, write, renderer, scene, camera, parts, STEPS, STOPS };
}
