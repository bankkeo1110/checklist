// The child's ten fighters and the three upgrades of each. All look towards -z.
import * as THREE from 'three';
import { PLANES, type PlaneDef } from '@/lib/sky/planes';
import { ball, box, buildAviator, cone, geo, loft, mat, metal, part, ring, setReflections, tube, type V3 } from './skyModels';

export interface Plane { root: THREE.Group; flames: THREE.Mesh[]; /** rotors, reactors, plumes */ move?: (t: number) => void }

export const HALF = Math.PI / 2, DARK = '#171b28';
export const both = (f: (s: 1 | -1) => void) => { f(1); f(-1); };

/** Fuselage from [z, half width, half height, y] sections, with a fighter's sharp side edge. */
export function hull(to: THREE.Object3D, key: string, secs: [number, number, number, number?][], m: THREE.Material, p: V3 = [0, 0, 0]) {
  const o = [[0, 1], [0.5, 0.74], [1, 0.02], [0.6, -0.62], [0, -0.78], [-0.6, -0.62], [-1, 0.02], [-0.5, 0.74]];
  return part(to, loft(key, () => secs.map(([z, w, h, y = 0]) => o.map(([a, b]): V3 => [a * w, y + b * h, z]))), m, p);
}
type Sec = [x: number, y: number, front: number, back: number, thick: number];
/** A blade with a diamond profile, built outwards along x: wings, fins, spikes. */
export const blade = (key: string, secs: Sec[]) => loft(key, () => secs.map(([x, y, a, b, t]): V3[] => [[x, y, a], [x, y + t, a + (b - a) * 0.45], [x, y, b], [x, y - t, a + (b - a) * 0.45]]));
/** The same blade on both sides; `tilt` lifts it, HALF stands it upright. */
export function pair(to: THREE.Object3D, key: string, secs: Sec[], m: THREE.Material, p: V3 = [0, 0, 0], tilt = 0, k = 1) {
  const g = blade(key, secs);
  both((s) => { const o = part(to, g, m, [s * p[0], p[1], p[2]], k, [0, 0, s * tilt]); o.scale.x *= s; });
}
const upright = (to: THREE.Object3D, key: string, secs: Sec[], m: THREE.Material, p: V3) => part(to, blade(key, secs), m, p, 1, [0, 0, HALF]);
export const bar = (to: THREE.Object3D, color: string, p: V3, s: V3, r: V3 = [0, 0, 0], glow = 1.3) => part(to, box(), mat(color, glow), p, s, r);

function missile(to: THREE.Object3D, x: number, y: number, z: number, tip: string, len = 1.3) {
  part(to, tube(), mat('#d9dee6'), [x, y, z], [0.1, len, 0.1], [HALF, 0, 0]);
  part(to, cone(), mat(tip, 0.3), [x, y, z - len / 2 - 0.14], [0.1, 0.28, 0.1], [-HALF, 0, 0]);
  for (const r of [0.78, -0.78]) part(to, box(), mat(DARK), [x, y, z + len / 2 - 0.12], [0.46, 0.03, 0.2], [0, 0, r]);
}
export function gun(to: THREE.Object3D, x: number, y: number, z: number, len: number, glow: string, r = 0.07) {
  part(to, tube(), metal(DARK), [x, y, z], [r, len, r], [HALF, 0, 0]);
  part(to, tube(), mat(glow, 1.4), [x, y, z - len / 2], [r * 1.3, 0.1, r * 1.3], [HALF, 0, 0]);
}
/** Tinted canopy with the pilot's helmet inside. */
export function cockpit(to: THREE.Object3D, y: number, z: number, tint = '#5fd4ff', k = 1) {
  const g = buildAviator('pilot'); g.name = 'pilot'; g.position.set(0, y - 0.06 * k, z); g.scale.setScalar(0.6 * k); to.add(g);
  const glass = new THREE.MeshStandardMaterial({ color: tint, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.36, side: THREE.DoubleSide, flatShading: true, depthWrite: false });
  const c = hull(to, 'canopy', [[-1.25, 0.04, 0.03, -0.02], [-0.65, 0.33, 0.36], [0, 0.42, 0.6], [0.5, 0.36, 0.5], [1, 0.1, 0.12]], glass, [0, y - 0.08, z]); c.scale.setScalar(k);
}
type Flame = (x: number, y: number, z: number, r: number, k: number, color: string) => void;
/** Heavy nozzle with a hot core; the flame grows on boost. */
export function engine(to: THREE.Object3D, flame: Flame, x: number, y: number, z: number, r: number, color: string, k = 0.5) {
  part(to, geo('nozzle', () => new THREE.CylinderGeometry(0.82, 1, 1, 10, 1, true)), metal('#3a3f4e'), [x, y, z - r * 0.5], [r * 1.18, r * 1.5, r * 1.18], [HALF, 0, 0]);
  part(to, ring(0.12), metal(DARK), [x, y, z + r * 0.2], r);
  flame(x, y, z, r * 0.8, k, color);
}

