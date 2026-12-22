// The child's ten planes, plus the jet and the spaceship each one turns into. All look towards -z.
import * as THREE from 'three';
import { PLANES, type PlaneDef } from '@/lib/sky/planes';
import { ball, blobGeo, box, buildParent, cone, geo, mat, part, ring, slab, tube, type V3 } from './skyModels';

export interface Plane { root: THREE.Group; flames: THREE.Mesh[]; scarf?: THREE.Object3D; /** spins props, flaps wings */ move?: (t: number) => void }

const HALF = Math.PI / 2, DARK = '#26324d';
const both = (f: (s: 1 | -1) => void) => { f(1); f(-1); };

/** The pilot is an orange cat in goggles. */
function pilot(to: THREE.Object3D, p: V3) {
  const g = new THREE.Group(); g.position.set(...p); g.name = 'pilot'; to.add(g);
  const fur = mat('#f59a3c');
  part(g, ball(), fur, [0, 0.35, 0], [0.4, 0.37, 0.38]);
  both((s) => {
    part(g, cone(), fur, [s * 0.24, 0.74, 0], [0.13, 0.28, 0.1], [0, 0, -s * 0.25]);
    part(g, ball(), mat('#bfefff', 0.4), [s * 0.16, 0.41, -0.31], [0.14, 0.12, 0.1]);
  });
  part(g, ball(), mat('#fff1d0'), [0, 0.24, -0.32], [0.15, 0.1, 0.1]);
  part(g, ring(0.16), mat('#5b3a29'), [0, 0.4, 0], [0.39, 0.39, 0.6], [HALF, 0, 0]);
  part(g, ball(), mat('#d9443f'), [0, 0.05, 0.02], [0.33, 0.15, 0.33]);
  const scarf = new THREE.Group(); scarf.position.set(0.1, 0.08, 0.25); g.add(scarf);
  part(scarf, box(), mat('#d9443f'), [0, 0, 0.45], [0.2, 0.06, 0.9]);
  return scarf;
}

function propeller(to: THREE.Object3D, p: V3, r: number, hub: string, blades = 1) {
  const g = new THREE.Group(); g.position.set(...p); to.add(g);
  part(g, cone(), mat(hub), [0, 0, -0.1], [0.18 * r, 0.36 * r, 0.18 * r], [-HALF, 0, 0]);
  for (let i = 0; i < blades; i++) part(g, box(), mat(DARK), [0, 0, 0], [0.15 * r, 2 * r, 0.06], [0, 0, (i * Math.PI) / blades]);
  part(g, geo('disc', () => new THREE.CircleGeometry(1, 28)), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0], r);
  return g;
}

/** A pair of wings hinged at the body; flap() beats them. */
function wings(to: THREE.Object3D, p: V3, build: (w: THREE.Group, s: 1 | -1) => void) {
  const pair = ([1, -1] as const).map((s) => { const w = new THREE.Group(); w.position.set(s * p[0], p[1], p[2]); to.add(w); build(w, s); return { w, s }; });
  return (a: number) => { for (const { w, s } of pair) w.rotation.z = s * a; };
}
/** The same outline on either side. */
function side(to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, p: V3, s: 1 | -1, k = 1) {
  const o = part(to, g, m, p, k); o.scale.x *= s; return o;
}
const eyes = (to: THREE.Object3D, x: number, y: number, z: number, r: number) => both((s) => {
  part(to, ball(), mat('#ffffff', 0.15), [s * x, y, z], r);
  part(to, ball(), mat('#1a1022'), [s * x * 1.12, y, z - r * 0.55], r * 0.62);
});
const tail = (to: THREE.Object3D, y: number, z: number, m: THREE.Material) =>
  part(to, slab('tail0', [[-1.25, -0.25], [-1.1, 0.25], [0, 0.45], [1.1, 0.25], [1.25, -0.25]], 0.08), m, [0, y, z]);
