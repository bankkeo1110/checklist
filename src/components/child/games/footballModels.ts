// 3D cast of the football game: anime-style players on a skinned skeleton, the referee and the ball.
// Units are the sim's own (a player stands about 30 high); every model faces +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHARS, type Char } from '@/lib/football/sim';

export const MY_SHIRT = '#2563eb';
export const GK_SHIRT = ['#f59e0b', '#db2777'];

const B = { hips: 0, spine: 1, head: 2, armL: 3, foreL: 4, armR: 5, foreR: 6, legL: 7, shinL: 8, legR: 9, shinR: 10 } as const;
type Bone = keyof typeof B;
/** Joint positions in the rest pose, and each bone's parent. */
const JOINTS: [Bone, Bone | null, number, number, number][] = [
  ['hips', null, 0, 14, 0], ['spine', 'hips', 0, 15.2, 0], ['head', 'spine', 0, 24, 0],
  ['armL', 'spine', 4.5, 22.2, 0], ['foreL', 'armL', 5, 17.6, 0], ['armR', 'spine', -4.5, 22.2, 0], ['foreR', 'armR', -5, 17.6, 0],
  ['legL', 'hips', 1.9, 13.6, 0], ['shinL', 'legL', 2, 7.4, 0], ['legR', 'hips', -1.9, 13.6, 0], ['shinR', 'legR', -2, 7.4, 0],
];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const C = (c: string) => new THREE.Color(c);

/** Collects coloured parts, each stuck to one bone, and welds them into a single skinned geometry. */
class Kit {
  parts: THREE.BufferGeometry[] = [];
  count = 0;
  add(bone: Bone, geo: THREE.BufferGeometry, color: THREE.Color | ((x: number, y: number, z: number) => THREE.Color), at?: THREE.Vector3, scale?: THREE.Vector3, rot?: THREE.Euler) {
    if (scale || rot || at) geo.applyMatrix4(new THREE.Matrix4().compose(at ?? V(0, 0, 0), new THREE.Quaternion().setFromEuler(rot ?? new THREE.Euler()), scale ?? V(1, 1, 1)));
    const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const c = typeof color === 'function' ? color(p.getX(i), p.getY(i), p.getZ(i)) : color;
      col.set([c.r, c.g, c.b], i * 3); si[i * 4] = B[bone]; sw[i * 4] = 1;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    geo.deleteAttribute('uv'); this.parts.push(geo); this.count += n;
  }
  build() { return mergeGeometries(this.parts)!; }
}

const ball = (r: number, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
/** A turned shape from [radius, height] rings, listed either way up. */
const tube = (pts: [number, number][], seg = 14) => new THREE.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(([r, y]) => new THREE.Vector2(r, y)), seg);
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);

/** A lock of hair: a cone from `at` pointing along `dir`, bending towards `bend`. */
function lock(k: Kit, at: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, color: THREE.Color, bend = V(0, 0, 0), flat = 0.62) {
  const g = new THREE.ConeGeometry(r, len, 7, 4); g.translate(0, len / 2 - 0.4, 0); g.scale(1, 1, flat);
  const p = g.attributes.position;
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()));
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, V(p.getX(i), p.getY(i), p.getZ(i)).dot(dir.clone().normalize()) / len);
    p.setXYZ(i, p.getX(i) + bend.x * t * t, p.getY(i) + bend.y * t * t, p.getZ(i) + bend.z * t * t);
  }
  g.computeVertexNormals(); g.translate(at.x, at.y, at.z);
  k.add('head', g, color);
}

const HY = 27.2; // middle of the head