type Build = (root: THREE.Group, c: PlaneDef, flame: Flame) => Plane['move'] | void;
const BUILD: Record<string, Build> = {
  'chim-ung': (root, c, flame) => {
    const main = metal(c.main), acc = metal(c.accent), trim = metal(c.trim), dark = metal(DARK);
    hull(root, 'ung', [[-3.1, 0.03, 0.03, -0.08], [-2.2, 0.27, 0.24], [-1, 0.5, 0.42], [0.5, 0.78, 0.46], [1.9, 0.72, 0.36]], main);
    hull(root, 'ung-nose', [[-3.12, 0.035, 0.035, -0.08], [-2.5, 0.2, 0.17, -0.02]], dark);
    pair(root, 'ung-wing', [[0.4, 0, -0.7, 1.7, 0.16], [1.7, -0.02, 0.35, 1.75, 0.09], [3.2, -0.06, 1.35, 1.8, 0.03]], main);
    pair(root, 'ung-edge', [[1.72, 0.04, 0.3, 0.75, 0.09], [3.24, -0.03, 1.3, 1.62, 0.04]], acc);
    pair(root, 'ung-canard', [[0.35, 0.1, -1.6, -0.85, 0.07], [1.35, 0.14, -0.95, -0.65, 0.02]], acc);
    pair(root, 'ung-fin', [[0, 0, -0.6, 0.65, 0.09], [1.35, 0, 0.3, 0.8, 0.03]], main, [0.62, 0.22, 1.2], 1.25);
    pair(root, 'ung-fintip', [[1.05, 0, 0.1, 0.76, 0.055], [1.38, 0, 0.32, 0.82, 0.03]], acc, [0.62, 0.22, 1.2], 1.25);
    both((s) => { part(root, box(), dark, [s * 0.66, -0.14, -0.5], [0.34, 0.36, 0.5], [0, s * 0.2, 0]); part(root, box(), trim, [s * 0.74, -0.12, 0.3], [0.32, 0.36, 1.3]); missile(root, s * 1.7, -0.24, 0.8, c.accent); missile(root, s * 2.4, -0.22, 1.2, c.accent, 1); engine(root, flame, s * 0.38, 0, 2.05, 0.34, '#ff9a3d'); });
    cockpit(root, 0.42, -0.85, '#ffc56b');
  },

  'ong-bap-cay': (root, c, flame) => {
    const main = metal(c.main), dark = metal(c.accent), steel = metal(c.trim);
    hull(root, 'ong', [[-2.3, 0.18, 0.16], [-1.7, 0.42, 0.38], [-0.4, 0.62, 0.52], [0.7, 0.66, 0.56], [1.5, 0.5, 0.42]], main);
    for (const [z, w] of [[-0.05, 0.67], [0.5, 0.7], [1.05, 0.65]]) hull(root, `ong-band${z}`, [[z, w, w * 0.86], [z + 0.26, w, w * 0.86]], dark);
    // insect wings: a long pair raised in front, a short pair drooping behind
    pair(root, 'ong-wing', [[0.3, 0, -0.75, 0.55, 0.13], [1.7, 0.1, 0.1, 0.95, 0.08], [3.3, 0.35, 1.5, 1.85, 0.02]], dark, [0.1, 0.25, -0.35], 0.16);
    pair(root, 'ong-stripe', [[1.75, 0.115, 0.13, 0.98, 0.09], [2.2, 0.17, 0.52, 1.22, 0.07]], main, [0.1, 0.25, -0.35], 0.16);
    pair(root, 'ong-hind', [[0.3, 0, -0.4, 0.6, 0.1], [2.1, -0.1, 1.1, 1.4, 0.02]], main, [0.1, -0.1, 0.95], -0.32);
    both((s) => { gun(root, s * 1.05, 0.12, -0.75, 1.5, '#ff4a2e'); part(root, box(), dark, [s * 1.05, 0.2, -0.2], [0.2, 0.22, 0.8]); });
    both((s) => { bar(root, '#ff3b2e', [s * 0.3, 0.2, -1.92], [0.3, 0.09, 0.34], [0, s * 0.35, -s * 0.4], 1.6); engine(root, flame, s * 0.5, -0.05, 1.75, 0.27, '#ffb03d'); part(root, box(), steel, [s * 0.52, -0.05, 1.1], [0.42, 0.42, 1.1]); });
    gun(root, 0, -0.05, -2.8, 1.6, '#ff4a2e', 0.11);
    upright(root, 'ong-fin', [[0, 0, -0.7, 0.55, 0.09], [0.95, 0, 0.25, 0.75, 0.03]], dark, [0, 0.4, 1]);
    cockpit(root, 0.44, -0.75, '#ffd76b');
  },

  'ca-map-thep': (root, c, flame) => {
    const main = metal(c.main), belly = metal(c.trim), dark = metal(DARK);
    hull(root, 'map', [[-3, 0.14, 0.14, 0.08], [-2.4, 0.42, 0.36, 0.06], [-1.2, 0.66, 0.56], [0.4, 0.74, 0.58], [1.6, 0.46, 0.4, 0.05], [2.3, 0.26, 0.26, 0.08]], main);
    hull(root, 'map-belly', [[-2.5, 0.3, 0.24, -0.16], [-1.2, 0.56, 0.44, -0.2], [0.4, 0.62, 0.44, -0.22], [1.5, 0.34, 0.26, -0.12]], belly);
    hull(root, 'map-mouth', [[-2.78, 0.24, 0.1, -0.12], [-2.2, 0.46, 0.14, -0.15], [-1.5, 0.62, 0.1, -0.12]], mat('#8f1218', 0.15));
    both((s) => {
      for (let i = 0; i < 6; i++) { // steel teeth, upper and lower
        const z = -2.68 + i * 0.22, x = s * (0.25 + i * 0.066);
        part(root, cone(), mat('#ffffff', 0.2), [x, -0.06, z], [0.075, 0.24, 0.05], [Math.PI, s * 1.2, 0]);
        if (i < 5) part(root, cone(), mat('#ffffff', 0.2), [x + s * 0.03, -0.24, z + 0.1], [0.07, 0.2, 0.05], [0, s * 1.2, 0]);
      }
      bar(root, '#ff2a2a', [s * 0.43, 0.24, -2.05], [0.06, 0.09, 0.36], [0.25, s * 0.25, 0], 1.7);
      for (let i = 0; i < 3; i++) part(root, box(), dark, [s * 0.7, 0.02, -0.75 + i * 0.2], [0.09, 0.42, 0.06], [0.3, 0, 0]);
      part(root, tube(), dark, [s * 1.45, -0.1, 0.45], [0.34, 1.5, 0.34], [HALF, 0, 0]); part(root, cone(), belly, [s * 1.45, -0.1, -0.5], [0.2, 0.5, 0.2], [-HALF, 0, 0]);
      engine(root, flame, s * 1.45, -0.1, 1.35, 0.32, '#4fb8ff'); missile(root, s * 2.2, -0.26, 0.6, c.accent);
    });
    pair(root, 'map-wing', [[0.45, -0.05, -0.75, 0.95, 0.15], [1.9, -0.1, 0.1, 1.1, 0.09], [3.35, -0.28, 1.2, 1.6, 0.03]], main);
    upright(root, 'map-dorsal', [[0, 0, -0.95, 0.85, 0.13], [0.9, 0, 0.05, 0.85, 0.08], [1.55, 0, 0.75, 1.1, 0.02]], main, [0, 0.42, 0.75]);
    upright(root, 'map-tail', [[-0.8, 0, 0.45, 0.8, 0.03], [0, 0, -0.35, 0.4, 0.1], [1.25, 0, 0.65, 1.05, 0.03]], main, [0, 0.08, 2.1]);
    pair(root, 'map-stab', [[0.15, 0, -0.3, 0.35, 0.07], [1.15, 0, 0.3, 0.6, 0.02]], main, [0, 0.05, 1.8]);
    cockpit(root, 0.48, -0.85, '#7fdcff');
  },

  'bong-ma': (root, c, flame) => {
    const main = metal(c.main), panel = metal(c.trim);
    pair(root, 'ma-wing', [[0, 0, -2.5, 1.25, 0.42], [0.85, 0, -1.45, 1.75, 0.3], [1.9, -0.02, -0.15, 1.2, 0.13], [3.6, -0.06, 1.85, 2.2, 0.03]], main);
    pair(root, 'ma-panel', [[0.45, 0.17, -1.35, 0.9, 0.2], [1.25, 0.1, -0.45, 0.9, 0.12]], panel);
    both((s) => {
      // violet light runs along the leading edge
      const a = new THREE.Vector3(s * 0.12, 0.03, -2.42), b = new THREE.Vector3(s * 1.9, 0.02, -0.2), d = new THREE.Vector3(s * 3.55, -0.04, 1.8);
      for (const [p, q] of [[a, b], [b, d]]) { const o = bar(root, c.accent, [0, 0, 0], [0.07, 0.07, p.distanceTo(q)], [0, 0, 0], 1.8); o.position.copy(p).add(q).multiplyScalar(0.5); o.lookAt(q); }
      part(root, box(), metal(DARK), [s * 0.72, 0.3, -0.25], [0.5, 0.2, 0.8], [0.18, -s * 0.2, 0]);
      bar(root, c.accent, [s * 0.72, 0.32, -0.64], [0.4, 0.07, 0.05], [0, -s * 0.2, 0], 1.6);
      engine(root, flame, s * 0.72, 0.12, 1.65, 0.25, '#b46bff', 0.55);
      bar(root, c.accent, [s * 1.35, 0.13, 0.75], [0.62, 0.04, 0.06], [0, -s * 0.5, 0]);
    });
    pair(root, 'ma-fin', [[0, 0, -0.45, 0.4, 0.06], [0.7, 0, 0.2, 0.55, 0.02]], main, [1.3, 0.12, 1.1], 1);
    cockpit(root, 0.36, -0.75, '#c08bff');
  },

  'hac-long': (root, c, flame) => {
    const main = metal(c.main), dark = metal(c.trim), bone = metal('#cfd6c4');
    hull(root, 'long', [[-1.7, 0.34, 0.32, 0.05], [-0.6, 0.62, 0.52], [0.5, 0.7, 0.52], [1.6, 0.44, 0.36], [2.3, 0.2, 0.2]], main);
    // the head: long snout, open jaw, horns swept back
    hull(root, 'long-head', [[-3.05, 0.14, 0.12, 0.06], [-2.5, 0.32, 0.24, 0.1], [-1.9, 0.44, 0.36, 0.14], [-1.4, 0.36, 0.32, 0.08]], main);
    hull(root, 'long-jaw', [[-2.8, 0.1, 0.06, -0.34], [-2.2, 0.26, 0.12, -0.3], [-1.5, 0.3, 0.16, -0.18]], dark);
    bar(root, c.accent, [0, -0.13, -2.25], [0.36, 0.08, 0.8], [0.1, 0, 0], 1.6);
    both((s) => {
      bar(root, c.accent, [s * 0.36, 0.33, -2.12], [0.08, 0.1, 0.36], [0.3, s * 0.3, s * 0.5], 2);
      for (let i = 0; i < 4; i++) part(root, cone(), bone, [s * (0.14 + i * 0.05), -0.06, -2.85 + i * 0.2], [0.045, 0.2, 0.045], [Math.PI, 0, 0]);
      part(root, cone(), bone, [s * 0.36, 0.55, -1.25], [0.12, 1.25, 0.12], [1.15, 0, -s * 0.3]);
      part(root, cone(), bone, [s * 0.5, 0.2, -1.2], [0.08, 0.8, 0.08], [1.3, 0, -s * 0.8]);
      bar(root, c.accent, [s * 0.62, 0.16, 0.1], [0.05, 0.06, 1.3], [0, -s * 0.05, 0], 1.4);
      engine(root, flame, s * 0.42, -0.05, 1.95, 0.28, '#4dff9a', 0.55);
    });
    // three hooked fingers per wing with torn membranes between them
    pair(root, 'long-w1', [[0.4, 0.1, -0.7, 1, 0.14], [1.6, 0.55, -0.55, 0.8, 0.08], [3.4, 0.35, 0.95, 1.25, 0.02]], main);
    pair(root, 'long-w2', [[0.4, 0.06, 0.2, 1.25, 0.09], [1.5, 0.36, 0.4, 1.3, 0.05], [2.7, 0.12, 1.75, 2, 0.015]], dark);
    pair(root, 'long-w3', [[0.4, 0.02, 0.6, 1.5, 0.08], [1.2, 0.16, 1, 1.7, 0.04], [1.85, -0.02, 2.2, 2.4, 0.015]], main);
    pair(root, 'long-claw', [[0, 0, -0.35, 0.1, 0.07], [0.1, 0.1, -0.75, -0.5, 0.02]], bone, [1.6, 0.55, -0.4]);
    for (let i = 0; i < 7; i++) upright(root, 'long-spine', [[0, 0, -0.2, 0.22, 0.05], [0.52, 0, 0.32, 0.4, 0.01]], i % 2 ? mat(c.accent, 0.9) : bone, [0, 0.42 - i * 0.04, 0.1 + i * 0.36]);
    upright(root, 'long-tail', [[-0.55, 0, 0.7, 0.8, 0.02], [0, 0, -0.1, 0.55, 0.07], [0.55, 0, 0.7, 0.8, 0.02]], dark, [0, 0, 2.5]);
    cockpit(root, 0.42, -0.6, '#8dffc0');
  },

  'bo-cap': (root, c, flame) => {
    const main = metal(c.main), dark = metal(c.trim), acc = mat(c.accent, 1.2);
    hull(root, 'cap', [[-2.3, 0.2, 0.18, -0.12], [-1.6, 0.42, 0.42, -0.02], [-0.3, 0.6, 0.62], [0.9, 0.56, 0.52, 0.04], [1.6, 0.26, 0.28, 0.12]], main);
    // the tail arches up over the body like a sting
    const tail: [number, number][] = [[0.15, 1.5], [0.35, 2.1], [0.75, 2.6], [1.3, 2.85]];
    tail.slice(1).forEach(([y, z], i) => { const [py, pz] = tail[i], o = part(root, box(), i % 2 ? dark : main, [0, (y + py) / 2, (z + pz) / 2], [0.36 - i * 0.06, 0.34 - i * 0.05, Math.hypot(y - py, z - pz) + 0.12]); o.rotation.x = -Math.atan2(y - py, z - pz); });
    gun(root, 0, 1.45, 2.45, 1.1, c.accent, 0.1);
    const rear = new THREE.Group(); rear.position.set(0.24, 0.85, 2.7); root.add(rear);
    for (const r of [0, HALF]) part(rear, box(), dark, [0, 0, 0], [0.05, 1.25, 0.12], [r, 0, 0]);
    both((s) => {
      part(root, blade('cap-stub', [[0.4, 0, -0.35, 0.6, 0.1], [1.75, -0.08, -0.1, 0.45, 0.05]]), main, [0, -0.05, 0]).scale.x = s;
      for (const x of [1.05, 1.65]) { part(root, geo('pod', () => new THREE.CylinderGeometry(1, 1, 1, 8)), dark, [s * x, -0.3, 0], [0.23, 1.15, 0.23], [HALF, 0, 0]); for (const [a, b] of [[-0.09, 0.08], [0.09, 0.08], [0, -0.09]]) part(root, ball(), acc, [s * x + a, -0.3 + b, -0.6], 0.065); }
      part(root, box(), dark, [s * 0.48, 0.52, 0.45], [0.36, 0.34, 1.2]); engine(root, flame, s * 0.48, 0.52, 1.2, 0.17, '#ff9a3d', 0.32);
      for (const y of [0, 1]) part(root, box(), dark, [s * (0.62 - y * 0.14), -0.86 + y * 0.18, -0.1 - y * 0.35], [0.07, y ? 0.4 : 0.07, y ? 0.08 : 2.3], [0, 0, y ? s * 0.4 : 0]);
      bar(root, '#ff3a1f', [s * 0.26, 0, -2], [0.2, 0.07, 0.2], [0, s * 0.5, -s * 0.3], 1.7);
    });
    gun(root, 0, -0.42, -2.1, 1.3, c.accent, 0.09);
    part(root, tube(), dark, [0, 0.95, 0.35], [0.12, 0.9, 0.12]);
    const rotor = new THREE.Group(); rotor.position.set(0, 1.42, 0.35); root.add(rotor);
    for (let i = 0; i < 3; i++) { part(rotor, box(), dark, [0, 0, 0], [5.8, 0.05, 0.26], [0, (i * Math.PI) / 3, 0]); both((s) => part(rotor, box(), acc, [Math.cos((i * Math.PI) / 3) * s * 2.75, 0.01, -Math.sin((i * Math.PI) / 3) * s * 2.75], [0.3, 0.06, 0.27], [0, (i * Math.PI) / 3, 0])); }
    part(rotor, geo('disc', () => new THREE.CircleGeometry(1, 28)), new THREE.MeshBasicMaterial({ color: '#20242f', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0], 2.9, [HALF, 0, 0]);
    cockpit(root, 0.42, -0.85, '#ffb27a', 0.95);
    return (t) => { rotor.rotation.y = t * 21; rear.rotation.x = t * 27; };
  },

  'phao-dai': (root, c, flame) => {
    const main = metal(c.main), dark = metal(c.trim), acc = metal(c.accent);
    hull(root, 'dai', [[-2.5, 0.36, 0.3, -0.05], [-1.9, 0.68, 0.56], [0, 0.92, 0.68], [1.5, 0.84, 0.6], [2.2, 0.5, 0.42]], main);
    hull(root, 'dai-plate', [[-1.7, 0.5, 0.14, 0.52], [0.2, 0.62, 0.18, 0.62], [1.6, 0.5, 0.14, 0.54]], dark);
    pair(root, 'dai-wing', [[0.6, 0.05, -0.8, 1.35, 0.26], [2.1, 0.05, -0.35, 1.2, 0.18], [3.5, 0.08, 0.35, 1.05, 0.06]], main);
    pair(root, 'dai-mark', [[2.75, 0.06, 0, 1.12, 0.15], [3.05, 0.07, 0.14, 1.1, 0.12]], acc);
    both((s) => {
      for (const x of [1.35, 2.4]) { part(root, geo('pod', () => new THREE.CylinderGeometry(1, 1, 1, 8)), dark, [s * x, -0.08, 0.05], [0.36, 1.9, 0.36], [HALF, 0, 0]); part(root, ring(0.12), acc, [s * x, -0.08, -0.9], 0.33); part(root, ball(), metal('#0b0d14'), [s * x, -0.08, -0.85], [0.28, 0.28, 0.1]); engine(root, flame, s * x, -0.08, 1.15, 0.33, '#ffb03d', 0.42); }
      for (const x of [0.95, 1.85, 2.9]) missile(root, s * x, -0.52, 0.1, '#ff3b2e', 1.35);
      gun(root, s * 0.42, 0.1, -2.7, 1.1, c.accent, 0.09);
    });
    const turret = new THREE.Group(); turret.position.set(0, 0.86, 1.15); root.add(turret);
    part(turret, geo('pod', () => new THREE.CylinderGeometry(1, 1, 1, 8)), dark, [0, 0, 0], [0.42, 0.34, 0.42]); both((s) => gun(turret, s * 0.16, 0.1, -0.65, 1.2, c.accent));
    pair(root, 'dai-fin', [[0, 0, -0.5, 0.65, 0.12], [1.3, 0, 0.15, 0.75, 0.05]], main, [0.62, 0.35, 1.75], 1.35);
    cockpit(root, 0.6, -1.05, '#ffcf7a');
    return (t) => { turret.rotation.y = Math.sin(t * 0.8) * 0.5; };
  },

  'tia-chop': (root, c, flame) => {
    const main = metal(c.main), blue = metal(c.accent), dark = metal(c.trim);
    hull(root, 'chop', [[-4, 0.02, 0.02, -0.06], [-2.6, 0.17, 0.15, -0.02], [-1.2, 0.34, 0.32], [0.6, 0.44, 0.38], [1.9, 0.5, 0.4]], main);
    hull(root, 'chop-nose', [[-4.02, 0.025, 0.025, -0.06], [-3.1, 0.12, 0.11, -0.03]], blue);
    pair(root, 'chop-wing', [[0.2, -0.05, -1.9, 1.8, 0.09], [0.75, -0.05, -0.2, 1.85, 0.09], [2.3, -0.08, 1.45, 2.15, 0.02]], main);
    pair(root, 'chop-tip', [[1.5, -0.03, 0.62, 1.98, 0.07], [2.36, -0.06, 1.48, 2.2, 0.03]], blue);
    both((s) => { // lightning bolts down each wing
      ([[0.75, 0.2, 0.75, 0.55], [0.92, 0.72, 0.45, -0.75], [1.14, 1.2, 0.75, 0.5]] as const).forEach(([x, z, l, a]) => bar(root, '#48c8ff', [s * x, 0.06, z], [0.1, 0.05, l], [0, s * a, 0], 1.6));
      part(root, box(), dark, [s * 0.46, -0.14, -0.1], [0.24, 0.32, 1.1]); gun(root, s * 0.3, -0.16, -1.7, 1.1, '#48c8ff', 0.05);
    });
    pair(root, 'chop-fin', [[0, 0, -0.55, 0.5, 0.07], [1.05, 0, 0.4, 0.75, 0.02]], blue, [0.38, 0.28, 1.4], 1.05);
    engine(root, flame, 0, 0, 2.15, 0.46, '#4fd0ff', 0.75);
    cockpit(root, 0.3, -0.8, '#7fdcff', 0.92);
  },

  'phuong-hoang': (root, c, flame) => {
    const main = metal(c.main), gold = metal(c.accent), dark = metal(c.trim);
    hull(root, 'hoang', [[-1.9, 0.22, 0.2, 0.05], [-0.9, 0.5, 0.42], [0.5, 0.62, 0.44], [1.7, 0.42, 0.34]], main);
    hull(root, 'hoang-beak', [[-3.2, 0.02, 0.03, -0.14], [-2.5, 0.16, 0.16, 0.02], [-1.7, 0.32, 0.27, 0.08]], gold);
    // swept forward, finished with separate steel feathers
    pair(root, 'hoang-wing', [[0.35, 0.05, -0.55, 1.1, 0.15], [1.7, 0.18, -0.95, 0.35, 0.09], [3.3, 0.4, -1.75, -1.2, 0.02]], main);
    for (let i = 0; i < 6; i++) pair(root, 'hoang-feather', [[0, 0, -0.2, 0.3, 0.04], [0.1, 0, 0.5, 0.95, 0.035], [0.32, 0, 1.5, 1.58, 0.01]], i % 2 ? gold : dark, [0.75 + i * 0.42, 0.1 + i * 0.045, 0.75 - i * 0.36], 0.12, 1.05 - i * 0.07);
    both((s) => {
      bar(root, '#ffe14a', [s * 0.24, 0.2, -1.95], [0.06, 0.08, 0.32], [0.25, s * 0.2, 0], 2);
      for (let i = 0; i < 3; i++) part(root, blade('hoang-crest', [[0, 0, -0.12, 0.2, 0.04], [0.6, 0, 0.62, 0.7, 0.01]]), i % 2 ? main : gold, [s * 0.12 * i, 0.32, -1.45 + i * 0.22], 1, [0, 0, HALF - s * i * 0.35]);
      gun(root, s * 0.5, -0.12, -1.2, 1.2, c.accent); engine(root, flame, s * 0.42, 0, 1.85, 0.33, '#ff7a1f', 0.85);
    });
    const plumes = [-0.6, 0, 0.6].map((a, i) => { const g = new THREE.Group(); g.position.set(a * 0.7, 0.18, 1.6); g.rotation.y = a * 0.5; root.add(g); part(g, blade('hoang-plume', [[-0.2, 0, 0.3, 1.5, 0.02], [0, 0, -0.1, 2.3, 0.06], [0.2, 0, 0.3, 1.5, 0.02]]), i === 1 ? gold : main, [0, 0, 0]); return g; });
    cockpit(root, 0.38, -0.6, '#ffb04a');
    return (t) => plumes.forEach((g, i) => { g.rotation.x = -0.12 + Math.sin(t * 4 - i) * 0.06; });
  },

  'than-sam': (root, c, flame) => {
    const main = metal(c.main), dark = metal(c.trim), volt = mat(c.accent, 1.8);
    hull(root, 'sam', [[-1.9, 0.2, 0.18], [-1, 0.5, 0.42], [0.5, 0.62, 0.5], [1.8, 0.42, 0.36]], dark);
    hull(root, 'sam-plate', [[-1.8, 0.26, 0.12, 0.12], [-0.4, 0.5, 0.18, 0.32], [1.3, 0.42, 0.16, 0.36]], main);
    both((s) => {
      // twin prongs, each edged with a blade of electricity
      hull(root, `sam-prong${s}`, [[-3.3, 0.03, 0.05], [-1.9, 0.18, 0.18], [0.2, 0.32, 0.26], [1.5, 0.24, 0.2]], main, [s * 1.2, -0.05, 0]);
      bar(root, c.accent, [s * 0.98, 0, -1.9], [0.06, 0.08, 2.4], [0, -s * 0.03, 0], 2);
      part(root, box(), dark, [s * 0.8, -0.02, 0.4], [0.6, 0.22, 1]);
      engine(root, flame, s * 1.2, -0.05, 1.75, 0.26, '#4fe3ff', 0.6);
    });
    pair(root, 'sam-wing', [[1.35, 0, -0.3, 1.2, 0.13], [2.3, 0.22, 0.35, 1.35, 0.08], [3.3, 0.85, 1.4, 1.75, 0.02]], main);
    pair(root, 'sam-low', [[1.35, -0.05, 0.2, 1.2, 0.09], [2.5, -0.65, 1.3, 1.7, 0.02]], dark);
    const reactor = new THREE.Group(); reactor.position.set(0, 0.12, 1.5); root.add(reactor);
    part(reactor, ring(0.1), main, [0, 0, 0], 1.02); part(reactor, ring(0.05), volt, [0, 0, 0.08], 0.86);
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; part(reactor, box(), volt, [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0], [0.32, 0.1, 0.16], [0, 0, a]); }
    engine(root, flame, 0, 0.05, 2, 0.34, '#9ff4ff', 0.6);
    cockpit(root, 0.42, -0.5, '#8ff0ff');
    return (t) => { reactor.rotation.z = t * 3.5; };
  },
};

