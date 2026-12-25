// Metal foes: the night squadron, its ace, the giant robot and the mothership. Organic ones are in skyModels.ts.
import * as THREE from 'three';
import type { FoeKind } from '@/lib/sky/sim';
import { ball, box, buildFoe as beasts, cone, loft, mat, metal, part, ring, tube, type FoeModel, type V3 } from './skyModels';
import { buildPlane } from './skyPlanes';

const HALF = Math.PI / 2, RED = '#ff2a2a';
const both = (f: (s: 1 | -1) => void) => { f(1); f(-1); };
/** A chunky armour plate: an octagon from [z, half width, half height, y] sections. */
const plate = (to: THREE.Object3D, key: string, secs: [number, number, number, number?][], m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) =>
  part(to, loft(`foe-${key}`, () => secs.map(([z, w, h, y = 0]) => [[0.6, 1], [1, 0.6], [1, -0.6], [0.6, -1], [-0.6, -1], [-1, -0.6], [-1, 0.6], [-0.6, 1]].map(([a, b]): V3 => [a * w, y + b * h, z]))), m, p, 1, r);

/** One of our own airframes in enemy colours, nose towards the child. */
function fighter(id: string, main: string, accent: string): FoeModel {
  const root = new THREE.Group(), p = buildPlane(0, { id, name: '', emoji: '', blurb: '', main, accent, trim: '#0c0a12', spd: 3, turn: 3, load: 3 });
  p.root.rotation.y = Math.PI; root.add(p.root);
  return { root, animate: (t) => { p.move?.(t); p.root.rotation.z = Math.sin(t * 1.9) * 0.55; for (const f of p.flames) f.scale.y = f.userData.k * 2.6; } };
}

function robot(): FoeModel {
  const root = new THREE.Group(), steel = metal('#8290a8'), dark = metal('#39435a'), edge = metal('#c9962e'), hot = mat(RED, 1.8);
  plate(root, 'chest', [[-1.1, 1.7, 1.3], [0.6, 2.1, 1.7, 0.1], [1.4, 1.2, 1.1]], steel);
  plate(root, 'waist', [[-0.7, 0.9, 0.8], [0.9, 1, 0.8]], dark, [0, -1.9, 0]);
  plate(root, 'hip', [[-0.8, 1.5, 0.5], [1, 1.5, 0.5]], steel, [0, -2.9, 0]);
  part(root, tube(), dark, [0, 0.1, 1.4], [0.75, 0.3, 0.75], [HALF, 0, 0]);
  const core = part(root, ball(), hot, [0, 0.1, 1.5], 0.55); part(root, ring(0.16), edge, [0, 0.1, 1.55], 0.75);
  const head = new THREE.Group(); head.position.set(0, 2.35, 0.3); root.add(head);
  plate(head, 'head', [[-0.6, 0.6, 0.6], [0.5, 0.75, 0.65], [0.9, 0.45, 0.4, -0.1]], steel);
  part(head, box(), hot, [0, 0.12, 0.72], [0.95, 0.17, 0.3]); part(head, cone(), edge, [0, 1, 0.1], [0.14, 1.1, 0.5]);
  both((s) => part(head, cone(), edge, [s * 0.75, 0.75, -0.1], [0.16, 1.2, 0.16], [0, 0, -s * 0.5]));
  const arms = ([1, -1] as const).map((s) => {
    const a = new THREE.Group(); a.position.set(s * 2.4, 0.9, 0.2); root.add(a);
    plate(a, 'shoulder', [[-1, 0.8, 0.8], [1, 1, 0.95]], steel, [s * 0.4, 0.2, 0]);
    part(a, cone(), edge, [s * 0.7, 1.35, 0], [0.35, 1.2, 0.35], [0, 0, -s * 0.35]);
    part(a, tube(), dark, [s * 0.6, -1.3, 0.1], [0.42, 1.7, 0.42]);
    plate(a, 'fore', [[-0.8, 0.55, 0.6], [1.9, 0.7, 0.65]], steel, [s * 0.6, -2.4, 0.6]);
    part(a, tube(), dark, [s * 0.6, -2.4, 2.7], [0.42, 1, 0.42], [HALF, 0, 0]); part(a, ball(), hot, [s * 0.6, -2.4, 3.1], 0.36);
    for (let k = -1; k <= 1; k++) part(a, cone(), edge, [s * 0.6 + k * 0.55, -1.75, 2.3], [0.12, 0.9, 0.12], [HALF - 0.2, 0, 0]);
    part(root, tube(), dark, [s * 0.9, -4.2, -0.2], [0.55, 2.2, 0.55]); plate(root, 'foot', [[-0.7, 0.7, 0.5], [1.4, 0.75, 0.4, -0.1]], steel, [s * 0.9, -5.4, 0]);
    part(root, cone(), new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.8, depthWrite: false }), [s * 0.9, -6.9, -0.1], [0.5, 2.6, 0.5], [Math.PI, 0, 0]);
    return { a, s };
  });
  return { root, animate: (t) => { core.scale.setScalar(0.5 + Math.sin(t * 6) * 0.1); head.rotation.y = Math.sin(t * 1.3) * 0.35; for (const { a, s } of arms) a.rotation.x = -0.25 + Math.sin(t * 1.6 + s) * 0.3; } };
}

