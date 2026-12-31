// The ten skies of the campaign (same order as LEVELS): colours, scenery and weather.
import * as THREE from 'three';
import { CRAG_DEEP, NOTCH, type Crag } from '@/lib/sky/sim';
import { armor, ball, blobGeo, box, buildIsland, cone, geo, mat, part, tube } from './skyModels';

export type Scenery = 'isle' | 'spire' | 'ice' | 'volcano' | 'city' | 'glow' | 'fort' | 'rocks';
export type Weather = 'rain' | 'snow' | 'embers' | 'spores';
type Paint = [deep: string, high: string, glow: string];
export interface World {
  top: string; mid: string; low: string; sun: string; light: string; tone: string; shade: string;
  dir: [number, number, number]; night: number; scenery: Scenery; weather?: Weather;
  /** Northern lights / nebula tint. */
  aurora?: string; neb?: string;
  /** Hue shift for a boss seen before in another sky. */
  bossTurn?: number;
  /** How strongly bright things glow. */
  bloom: number;
  /** The sea and the land below: dark part, light part, and the colour of the foam, or of the lane lights and cracks. */
  sea: Paint; land: Paint;
}

export const WORLDS: World[] = [
  { top: '#2350a8', mid: '#7d9fd8', low: '#ffc98a', sun: '#fff2c4', light: '#ffc9a0', tone: '#b594cb', shade: '#6f62a8', dir: [-0.62, 0.17, -0.77], sea: ['#24407f', '#e08a78', '#fff0dc'], land: ['#4a3a5c', '#b98a86', '#ffd08a'], night: 0, scenery: 'isle', bloom: 0.32 },
  { top: '#1c74d4', mid: '#69bdf0', low: '#c4e9fb', sun: '#fffdf0', light: '#eef6ff', tone: '#a9caee', shade: '#6d9ad8', dir: [0.5, 0.42, -0.75], sea: ['#0a5fa8', '#35c3d6', '#ffffff'], land: ['#5f8f5a', '#d8c890', '#ffffff'], night: 0, scenery: 'isle', bloom: 0.22 },
  { top: '#0c1620', mid: '#22384a', low: '#4d7480', sun: '#bfe0e6', light: '#7a98a6', tone: '#3f5868', shade: '#1b2935', dir: [0.35, 0.3, -0.89], sea: ['#0b1c26', '#2c505c', '#a9cbd2'], land: ['#141d24', '#33464f', '#8fe6ff'], night: 0.35, scenery: 'spire', weather: 'rain', bloom: 0.6 },
  { top: '#0d2f66', mid: '#2f74b5', low: '#a9dcf0', sun: '#ffffff', light: '#dcf3fb', tone: '#8fc3de', shade: '#467aad', dir: [-0.45, 0.22, -0.86], sea: ['#0f4a80', '#58b6d8', '#ffffff'], land: ['#5d9cc9', '#d9f1fb', '#7ff0ff'], night: 0.45, scenery: 'ice', weather: 'snow', aurora: '#3dffc0', bossTurn: 0.52, bloom: 0.3 },
  { top: '#1c070c', mid: '#5a1418', low: '#ff6a24', sun: '#ffd27a', light: '#b5452c', tone: '#5e1f24', shade: '#260b12', dir: [0.2, 0.08, -0.98], sea: ['#2a0a08', '#7a1c0c', '#ff6a1a'], land: ['#14080a', '#38191c', '#ff5a14'], night: 0.25, scenery: 'volcano', weather: 'embers', bossTurn: 0.04, bloom: 0.65 },
  { top: '#080524', mid: '#2a1258', low: '#d0389a', sun: '#ffe9f7', light: '#9a63d8', tone: '#4a2f8c', shade: '#1c1347', dir: [0.55, 0.36, -0.75], sea: ['#0a0830', '#3a1f7a', '#ff5ad0'], land: ['#0b0820', '#1f1648', '#35e0ff'], night: 1, scenery: 'city', bloom: 0.7 },
  { top: '#021420', mid: '#063a48', low: '#1fa88f', sun: '#d6fff0', light: '#3f9f94', tone: '#175663', shade: '#08262f', dir: [-0.5, 0.4, -0.77], sea: ['#02222c', '#0a5a5e', '#35ffd0'], land: ['#062028', '#124a4c', '#6affc8'], night: 1, scenery: 'glow', weather: 'spores', aurora: '#3d8bff', bossTurn: 0.55, bloom: 0.75 },
  { top: '#060414', mid: '#0a0722', low: '#141034', sun: '#fff0d0', light: '#c9b79a', tone: '#5f5668', shade: '#1d1a30', dir: [-0.6, 0.3, -0.74], sea: ['#0a1030', '#2a4a8a', '#9fd0ff'], land: ['#15111c', '#3b3140', '#ffb45a'], night: 1, scenery: 'rocks', neb: '#2c1a10', bloom: 0.6 },
  { top: '#0a0322', mid: '#1a0638', low: '#3a1050', sun: '#ffd9f6', light: '#d9a0e0', tone: '#6a3a86', shade: '#241036', dir: [0.6, 0.35, -0.72], sea: ['#1a0638', '#7a2a9e', '#ff9af0'], land: ['#12061f', '#3a1a52', '#ff6ae8'], night: 1, scenery: 'rocks', neb: '#8a1d92', bossTurn: 0.12, bloom: 0.8 },
  { top: '#050204', mid: '#2a060b', low: '#b3121a', sun: '#ff5a3c', light: '#7a2028', tone: '#36101a', shade: '#12060c', dir: [0.05, 0.24, -0.97], sea: ['#150a2c', '#4b2468', '#ffa04a'], land: ['#0a0507', '#241015', '#ff2a1f'], night: 0.7, scenery: 'fort', weather: 'embers', bloom: 0.8 },
];