/** Where the upgrades bolt on, and the shape of the energy wings that only the last one grows. */
export interface Kit {
  /** Wing hardpoint near the tip. */ wing: V3;
  /** Muzzle beside the nose. */ nose: V3;
  /** Height of the spine and z of the tail. */ top: number; back: number;
  /** Middle of the railgun; under the keel when left out. */ rail?: V3;
  energy: { secs: Sec[]; tilts: number[] };
}
export const KIT: Record<string, Kit> = {
  'chim-ung': { wing: [2.6, -0.1, 0.9], nose: [0.46, -0.06, -1.5], top: 0.42, back: 2.05, energy: { secs: [[0, 0, -0.3, 0.6, 0.05], [2.6, 0.2, 0.9, 1.5, 0.03], [4.4, 0.5, 2.3, 2.4, 0.01]], tilts: [0.35, 0.7, 1.05] } },
  'ong-bap-cay': { wing: [2.4, 0.82, 0.55], nose: [0.56, -0.12, -1.3], top: 0.5, back: 1.75, energy: { secs: [[0, 0, -0.2, 0.3, 0.05], [1.6, 0.1, -0.6, 1, 0.04], [3.6, 0.2, -0.2, 1.4, 0.03], [4.5, 0.25, 0.6, 0.9, 0.01]], tilts: [0.62, 0.2, -0.3] } },
  'ca-map-thep': { wing: [2.7, -0.16, 0.7], nose: [0.86, 0.12, -1.1], top: 0.55, back: 1.9, energy: { secs: [[0, 0, -0.7, 0.9, 0.06], [1.8, 0.2, 0.5, 1.5, 0.04], [3.2, 0.4, 2.2, 2.4, 0.01]], tilts: [0.75, 0.2, -0.65] } },
  'bong-ma': { wing: [2.3, 0.02, 0.8], nose: [0.55, 0.02, -1.5], top: 0.36, back: 1.65, energy: { secs: [[0.6, 0, -0.9, 0.3, 0.05], [3.4, 0, 1.1, 1.6, 0.03], [4.8, 0, 2.8, 2.9, 0.01]], tilts: [0.55, 0.22, -0.25] } },
  'hac-long': { wing: [2.1, 0.5, 0.3], nose: [0.62, -0.2, -1.4], top: 0.5, back: 1.95, energy: { secs: [[0, 0, -0.2, 1.3, 0.05], [1.8, 0.9, -0.6, 0.5, 0.04], [3, 0.8, 0.5, 1.6, 0.03], [4.8, 0.5, 2.1, 2.3, 0.01]], tilts: [0.75, 0.25, -0.45] } },
  'bo-cap': { wing: [1.6, -0.02, 0.1], nose: [0.66, -0.36, -1.1], top: 0.4, back: 1.2, energy: { secs: [[0, 0, -0.3, 0.5, 0.05], [1.7, 0.1, -1.3, -0.3, 0.05], [2.1, 0.1, -3, -2.2, 0.04], [1.2, 0.1, -4, -3.8, 0.01]], tilts: [-0.12, 0.4, -0.6] } },
  'phao-dai': { wing: [3, 0.14, 0.4], nose: [0.8, -0.1, -1.8], top: 0.75, back: 2.1, energy: { secs: [[0.2, 0, -1.3, 1.3, 0.06], [2.6, 0.1, -1.1, 1.1, 0.05], [3.8, 0.1, -0.4, 0.4, 0.01]], tilts: [0.95, 0.4, -0.55] } },
  'tia-chop': { wing: [1.7, -0.02, 1.3], nose: [0.4, -0.06, -1.6], top: 0.35, back: 2.15, energy: { secs: [[0, 0, -0.1, 0.6, 0.05], [1.1, 0, 1.2, 1.8, 0.04], [1.3, 0, 0.3, 1, 0.04], [2.8, 0, 2, 2.5, 0.03], [3, 0, 1.2, 1.7, 0.03], [4.6, 0, 3.2, 3.3, 0.01]], tilts: [0.25, 0.7, -0.35] } },
  'phuong-hoang': { wing: [2.2, 0.3, -0.5], nose: [0.6, 0.02, -0.9], top: 0.42, back: 1.85, energy: { secs: [[0, 0, -0.3, 0.6, 0.05], [2.2, 0.5, -1.3, -0.1, 0.04], [4.8, 1.2, -3, -2.8, 0.01]], tilts: [0.15, 0.5, 0.85] } },
  'than-sam': { wing: [2.5, 0.4, 0.7], nose: [0.62, -0.16, -1.2], top: 0.42, back: 1.9, energy: { secs: [[0.4, 0, -0.5, 0.4, 0.06], [3.6, 0.2, -1.3, -0.9, 0.04], [5, 0.3, -1.9, -1.8, 0.01]], tilts: [0.6, 1, -0.4] } },
};
const GOLD = '#f0b63a';