function mother(): FoeModel {
  const root = new THREE.Group(), hull = metal('#554a61'), dark = metal('#241c2c'), rib = metal('#7a4752'), hot = mat(RED, 1.9);
  // a crescent carrier: heavy centre, two scythe wings, a glaring eye
  plate(root, 'mcore', [[-6, 2, 1.2], [-2, 4.2, 2.2], [2, 3.8, 2], [4.6, 1.6, 1]], hull);
  plate(root, 'mdeck', [[-4, 1.6, 0.6], [0, 2.4, 0.9], [2.4, 1.2, 0.5]], dark, [0, 2.4, -0.5]);
  part(root, ring(0.2), rib, [0, 0, 4], 1.75); const eye = part(root, ball(), hot, [0, 0, 3.9], 1.25); part(root, ball(), mat('#0a0305'), [0, 0, 4.9], [0.3, 0.95, 0.3]);
  for (let i = 0; i < 4; i++) part(root, box(), rib, [(i - 1.5) * 1.1, 4.4 + (i % 2) * 0.9, -1.6], [0.55, 3.6 + (i % 2) * 1.8, 0.7]);
  const guns: THREE.Object3D[] = [];
  both((s) => {
    const w = loft('foe-mwing', () => ([[2.4, 0, -4, 3, 1.4], [6.5, 0.5, -3, 3.8, 0.9], [10, 1.6, -0.5, 5.4, 0.5], [12, 3.2, 4, 7.6, 0.1]] as const).map(([x, y, a, b, h]): V3[] => [[x, y, a], [x, y + h, (a + b) / 2], [x, y, b], [x, y - h, (a + b) / 2]]));
    part(root, w, hull, [0, 0, 0]).scale.x = s;
    for (const [x, y, z] of [[4.4, 0.35, 3.45], [6.6, 0.65, 3.9], [8.6, 1.2, 4.7]]) { part(root, tube(), dark, [s * x, y, z], [0.5, 0.8, 0.5], [HALF, 0, 0]); part(root, ball(), hot, [s * x, y, z + 0.45], 0.36); }
    for (let i = 0; i < 6; i++) part(root, box(), hot, [s * (3.4 + i * 1.2), 1.05 - i * 0.02, 0.9 + i * 0.25], [0.7, 0.1, 0.16]);
    const t = new THREE.Group(); t.position.set(s * 3, 2.2, 1.6); root.add(t); guns.push(t);
    part(t, ball(), rib, [0, 0, 0], 0.8); both((k) => part(t, tube(), dark, [k * 0.28, 0.1, 1.2], [0.16, 2, 0.16], [HALF, 0, 0]));
    part(root, cone(), rib, [s * 1.6, -2.6, 1], [0.6, 3, 0.6], [Math.PI, 0, 0]);
    part(root, tube(), mat('#ff6a2a', 1.6), [s * 1.4, 0, -6.2], [0.8, 0.4, 0.8], [HALF, 0, 0]);
  });
  return { root, animate: (t) => { eye.scale.setScalar(1.2 + Math.sin(t * 4) * 0.12); guns.forEach((o, i) => { o.rotation.y = Math.sin(t * 1.1 + i * 2) * 0.6; }); root.rotation.z = Math.sin(t * 0.7) * 0.06; } };
}

export const buildFoe: Record<FoeKind, () => FoeModel> = {
  ...beasts, robot, mother,
  jets: () => fighter('chim-ung', '#453c62', RED), ace: () => fighter('hac-long', '#40305e', '#c04dff'),
};
export const FOE_SCALE: Record<FoeKind, number> = { ptero: 1.4, dragon: 1.9, octopus: 1.9, alien: 1.3, monster: 1.35, jets: 1.25, robot: 1.35, ace: 2.4, mother: 1.25 };

/** Bosses wear their own colours: turns every hue by `turn` on private copies of the materials. */
export function repaint(m: FoeModel, turn: number) {
  const done = new Map<THREE.Material, THREE.Material>();
  for (const o of [m.root, ...(m.tail ?? [])]) o.traverse((c) => {
    if (!(c instanceof THREE.Mesh)) return;
    const old = c.material as THREE.MeshStandardMaterial;
    if (!old.color) return;
    let n = done.get(old) as THREE.MeshStandardMaterial | undefined;
    if (!n) { n = old.clone(); n.onBeforeCompile = old.onBeforeCompile; n.customProgramCacheKey = old.customProgramCacheKey; n.color.offsetHSL(turn, 0, 0); n.emissive?.offsetHSL(turn, 0, 0); done.set(old, n); }
    c.material = n;
  });
}