function hair(k: Kit, c: Char, col: THREE.Color, lv: number) {
  const up = lv >= 2 ? 1.35 : 1, dark = col.clone().multiplyScalar(0.72), acc = C(c.aura);
  const cap = (s = 1.06, cut = -0.25) => { // skull cap, open over the face
    const g = new THREE.SphereGeometry(3.35 * s, 18, 12); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.4 && p.getY(i) < 1.5) p.setXYZ(i, p.getX(i) * 0.9, Math.max(p.getY(i), 1.3), Math.min(p.getZ(i), 2.2)); else if (p.getY(i) < cut * 6) p.setY(i, cut * 6);
    g.computeVertexNormals(); k.add('head', g, col, V(0, HY + 0.35, -0.25), V(0.98, 1.02, 1.02));
  };
  const crown = (n: number, r: number, y: number, len: number, w: number, lift: number, start = 0) => {
    for (let i = 0; i < n; i++) { const a = start + (i / n) * Math.PI * 2; lock(k, V(Math.cos(a) * r, HY + y, Math.sin(a) * r - 0.3), V(Math.cos(a), lift, Math.sin(a) * 0.9 - 0.15), len * up, w, i % 2 ? col : dark, V(0, 1.2 * up, 0)); }
  };
  const fringe = (xs: number[], len: number) => xs.forEach((x, i) => lock(k, V(x, HY + 2.7, 2.1), V(x * 0.22, -0.75, 0.65), len * (1 - Math.abs(x) * 0.06), 0.95, i % 2 ? dark : col, V(x * 0.1, -0.5, -0.6)));
  switch (c.style) {
    case 'spiky': cap(); crown(8, 2.4, 1.2, 4.6, 1.5, 0.75); crown(6, 1.4, 2.4, 6.2, 1.7, 1.9, 0.4); lock(k, V(0, HY + 3, -0.4), V(0, 1, -0.1), 6.6 * up, 1.8, col); fringe([-1.7, 0.1, 1.8], 2.6); break;
    case 'mohawk': cap(1.03); for (let i = 0; i < 7; i++) { const a = -0.75 + i * 0.42; lock(k, V(0, HY + Math.cos(a) * 3.1, -Math.sin(a) * 3.1), V(0, Math.cos(a), -Math.sin(a)), (5.6 - Math.abs(i - 2.5) * 0.5) * up, 1.5, i % 2 ? dark : col, V(0, 0.4, -1.6)); } break;
    case 'long': cap(1.09, -0.5); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; lock(k, V(Math.cos(a) * 2.7, HY + 0.4, Math.sin(a) * 2.6), lv >= 2 ? V(Math.cos(a) * 0.9, 0.7, Math.sin(a)) : V(Math.cos(a) * 0.25, -1, Math.sin(a) * 0.3), 8.4, 1.5, i % 2 ? col : dark, V(0, lv >= 2 ? 2 : 0, -1.4)); } fringe([-2.1, -0.8, 0.7, 2], 3.1); break;
    case 'band': cap(); crown(7, 2.1, 1.7, 4.4, 1.5, 1); fringe([-1.4, 1.2], 2); k.add('head', new THREE.TorusGeometry(3.42, 0.5, 6, 24), acc, V(0, HY + 1.25, -0.1), V(0.97, 1, 1), new THREE.Euler(Math.PI / 2 - 0.08, 0, 0)); for (const s of [-1, 1]) lock(k, V(s * 0.5, HY + 1.1, -3.3), V(s * 0.45, -0.5, -1), 5, 0.8, acc, V(0, -0.8, 0), 0.3); break;
    case 'cap': { cap(1.04); const g = new THREE.SphereGeometry(3.75, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); k.add('head', g, C('#3a3128'), V(0, HY + 0.9, -0.2)); k.add('head', new THREE.CylinderGeometry(3.1, 3.1, 0.5, 18, 1, false, -Math.PI / 2, Math.PI), acc, V(0, HY + 1.15, 1.6), V(1, 1, 1.05), new THREE.Euler(0.14, 0, 0)); k.add('head', ball(0.6), acc, V(0, HY + 4.6, -0.2)); break; }
    case 'bun': cap(1.07); k.add('head', ball(2.1), col, V(0, HY + 4.4 + (lv >= 2 ? 1 : 0), -1.4)); k.add('head', new THREE.TorusGeometry(1.35, 0.45, 6, 14), acc, V(0, HY + 3.1, -1), undefined, new THREE.Euler(Math.PI / 2 - 0.3, 0, 0)); fringe([-1.9, -0.4, 1.3], 2.8); for (const s of [-1, 1]) lock(k, V(s * 2.9, HY + 1, 1.2), V(s * 0.1, -1, 0.1), 5, 0.75, dark, V(0, 0, 0.8)); break;
    case 'curly': cap(1.04); for (let i = 0; i < 22; i++) { const y = 1 - (i / 21) * 1.15, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; const z = Math.sin(a) * r; if (z > 0.55 && y < 0.45) continue; k.add('head', ball(1.35 + (i % 3) * 0.22, 9, 7), i % 2 ? col : dark, V(Math.cos(a) * r * 3.2, HY + 0.5 + y * 3.2 * (lv >= 2 ? 1.25 : 1), z * 3.1 - 0.3)); } break;
    case 'hood': { const h = new THREE.SphereGeometry(4.05, 20, 14), p = h.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 2.1) p.setZ(i, 1.5); h.computeVertexNormals(); k.add('head', h, C('#231b38'), V(0, HY + 0.3, -0.5), V(0.95, 1.06, 1)); lock(k, V(0, HY + 2.6, -2.6), V(0, 0.55, -1), 4.6, 1.9, C('#231b38'), V(0, -1.6, 0), 0.8); fringe([-1.6, 0, 1.6], 2.6); k.add('spine', new THREE.TorusGeometry(2.6, 0.95, 7, 18), C('#231b38'), V(0, 23.6, -0.1), V(1, 1, 1), new THREE.Euler(Math.PI / 2, 0, 0)); break; }
  }
}