/** Bolts tier 1–3 onto a finished plane. Returns what moves. */
export function upgrade(root: THREE.Group, c: PlaneDef, tier: number, flame: Flame, k: Kit = KIT[c.id]): (t: number) => void {
  const [wx, wy, wz] = k.wing, main = metal(c.main), dark = metal('#2a3044'), gold = metal(GOLD), spin: THREE.Object3D[] = [], waves: THREE.Object3D[] = [];
  // 1 · firepower: rotary cannons beside the nose, missile racks, lit wing tips
  both((s) => {
    const gat = new THREE.Group(); gat.position.set(s * k.nose[0], k.nose[1], k.nose[2]); root.add(gat); spin.push(gat);
    for (let i = 0; i < 6; i++) part(gat, tube(), dark, [Math.cos(i * 1.047) * 0.11, Math.sin(i * 1.047) * 0.11, -0.7], [0.042, 1.7, 0.042], [HALF, 0, 0]);
    for (const z of [-1.4, -0.75]) part(gat, tube(), gold, [0, 0, z], [0.18, 0.09, 0.18], [HALF, 0, 0]);
    part(gat, tube(), mat(c.accent, 1.8), [0, 0, -1.56], [0.07, 0.05, 0.07], [HALF, 0, 0]);
    hull(root, 'kit-drum', [[-0.35, 0.16, 0.16], [0.1, 0.27, 0.25], [0.8, 0.22, 0.22], [1.15, 0.06, 0.08]], main, [s * k.nose[0], k.nose[1], k.nose[2]]);
    for (const f of [0.5, 0.78]) {
      part(root, box(), dark, [s * wx * f, wy - 0.2, wz], [0.12, 0.34, 0.9]);
      for (const o of [-0.17, 0.17]) missile(root, s * wx * f + o, wy - 0.42, wz - 0.1, '#ff3b2e', 1.35);
    }
    part(root, blade('kit-winglet', [[-0.45, 0, 0.1, 0.5, 0.02], [0, 0, -0.45, 0.6, 0.07], [0.95, 0, 0.45, 0.85, 0.02]]), metal(c.accent), [s * (wx + 0.45), wy, wz + 0.25], 1, [0, 0, HALF - s * 0.22]);
    bar(root, c.accent, [s * (wx + 0.5), wy + 0.1, wz + 0.2], [0.06, 0.1, 0.8], [0, 0, 0], 2);
  });
  if (tier >= 2) { // 2 · heavy armour: long shoulder cannons, plated flanks, a second pair of wings, two more engines
    both((s) => {
      const x = s * 1.62, y = wy + 0.42;
      hull(root, 'kit-breech', [[-0.6, 0.2, 0.17], [0, 0.32, 0.27], [0.9, 0.3, 0.26], [1.3, 0.15, 0.14]], main, [x, y, 0.35]);
      for (const o of [-0.13, 0.13]) { part(root, tube(), dark, [x + o, y, -1.1], [0.085, 2.3, 0.085], [HALF, 0, 0]); part(root, tube(), gold, [x + o, y, -2.2], [0.13, 0.26, 0.13], [HALF, 0, 0]); part(root, tube(), mat(c.accent, 2), [x + o, y, -2.35], [0.09, 0.05, 0.09], [HALF, 0, 0]); }
      part(root, box(), gold, [x, y + 0.02, -0.15], [0.62, 0.1, 0.16]);
      hull(root, 'kit-plate', [[-1.2, 0.05, 0.16], [-0.4, 0.13, 0.36], [0.7, 0.14, 0.38], [1.4, 0.05, 0.2]], main, [s * 0.92, 0.02, 0.35]);
      bar(root, c.accent, [s * 1.05, 0.06, 0.4], [0.05, 0.09, 1.3], [0, 0, 0], 1.7);
      engine(root, flame, s * 1.05, 0.2, k.back + 0.1, 0.27, '#5fe0ff', 0.75);
    });
    pair(root, 'kit-upper', [[0.35, 0, -0.3, 0.9, 0.11], [1.5, 0.1, 0.5, 1.2, 0.06], [2.5, 0.2, 1.35, 1.6, 0.02]], main, [0.1, k.top * 0.75, 0.45], 0.5);
    pair(root, 'kit-upper-edge', [[1.5, 0.13, 0.46, 0.72, 0.06], [2.54, 0.23, 1.32, 1.46, 0.03]], gold, [0.1, k.top * 0.75, 0.45], 0.5);
  }
  if (tier >= 3) { // 3 · ultimate: wings of light, a railgun under the keel, a spinning reactor halo
    const dim = new THREE.Color(c.accent).getHSL({ h: 0, s: 0, l: 0 }).l < 0.25; // a dark accent cannot glow
    const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(dim ? c.main : c.accent).multiplyScalar(1.7), transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    const g = blade(`energy-${c.id}`, k.energy.secs);
    k.energy.tilts.forEach((tilt, i) => both((s) => {
      const w = new THREE.Group(); w.position.set(s * 0.75, k.top * 0.4, 0.95 + i * 0.22); w.userData = { s, tilt, i }; root.add(w); waves.push(w);
      part(w, g, light, [0, 0, 0], 0.98 - i * 0.12).scale.x *= s;
    }));
    const [rx, ry, rz] = k.rail ?? [0, -0.78, 0];
    both((s) => { part(root, box(), dark, [rx + s * 0.17, ry, rz - 0.9], [0.13, 0.22, 4.2]); part(root, box(), gold, [rx + s * 0.17, ry, rz - 2.95], [0.18, 0.28, 0.22]); });
    bar(root, c.accent, [rx, ry, rz - 0.95], [0.12, 0.1, 4], [0, 0, 0], 2.2);
    hull(root, 'kit-rail', [[-0.7, 0.24, 0.2], [0.5, 0.36, 0.26], [1.3, 0.16, 0.14]], main, [rx, ry + 0.06, rz + 0.6]);
    const halo = new THREE.Group(); halo.position.set(0, k.top * 0.5, k.back - 0.35); halo.name = 'halo'; root.add(halo);
    part(halo, ring(0.05), metal(GOLD), [0, 0, 0], 1.75); part(halo, ring(0.028), mat(c.accent, 2.2), [0, 0, 0.05], 1.58);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; part(halo, cone(), i % 2 ? gold : mat(c.accent, 1.8), [Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0], [0.1, i % 2 ? 0.7 : 0.4, 0.1], [0, 0, a - HALF]); }
    return (t) => { spin.forEach((o) => { o.rotation.z = t * 22; }); halo.rotation.z = -t * 1.6; light.opacity = 0.52 + Math.sin(t * 7) * 0.1; for (const w of waves) w.rotation.z = w.userData.s * (w.userData.tilt + Math.sin(t * 3 - w.userData.i * 0.7) * 0.07); };
  }
  return (t) => spin.forEach((o) => { o.rotation.z = t * 22; });
}

