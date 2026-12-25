// Every 3D model in the sky game, built from primitives (no files to download).
// Foes look towards +z (at the plane). The child's planes live in skyPlanes.ts.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { FoeKind, ItemKind } from '@/lib/sky/sim';

const HALF = Math.PI / 2;
export type V3 = [number, number, number];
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
export function geo<T extends THREE.BufferGeometry>(k: string, make: () => T): T {
  if (!geos.has(k)) geos.set(k, make());
  return geos.get(k) as T;
}
export const ball = () => geo('ball', () => new THREE.SphereGeometry(1, 20, 14));
export const box = () => geo('box', () => new THREE.BoxGeometry(1, 1, 1));
export const cone = () => geo('cone', () => new THREE.ConeGeometry(1, 1, 16));
export const tube = () => geo('tube', () => new THREE.CylinderGeometry(1, 1, 1, 18));
export const ring = (t: number) => geo(`ring${t}`, () => new THREE.TorusGeometry(1, t, 10, 32));

export function part(to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0]) {
  const o = new THREE.Mesh(g, m);
  o.position.set(...p); o.rotation.set(...r);
  if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
  to.add(o);
  return o;
}
/** A flat slab cut from a 2D outline, lying in the xz plane: wings and fins. */
export function slab(key: string, pts: [number, number][], h = 0.12) {
  return geo(key, () => {
    const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1 });
    g.rotateX(-Math.PI / 2); // outline +y becomes forward (-z)
    return g;
  });
}
const glowMat = (color: string, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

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

/** A flat-shaded skin stretched over cross-sections: every hull, wing and blade is one of these. */
export function loft(key: string, rings: () => V3[][]): THREE.BufferGeometry {
  return geo(`loft-${key}`, () => {
    const r = rings(), v: number[] = [], tri = (...p: V3[]) => p.forEach((q) => v.push(...q)), n = r[0].length;
    for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, [a, b, c, d] = [r[i][k], r[i][j], r[i + 1][j], r[i + 1][k]];
      tri(a, b, c); tri(a, c, d);
    }
    for (const e of [r[0], r[r.length - 1]]) for (let k = 1; k + 1 < n; k++) tri(e[0], e[k], e[k + 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    return g;
  });
}
/** Painted metal. Two-sided, so a mirrored wing or either winding is lit the right way. */
export function armor(color: string): THREE.Material {
  const k = `armor${color}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.46, side: THREE.DoubleSide, flatShading: true }));
  return mats.get(k)!;
}

// ── surfaces with detail drawn in the shader, so there is still nothing to download ──
/** `code` edits diffuseColor / roughnessFactor and may use vObj, the point on the untouched model. */
function detail(m: THREE.MeshStandardMaterial, key: string, code: string) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj; float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.7, 78.2))) * 4375.5); }')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ ${code} }`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
let env: THREE.Texture | null = null;
/** What polished metal reflects; set once per renderer, before the first frame. */
export function setReflections(t: THREE.Texture | null) {
  env = t;
  for (const [k, m] of mats) if (k.startsWith('metal')) { (m as THREE.MeshStandardMaterial).envMap = t; m.needsUpdate = true; }
}
/** Aircraft skin: reflective, riveted panels with worn edges. */
export function metal(color: string): THREE.Material {
  const k = `metal${color}`;
  if (!mats.has(k)) mats.set(k, detail(new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.36, side: THREE.DoubleSide, flatShading: true, envMap: env, envMapIntensity: 1.15 }), 'metal', `
    vec3 gn = abs(normalize(cross(dFdx(vObj), dFdy(vObj))));
    vec2 q = (gn.y > gn.x && gn.y > gn.z ? vObj.zx : gn.x > gn.z ? vObj.zy : vObj.yx) / vec2(.95, .5);
    vec2 wd = fwidth(q); q.x += hsh(vec2(floor(q.y), 3.)) * .9;
    vec2 cell = floor(q), f = abs(fract(q) - .5) * 2.; float far = 1. - smoothstep(.1, .5, max(wd.x, wd.y));
    float seam = max(smoothstep(.955, .985, f.x), smoothstep(.93, .97, f.y)) * far, rivet = (1. - smoothstep(.05, .09, length(f - .8))) * far, tone = hsh(cell);
    diffuseColor.rgb *= (.92 + .15 * tone) * (1. - seam * .42);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8), rivet * .22);
    roughnessFactor = clamp(roughnessFactor + (tone - .5) * .22 + seam * .3, .1, 1.);`));
  return mats.get(k)!;
}
/** Beast skin: overlapping scales, darker between them. */
export function hide(color: string): THREE.Material {
  const k = `hide${color}`;
  if (!mats.has(k)) mats.set(k, detail(new THREE.MeshStandardMaterial({ color, metalness: 0.12, roughness: 0.5 }), 'hide', `
    vec2 q = vec2(atan(vObj.x, vObj.y) * 3.2, vObj.z * 6.5); q.x += mod(floor(q.y), 2.) * .5;
    vec2 cell = floor(q), f = fract(q) - .5; float d = length(f * vec2(1., .9) + vec2(0., .18)), far = 1. - smoothstep(.25, .8, max(fwidth(q.y), fwidth(vObj.z * 6.5)));
    float edge = smoothstep(.36, .56, d) * far, tone = hsh(cell);
    diffuseColor.rgb *= (.78 + .36 * tone) * (1. - edge * .55); diffuseColor.rgb += (1. - smoothstep(0., .3, d)) * .07 * far;
    roughnessFactor = mix(roughnessFactor, .85, edge);`));
  return mats.get(k)!;
}

export type Who = 'pilot' | 'mom' | 'dad';
const GEAR: Record<Who, [helmet: string, stripe: string, suit: string]> = { pilot: ['#2c3347', '#ff4a2e', '#3b4254'], mom: ['#e8437f', '#ffffff', '#4a3350'], dad: ['#2563c9', '#ffd23f', '#2b3a55'] };
/** Head and shoulders of somebody in a flight helmet; `whole` adds arms and legs. Faces -z. */
export function buildAviator(who: Who, whole = false): THREE.Group {
  const g = new THREE.Group(), [shell, stripe, suit] = GEAR[who], dark = mat('#1b2030');
  part(g, ball(), mat(shell), [0, 0.35, 0.02], [0.36, 0.37, 0.4]);
  part(g, box(), mat(stripe), [0, 0.7, 0.04], [0.11, 0.06, 0.52]);
  part(g, box(), mat(stripe), [0, 0.42, 0.41], [0.11, 0.5, 0.05]);
  part(g, ball(), new THREE.MeshStandardMaterial({ color: who === 'mom' ? '#ffcf5a' : '#39c4ff', metalness: 0.5, roughness: 0.15 }), [0, 0.36, -0.14], [0.31, 0.2, 0.3]);
  part(g, ball(), dark, [0, 0.14, -0.27], [0.17, 0.13, 0.17]);
  part(g, ball(), mat(suit), [0, -0.16, 0.02], [0.46, 0.28, 0.32]);
  for (const s of [-1, 1]) {
    part(g, tube(), dark, [s * 0.36, 0.33, 0.02], [0.13, 0.08, 0.13], [0, 0, HALF]);
    if (!whole) continue;
    part(g, tube(), mat(suit), [s * 0.52, 0.2, 0], [0.1, 0.75, 0.1], [0, 0, -s * 0.35]);
    part(g, ball(), dark, [s * 0.66, 0.58, 0], 0.12);
    part(g, tube(), mat(suit), [s * 0.17, -0.95, 0], [0.14, 0.85, 0.14], [0, 0, s * 0.08]);
    part(g, box(), dark, [s * 0.2, -1.42, -0.07], [0.22, 0.17, 0.4]);
  }
  if (whole) part(g, box(), mat(suit), [0, -0.4, 0], [0.62, 0.55, 0.38]);
  if (who === 'mom') part(g, ball(), mat('#4a2a1c'), [0, 0, 0.42], [0.13, 0.34, 0.13]); // ponytail, seen from behind
  return g;
}

/** A pill with somebody's name on it. */
export function buildTag(text: string, bg: string): THREE.Sprite {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, font = '900 52px system-ui, sans-serif';
  x.font = font;
  c.width = Math.ceil(x.measureText(text).width) + 56; c.height = 80; // resizing resets the context
  x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = bg; x.beginPath(); x.roundRect(3, 3, c.width - 6, 74, 37); x.fill();
  x.lineWidth = 5; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = '#ffffff'; x.fillText(text, c.width / 2, 43);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  s.scale.set((0.62 * c.width) / 80, 0.62, 1); s.renderOrder = 9;
  return s;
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
          gl_FragColor = vec4(pow(c, vec3(2.2)), .92);
          #include <colorspace_fragment>
        }`,
    }), [0, 0, 0]);
    swirl.name = 'swirl';
    return g;
  }
  if (kind === 'mom' || kind === 'dad') { // drifting down under a parachute, waving to be picked up
    const man = buildAviator(kind, true), main = kind === 'mom' ? '#e8437f' : '#2563c9'; man.rotation.y = Math.PI; man.scale.setScalar(1.5); g.add(man);
    part(g, geo('canopy', () => new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, 1.35)), new THREE.MeshStandardMaterial({ color: main, side: THREE.DoubleSide, roughness: 0.6 }), [0, 2.9, 0], [2.3, 1.5, 2.3]);
    part(g, ring(0.07), mat('#ffffff'), [0, 3.22, 0], 2.22, [HALF, 0, 0]);
    for (const s of [-1, 1]) part(g, tube(), mat('#ffffff'), [s * 1.2, 2.1, 0], [0.03, 2.9, 0.03], [0, 0, -s * 0.68]);
    const tag = buildTag(kind === 'mom' ? 'Mẹ' : 'Ba', main); tag.scale.multiplyScalar(2.4); tag.position.set(0, 5.3, 0); g.add(tag);
    return g;
  }
  if (kind === 'ammo') { // an open crate bristling with missiles
    const green = metal('#6b8f45'), lid = metal('#3a4a2a');
    part(g, box(), green, [0, -0.5, 0], [2.1, 1, 1.4]);
    for (const x of [-0.8, 0.8]) part(g, box(), lid, [x, -0.5, 0], [0.2, 1.08, 1.48]);
    part(g, box(), mat('#ffd23f', 0.6), [0, -0.5, 0.72], [0.9, 0.36, 0.05]); part(g, box(), mat('#ffd23f', 0.6), [0, -0.5, -0.72], [0.9, 0.36, 0.05]);
    for (const x of [-0.55, 0, 0.55]) for (const z of [-0.3, 0.3]) { part(g, tube(), mat('#e8ecf2'), [x, 0.3, z], [0.19, 0.9, 0.19]); part(g, cone(), mat('#ff3b2e', 0.6), [x, 0.98, z], [0.19, 0.46, 0.19]); }
    const tag = buildTag('ĐẠN', '#3f7d1f'); tag.scale.multiplyScalar(1.9); tag.position.set(0, 2.3, 0); g.add(tag); g.scale.setScalar(1.4);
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
    // the one item nobody may miss: a pillar of light and its name
    for (const w of [0.5, 0.16]) part(g, tube(), new THREE.MeshBasicMaterial({ color: '#4fd8ff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), [0, 0, 0], [w, 60, w]);
    const tag = buildTag('BIẾN HÌNH', '#0a6fb0'); tag.scale.multiplyScalar(2.2); tag.position.set(0, 3, 0); g.add(tag); g.scale.setScalar(1.35);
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

/** Fire from most foes, ink from the octopus, plasma from the saucers. */
export function buildShot(from: FoeKind): THREE.Group {
  const g = new THREE.Group(), look = { octopus: ['#d9b3ff', '#4a1282', '#1b0833'], alien: ['#eaffd0', '#3dff4f', '#0c8f3c'] }[from as string];
  if (look) {
    part(g, ball(), mat(look[0], 1), [0, 0, 0.35], 0.42);
    part(g, ball(), new THREE.MeshBasicMaterial({ color: look[1], transparent: true, opacity: 0.85, depthWrite: false }), [0, 0, 0], from === 'alien' ? [0.6, 0.6, 1.3] : 0.9);
    part(g, ball(), new THREE.MeshBasicMaterial({ color: look[2], transparent: true, opacity: 0.4, depthWrite: false }), [0, 0, -0.3], 1.2);
    return g;
  }
  part(g, ball(), mat('#fff0a0', 1), [0, 0, 0.35], 0.5);
  part(g, ball(), new THREE.MeshBasicMaterial({ color: '#ff3d14', transparent: true, opacity: 0.82, depthWrite: false }), [0, 0, 0], 0.85);
  part(g, ball(), new THREE.MeshBasicMaterial({ color: '#c4161c', transparent: true, opacity: 0.35, depthWrite: false }), [0, 0, -0.3], 1.2);
  return g;
}

/** animate(t) moves the parts; `tail` is the dragon's body, which skyScene trails behind its head. */
export interface FoeModel { root: THREE.Group; animate: (t: number) => void; tail?: THREE.Object3D[] }

function eye(to: THREE.Object3D, p: V3, r: number, iris = '#ffe14a') {
  // narrow, slanted and under a heavy brow: angry, not cute
  const s = Math.sign(p[0]) || 1;
  part(to, ball(), mat('#160b14'), p, [r * 1.25, r * 0.95, r * 0.9], [0, 0, s * 0.4]);
  part(to, ball(), mat(iris, 1.5), [p[0], p[1] - r * 0.05, p[2] + r * 0.35], [r * 1.02, r * 0.52, r * 0.7], [0, 0, s * 0.4]);
  part(to, ball(), mat('#0a0508'), [p[0] * 0.95, p[1] - r * 0.05, p[2] + r * 0.88], [r * 0.15, r * 0.46, r * 0.25]);
  part(to, box(), mat('#1f1018'), [p[0], p[1] + r * 0.72, p[2] + r * 0.45], [r * 2.5, r * 0.5, r * 1.1], [0.25, 0, s * 0.48]);
}

function ptero(): FoeModel {
  const root = new THREE.Group(), skin = hide('#7a3b2a'), belly = hide('#c99a63'), web = hide('#a8472e');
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
  const root = new THREE.Group(), red = hide('#b3221f'), gold = mat('#e8a52a', 0.25), cream = hide('#d9b888');
  const head = new THREE.Group(); root.add(head);
  part(head, ball(), red, [0, 0.1, 0], [1.35, 1.15, 1.5]);
  part(head, ball(), red, [0, -0.1, 1.5], [0.9, 0.6, 1.1]);
  for (const s of [-1, 1]) {
    part(head, ball(), mat('#8e1f22'), [s * 0.36, 0.28, 2.4], 0.15);
    eye(head, [s * 0.72, 0.72, 0.95], 0.4);
    for (let i = 0; i < 3; i++) part(head, cone(), mat('#f4e6cf'), [s * (0.28 + i * 0.2), -0.5, 2.35 - i * 0.35], [0.09, 0.42, 0.09], [Math.PI, 0, 0]);
    for (let i = 0; i < 3; i++) part(head, cone(), gold, [s * (1.2 + i * 0.1), 0.5 - i * 0.45, -0.7], [0.18, 1.1, 0.18], [-1.1, 0, -s * (0.9 + i * 0.35)]);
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
    part(s, ball(), i % 2 ? hide('#8f1a1c') : red, [0, 0, 0], [r, r, r * 1.15]);
    part(s, ball(), cream, [0, -r * 0.35, 0], [r * 0.75, r * 0.75, r]);
    part(s, cone(), gold, [0, r * 1.15, 0], [r * 0.25, r * 0.9, r * 0.5], [-0.4, 0, 0]);
    if (i === 3 || i === 9) for (const k of [-1, 1]) part(s, cone(), gold, [k * r, -r * 0.8, 0.3], [0.22, 1.3, 0.22], [Math.PI - 0.5, 0, k * 0.4]);
    if (i === 15) part(s, cone(), gold, [0, 0, -1], [0.5, 2, 0.16], [-Math.PI / 2, 0, 0]);
    return s;
  });
  return { root, tail, animate: (t) => { jaw.rotation.x = 0.15 + Math.max(0, Math.sin(t * 3.4)) * 0.45; head.rotation.z = Math.sin(t * 1.7) * 0.12; } };
}

function monster(): FoeModel {
  const root = new THREE.Group(), fluff = hide('#4a3a74'), dark = hide('#2f2450');
  part(root, blobGeo(3), fluff, [0, 0, 0], [2.6, 2.2, 2]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    part(root, blobGeo(i), i % 2 ? fluff : dark, [Math.cos(a) * 2.2, Math.sin(a) * 1.6 - 0.2, -0.3], 0.95 + (i % 3) * 0.2);
  }
  for (const s of [-1, 1]) {
    eye(root, [s * 0.95, 0.55, 1.6], 0.68, '#7dffb0');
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

/** Giant octopus: armoured brow, burning eyes and eight tentacles that curl towards the plane. */
function octopus(): FoeModel {
  const root = new THREE.Group(), skin = hide('#8e1f4f'), dark = hide('#4d0f33'), pad = mat('#ff9ab0', 0.15), spot = mat('#ff5a3d', 0.8);
  part(root, ball(), skin, [0, 1.5, -0.5], [1.9, 2.2, 1.9], [-0.25, 0, 0]);
  part(root, ball(), skin, [0, 0, 0.1], [1.55, 1.1, 1.4]);
  for (const [x, y, z, r] of [[-0.9, 2.6, 0.75, 0.24], [0.6, 3, 0.55, 0.3], [1.2, 2.1, 0.75, 0.2], [-0.2, 2.2, 1.3, 0.17], [-1.4, 1.7, 0.6, 0.18]]) part(root, ball(), spot, [x, y, z], [r, r, r * 0.5]);
  for (const s of [-1, 1]) {
    part(root, ball(), mat('#ffd21f', 1.1), [s * 0.78, 0.5, 1.15], [0.5, 0.38, 0.34], [0, 0, s * 0.35]);
    part(root, ball(), mat('#120410'), [s * 0.74, 0.48, 1.46], [0.11, 0.32, 0.1]);
    part(root, box(), dark, [s * 0.8, 0.94, 1.25], [1.25, 0.32, 0.62], [0.2, 0, s * 0.42]);
    for (let i = 0; i < 3; i++) part(root, cone(), dark, [s * (0.5 + i * 0.5), 3.2 - i * 0.55, -0.4], [0.17, 0.8, 0.17], [-0.3, 0, -s * (0.25 + i * 0.35)]);
  }
  part(root, cone(), mat('#1c1420'), [0, -0.55, 1.35], [0.34, 0.75, 0.3], [HALF + 0.5, 0, 0]);
  const arms = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * Math.PI * 2, base = new THREE.Group();
    base.position.set(Math.cos(a) * 1.05, -0.55 + Math.sin(a) * 0.35, Math.sin(a) * 0.5); base.rotation.z = a; root.add(base);
    const joints: THREE.Group[] = []; let at: THREE.Group = base;
    for (let k = 0; k < 7; k++) {
      const j = new THREE.Group(), r = 0.44 - k * 0.055; if (k) j.position.x = 0.78 - (k - 1) * 0.05; at.add(j); at = j; joints.push(j);
      part(j, ball(), k % 2 ? dark : skin, [0.3, 0, 0], [0.56, r, r]);
      part(j, ball(), pad, [0.3, 0, r * 0.75], [r * 0.5, r * 0.5, r * 0.4]);
    }
    return { joints, i };
  });
  return { root, animate: (t) => {
    for (const { joints, i } of arms) joints.forEach((j, k) => { j.rotation.z = Math.sin(t * 2.3 + i * 1.1 - k * 0.65) * 0.3; j.rotation.y = -0.16 + Math.cos(t * 1.7 + i - k * 0.5) * 0.18; });
  } };
}

/** Alien saucer: spiked rim, spinning lights and a black-eyed pilot under the dome. */
function alien(): FoeModel {
  const root = new THREE.Group(), steel = metal('#8a95b0'), dark = metal('#39415a'), lime = mat('#5dff6a', 1.5), skin = mat('#7fd67a');
  const disc = (y: number, r0: number, r1: number, h: number, m: THREE.Material) => part(root, geo(`disc${r0}-${r1}`, () => new THREE.CylinderGeometry(r0, r1, 1, 16)), m, [0, y, 0], [1, h, 1]);
  disc(0.22, 1.05, 2.5, 0.5, steel); disc(-0.2, 2.5, 1.2, 0.4, dark); disc(-0.55, 0.9, 0.45, 0.35, steel);
  part(root, ring(0.045), lime, [0, 0, 0], 2.5, [HALF, 0, 0]);
  const spin = new THREE.Group(); root.add(spin);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    part(spin, ball(), i % 2 ? lime : mat('#ff3b5c', 1.4), [Math.cos(a) * 1.9, 0.24, Math.sin(a) * 1.9], 0.17);
    if (i % 2) part(spin, cone(), dark, [Math.cos(a) * 2.85, 0, Math.sin(a) * 2.85], [0.2, 0.95, 0.2], [0, -a, -HALF]);
  }
  part(root, ball(), skin, [0, 1.05, 0.1], [0.55, 0.6, 0.5]);
  for (const s of [-1, 1]) part(root, ball(), mat('#08090f'), [s * 0.24, 1.08, 0.5], [0.24, 0.16, 0.12], [0, s * 0.3, s * 0.55]);
  part(root, ball(), new THREE.MeshStandardMaterial({ color: '#8dffb0', transparent: true, opacity: 0.26, roughness: 0.08, depthWrite: false }), [0, 0.6, 0], [1.05, 1.25, 1.05]);
  part(root, ball(), lime, [0, -0.78, 0], [0.42, 0.16, 0.42]);
  for (const s of [-1, 1]) part(root, tube(), dark, [s * 1.15, -0.4, 1.3], [0.12, 1.5, 0.12], [HALF, 0, 0]);
  return { root, animate: (t) => { spin.rotation.y = t * 2.6; root.rotation.z = Math.sin(t * 2.1) * 0.2; root.rotation.x = 0.22; } };
}

export const buildFoe = { ptero, octopus, dragon, alien, monster };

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
    fragmentShader: 'varying float f; uniform vec3 c; void main(){ gl_FragColor = vec4(c, pow(max(f, 0.), 1.6) * .8);\n#include <colorspace_fragment>\n}',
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