export interface Look { shirt: string; accent?: string; shorts?: string; socks?: string; gk?: boolean; ref?: boolean; number?: number; lv?: number }

function bodyGeo(c: Char, o: Look): THREE.BufferGeometry {
  const k = new Kit(), skin = C(c.skin), shirt = C(o.shirt), acc = C(o.accent ?? c.aura), shorts = C(o.shorts ?? '#f1f5f9'), socks = C(o.socks ?? o.shirt), boot = C(o.ref ? '#111111' : '#15181f'), white = C('#ffffff');
  const lv = o.lv ?? 0, dark = shirt.clone().multiplyScalar(0.62);
  // shirt: broad shoulders, side panels in a darker tone, a chest band in the warrior's colour
  k.add('spine', tube([[0.01, 13.9], [3.05, 14], [3, 15.4], [3.35, 17.4], [3.36, 17.41], [3.9, 19.2], [3.91, 19.21], [4.35, 20.8], [4.2, 22], [3.2, 23.1], [1.7, 23.8], [0.01, 23.9]], 22),
    (x, y, z) => (y > 17.405 && y < 19.205 && !o.ref ? acc : Math.abs(x) > Math.abs(z) * 2.6 && y < 20.9 ? dark : shirt), V(0, 0, 0), V(1.06, 1, 0.72));
  k.add('spine', new THREE.TorusGeometry(1.75, 0.38, 6, 16), o.ref ? white : acc, V(0, 23.55, 0.1), V(1, 1, 1), new THREE.Euler(Math.PI / 2 + 0.2, 0, 0));
  k.add('spine', tube([[1.45, 23], [1.35, 25.2]], 12), skin);
  // shorts
  k.add('hips', tube([[3.1, 15.4], [3.25, 14.6], [3.75, 12.6], [3.2, 11.9], [0.01, 11.8]], 20), (x, y, z) => (y > 14.9 ? acc : Math.abs(x) > Math.abs(z) * 3 ? dark : shorts), undefined, V(1.05, 1, 0.8));
  for (const s of [1, -1] as const) {
    const arm = s > 0 ? 'armL' : 'armR', fore = s > 0 ? 'foreL' : 'foreR', leg = s > 0 ? 'legL' : 'legR', shin = s > 0 ? 'shinL' : 'shinR', ax = s * 4.9, lx = s * 1.95;
    k.add(arm, ball(1.95), shirt, V(s * 4.35, 22, 0), V(1, 0.95, 0.95));
    k.add(arm, tube([[1.75, 22], [1.72, 19.6], [1.71, 19.59], [1.7, 18.9], [1.2, 18.8]], 12), (_x, y) => (y < 19.595 ? acc : shirt), V(ax, 0, 0));
    k.add(arm, new THREE.CapsuleGeometry(1.12, 3, 4, 10), o.gk ? dark : skin, V(ax, 18.6, 0));
    k.add(fore, tube([[0.9, 17.8], [1.24, 16.4], [1.08, 14.6], [0.82, 13.2]], 12), o.gk ? dark : skin, V(ax, 0, 0));
    if (o.gk) k.add(fore, ball(1.75), white, V(ax, 12.1, 0.2), V(0.8, 1.15, 0.95));
    else { k.add(fore, tube([[1, 14.3], [1.12, 14.2], [1.12, 13.4], [0.95, 13.3]], 12), o.ref ? boot : acc, V(ax, 0, 0)); k.add(fore, ball(1.08), skin, V(ax, 12.4, 0.1), V(0.82, 1.12, 1)); k.add(fore, ball(0.42, 7, 5), skin, V(ax - s * 0.5, 12.5, 0.95)); }
    k.add(leg, tube([[2, 14.2], [2.3, 12.4], [2.42, 10.8], [2.43, 10.79], [2.48, 10.1], [1.9, 9.9]], 14), (x, y) => (y < 10.795 ? acc : (x - lx) * s > 1.2 ? dark : shorts), V(lx, 0, 0));
    k.add(leg, tube([[1.9, 12.6], [1.85, 10.4], [1.5, 8.3], [1.35, 7.2]], 14), skin, V(lx, 0, 0));
    k.add(shin, ball(1.42), skin, V(lx, 7.4, 0.05));
    k.add(shin, tube([[1.42, 7], [1.5, 6.5], [1.51, 6.49], [1.62, 5], [1.25, 2.8], [1.05, 1.4]], 14), (_x, y) => (y > 6.495 ? acc : socks), V(lx, 0, -0.12), V(1, 1, 1.08));
    k.add(shin, ball(1.3), boot, V(lx, 0.95, 0.9), V(1, 0.78, 2.05));
    k.add(shin, box(2.2, 0.35, 5), o.ref ? boot : acc, V(lx, 0.18, 0.9));
    if (!o.ref) k.add(shin, box(0.18, 0.9, 1.7), white, V(lx + s * 1.18, 1.2, 0.7), undefined, new THREE.Euler(0.5, 0, 0));
  }
  // head: a ball pulled into a jaw
  const h = new THREE.SphereGeometry(3.2, 24, 18), p = h.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, -y / 3.2); p.setXYZ(i, p.getX(i) * (0.96 - t * t * 0.36), y * (y < 0 ? 1.12 : 1), p.getZ(i) * (0.96 - t * t * 0.2) + t * t * 0.55); }
  h.computeVertexNormals(); k.add('head', h, skin, V(0, HY, 0));
  const eye = lv >= 3 ? C('#ffffff').lerp(C(c.aura), 0.35).multiplyScalar(1.6) : C(c.style === 'hood' ? c.aura : '#2a1c14'), brow = o.ref ? C(c.hair) : C(c.hair).multiplyScalar(0.55);
  for (const s of [1, -1]) {
    k.add('head', ball(0.8, 10, 8), skin, V(s * 3.05, HY - 0.3, -0.2), V(0.5, 1, 0.75));
    k.add('head', ball(0.86, 12, 8), white, V(s * 1.18, HY - 0.15, 2.62), V(0.86, 0.95, 0.42), new THREE.Euler(0, s * 0.34, 0));
    k.add('head', ball(0.58, 10, 8), eye, V(s * 1.06, HY - 0.12, 2.93), V(0.9, 1.25, 0.35), new THREE.Euler(0, s * 0.3, 0));
    if (lv < 3) k.add('head', ball(0.15, 6, 5), white, V(s * 1.1 + 0.18, HY + 0.12, 3.12));
    k.add('head', box(1.75, 0.42, 0.4), brow, V(s * 1.2, HY + 0.78, 2.9), undefined, new THREE.Euler(-0.15, s * 0.32, s * 0.3));
  }
  k.add('head', new THREE.ConeGeometry(0.34, 0.9, 6), skin, V(0, HY - 0.95, 3.12), V(1, 1, 0.8), new THREE.Euler(0.35, 0, 0));
  k.add('head', box(1.25, 0.17, 0.2), C('#7a3b32'), V(0, HY - 2, 2.92));
  hair(k, c, lv >= 2 ? C(c.aura).lerp(white, lv >= 3 ? 0.4 : 0.1).multiplyScalar(lv >= 3 ? 1.55 : 1.15) : C(c.hair), lv);
  return k.build();
}