/** tier 0 is the plane as it leaves the hangar; 1–3 are its transformations. */
/** Adds engine flames to `root` and lists them, so boost can stretch them. */
export function flamer(root: THREE.Group, flames: THREE.Mesh[]): Flame {
  return (x, y, z, r, k, color) => {
    const f = part(root, geo('flame', () => { const g = new THREE.ConeGeometry(1, 1, 14, 1, true); g.translate(0, 0.5, 0); return g; }), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }), [x, y, z], [r, 2 * k, r], [HALF, 0, 0]);
    f.userData.k = k; flames.push(f);
    part(root, ball(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), [x, y, z], r * 0.62);
  };
}

export function buildPlane(tier: number, c: PlaneDef = PLANES[0]): Plane {
  const root = new THREE.Group(), flames: THREE.Mesh[] = [], flame = flamer(root, flames);
  const base = BUILD[c.id](root, c, flame), extra = tier ? upgrade(root, c, tier, flame) : null;
  const [wx, wy, wz] = KIT[c.id].wing, lamps = [['#ff2a2a', -1], ['#2aff6a', 1]].map(([col, s]) => part(root, ball(), mat(col as string, 2.4), [(s as number) * wx, wy + 0.06, wz], 0.07));
  return { root, flames, move: (t) => { base?.(t); extra?.(t); for (const l of lamps) l.visible = t % 1.1 < 0.6; } };
}