type V3 = [number, number, number];
/** Everything stands on a floating rock so nothing hangs out of the clouds. */
function base(g: THREE.Group, rock: string, top: string, r = 6) {
  part(g, geo('rockf', () => new THREE.ConeGeometry(1, 1.3, 8, 2)), armor(rock), [0, -r * 0.7, 0], [r, r * 1.08, r], [Math.PI, 0.3, 0]);
  part(g, geo('turff', () => new THREE.CylinderGeometry(1, 0.93, 1, 8)), armor(top), [0, 0.1, 0], [r * 1.02, 0.8, r * 1.02], [0, -0.3, 0]);
}
const spike = () => geo('spike', () => new THREE.ConeGeometry(1, 1, 5));

/** One landmark for the side of the lane; `seed` varies it. */
export function buildScenery(kind: Scenery, seed: number): THREE.Group {
  const g = new THREE.Group(), r = (n: number) => { const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5; return v - Math.floor(v); };
  if (kind === 'isle') return buildIsland(seed);
  if (kind === 'spire') {
    for (let i = 0; i < 5; i++) { const h = 14 + r(i) * 20; part(g, spike(), armor(i % 2 ? '#2b3b47' : '#3a4f5c'), [(r(i + 9) - 0.5) * 11, h / 2 - 12, (r(i + 19) - 0.5) * 9], [3 + r(i + 5) * 2.4, h, 3 + r(i + 5) * 2.4], [(r(i) - 0.5) * 0.24, r(i) * 6, (r(i + 3) - 0.5) * 0.24]); }
    return g;
  }
  if (kind === 'ice') {
    base(g, '#6fa9d6', '#f2fcff');
    for (let i = 0; i < 9; i++) { const h = 3 + r(i) * 9, a = i * 2.4; part(g, geo('shard', () => new THREE.CylinderGeometry(0.15, 1, 1, 6)), mat(i % 3 ? '#a9e9ff' : '#e6fbff', i % 3 ? 0.18 : 0.1), [Math.cos(a) * (1 + i * 0.45), h / 2, Math.sin(a) * (1 + i * 0.45)], [0.9, h, 0.9], [(r(i) - 0.5) * 0.7, 0, (r(i + 4) - 0.5) * 0.7]); }
    return g;
  }
  if (kind === 'volcano') {
    part(g, geo('volc', () => new THREE.CylinderGeometry(0.28, 1, 1, 10, 3)), armor('#33161b'), [0, -4, 0], [13, 20, 13], [0, seed, 0]);
    part(g, tube(), mat('#ff7a1f', 1.8), [0, 6.05, 0], [3.3, 0.3, 3.3]);
    for (let i = 0; i < 5; i++) { // rivers of lava down the flanks
      const a = i * 1.26 + seed;
      part(g, box(), mat('#ff4a12', 1.6), [Math.cos(a) * 7, -2.4, Math.sin(a) * 7], [0.55 + r(i) * 0.5, 18, 0.35], [Math.sin(a) * -0.46, 0, Math.cos(a) * 0.46]);
    }
    for (let i = 0; i < 4; i++) part(g, blobGeo(i), mat('#2a1418'), [(r(i) - 0.5) * 4, 10 + i * 4.2, (r(i + 7) - 0.5) * 4], 2.6 + i * 1.1);
    return g;
  }
  if (kind === 'city' || kind === 'fort') {
    const fort = kind === 'fort', wall = fort ? ['#1a0e13', '#241218'] : ['#1a1740', '#251d55'], glow = fort ? ['#ff2a1f', '#ff5a1f'] : ['#ff4fd0', '#4fe0ff', '#ffd23f'];
    base(g, wall[0], wall[1], 7.5);
    for (let i = 0; i < 7; i++) {
      const h = 6 + r(i) * 17, w = 1.5 + r(i + 5) * 1.3, a = i * 0.9, d = i ? 4.4 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, c = glow[(i + seed) % glow.length];
      part(g, box(), armor(wall[i % 2]), [x, h / 2, z], [w, h, w]);
      for (let k = 0; k < 4; k++) part(g, box(), mat(c, 1.5), [x, h * (0.2 + k * 0.21), z], [w * 1.03, 0.16 + (k % 2) * 0.2, w * 1.03]);
      if (fort) part(g, spike(), armor('#2c151c'), [x, h + 1.6, z], [w * 0.8, 3.4, w * 0.8]);
      else part(g, tube(), mat(c, 1.8), [x, h + 1, z], [0.07, 2.2, 0.07]);
    }
    return g;
  }
  if (kind === 'glow') {
    base(g, '#0d2f38', '#14606a');
    for (let i = 0; i < 6; i++) {
      const a = i * 1.7 + seed, d = i ? 2 + (i % 3) * 1.2 : 0, h = 4 + r(i) * 8, x = Math.cos(a) * d, z = Math.sin(a) * d, c = ['#35ffd0', '#4fa8ff', '#b46bff'][i % 3];
      part(g, tube(), mat('#123a44'), [x, h / 2, z], [0.32, h, 0.32], [(r(i) - 0.5) * 0.2, 0, (r(i + 2) - 0.5) * 0.2]);
      for (let k = 0; k < 3; k++) part(g, cone(), mat(c, 0.75 - k * 0.15), [x, h - k * 1.5, z], [2.3 - k * 0.45, 0.9, 2.3 - k * 0.45]);
      for (let k = 0; k < 4; k++) part(g, ball(), mat(c, 1.8), [x + Math.cos(k * 1.57) * 1.5, h - 1.2 - r(k) * 2, z + Math.sin(k * 1.57) * 1.5], 0.16);
    }
    return g;
  }
  for (let i = 0; i < 4; i++) buildRock(g, [(r(i) - 0.5) * 22, (r(i + 3) - 0.5) * 22, (r(i + 6) - 0.5) * 26], 2 + r(i + 8) * 6, i + seed);
  return g;
}