const fin = (to: THREE.Object3D, y: number, z: number, m: THREE.Material, k = 1) =>
  part(to, slab('fin0', [[0, -0.35], [1.05, -0.4], [1, 0.05], [0, 0.55]], 0.08), m, [0.04, y, z], k, [0, 0, HALF]);

type Build = (root: THREE.Group, c: PlaneDef) => Omit<Plane, 'root' | 'flames'>;
const BUILD: Record<string, Build> = {
  'gio-bien': (root, c) => {
    const main = mat(c.main), acc = mat(c.accent), trim = mat(c.trim);
    part(root, geo('fus0', () => new THREE.CylinderGeometry(0.62, 0.22, 3.6, 18)), main, [0, 0, 0.35], 1, [-HALF, 0, 0]);
    part(root, ball(), trim, [0, 0, -1.45], [0.66, 0.66, 0.5]);
    part(root, slab('wing0', [[-3.3, -0.35], [-3.5, 0.1], [-3, 0.5], [0, 0.75], [3, 0.5], [3.5, 0.1], [3.3, -0.35], [0, -0.6]]), main, [0, -0.15, -0.35]);
    both((s) => {
      part(root, box(), trim, [s * 2.55, -0.04, -0.35], [0.34, 0.16, 0.94]);
      part(root, box(), acc, [s * 2.1, -0.04, -0.35], [0.2, 0.15, 1]);
    });
    tail(root, 0.05, 1.85, main); fin(root, 0.1, 1.85, acc);
    part(root, ring(0.2), mat(DARK), [0, 0.52, 0.05], [0.42, 0.55, 0.5], [HALF, 0, 0]);
    const prop = propeller(root, [0, 0, -2], 1.25, c.accent);
    return { scarf: pilot(root, [0, 0.42, 0.1]), move: (t) => { prop.rotation.z = t * 32; } };
  },

  'ong-vang': (root, c) => {
    const main = mat(c.main), acc = mat(c.accent);
    const glass = new THREE.MeshStandardMaterial({ color: c.trim, transparent: true, opacity: 0.72, roughness: 0.2 });
    part(root, ball(), main, [0, 0, 0.5], [0.85, 0.8, 1.7]);
    for (const [z, r] of [[0.45, 0.87], [1.05, 0.81], [1.6, 0.64]]) part(root, tube(), acc, [0, 0, z], [r, 0.3, r * 0.95], [HALF, 0, 0]);
    part(root, cone(), acc, [0, 0, 2.45], [0.2, 0.8, 0.2], [HALF, 0, 0]);
    part(root, ball(), main, [0, 0.05, -1.3], 0.72); eyes(root, 0.38, 0.25, -1.78, 0.26);
    both((s) => {
      part(root, tube(), acc, [s * 0.32, 0.9, -1.6], [0.045, 0.75, 0.045], [-0.4, 0, -s * 0.35]);
      part(root, ball(), acc, [s * 0.46, 1.26, -1.76], 0.13);
      for (const x of [1.2, 2.3]) part(root, tube(), acc, [s * x, 0.52, -0.35], [0.05, 1.5, 0.05]);
    });
    const w = slab('beewing', [[-3, -0.45], [-3.3, 0], [-3, 0.45], [0, 0.55], [3, 0.45], [3.3, 0], [3, -0.45], [0, -0.55]], 0.06);
    part(root, w, glass, [0, 1.25, -0.35]); part(root, w, glass, [0, -0.25, -0.35], [0.9, 1, 1]);
    const prop = propeller(root, [0, 0, -2.15], 0.95, c.accent);
    return { scarf: pilot(root, [0, 0.45, -0.15]), move: (t) => { prop.rotation.z = t * 34; } };
  },

  'ca-map': (root, c) => {
    const main = mat(c.main), trim = mat(c.trim), acc = mat(c.accent);
    part(root, ball(), main, [0, 0, 0], [0.8, 0.72, 2.5]);
    part(root, ball(), trim, [0, -0.2, -0.15], [0.72, 0.6, 2.25]);
    part(root, ball(), acc, [0, -0.32, -1.85], [0.44, 0.2, 0.42]);
    for (let i = -2; i <= 2; i++) part(root, cone(), mat('#ffffff'), [i * 0.15, -0.2, -2.18 + Math.abs(i) * 0.06], [0.08, 0.2, 0.06], [Math.PI, 0, 0]);
    eyes(root, 0.5, 0.22, -1.7, 0.18);
    const dorsal = slab('dorsal', [[0, -0.8], [1.5, -0.95], [1.35, -0.55], [0, 0.75]], 0.14);
    part(root, dorsal, main, [0.07, 0.5, 0.95], 1, [0, 0, HALF]);
    part(root, dorsal, main, [0.05, 0, 2.55], [0.95, 0.8, 0.7], [0, 0, HALF]);
    part(root, dorsal, main, [-0.05, 0, 2.55], [0.7, 0.8, 0.7], [0, 0, -HALF]);
    const propz: THREE.Object3D[] = [];
    both((s) => {
      side(root, slab('sharkwing', [[0, 0.85], [3.3, -0.65], [3.1, -1], [0, -0.55]]), main, [s * 0.5, -0.15, 0], s);
      part(root, ball(), acc, [s * 1.7, -0.12, -0.15], [0.28, 0.28, 0.75]);
      propz.push(propeller(root, [s * 1.7, -0.12, -0.95], 0.8, c.trim));
    });
    return { scarf: pilot(root, [0, 0.5, -0.55]), move: (t) => propz.forEach((p, i) => { p.rotation.z = (i ? -1 : 1) * t * 34; }) };
  },

  'canh-buom': (root, c) => {
    const main = mat(c.main), acc = mat(c.accent), trim = mat(c.trim, 0.2);
    part(root, ball(), acc, [0, 0, 0.2], [0.45, 0.45, 1.8]);
    part(root, ball(), acc, [0, 0.12, -1.5], 0.5); eyes(root, 0.26, 0.24, -1.84, 0.2);
    both((s) => { part(root, tube(), acc, [s * 0.35, 0.85, -1.75], [0.04, 1, 0.04], [-0.35, 0, -s * 0.5]); part(root, ball(), trim, [s * 0.58, 1.3, -1.93], 0.14); });
    const flap = wings(root, [0.3, 0.1, 0], (w, s) => {
      side(w, slab('bfly1', [[0, 0.5], [1.4, 1.9], [2.7, 2.1], [3.4, 1.4], [3, 0.2], [1.6, -0.3], [0, -0.3]], 0.08), main, [0, 0, -0.1], s);
      side(w, slab('bfly2', [[0, 0.2], [1.8, 0.1], [2.5, -0.7], [2.2, -1.7], [1.3, -2.1], [0.4, -1.2]], 0.08), acc, [0, -0.03, 0.4], s);
      side(w, slab('bfly3', [[0.5, 0.5], [1.6, 1.4], [2.5, 1.6], [2.8, 1.2], [2.4, 0.5], [1.5, 0.1]], 0.1), mat('#ffa9d0'), [0, 0.03, -0.1], s);
      for (const [x, z, r] of [[2.35, -1.25, 0.3], [1.5, -0.8, 0.2], [1.6, 1.4, 0.28]]) part(w, tube(), trim, [s * x, 0.12, z], [r, 0.12, r]);
    });
    return { scarf: pilot(root, [0, 0.3, -0.5]), move: (t) => flap(0.22 + Math.sin(t * 5) * 0.32) };
  },

  'rong-con': (root, c) => {
    const main = mat(c.main), acc = mat(c.accent), belly = mat(c.trim);
    part(root, ball(), main, [0, 0, 0], [0.82, 0.76, 1.7]);
    part(root, ball(), belly, [0, -0.2, -0.05], [0.68, 0.64, 1.55]);
    part(root, ball(), main, [0, 0.35, -1.75], [0.62, 0.55, 0.62]);
    part(root, ball(), main, [0, 0.2, -2.25], [0.42, 0.3, 0.45]); eyes(root, 0.36, 0.62, -2.05, 0.2);
    const segs = Array.from({ length: 6 }, (_, i) => {
      const g = new THREE.Group(); root.add(g); g.position.z = 1.45 + i * 0.42;
      const r = 0.5 - i * 0.07; part(g, ball(), main, [0, 0, 0], [r, r, 0.42]);
      if (i < 5) part(g, cone(), acc, [0, r + 0.1, 0], [0.12, 0.36, 0.18]); else part(g, cone(), acc, [0, 0, 0.45], [0.34, 0.8, 0.12], [HALF, 0, 0]);
      return g;
    });
    for (const z of [0.55, 1.05]) part(root, cone(), acc, [0, 0.8, z], [0.16, 0.5, 0.24]);
    both((s) => { part(root, cone(), belly, [s * 0.3, 1, -1.55], [0.11, 0.6, 0.11], [0.5, 0, -s * 0.2]); part(root, ball(), main, [s * 0.65, -0.55, 0.6], [0.24, 0.24, 0.42]); });
    const flap = wings(root, [0.55, 0.3, -0.2], (w, s) => {
      side(w, slab('drwing', [[0, 0.6], [1.5, 1.2], [3.1, 0.5], [2.6, -0.2], [2.2, -0.9], [1.6, -0.45], [1, -1.05], [0.5, -0.55], [0, -0.7]], 0.06), acc, [0, 0, 0], s);
      part(w, tube(), main, [s * 0.75, 0.08, -0.9], [0.1, 1.65, 0.1], [0, s * 0.38, HALF]);
      part(w, tube(), main, [s * 2.3, 0.08, -0.85], [0.08, 1.75, 0.08], [0, -s * 0.41, HALF]);
    });
    return { scarf: pilot(root, [0, 0.6, -0.55]), move: (t) => { flap(0.15 + Math.sin(t * 5.5) * 0.36); segs.forEach((g, i) => { g.position.x = Math.sin(t * 3.4 - i * 0.6) * i * 0.09; g.position.y = Math.cos(t * 2.6 - i * 0.5) * i * 0.05; }); } };
  },

  'chuon-chuon': (root, c) => {
    const main = mat(c.main), acc = mat(c.accent), dark = mat(DARK);
    part(root, ball(), main, [0, 0, -0.35], [0.95, 0.88, 1.3]);
    both((s) => part(root, ball(), new THREE.MeshStandardMaterial({ color: '#9ff0ff', roughness: 0.1, transparent: true, opacity: 0.75 }), [s * 0.48, 0.18, -1.1], [0.5, 0.52, 0.55]));
    for (let i = 0; i < 6; i++) part(root, ball(), i % 2 ? acc : main, [0, 0.1, 0.95 + i * 0.42], [0.34 - i * 0.03, 0.34 - i * 0.03, 0.3]);
    fin(root, 0.2, 3.1, acc, 0.75);
    both((s) => {
      part(root, tube(), dark, [s * 0.7, -1.15, -0.2], [0.07, 2.5, 0.07], [HALF, 0, 0]);
      for (const z of [-0.8, 0.35]) part(root, tube(), dark, [s * 0.62, -0.88, z], [0.05, 0.6, 0.05], [0, 0, s * 0.25]);
    });
    // the cat sits in front of the mast so the big rotor turns above its ears
    const scarf = pilot(root, [0, 0.6, -0.55]);
    part(root, tube(), dark, [0, 1.25, 0.25], [0.1, 1.2, 0.1]);
    const rotor = new THREE.Group(); rotor.position.set(0, 1.88, 0.25); root.add(rotor);
    for (let i = 0; i < 2; i++) part(rotor, box(), mat(c.trim), [0, 0, 0], [6.2, 0.05, 0.3], [0, i * HALF, 0]);
    part(rotor, ball(), acc, [0, 0.05, 0], [0.26, 0.18, 0.26]);
    part(rotor, geo('disc', () => new THREE.CircleGeometry(1, 28)), new THREE.MeshBasicMaterial({ color: c.trim, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0], 3.1, [HALF, 0, 0]);
    const back = new THREE.Group(); back.position.set(0.3, 0.5, 3.15); root.add(back);
    for (const r of [0, HALF]) part(back, box(), dark, [0, 0, 0], [0.05, 1.3, 0.12], [r, 0, 0]);
    return { scarf, move: (t) => { rotor.rotation.y = t * 21; back.rotation.x = t * 27; } };
  },

  'ca-voi': (root, c) => {
    const main = mat(c.main), belly = mat(c.trim), acc = mat(c.accent);
    part(root, ball(), main, [0, 0, -0.2], [1.3, 1.1, 2.1]);
    part(root, ball(), belly, [0, -0.28, -0.35], [1.18, 0.92, 1.95]);
    for (let i = -2; i <= 2; i++) part(root, tube(), mat('#b9cdf0'), [i * 0.3, -1.08 + Math.abs(i) * 0.09, -0.6], [0.035, 1.6, 0.035], [HALF, 0, 0]);
    eyes(root, 0.98, 0.12, -1.35, 0.2); both((s) => part(root, ball(), acc, [s * 1.02, -0.22, -1.3], [0.16, 0.1, 0.16]));
    part(root, cone(), main, [0, 0.1, 2.1], [0.75, 2, 0.65], [HALF, 0, 0]);
    const fluke = new THREE.Group(); fluke.position.set(0, 0.15, 2.8); root.add(fluke);
    const flap = wings(root, [1.05, -0.3, -0.35], (w, s) => { side(w, slab('whalefin', [[0, 0.55], [1.5, 0.35], [2.4, -0.55], [2.1, -0.85], [0, -0.45]], 0.16), main, [0, 0, 0], s); });
    both((s) => side(fluke, slab('fluke', [[0, 0.4], [0.9, 0.35], [1.8, -0.55], [1, -0.4], [0, -0.35]], 0.12), main, [0, 0, 0], s));
    const water = new THREE.Group(); water.position.set(0, 0.9, -1.35); root.add(water);
    for (let i = 0; i < 5; i++) part(water, ball(), mat('#9fe8ff', 0.35), [(i - 2) * 0.24, 0.9 - Math.abs(i - 2) * 0.22, 0], 0.17);
    part(water, tube(), mat('#9fe8ff', 0.35), [0, 0.4, 0], [0.09, 0.8, 0.09]);
    return { scarf: pilot(root, [0, 0.85, -0.5]), move: (t) => { flap(-0.1 + Math.sin(t * 2.6) * 0.2); fluke.rotation.x = Math.sin(t * 2.6) * 0.3; water.scale.y = 0.8 + Math.sin(t * 6) * 0.25; } };
  },

  'may-bay-giay': (root, c) => {
    // two folded sheets meeting in a keel; vertices listed by hand so the creases stay sharp
    const sheet = (v: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
    const paper = new THREE.MeshStandardMaterial({ color: c.main, side: THREE.DoubleSide, roughness: 0.9 }), under = new THREE.MeshStandardMaterial({ color: '#d9dce6', side: THREE.DoubleSide, roughness: 0.9 });
    both((s) => {
      part(root, sheet([0.12 * s, 0.15, -2.9, 2.7 * s, 0.45, 2, 0.28 * s, 0.15, 2]), paper, [0, 0, 0]);
      part(root, sheet([0, -0.05, -2.9, 0.28 * s, 0.15, 2, 0, -0.95, 2]), under, [0, 0, 0]);
      part(root, sheet([0.12 * s, 0.19, -2.9, 1.5 * s, 0.34, 0.6, 0.24 * s, 0.2, 0.9]), under, [0, 0, 0]);
      const a = new THREE.Vector3(), b = new THREE.Vector3(); // ruled lines, like a page from an exercise book
      for (let i = 1; i < 7; i++) {
        const k = i / 7, z = -2.9 + 4.9 * k; a.set((0.12 + 0.16 * k) * s, 0.17, z); b.set((0.12 + 2.58 * k) * s, 0.17 + 0.3 * k, z);
        const line = part(root, box(), mat(i === 5 ? c.accent : c.trim), [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.03, z], [a.distanceTo(b), 0.02, 0.05]); line.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
      }
    });
    part(root, slab('heart0', [[0, -0.5], [0.55, 0.1], [0.5, 0.4], [0.22, 0.45], [0, 0.22], [-0.22, 0.45], [-0.5, 0.4], [-0.55, 0.1]], 0.04), mat(c.accent), [1.35, 0.36, 1.35], 0.7, [0, 0, 0.12]);
    return { scarf: pilot(root, [0, 0.15, 0.2]) };
  },

  'phuong-hoang': (root, c) => {
    const main = mat(c.main, 0.12), gold = mat(c.accent, 0.3), trim = mat(c.trim);
    part(root, ball(), main, [0, 0, 0], [0.68, 0.66, 1.65]);
    part(root, ball(), gold, [0, -0.2, -0.2], [0.55, 0.52, 1.35]);
    part(root, ball(), main, [0, 0.45, -1.6], [0.48, 0.46, 0.52]); eyes(root, 0.3, 0.55, -1.9, 0.16);
    part(root, cone(), gold, [0, 0.36, -2.3], [0.18, 0.7, 0.18], [-HALF - 0.15, 0, 0]);
    for (const a of [-0.35, 0, 0.35]) part(root, cone(), gold, [a * 0.5, 1.05, -1.35], [0.1, 0.8, 0.1], [0.6, 0, -a]);
    const feather = slab('feather', [[0, 0.25], [1.1, 0.3], [2, 0], [1.1, -0.3], [0, -0.25]], 0.06);
    const flap = wings(root, [0.45, 0.2, -0.25], (w, s) => {
      for (let i = 0; i < 6; i++) { const f = side(w, feather, i % 2 ? gold : main, [s * (0.15 + i * 0.12), -i * 0.02, -0.55 + i * 0.27], s, 1.6 - i * 0.16); f.rotation.y = -s * (0.05 + i * 0.17); }
      side(w, slab('phbar', [[0, 0.3], [2.3, 0.25], [2.4, 0], [0, -0.35]], 0.1), trim, [0, 0.07, -0.55], s, 0.75);
    });
    const plume = [-0.55, -0.27, 0, 0.27, 0.55].map((a, i) => {
      const g = new THREE.Group(); g.position.set(a * 0.4, 0.05, 1.3); g.rotation.y = a; root.add(g);
      part(g, slab('plume', [[-0.14, 0], [0.14, 0], [0.24, -1.7], [0, -2.3], [-0.24, -1.7]], 0.05), i % 2 ? gold : main, [0, 0, 0]);
      part(g, ball(), gold, [0, 0.06, 1.75], [0.17, 0.08, 0.26]);
      return g;
    });
    return { scarf: pilot(root, [0, 0.5, -0.4]), move: (t) => { flap(0.12 + Math.sin(t * 6) * 0.34); plume.forEach((g, i) => { g.rotation.x = Math.sin(t * 5 - i * 0.7) * 0.14; }); } };
  },

  'can-dau-van': (root, c) => {
    const main = mat(c.main, 0.12), light = mat(c.trim, 0.12);
    const puffs = ([[0, 0, -1, 0.85], [0.95, -0.05, -0.55, 0.75], [-0.95, -0.05, -0.55, 0.75], [1.5, -0.1, 0.25, 0.6], [-1.5, -0.1, 0.25, 0.6], [0, 0, 0.1, 1.05], [0.75, 0, 0.75, 0.75], [-0.75, 0, 0.75, 0.75], [0, -0.05, 1.35, 0.68], [0.15, 0, 2, 0.48], [-0.1, 0.05, 2.5, 0.33], [0.05, 0.12, 2.9, 0.2]] as const)
      .map(([x, y, z, r], i) => part(root, blobGeo(i), i % 3 === 2 ? light : main, [x, y - 0.2, z], [r, r * 0.72, r]));
    both((s) => part(root, ring(0.16), light, [s * 1.15, 0.12, -0.75], [0.42, 0.42, 0.7], [0.5, s * 0.5, 0]));
    // no hull here, so the cat gets a body to sit on the cloud with
    part(root, ball(), mat('#f59a3c'), [0, 0.75, 0.05], [0.36, 0.42, 0.34]);
    part(root, ball(), mat('#fff1d0'), [0, 0.72, -0.12], [0.24, 0.32, 0.24]);
    both((s) => { part(root, ball(), mat('#f59a3c'), [s * 0.28, 0.5, -0.4], [0.14, 0.13, 0.36]); part(root, ball(), mat('#f59a3c'), [s * 0.42, 0.85, 0], [0.12, 0.28, 0.12], [0, 0, s * 0.7]); });
    part(root, tube(), mat(c.accent), [0.75, 0.85, -0.1], [0.06, 2.4, 0.06], [0.25, 0, -0.5]);
    both((s) => part(root, tube(), mat('#ffc23d', 0.3), [0.75 + s * 0.52, 0.85 + s * 0.96, -0.1 + s * 0.24], [0.08, 0.3, 0.08], [0.25, 0, -0.5]));
    const base = puffs.map((p) => p.position.clone());
    return { scarf: pilot(root, [0, 1.05, 0]), move: (t) => puffs.forEach((p, i) => { p.position.y = base[i].y + Math.sin(t * 3 + i) * 0.05; if (i > 8) p.position.x = base[i].x + Math.sin(t * 4 - i) * 0.16; }) };
  },
};

export function buildPlane(form: 0 | 1 | 2, c: PlaneDef = PLANES[0]): Plane {
  const root = new THREE.Group(), flames: THREE.Mesh[] = [];
  if (form === 0) return { root, flames, ...BUILD[c.id](root, c) };

  const flame = (x: number, y: number, z: number, r: number, len: number, color: string) => {
    flames.push(part(root, geo('flame', () => { const k = new THREE.ConeGeometry(1, 1, 14, 1, true); k.translate(0, 0.5, 0); return k; }), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide }), [x, y, z], [r, len, r], [HALF, 0, 0]));
    part(root, ball(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), [x, y, z], r * 0.6);
  };
  const main = mat(c.main), acc = mat(c.accent), trim = mat(c.trim);
  if (form === 1) {
    part(root, geo('fus1', () => new THREE.CylinderGeometry(0.5, 0.55, 3.2, 18)), trim, [0, 0, 0.3], 1, [-HALF, 0, 0]);
    part(root, cone(), main, [0, 0, -2.3], [0.5, 2, 0.5], [-HALF, 0, 0]);
    part(root, slab('wing1', [[0, 1.6], [0.5, 1.2], [3, -1], [3, -1.5], [0, -1.1], [-3, -1.5], [-3, -1], [-0.5, 1.2]]), main, [0, -0.1, 0.3]);
    both((s) => {
      part(root, slab('fin1', [[0, -0.6], [1.2, -0.8], [1.2, -0.35], [0, 0.6]], 0.08), acc, [s * 0.75, 0.1, 1.4], 1, [0, 0, HALF - s * 0.3]);
      part(root, tube(), mat('#2b3350'), [s * 0.62, -0.05, 1.3], [0.36, 1.5, 0.36], [HALF, 0, 0]);
      part(root, tube(), trim, [s * 2.5, -0.3, 0.9], [0.13, 1.6, 0.13], [HALF, 0, 0]);
      part(root, cone(), acc, [s * 2.5, -0.3, -0.1], [0.13, 0.4, 0.13], [-HALF, 0, 0]);
      flame(s * 0.62, -0.05, 2.05, 0.3, 1.9, '#ff9a3d');
    });
    return { root, flames, scarf: pilot(root, [0, 0.4, -0.2]) };
  }
  const cyan = mat('#5ff2ff', 1.4), gold = mat('#ffc83d', 0.15);
  part(root, ball(), mat('#eef2ff'), [0, 0, -0.1], [0.95, 0.55, 2.5]);
  part(root, ball(), new THREE.MeshStandardMaterial({ color: '#8fe9ff', transparent: true, opacity: 0.38, roughness: 0.1 }), [0, 0.5, -0.45], [0.66, 0.72, 0.95]);
  pilot(root, [0, 0.3, -0.4]);
  part(root, slab('wing2', [[0, 1.3], [1.2, 0.5], [3.4, 1.2], [2.9, -1.1], [1.1, -1], [0, -1.4], [-1.1, -1], [-2.9, -1.1], [-3.4, 1.2], [-1.2, 0.5]]), main, [0, -0.12, 0.6]);
  both((s) => {
    part(root, box(), cyan, [s * 2.2, 0.06, 0.5], [1.3, 0.06, 0.12], [0, s * 0.25, 0]);
    part(root, tube(), acc, [s * 1.35, 0, 1.2], [0.42, 1.5, 0.42], [HALF, 0, 0]);
    part(root, ring(0.12), cyan, [s * 1.35, 0, 1.95], 0.4);
    flame(s * 1.35, 0, 1.95, 0.36, 2.6, '#4fd8ff');
  });
  part(root, ring(0.07), gold, [0, 0, 0.3], [1.25, 0.8, 1]);
  flame(0, 0, 2.2, 0.42, 3.2, '#b08bff');
  return { root, flames };
}