/** Seats Mom (left) and Dad (right) in armoured pods next to the pilot, whatever the plane. */
export function seatParent(plane: Plane, who: 'mom' | 'dad') {
  const seat = plane.root.getObjectByName('pilot')!.position, pod = new THREE.Group(), s = who === 'mom' ? -1 : 1;
  pod.position.set(seat.x + s * 0.98, seat.y + 0.1, seat.z + 0.55); pod.name = who; plane.root.add(pod);
  hull(pod, 'pod-hull', [[-1.2, 0.05, 0.05, -0.28], [-0.4, 0.38, 0.3, -0.26], [0.3, 0.42, 0.34, -0.26], [0.9, 0.2, 0.2, -0.24]], metal(who === 'mom' ? '#a82a5c' : '#1e4a9a'));
  part(pod, box(), metal(DARK), [-s * 0.5, -0.32, 0.1], [0.5, 0.12, 0.5]);
  const man = buildAviator(who); man.scale.setScalar(0.75); pod.add(man);
}

/** A soft studio (or sky) for metal to mirror. */
export function reflections(r: THREE.WebGLRenderer, top: string, low: string, ground: string): THREE.Texture {
  const room = new THREE.Scene(), c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, top); g.addColorStop(0.46, low); g.addColorStop(0.52, '#ffffff'); g.addColorStop(0.56, ground); g.addColorStop(1, ground);
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  room.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  for (const [px, py, pz, s] of [[-5, 6, -4, 2.2], [6, 5, 3, 1.6]]) { const l = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.8, 3.5) })); l.position.set(px, py, pz); room.add(l); }
  const p = new THREE.PMREMGenerator(r), out = p.fromScene(room, 0.03).texture; p.dispose();
  return out;
}

