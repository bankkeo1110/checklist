// Every 3D model in the sky game, built from primitives (no files to download).
// The plane looks towards -z; foes look towards +z (at the plane).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FoeKind, ItemKind } from '@/lib/sky/sim';

type V3 = [number, number, number];
const mats = new Map<string, THREE.Material>();
export function mat(color: string, glow = 0): THREE.Material {
  const k = `${color}|${glow}`;
  let m = mats.get(k);
  if (!m) mats.set(k, m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, emissive: color, emissiveIntensity: glow }));
  return m;
}
/** Matte, for wide flat tops that would mirror the low sun. */
const matte = (color: string) => { const k = `matte${color}`; if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color })); return mats.get(k)!; };
const geos = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(k: string, make: () => T): T {
  if (!geos.has(k)) geos.set(k, make());
  return geos.get(k) as T;
}
const ball = () => geo('ball', () => new THREE.SphereGeometry(1, 20, 14));
const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const cone = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 16));
const tube = () => geo('tube', () => new THREE.CylinderGeometry(1, 1, 1, 18));
const ring = (t: number) => geo(`ring${t}`, () => new THREE.TorusGeometry(1, t, 10, 32));

function part(to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) {
  const o = new THREE.Mesh(g, m);
  o.position.set(...p); o.rotation.set(...r);
  if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
  to.add(o);
  return o;
}
/** A flat slab cut from a 2D outline, lying in the xz plane: wings and fins. */
function slab(key: string, pts: [number, number][], h = 0.12) {
  return geo(key, () => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2); // outline +y becomes forward (-z)
    return g;
  });
}
const glowMat = (color: string, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

export interface Plane { root: THREE.Group; prop?: THREE.Object3D; flames: THREE.Mesh[]; scarf?: THREE.Object3D }

/** The pilot is an orange cat in goggles, seen from behind. */
function pilot(to: THREE.Object3D, p: V3) {
  const g = new THREE.Group(); g.position.set(...p); to.add(g);
  const fur = mat('#f59a3c');
  part(g, ball(), fur, [0, 0.35, 0], [0.4, 0.37, 0.38]);
  for (const s of [-1, 1]) part(g, cone(), fur, [s * 0.24, 0.74, 0], [0.13, 0.28, 0.1], [0, 0, -s * 0.25]);
  part(g, ring(0.16), mat('#5b3a29'), [0, 0.4, 0], [0.39, 0.39, 0.6], [Math.PI / 2, 0, 0]);
  part(g, ball(), mat('#d9443f'), [0, 0.05, 0.02], [0.33, 0.15, 0.33]);
  const scarf = new THREE.Group(); scarf.position.set(0.1, 0.08, 0.25); g.add(scarf);
  part(scarf, box(), mat('#d9443f'), [0, 0, 0.45], [0.2, 0.06, 0.9]);
  return scarf;
}

export function buildPlane(form: 0 | 1 | 2): Plane {
  const root = new THREE.Group(), flames: THREE.Mesh[] = [];
  const flame = (x: number, y: number, z: number, r: number, len: number, color: string) => {
    flames.push(part(root, geo('flame', () => { const c = new THREE.ConeGeometry(1, 1, 14, 1, true); c.translate(0, 0.5, 0); return c; }), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide }), [x, y, z], [r, len, r], [Math.PI / 2, 0, 0]));
    part(root, ball(), glowMat('#ffffff', 0.8), [x, y, z], r * 0.6);
  };
  if (form === 0) {
    const teal = mat('#1fb5a8'), cream = mat('#fff1d0'), dark = mat('#26324d');
    part(root, geo('fus0', () => new THREE.CylinderGeometry(0.62, 0.22, 3.6, 18)), teal, [0, 0, 0.35], 1, [-Math.PI / 2, 0, 0]);
    part(root, ball(), cream, [0, 0, -1.45], [0.66, 0.66, 0.5]);
    part(root, slab('wing0', [[-3.3, -0.35], [-3.5, 0.1], [-3, 0.5], [0, 0.75], [3, 0.5], [3.5, 0.1], [3.3, -0.35], [0, -0.6]]), teal, [0, -0.15, -0.35]);
    for (const s of [-1, 1]) {
      part(root, box(), cream, [s * 2.55, -0.04, -0.35], [0.34, 0.16, 0.94]);
      part(root, box(), mat('#ff8a3d'), [s * 2.1, -0.04, -0.35], [0.2, 0.15, 1]);
    }
    part(root, slab('tail0', [[-1.25, -0.25], [-1.1, 0.25], [0, 0.45], [1.1, 0.25], [1.25, -0.25]], 0.08), teal, [0, 0.05, 1.85]);
    part(root, slab('fin0', [[0, -0.35], [1.05, -0.4], [1, 0.05], [0, 0.55]], 0.08), mat('#ff8a3d'), [0.04, 0.1, 1.85], 1, [0, 0, Math.PI / 2]);
    part(root, ring(0.2), dark, [0, 0.52, 0.05], [0.42, 0.55, 0.5], [Math.PI / 2, 0, 0]);
    const prop = new THREE.Group(); prop.position.z = -2; root.add(prop);
    part(prop, cone(), mat('#ff8a3d'), [0, 0, -0.1], [0.22, 0.45, 0.22], [-Math.PI / 2, 0, 0]);
    part(prop, box(), dark, [0, 0, 0], [0.18, 2.5, 0.06]);
    part(prop, geo('disc', () => new THREE.CircleGeometry(1.25, 28)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0]);
    return { root, prop, flames, scarf: pilot(root, [0, 0.42, 0.1]) };
  }
  if (form === 1) {
    const red = mat('#e4473f'), white = mat('#f7f4ee'), dark = mat('#2b3350');
    part(root, geo('fus1', () => new THREE.CylinderGeometry(0.5, 0.55, 3.2, 18)), white, [0, 0, 0.3], 1, [-Math.PI / 2, 0, 0]);
    part(root, cone(), red, [0, 0, -2.3], [0.5, 2, 0.5], [-Math.PI / 2, 0, 0]);
    part(root, slab('wing1', [[0, 1.6], [0.5, 1.2], [3, -1], [3, -1.5], [0, -1.1], [-3, -1.5], [-3, -1], [-0.5, 1.2]]), red, [0, -0.1, 0.3]);
    for (const s of [-1, 1]) {
      part(root, slab('fin1', [[0, -0.6], [1.2, -0.8], [1.2, -0.35], [0, 0.6]], 0.08), white, [s * 0.75, 0.1, 1.4], 1, [0, 0, Math.PI / 2 - s * 0.3]);
      part(root, tube(), dark, [s * 0.62, -0.05, 1.3], [0.36, 1.5, 0.36], [Math.PI / 2, 0, 0]);
      part(root, tube(), white, [s * 2.5, -0.3, 0.9], [0.13, 1.6, 0.13], [Math.PI / 2, 0, 0]);
      part(root, cone(), mat('#ffcf4a'), [s * 2.5, -0.3, -0.1], [0.13, 0.4, 0.13], [-Math.PI / 2, 0, 0]);
      flame(s * 0.62, -0.05, 2.05, 0.3, 1.9, '#ff9a3d');
    }
    const scarf = pilot(root, [0, 0.4, -0.2]);
    return { root, flames, scarf };
  }
  const white = mat('#eef2ff'), gold = mat('#ffc83d', 0.15), violet = mat('#6b4fe0'), cyan = mat('#5ff2ff', 1.4);
  part(root, ball(), white, [0, 0, -0.1], [0.95, 0.55, 2.5]);
  part(root, ball(), new THREE.MeshStandardMaterial({ color: '#8fe9ff', transparent: true, opacity: 0.38, roughness: 0.1 }), [0, 0.5, -0.45], [0.66, 0.72, 0.95]);
  pilot(root, [0, 0.3, -0.4]);
  part(root, slab('wing2', [[0, 1.3], [1.2, 0.5], [3.4, 1.2], [2.9, -1.1], [1.1, -1], [0, -1.4], [-1.1, -1], [-2.9, -1.1], [-3.4, 1.2], [-1.2, 0.5]]), violet, [0, -0.12, 0.6]);
  for (const s of [-1, 1]) {
    part(root, box(), cyan, [s * 2.2, 0.06, 0.5], [1.3, 0.06, 0.12], [0, s * 0.25, 0]);
    part(root, tube(), gold, [s * 1.35, 0, 1.2], [0.42, 1.5, 0.42], [Math.PI / 2, 0, 0]);
    part(root, ring(0.12), cyan, [s * 1.35, 0, 1.95], 0.4);
    flame(s * 1.35, 0, 1.95, 0.36, 2.6, '#4fd8ff');
  }
  part(root, ring(0.07), gold, [0, 0, 0.3], [1.25, 0.8, 1]);
  flame(0, 0, 2.2, 0.42, 3.2, '#b08bff');
  return { root, flames };
}