function buildRock(to: THREE.Object3D, p: V3, s: number, seed: number) {
  const g = geo(`rock${seed % 3}`, () => {
    const k = new THREE.IcosahedronGeometry(1, 2), a = k.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); v.multiplyScalar(0.8 + 0.22 * Math.sin(v.x * 5 + seed) * Math.cos(v.y * 4.3) + 0.14 * Math.sin(v.z * 7 + seed)); a.setXYZ(i, v.x, v.y, v.z); }
    k.computeVertexNormals(); return k;
  });
  return part(to, g, armor(seed % 2 ? '#7d6a5c' : '#5f5560'), p, [s, s * 0.85, s * 1.1], [seed, seed * 2, 0]);
}

/** A tumbling boulder in the lane, cracked so it reads as danger. */
export function buildBoulder(id: number): THREE.Group {
  const g = new THREE.Group();
  buildRock(g, [0, 0, 0], 1.75, id);
  for (let i = 0; i < 4; i++) part(g, box(), mat('#ff5a1f', 1.6), [Math.cos(i * 1.6 + id) * 1.3, Math.sin(i * 2.1 + id) * 1.2, Math.sin(i + id) * 0.9], [0.16, 0.95, 0.16], [i, i * 2, id]);
  return g;
}

/** The mountains across the way. Rock starts just outside what sim.ts counts as a crash; `rim` marks the edge of the opening, which glows. */
export function buildCrag(c: Crag, half: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group(), seed = c.id % 3, H = 90, W = 60, D = CRAG_DEEP * 2 + 5;
  const n = (a: number, b: number) => Math.sin(a * 1.7 + seed * 2.1) * Math.cos(b * 1.3 + seed) * 0.6 + Math.sin(a * 3.9 + b * 2.7 + seed) * 0.4;
  const rock = (key: string, w: number, segs: number, rows: number, bend: (p: THREE.Vector3) => number) => geo(`crag-${key}${seed}`, () => {
    const k = new THREE.BoxGeometry(w, H, D, segs, rows, 5), a = k.attributes.position as THREE.BufferAttribute, rim = new Float32Array(a.count), v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); rim[i] = bend(v); a.setXYZ(i, v.x, v.y, v.z); }
    k.setAttribute('rim', new THREE.BufferAttribute(rim, 1)); return k;
  });
  const sides = (key: string, top: (x: number) => number, gap: number, y: number) => {
    const o = rock(key, W, 20, 26, (v) => { // the box becomes a cliff: inner face at x = 0, foot far below, a ragged top
      const x = v.x + W / 2, brink = v.z > D * 0.45, up = v.y / H + 0.5, peak = top(x) - Math.max(0, x - 42) ** 1.5, rim = Math.max(0, 1 - x / 3) * (up > 0.7 ? 1 : 0);
      v.y = -70 + (peak + 70) * up + n(x * 0.5, v.z * 0.4) * 0.5 * up;
      v.z = v.z * (1.35 - up * 0.6) + n(x * 0.3, v.y * 0.25) * 1.6;
      v.x = x + Math.max(0, n(v.y * 0.35, v.z * 0.5) + 0.4) * 1.1 + Math.max(0, v.y) * 0.1;
      return key === 'ridge' ? Math.max(rim, brink && up > 0.97 && x < 24 ? 1 : 0) : rim;
    });
    for (const s of [-1, 1]) part(g, o, m, [s * gap, y, 0], [s, 1, 1]);
  };
  if (c.kind === 'gorge') sides('gorge', (x) => 15 + n(x * 0.22, 1) * 7 + Math.min(12, x * 0.4), half + 0.5, 0);
  else if (c.kind === 'ridge') sides('ridge', (x) => n(x * 0.5, 2) * 0.5 + Math.max(0, x - 20) * 0.7, NOTCH + 0.5, c.y - 0.9);
  else part(g, rock('arch', 110, 44, 7, (v) => { // a bridge of rock: the feet stand clear of the lane
    const up = v.y / H + 0.5, foot = Math.abs(v.x) > 16.5, low = foot ? -80 : Math.max(0, n(v.x * 0.4, v.z * 0.4)) * 0.8, top = 9 + n(v.x * 0.2, 3) * 4 + Math.abs(v.x) * 0.12 - Math.max(0, Math.abs(v.x) - 38) ** 1.4;
    v.y = low + (top - low) * up; v.z = v.z * (foot ? 1.1 : 1) + n(v.x * 0.3, v.y * 0.3) * 1.3;
    return !foot && up < 0.08 ? 1 : 0;
  }), m, [-c.x, c.y + 0.8, 0]);
  return g;
}