let ramp: THREE.DataTexture | null = null;
const toonRamp = () => {
  if (!ramp) { ramp = new THREE.DataTexture(new Uint8Array([105, 105, 175, 255, 255].flatMap((v) => [v, v, v, 255])), 5, 1); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; }
  return ramp;
};
function skinMat(): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() });
  m.onBeforeCompile = (s) => { // a cool floodlight edge
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimK = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * vec3(.75, .9, 1.2) * smoothstep(.62, .8, rimK) * .55;\n#include <opaque_fragment>');
  };
  return m;
}
const inkMat = () => {
  const m = new THREE.MeshBasicMaterial({ color: '#0b0f1c', side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * .2;'); };
  return m;
};

function numberTexture(n: number, color: string) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!; x.font = '900 54px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = 'rgba(10,15,30,.75)'; x.strokeText(`${n}`, 32, 35); x.fillStyle = color; x.fillText(`${n}`, 32, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Joint angles of one pose. Forward swing of a hanging limb is negative x; a bent knee is positive, a bent elbow negative. */
export interface Pose {
  y: number; pitch: number; roll: number; hipY: number; lean: number; twist: number; side: number; headX: number; headY: number;
  aLx: number; aLz: number; eL: number; aRx: number; aRz: number; eR: number;
  lLx: number; lLz: number; kL: number; lRx: number; lRz: number; kR: number;
}
export const REST: Pose = { y: 0, pitch: 0, roll: 0, hipY: 0, lean: 0.08, twist: 0, side: 0, headX: 0, headY: 0, aLx: 0.05, aLz: 0.22, eL: -0.35, aRx: 0.05, aRz: -0.22, eR: -0.35, lLx: -0.12, lLz: 0.1, kL: 0.2, lRx: -0.12, lRz: -0.1, kR: 0.2 };

export class Actor {
  root = new THREE.Group();
  body: THREE.SkinnedMesh; ink: THREE.SkinnedMesh; hand: THREE.Bone;
  pose: Pose = { ...REST };
  private b: Record<Bone, THREE.Bone>;
  private tex: THREE.Texture | null = null;
  constructor(public c: Char, public look: Look) {
    const bones: THREE.Bone[] = [], at: Partial<Record<Bone, THREE.Vector3>> = {};
    const by = {} as Record<Bone, THREE.Bone>;
    for (const [name, parent, x, y, z] of JOINTS) {
      const bone = new THREE.Bone(); at[name] = V(x, y, z); by[name] = bone; bones.push(bone);
      bone.position.copy(at[name]!); if (parent) { bone.position.sub(at[parent]!); by[parent].add(bone); }
    }
    this.b = by; this.hand = by.foreR;
    const geo = bodyGeo(c, look);
    this.body = new THREE.SkinnedMesh(geo, skinMat()); this.ink = new THREE.SkinnedMesh(geo, inkMat());
    this.root.add(by.hips, this.body, this.ink); this.root.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones); this.body.bind(sk); this.ink.bind(sk);
    this.body.castShadow = true; this.body.frustumCulled = this.ink.frustumCulled = false;
    if (look.number) {
      this.tex = numberTexture(look.number, '#ffffff');
      const m = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), back = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), m);
      back.position.set(0, 5.4, -3.12); back.rotation.set(0.05, Math.PI, 0); by.spine.add(back);
    }
  }
  /** Awakening changes hair and eyes, so the body is modelled again. */
  setLevel(lv: number) {
    if ((this.look.lv ?? 0) === lv) return;
    this.look = { ...this.look, lv }; const g = bodyGeo(this.c, this.look), old = this.body.geometry;
    this.body.geometry = this.ink.geometry = g; old.dispose();
  }
  /** Eases every joint towards `to`; k = 1 snaps. */
  apply(to: Pose, k: number) {
    const p = this.pose, b = this.b;
    for (const key in to) p[key as keyof Pose] += (to[key as keyof Pose] - p[key as keyof Pose]) * k;
    b.hips.position.y = 14 + p.y; b.hips.rotation.set(p.pitch, p.hipY, p.roll);
    b.spine.rotation.set(p.lean, p.twist, p.side); b.head.rotation.set(p.headX, p.headY, 0);
    b.armL.rotation.set(p.aLx, 0, p.aLz); b.foreL.rotation.x = p.eL; b.armR.rotation.set(p.aRx, 0, p.aRz); b.foreR.rotation.x = p.eR;
    b.legL.rotation.set(p.lLx, 0, p.lLz); b.shinL.rotation.x = p.kL; b.legR.rotation.set(p.lRx, 0, p.lRz); b.shinR.rotation.x = p.kR;
  }
  dispose() {
    this.body.geometry.dispose(); (this.body.material as THREE.Material).dispose(); (this.ink.material as THREE.Material).dispose(); this.body.skeleton.dispose(); this.tex?.dispose();
    this.root.removeFromParent();
  }
}