function starGeo() {
  return geo('star', () => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.45 : 1, a = (i * Math.PI) / 5 + Math.PI / 2;
      if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.16, bevelSegments: 2 });
    g.translate(0, 0, -0.1);
    return g;
  });
}

export function buildItem(kind: ItemKind): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'star') { part(g, starGeo(), mat('#ffd23f', 0.45), [0, 0, 0], 0.72); return g; }
  if (kind === 'portal') {
    part(g, ring(0.13), mat('#b48bff', 1), [0, 0, 0], 3.1);
    part(g, ring(0.06), mat('#6ff0ff', 1.4), [0, 0, 0], 2.55);
    const swirl = part(g, geo('swirl', () => new THREE.CircleGeometry(2.6, 40)), new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xy / 2.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float t;
        void main(){ float r = length(p), a = atan(p.y, p.x);
          float s = .5 + .5 * sin(a * 3. + r * 9. - t * 5.);
          vec3 c = mix(vec3(.12,.05,.4), vec3(.55,.35,1.), s) + vec3(.7,1.,1.) * pow(max(0., 1. - r), 3.) * 1.6;
          gl_FragColor = vec4(c, .92); }`,
    }), [0, 0, 0]);
    swirl.name = 'swirl';
    return g;
  }
  // the other specials float inside a bubble so they read as gifts, whatever the sky colour
  const tint = { boost: '#ff7a2f', core: '#4fd8ff', heart: '#ff5b86' }[kind];
  part(g, ball(), new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.35, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }), [0, 0, 0], 1.8);
  part(g, ring(0.05), mat('#ffffff', 0.7), [0, 0, 0], 1.95);
  if (kind === 'boost') {
    for (const y of [0.35, -0.45]) for (const s of [-1, 1]) part(g, box(), mat('#fff3c4', 0.8), [s * 0.36, y, 0], [1.05, 0.34, 0.34], [0, 0, -s * 0.8]);
  } else if (kind === 'heart') {
    const m = mat('#ff2f63', 0.5);
    for (const s of [-1, 1]) part(g, ball(), m, [s * 0.36, 0.25, 0], [0.5, 0.5, 0.35]);
    part(g, cone(), m, [0, -0.42, 0], [0.78, 1.05, 0.33], [Math.PI, 0, 0]);
  } else {
    part(g, geo('gem', () => new THREE.OctahedronGeometry(1)), mat('#c9fbff', 0.7), [0, 0, 0], [0.75, 1.1, 0.75]);
    part(g, ring(0.09), mat('#ffc83d', 0.5), [0, 0, 0], 1.15, [1.2, 0.3, 0]);
  }
  return g;
}

/** Striped balloon carrying a spiky bomb. */
export function buildMine(): THREE.Group {
  const g = new THREE.Group();
  part(g, ball(), mat('#fff1d0'), [0, 1.5, 0], [1.25, 1.35, 1.25]);
  part(g, geo('stripe', () => new THREE.SphereGeometry(1.02, 20, 6, 0, Math.PI * 2, 1.15, 0.75)), mat('#f0604d'), [0, 1.5, 0], [1.25, 1.35, 1.25]);
  part(g, tube(), mat('#5b3a29'), [0, -0.1, 0], [0.05, 0.9, 0.05]);
  part(g, ball(), mat('#2b2f45'), [0, -0.85, 0], 0.62);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    part(g, cone(), mat('#ff4d3d', 0.5), [Math.cos(a) * 0.68, -0.85 + Math.sin(a) * 0.68, 0], [0.15, 0.4, 0.15], [0, 0, a - Math.PI / 2]);
  }
  return g;
}

export function buildMissile(): THREE.Group {
  const g = new THREE.Group();
  part(g, tube(), mat('#f7f4ee'), [0, 0, 0], [0.16, 1.2, 0.16], [Math.PI / 2, 0, 0]);
  part(g, cone(), mat('#e4473f', 0.3), [0, 0, -0.8], [0.17, 0.45, 0.17], [-Math.PI / 2, 0, 0]);
  for (const r of [0, Math.PI / 2]) part(g, box(), mat('#e4473f'), [0, 0, 0.5], [0.75, 0.05, 0.3], [0, 0, r]);
  part(g, ball(), glowMat('#ffb347'), [0, 0, 0.8], [0.22, 0.22, 0.6]);
  return g;
}

export function buildShot(): THREE.Group {
  const g = new THREE.Group();
  part(g, ball(), mat('#fff0a0', 1), [0, 0, 0.35], 0.5);
  part(g, ball(), new THREE.MeshBasicMaterial({ color: '#ff3d14', transparent: true, opacity: 0.82, depthWrite: false }), [0, 0, 0], 0.85);
  part(g, ball(), new THREE.MeshBasicMaterial({ color: '#c4161c', transparent: true, opacity: 0.35, depthWrite: false }), [0, 0, -0.3], 1.2);
  return g;
}

/** animate(t) moves the parts; `tail` is the dragon's body, which skyScene trails behind its head. */
export interface FoeModel { root: THREE.Group; animate: (t: number) => void; tail?: THREE.Object3D[] }

function eye(to: THREE.Object3D, p: V3, r: number, iris = '#ffe14a') {
  part(to, ball(), mat(iris, 0.9), p, r);
  part(to, ball(), mat('#1a1022'), [p[0] * 0.94, p[1], p[2] + r * 0.62], [r * 0.32, r * 0.62, r * 0.5]);
}

function ptero(): FoeModel {
  const root = new THREE.Group(), skin = mat('#c2683a'), belly = mat('#ffd9a0'), web = mat('#e8925a');
  part(root, ball(), skin, [0, 0, 0], [0.75, 0.65, 1.4]);
  part(root, ball(), belly, [0, -0.2, 0.2], [0.6, 0.5, 1.15]);
  const head = new THREE.Group(); head.position.set(0, 0.7, 1.35); root.add(head);
  part(head, ball(), skin, [0, 0, 0], [0.5, 0.46, 0.6]);
  part(head, cone(), mat('#ffb63d'), [0, -0.05, 1.1], [0.26, 1.6, 0.26], [Math.PI / 2, 0, 0]);
  part(head, cone(), mat('#d9443f'), [0, 0.55, -0.6], [0.2, 1.5, 0.35], [-0.9, 0, 0]);
  for (const s of [-1, 1]) eye(head, [s * 0.34, 0.16, 0.36], 0.19);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group(); w.position.set(s * 0.5, 0.2, 0); root.add(w);
    const m = part(w, slab('pwing', [[0, 0.7], [2, 1.3], [4.3, 0.3], [3, 0], [2.4, -0.8], [1.5, -0.4], [0.8, -1.1], [0, -0.8]], 0.06), web, [0, 0, 0]);
    m.scale.x = s;
    part(w, tube(), skin, [s * 1.1, 0.05, -0.95], [0.11, 2.3, 0.11], [0, s * 0.25, Math.PI / 2]);
    return { w, s };
  });
  return { root, animate: (t) => { for (const { w, s } of wings) w.rotation.z = s * (0.15 + Math.sin(t * 7) * 0.6); head.rotation.x = Math.sin(t * 3.5) * 0.15; } };
}

function dragon(): FoeModel {
  const root = new THREE.Group(), red = mat('#d8362f'), gold = mat('#ffc23d', 0.15), cream = mat('#ffe9bd');
  const head = new THREE.Group(); root.add(head);
  part(head, ball(), red, [0, 0.1, 0], [1.35, 1.15, 1.5]);
  part(head, ball(), red, [0, -0.1, 1.5], [0.9, 0.6, 1.1]);
  for (const s of [-1, 1]) {
    part(head, ball(), mat('#8e1f22'), [s * 0.36, 0.28, 2.4], 0.15);
    eye(head, [s * 0.72, 0.72, 0.95], 0.4);
    part(head, box(), gold, [s * 0.75, 1.2, 1], [0.8, 0.16, 0.25], [0, 0, s * 0.45]);
    part(head, cone(), cream, [s * 0.75, 1.65, -0.5], [0.24, 1.9, 0.24], [-0.7, 0, -s * 0.35]);
    part(head, cone(), cream, [s * 1.05, 1.9, -1], [0.14, 0.9, 0.14], [-0.2, 0, -s * 1]);
    part(head, cone(), gold, [s * 1.45, 0, -0.4], [0.4, 1.7, 0.2], [0, 0, -s * 1.9]);
    part(head, tube(), gold, [s * 1.45, -0.1, 2.3], [0.06, 2, 0.06], [0.3, 0, s * 1.2]);
    part(head, cone(), mat('#ffffff'), [s * 0.45, -0.62, 2.1], [0.13, 0.45, 0.13], [Math.PI, 0, 0]);
  }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.45, 0.4); head.add(jaw);
  part(jaw, ball(), red, [0, -0.2, 1], [0.75, 0.3, 1.1]);
  part(jaw, ball(), mat('#ff8a3d', 0.8), [0, 0, 1], [0.5, 0.15, 0.85]);
  part(jaw, cone(), gold, [0, -0.7, 1.4], [0.3, 0.9, 0.2], [Math.PI, 0, 0]);
  const tail = Array.from({ length: 16 }, (_, i) => {
    const s = new THREE.Group(), r = 1.15 * (1 - i / 18) * (i ? 1 : 0.9);
    part(s, ball(), i % 2 ? mat('#b92a2a') : red, [0, 0, 0], [r, r, r * 1.15]);
    part(s, ball(), cream, [0, -r * 0.35, 0], [r * 0.75, r * 0.75, r]);
    part(s, cone(), gold, [0, r * 1.15, 0], [r * 0.25, r * 0.9, r * 0.5], [-0.4, 0, 0]);
    if (i === 3 || i === 9) for (const k of [-1, 1]) part(s, cone(), gold, [k * r, -r * 0.8, 0.3], [0.22, 1.3, 0.22], [Math.PI - 0.5, 0, k * 0.4]);
    if (i === 15) part(s, cone(), gold, [0, 0, -1], [0.5, 2, 0.16], [-Math.PI / 2, 0, 0]);
    return s;
  });
  return { root, tail, animate: (t) => { jaw.rotation.x = 0.15 + Math.max(0, Math.sin(t * 3.4)) * 0.45; head.rotation.z = Math.sin(t * 1.7) * 0.12; } };
}

function monster(): FoeModel {
  const root = new THREE.Group(), fluff = mat('#5a4a86'), dark = mat('#41346a');
  part(root, blobGeo(3), fluff, [0, 0, 0], [2.6, 2.2, 2]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    part(root, blobGeo(i), i % 2 ? fluff : dark, [Math.cos(a) * 2.2, Math.sin(a) * 1.6 - 0.2, -0.3], 0.95 + (i % 3) * 0.2);
  }
  for (const s of [-1, 1]) {
    eye(root, [s * 0.95, 0.55, 1.6], 0.68, '#7dffb0');
    part(root, box(), mat('#2b2147'), [s * 0.95, 1.3, 2], [1.3, 0.26, 0.3], [0, 0, s * 0.35]);
    part(root, cone(), mat('#ffd23f', 0.4), [s * 1.35, 2.5, 0], [0.36, 1.5, 0.36], [0, 0, -s * 0.4]);
  }
  part(root, ball(), mat('#2b1238'), [0, -0.7, 1.7], [1.05, 0.5, 0.35]);
  for (let i = -2; i <= 2; i++) part(root, cone(), mat('#ffffff'), [i * 0.38, -0.45, 2.02], [0.16, 0.36, 0.1], [Math.PI, 0, 0]);
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 2.5, -0.2, 0.4); root.add(a);
    part(a, blobGeo(5), dark, [s * 0.9, 0, 0.3], [1, 0.7, 0.7]);
    part(a, ball(), fluff, [s * 1.9, 0.2, 0.6], 0.75);
    for (let i = -1; i <= 1; i++) part(a, cone(), mat('#ffd23f', 0.3), [s * 2.35, 0.2 + i * 0.4, 1], [0.14, 0.55, 0.14], [1.2, 0, -s * 0.6]);
    return { a, s };
  });
  return {
    root, animate: (t) => {
      root.scale.set(1 + Math.sin(t * 3) * 0.04, 1 - Math.sin(t * 3) * 0.04, 1);
      for (const { a, s } of arms) a.rotation.z = s * Math.sin(t * 2.6) * 0.5;
    },
  };
}

export const buildFoe: Record<FoeKind, () => FoeModel> = { ptero, dragon, monster };

/** A cauliflower puff: the shape every cloud is made of. */
export function blobGeo(seed: number): THREE.BufferGeometry {
  seed %= 4;
  return geo(`blob${seed}`, () => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, 5);
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-3);
    // round bumps spread over the ball (golden spiral), each a different size
    const bumps = Array.from({ length: 17 }, (_, i) => {
      const y = 1 - ((i + 0.5) / 17) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4 + seed * 1.7;
      return { d: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), w: 0.62 + 0.16 * Math.sin(i * 5.1 + seed * 2.3) };
    });
    const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(), round: THREE.Vector3[] = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); round.push(v.clone());
      let h = 0;
      for (const b of bumps) { const k = v.angleTo(b.d) / b.w; if (k < 1) h = Math.max(h, Math.sqrt(1 - k * k) * b.w); }
      v.multiplyScalar(0.74 + h * 0.42);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal as THREE.BufferAttribute; // half-way to a plain ball: soft, not rocky
    for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).add(round[i].multiplyScalar(0.7)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return g;
  });
}

export function buildIsland(seed: number): THREE.Group {
  const g = new THREE.Group();
  part(g, geo('rock', () => new THREE.ConeGeometry(1, 1.3, 9, 3)), mat('#8a5f78'), [0, -4.2, 0], [6, 6.4, 6], [Math.PI, seed, 0]);
  part(g, geo('turf', () => new THREE.CylinderGeometry(1, 0.94, 1, 9)), matte('#6cc05c'), [0, 0.2, 0], [6.1, 0.9, 6.1], [0, -seed, 0]);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + seed, r = 1.5 + (i % 3) * 1.4;
    part(g, tube(), mat('#7a4b35'), [Math.cos(a) * r, 1.1, Math.sin(a) * r], [0.14, 1, 0.14]);
    part(g, blobGeo(i), mat(['#4fa65a', '#f3a5b8', '#66b765'][(i + seed) % 3]), [Math.cos(a) * r, 2.2, Math.sin(a) * r], 1 + (i % 2) * 0.35);
  }
  part(g, box(), mat('#fff1d0'), [0.3, 1.4, 0.4], [1.7, 1.6, 1.5]);
  part(g, geo('roof', () => new THREE.ConeGeometry(1, 1, 4)), mat('#e4604d'), [0.3, 2.8, 0.4], [1.6, 1.3, 1.5], [0, Math.PI / 4, 0]);
  return g;
}

export function buildAirship(): THREE.Group {
  const g = new THREE.Group();
  part(g, ball(), mat('#f4dfc0'), [0, 0, 0], [3, 3, 7]);
  for (const z of [-3, 0, 3]) part(g, ring(0.07), mat('#e07a5f'), [0, 0, z], 3.02 * Math.sqrt(1 - (z / 7) ** 2));
  part(g, box(), mat('#7a4b35'), [0, -3.4, 0], [1.3, 1, 3.6]);
  for (const r of [0, 1, 2, 3]) part(g, slab('afin', [[0, -1], [2.6, -1.6], [2.4, 0.2], [0, 1.6]]), mat('#e07a5f'), [0, 0, 5.6], 1.1, [0, 0, (r * Math.PI) / 2 + Math.PI / 4]);
  return g;
}

// ── planets ────────────────────────────────────────────────────────────────
interface PlanetLook { cols: string[]; bands?: boolean; size: number; ring?: string; tilt?: number }
const LOOKS: PlanetLook[] = [
  { cols: ['#9b938c', '#6f6862', '#c2bab0'], size: 6 },
  { cols: ['#e8c27a', '#d39a4c', '#f7e2ae'], size: 9, bands: true },
  { cols: ['#2f7fd6', '#4fae5c', '#ffffff'], size: 10 },
  { cols: ['#cf5f3a', '#9c3d27', '#eba077'], size: 8 },
  { cols: ['#e3b98d', '#b9774f', '#fbe8cf'], size: 17, bands: true },
  { cols: ['#ecd6a0', '#cfa96a', '#fff2cf'], size: 13, bands: true, ring: '#f0d9a8', tilt: 0.45 },
  { cols: ['#9fe6e8', '#7fd0dc', '#d4fbfa'], size: 11, bands: true, ring: '#bfeef2', tilt: 1.45 },
  { cols: ['#3f63e0', '#2a43b0', '#8db2ff'], size: 11, bands: true },
];

function planetTexture(l: PlanetLook, seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d')!;
  let s = seed * 97 + 13;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.fillStyle = l.cols[0]; x.fillRect(0, 0, 512, 256);
  if (l.bands) {
    for (let i = 0; i < 26; i++) {
      x.globalAlpha = 0.25 + r() * 0.4; x.fillStyle = l.cols[1 + (i % 2)];
      const y = r() * 256, h = 3 + r() * 16, k = 1 + Math.floor(r() * 3), a = r() * 5;
      x.beginPath(); x.moveTo(0, y);
      for (let u = 0; u <= 512; u += 16) x.lineTo(u, y + Math.sin((u / 512) * Math.PI * 2 * k) * a);
      for (let u = 512; u >= 0; u -= 16) x.lineTo(u, y + h + Math.sin((u / 512) * Math.PI * 2 * k) * a);
      x.fill();
    }
    if (seed === 4) { x.globalAlpha = 0.9; x.fillStyle = '#c4492e'; x.beginPath(); x.ellipse(300, 165, 34, 18, 0, 0, 7); x.fill(); }
  } else {
    for (let i = 0; i < 90; i++) {
      x.globalAlpha = 0.35 + r() * 0.5; x.fillStyle = l.cols[seed === 2 ? 1 : 1 + (i % 2)];
      const u = r() * 512, v = 40 + r() * 176, w = 6 + r() * (seed === 2 ? 34 : 20);
      for (const o of [-512, 0, 512]) { x.beginPath(); x.ellipse(u + o, v, w, w * 0.6, r(), 0, 7); x.fill(); }
    }
    if (seed === 2 || seed === 3) { x.globalAlpha = 0.95; x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 16); x.fillRect(0, 238, 512, 18); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const planets = new Map<number, THREE.Group>();
export function planetSize(i: number) { return LOOKS[i].size; }
export function buildPlanet(i: number): THREE.Group {
  const old = planets.get(i);
  if (old) return old;
  const l = LOOKS[i], g = new THREE.Group(), tex = planetTexture(l, i);
  const body = part(g, geo('planet', () => new THREE.SphereGeometry(1, 48, 32)), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.22 }), [0, 0, 0], l.size);
  body.name = 'body';
  part(g, ball(), new THREE.ShaderMaterial({ // soft atmosphere rim
    transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(l.cols[2]) } },
    vertexShader: 'varying float f; void main(){ vec3 n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position,1.); f = max(0., dot(n, normalize(m.xyz))); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying float f; uniform vec3 c; void main(){ gl_FragColor = vec4(c, pow(f, 1.6) * 1.1); }',
  }), [0, 0, 0], l.size * 1.12);
  if (l.ring) for (const [a, b, o] of [[1.35, 1.7, 0.75], [1.78, 2.15, 0.5]]) {
    part(g, geo(`pring${a}`, () => new THREE.RingGeometry(a, b, 72)), new THREE.MeshBasicMaterial({ color: l.ring, side: THREE.DoubleSide, transparent: true, opacity: i === 6 ? o * 0.5 : o }), [0, 0, 0], l.size, [Math.PI / 2 - 0.35, 0, 0]);
  }
  g.rotation.z = l.tilt ?? 0.2;
  planets.set(i, g);
  return g;
}

export function buildGalaxy(): THREE.Points {
  const N = 9000, p = new Float32Array(N * 3), c = new Float32Array(N * 3), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 1.6) * 60, arm = ((i % 4) * Math.PI) / 2, a = arm + r * 0.09 + (Math.random() - 0.5) * (0.9 - r / 110);
    p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = (Math.random() - 0.5) * 7 * Math.exp(-r / 16); p[i * 3 + 2] = Math.sin(a) * r;
    col.setHSL(r < 13 ? 0.11 : 0.6 + Math.random() * 0.22, 0.85, r < 13 ? 0.6 : 0.4 + Math.random() * 0.25);
    c.set([col.r, col.g, col.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
}