/** Seats Mom (left) and Dad (right) in little sidecars next to the pilot, whatever the plane. */
export function seatParent(plane: Plane, who: 'mom' | 'dad') {
  const seat = plane.root.getObjectByName('pilot')!.position, pod = new THREE.Group(), s = who === 'mom' ? -1 : 1;
  pod.position.set(seat.x + s * 1.08, seat.y + 0.12, seat.z + 0.25); pod.name = who; plane.root.add(pod);
  part(pod, ball(), mat(who === 'mom' ? '#ffb3d0' : '#7fb0f5'), [0, -0.32, 0.05], [0.5, 0.38, 0.68]);
  part(pod, ring(0.14), mat('#ffffff'), [0, -0.12, 0.05], [0.44, 0.58, 0.5], [HALF, 0, 0]);
  part(pod, tube(), mat(DARK), [-s * 0.55, -0.3, 0], [0.06, 0.7, 0.06], [0, 0, HALF]);
  pod.add(buildParent(who));
}

/** One picture per plane for the hangar, shot with a throwaway renderer; null without WebGL. */
export function planePhotos(w = 300, h = 200): Record<string, string> | null {
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return null; }
  r.setSize(w, h, false);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(23, w / h, 0.1, 100), sun = new THREE.DirectionalLight('#fff2dc', 2.6);
  sun.position.set(-4, 8, -7); scene.add(new THREE.HemisphereLight('#ffffff', '#a99fd0', 1.7), sun);
  cam.position.set(-6.6, 5.6, -11); cam.lookAt(0, 0.25, 0.15);
  const out: Record<string, string> = {};
  for (const c of PLANES) {
    const p = buildPlane(0, c); p.move?.(0.12); scene.add(p.root);
    r.render(scene, cam); out[c.id] = r.domElement.toDataURL(); scene.remove(p.root);
  }
  r.dispose(); r.forceContextLoss();
  return out;
}