/** Hangar pictures, shot with a throwaway renderer and keyed "id" or "id-tier"; null without WebGL. */
export function planePhotos(jobs: { plane: PlaneDef; tier: number; key?: string; make?: () => Plane }[], w = 600, h = 400): Record<string, string> | null {
  let r: THREE.WebGLRenderer;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return null; }
  r.setSize(w, h, false); setReflections(reflections(r, '#5f7fc8', '#ffd9b8', '#3a3550'));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(23.5, w / h, 0.1, 100), sun = new THREE.DirectionalLight('#fff2dc', 3), rim = new THREE.DirectionalLight('#7fb0ff', 2.6);
  sun.position.set(-5, 7, -5); rim.position.set(6, 3, 5); scene.add(new THREE.HemisphereLight('#dfe8ff', '#6a5a80', 1.2), sun, rim);
  cam.position.set(-7.55, 4.4, -10.65); cam.lookAt(-0.55, 0.15, 0.15);
  const out: Record<string, string> = {};
  for (const { plane, tier, key, make } of jobs) {
    cam.fov = tier === 3 ? 33 : tier ? 27 : 23.5; cam.updateProjectionMatrix();
    const p = make ? make() : buildPlane(tier, plane); p.move?.(0.12); for (const f of p.flames) f.scale.y = 2.4 * f.userData.k; scene.add(p.root);
    r.render(scene, cam); out[key ?? (tier ? `${plane.id}-${tier}` : plane.id)] = r.domElement.toDataURL(); scene.remove(p.root);
  }
  r.dispose(); r.forceContextLoss();
  return out;
}