const pose = (o: Partial<Pose>): Pose => ({ ...REST, ...o });
/** ph = stride phase, f = 0…1 how fast. */
export const runPose = (ph: number, f: number, holding = false): Pose => {
  const s = Math.sin(ph), c = Math.cos(ph), a = 0.45 + f * 0.6;
  return pose({
    y: Math.abs(c) * 0.9 * f - 0.5 - f * 0.5, lean: 0.12 + f * 0.3, hipY: s * 0.16, twist: -s * 0.36 * f, headX: -0.1 - f * 0.18,
    aLx: s * a * 1.15 + 0.1, aRx: -s * a * 1.15 + 0.1, aLz: holding ? 0.5 : 0.24, aRz: holding ? -0.5 : -0.24, eL: -0.9 - f * 0.7, eR: -0.9 - f * 0.7,
    lLx: -s * a - 0.15, lRx: s * a - 0.15, lLz: 0.03, lRz: -0.03, kL: 0.2 + Math.max(0, c) * (0.7 + f * 0.95), kR: 0.2 + Math.max(0, -c) * (0.7 + f * 0.95),
  });
};
export const POSES = {
  idle: (t: number) => pose({ y: -0.5 + Math.sin(t * 2.6) * 0.18, lean: 0.12 + Math.sin(t * 2.6) * 0.02, headX: -0.08, lLx: -0.28, lRx: -0.1, kL: 0.42, kR: 0.32, lLz: 0.16, lRz: -0.16, eL: -0.75, eR: -0.75, aLz: 0.34, aRz: -0.34 }),
  windup: () => pose({ y: -0.5, lean: -0.05, twist: 0.5, lRx: 1.05, kR: 1.4, lLx: -0.3, kL: 0.4, aLx: -0.7, aLz: 1.1, aRx: 0.8, aRz: -0.5, headX: 0.15 }),
  kick: (k: number) => pose({ y: 0.4, lean: -0.22, pitch: -0.1, twist: -0.5, hipY: 0.35, lRx: -0.5 - k * 1.25, kR: 0.1, lLx: 0.15, kL: 0.25, aLx: 0.9, aLz: 1.2, aRx: -0.6, aRz: -1, headX: 0.25 }),
  slide: () => pose({ y: -10.6, pitch: -1.05, lean: 0.35, lRx: -0.5, kR: 0.05, lLx: -0.95, kL: 1.7, lLz: 0.35, aLx: 0.7, aLz: 0.9, eL: -0.2, aRx: 0.5, aRz: -1.2, eR: -0.3, headX: 0.45 }),
  down: () => pose({ y: -12, pitch: -1.5, lean: 0.05, lLx: -0.7, kL: 1.2, lRx: -0.1, kR: 0.2, lLz: 0.25, aLz: 1.3, aRz: -0.9, aLx: 0, eL: -0.6, headX: 0.15, headY: 0.4 }),
  hurt: (t: number) => pose({ y: -12, pitch: -1.45, lean: 0.5, lLx: -1.5, kL: 1.8 + Math.sin(t * 7) * 0.15, lRx: -0.25, kR: 0.3, aLx: -1.15, aLz: 0.1, eL: -0.5, aRx: -1.1, aRz: 0.1, eR: -0.5, headX: 0.35 + Math.sin(t * 5) * 0.1 }),
  ready: (t: number) => pose({ y: -2.3 + Math.abs(Math.sin(t * 5)) * 0.5, lean: 0.42, headX: -0.35, lLx: -0.75, kL: 1.05, lRx: -0.75, kR: 1.05, lLz: 0.3, lRz: -0.3, aLx: -0.75, aLz: 0.75, eL: -0.6, aRx: -0.75, aRz: -0.75, eR: -0.6 }),
  dive: (s: number, up: boolean) => pose({ y: up ? 5 : -3.5, roll: -s * (up ? 1 : 1.32), lean: -0.05, side: -s * 0.15, aLx: -2.95, aLz: 0.1, eL: -0.1, aRx: -2.95, aRz: -0.1, eR: -0.1, lLx: s > 0 ? -0.2 : -0.9, kL: s > 0 ? 0.2 : 1.2, lRx: s > 0 ? -0.9 : -0.2, kR: s > 0 ? 1.2 : 0.2 }),
  leap: () => pose({ y: 6, lean: -0.1, aLx: -3, aLz: 0.2, eL: -0.1, aRx: -3, aRz: -0.2, eR: -0.1, lLx: -0.3, kL: 0.9, lRx: 0.1, kR: 0.7, headX: -0.4 }),
  hold: () => pose({ y: -0.4, aLx: -0.85, aLz: -0.12, eL: -1.15, aRx: -0.85, aRz: 0.12, eR: -1.15 }),
  wall: () => pose({ y: -0.3, lean: 0.12, headX: 0.12, aLx: -0.35, aLz: -0.28, eL: -0.4, aRx: -0.35, aRz: 0.28, eR: -0.4, lLz: 0.06, lRz: -0.06 }),
  sad: () => pose({ y: -0.3, lean: 0.3, headX: 0.6, aLx: 0, aLz: 0.65, eL: -1.7, aRx: 0, aRz: -0.65, eR: -1.7 }),
  card: () => pose({ aRx: -3.0, aRz: -0.12, eR: -0.02, aLx: 0.15, lean: -0.04, headX: 0.06 }),
  point: () => pose({ aRx: -1.5, aRz: -0.05, eR: 0, aLx: 0.1 }),
  charge: (t: number) => pose({ y: -2.6, lean: 0.2, twist: -0.7, headY: 0.6, aLx: -0.5, aLz: -0.75, eL: -0.9 + Math.sin(t * 40) * 0.03, aRx: 0.4, aRz: -0.3, eR: -1.2 + Math.sin(t * 43) * 0.03, lLx: -0.95, kL: 1.15, lRx: 0.35, kR: 0.75, lLz: 0.25, lRz: -0.3 }),
  beam: () => pose({ y: -2.6, lean: 0.25, twist: 0, aLx: -1.75, aLz: -0.12, eL: 0, aRx: -1.75, aRz: 0.12, eR: 0, lLx: -0.95, kL: 1.1, lRx: 0.7, kR: 0.4, headX: -0.2 }),
  cheer: (t: number, kind: number) => {
    const h = Math.abs(Math.sin(t * 5.2));
    if (kind % 3 === 0) return pose({ y: h * 7, aLx: -2.8, aLz: 0.45, eL: -0.2, aRx: -2.8, aRz: -0.45, eR: -0.2, lLx: -0.2, kL: 0.3 + h * 1.1, lRx: -0.1, kR: 0.3 + h * 0.8, headX: -0.25 });
    if (kind % 3 === 1) return pose({ y: -1.2 + h * 0.6, lean: 0.06, aLx: 0, aLz: 1.5, eL: -2.1, aRx: 0, aRz: -1.5, eR: -2.1, lLz: 0.3, lRz: -0.3, lLx: -0.3, kL: 0.5, lRx: -0.3, kR: 0.5, headX: -0.15 });
    return pose({ y: h * 5, aRx: -3, aRz: -0.1, eR: -0.1 - h * 0.9, aLx: 0.3, eL: -1.4, lRx: -1.3 * h, kR: 1.4 * h, headX: -0.2 });
  },
};

const REF: Char = { id: 'ref', name: 'Trọng tài', skin: '#e2b48c', hair: '#26211e', style: 'band', aura: '#111827', spd: 3, pow: 3, tac: 3 };
export const buildReferee = () => new Actor(REF, { shirt: '#facc15', accent: '#111827', shorts: '#111827', socks: '#111827', ref: true });

/** The classic 32-panel ball, painted from the twelve pentagon centres. */
export function ballTexture(): THREE.CanvasTexture {
  const w = 256, h = 128, c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!, img = x.createImageData(w, h), f = (1 + Math.sqrt(5)) / 2, pts: THREE.Vector3[] = [], hex: THREE.Vector3[] = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) pts.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const d of [-1, 1]) hex.push(V(a, b, d).normalize()); hex.push(V(0, a / f, b * f).normalize(), V(a / f, b * f, 0).normalize(), V(a * f, 0, b / f).normalize()); }
  const v = V(0, 0, 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const th = (j / h) * Math.PI, ph = (i / w) * Math.PI * 2; v.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
    const p = Math.max(...pts.map((q) => q.dot(v))), hs = hex.map((q) => q.dot(v)).sort((a, b) => b - a);
    const g = p > 0.942 ? 24 : p > 0.934 ? 120 : hs[0] - hs[1] < 0.014 ? 150 : 250;
    img.data.set([g, g, g + (g < 60 ? 8 : 4), 255], (j * w + i) * 4);
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Studio portraits for the menu, keyed "ch" or "ch-lv"; null without WebGL. */
export function playerPhotos(jobs: { ch: number; lv: number }[], w = 240, h = 300): Record<string, string> | null {
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return null; }
  r.setSize(w, h, false);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18.5, w / h, 1, 200), sun = new THREE.DirectionalLight('#fff4e0', 2.6);
  sun.position.set(20, 40, 40); scene.add(new THREE.HemisphereLight('#dbe7ff', '#5b6078', 1.6), sun);
  cam.position.set(17, 27, 76); cam.lookAt(0, 22, 0);
  const out: Record<string, string> = {};
  for (const { ch, lv } of jobs) {
    const a = new Actor(CHARS[ch], { shirt: MY_SHIRT, lv });
    a.apply(lv ? POSES.cheer(0.1, 1) : { ...POSES.idle(0), aRx: 0.1, aRz: -0.75, eR: -1.6, aLx: 0.1 }, 1); a.root.rotation.y = 0.12;
    scene.add(a.root); r.render(scene, cam); out[lv ? `${ch}-${lv}` : `${ch}`] = r.domElement.toDataURL(); a.dispose();
  }
  r.dispose(); r.forceContextLoss();
  return out;
}
