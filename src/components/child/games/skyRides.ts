// What a plane turns into over the sea or on land: gunboat, supercar, robot. In the plane's own
// colours, with its own upgrades. All look towards -z and stand on y = -1.1.
import * as THREE from 'three';
import type { PlaneDef } from '@/lib/sky/planes';
import type { Ride } from '@/lib/sky/sim';
import { ball, box, geo, mat, metal, part, ring, tube } from './skyModels';
import { bar, blade, both, buildPlane, cockpit, DARK, engine, flamer, gun, HALF, hull, KIT, pair, upgrade, type Kit, type Plane } from './skyPlanes';

const BOLT_ON: Record<Exclude<Ride, 'plane'>, Omit<Kit, 'energy'>> = {
  boat: { wing: [1.75, 0.55, 0.9], nose: [0.8, 0.42, -1.7], top: 1.1, back: 2.75, rail: [0, 1.62, 0.5] },
  car: { wing: [1.5, 1.02, 1.55], nose: [0.72, 0.32, -1.5], top: 0.95, back: 2.75, rail: [0, 1.22, 0.7] },
  robot: { wing: [1.55, 0.5, 0.35], nose: [0.62, 0.5, -0.5], top: 0.7, back: 0.95, rail: [2.1, -0.5, 0] },
};

export function buildRide(ride: Ride, tier: number, c: PlaneDef): Plane {
  if (ride === 'plane') return buildPlane(tier, c);
  const root = new THREE.Group(), flames: THREE.Mesh[] = [], torso = new THREE.Group(), flame = flamer(ride === 'robot' ? torso : root, flames), main = metal(c.main), acc = metal(c.accent), trim = metal(c.trim), dark = metal(DARK);
  const steel = metal('#3a4152'), lit = new THREE.Color(c.accent).getHSL({ h: 0, s: 0, l: 0 }).l < 0.25 ? c.main : c.accent; // a dark accent cannot glow
  let move: (t: number) => void = () => {};

  if (ride === 'boat') {
    hull(root, 'boat', [[-3.9, 0.04, 0.05, 0.42], [-3, 0.5, 0.5, 0.12], [-1.6, 1.02, 0.78, -0.1], [0.4, 1.35, 0.9, -0.2], [2.3, 1.32, 0.86, -0.2], [2.8, 1.2, 0.7, -0.16]], main);
    hull(root, 'boat-deck', [[-3, 0.3, 0.12, 0.6], [-1.4, 0.72, 0.16, 0.62], [0.6, 0.98, 0.2, 0.66], [2.5, 0.92, 0.18, 0.6]], trim);
    hull(root, 'boat-bridge', [[-0.5, 0.35, 0.2, 0.75], [0.2, 0.72, 0.5, 0.85], [1.5, 0.66, 0.5, 0.85], [2.1, 0.4, 0.25, 0.75]], main);
    pair(root, 'boat-foil', [[0, 0, -0.7, 0.9, 0.12], [1.5, -0.35, 0, 0.9, 0.06], [2, -0.75, 0.35, 0.85, 0.03]], acc, [1.15, -0.1, 0.5]);
    both((s) => {
      bar(root, lit, [s * 1.18, 0.02, 0.6], [0.05, 0.08, 3], [0, 0, 0], 1.8); bar(root, lit, [s * 0.62, 0.12, -2.45], [0.05, 0.08, 1.5], [0, s * 0.42, 0], 1.8);
      part(root, box(), steel, [s * 0.72, 1.25, 1.35], [0.1, 1, 0.16], [0, 0, s * 0.16]); // radar arch
      engine(root, flame, s * 0.62, 0, 2.95, 0.36, '#6fe6ff', 0.6);
    });
    part(root, box(), steel, [0, 1.72, 1.35], [1.45, 0.12, 0.3]);
    const radar = part(root, box(), acc, [0, 1.94, 1.35], [1, 0.22, 0.08]);
    part(root, tube(), steel, [0, 0.82, -1.45], [0.42, 0.24, 0.42]); hull(root, 'boat-turret', [[-0.45, 0.24, 0.12], [0, 0.42, 0.28], [0.5, 0.3, 0.2]], main, [0, 1.02, -1.45]);
    both((s) => gun(root, s * 0.18, 1.04, -2.5, 1.7, '#ffcf5a', 0.085));
    cockpit(root, 1.18, 0.15, '#7fe0ff', 0.95);
    move = (t) => { radar.rotation.y = t * 3; };
  } else if (ride === 'car') {
    hull(root, 'car', [[-3.4, 0.95, 0.1, -0.68], [-2.7, 1.28, 0.34, -0.52], [-1.2, 1.3, 0.5, -0.4], [0.4, 1.36, 0.66, -0.34], [2, 1.42, 0.7, -0.26], [2.85, 1.2, 0.46, -0.2]], main);
    hull(root, 'car-roof', [[-1.5, 0.4, 0.1, 0.05], [-0.5, 0.78, 0.5, 0.1], [0.7, 0.76, 0.56, 0.14], [2.1, 0.34, 0.26, 0.2]], trim);
    both((s) => {
      for (const [z, w] of [[-1.95, 1.34], [1.75, 1.4]]) hull(root, `car-arch${z}`, [[-0.85, 0.12, 0.1, -0.1], [-0.4, 0.32, 0.36], [0.4, 0.34, 0.38], [0.9, 0.12, 0.1, -0.1]], main, [s * w, -0.28, z]);
      bar(root, lit, [s * 1.38, -0.72, 0], [0.05, 0.07, 2.4], [0, 0, 0], 2); // side skirts
      bar(root, '#f4fbff', [s * 0.82, -0.42, -3.02], [0.5, 0.07, 0.2], [0, s * 0.4, s * 0.12], 2.2);
      bar(root, '#ff2a2a', [s * 0.72, 0.06, 2.78], [0.72, 0.09, 0.1], [0, 0, 0], 2.4);
      part(root, box(), steel, [s * 1, 0.66, 1.95], [0.1, 0.8, 0.4], [0.2, 0, 0]);
      part(root, box(), dark, [s * 1.18, -0.2, 0.35], [0.5, 0.34, 0.9], [0, s * 0.25, 0]); // side intakes
      gun(root, s * 0.5, 0.02, -2.6, 1.1, '#ffcf5a', 0.08); engine(root, flame, s * 0.42, -0.36, 2.95, 0.3, '#ff9a3d', 0.55);
    });
    pair(root, 'car-wing', [[0, 0, -0.35, 0.4, 0.07], [1.6, 0, -0.2, 0.45, 0.06], [2, 0.08, 0, 0.45, 0.03]], acc, [0, 1.02, 1.95]);
    pair(root, 'car-lip', [[0, 0, -0.35, 0.3, 0.05], [1.4, 0, 0.1, 0.5, 0.03]], acc, [0, -0.86, -3.15]);
    cockpit(root, 0.42, -0.35, '#bfe9ff', 1.05);
    const wheels = ([[-1.95, 0.56], [1.75, 0.66]] as const).flatMap(([z, r]) => [-1, 1].map((s) => {
      const w = new THREE.Group(); w.position.set(s * 1.42, r - 1.1, z); root.add(w);
      part(w, tube(), mat('#0c0d12'), [0, 0, 0], [r, 0.42, r], [0, 0, HALF]);
      part(w, ring(0.07), mat(lit, 2), [s * 0.23, 0, 0], r * 0.7, [0, HALF, 0]);
      for (let i = 0; i < 5; i++) part(w, box(), steel, [s * 0.22, 0, 0], [0.05, r * 1.3, 0.1], [i * 0.628, 0, 0]);
      return w;
    }));
    move = (t) => { for (const w of wheels) w.rotation.x = -t * 26; };
  } else {
    const limbs = ([-1, 1] as const).map((s) => {
      const leg = new THREE.Group(), knee = new THREE.Group(); leg.position.set(s * 0.52, 0.75, 0.1); knee.position.set(0, -0.8, 0); leg.add(knee); root.add(leg);
      part(leg, ball(), steel, [0, 0, 0], 0.27); hull(leg, 'bot-thigh', [[-0.3, 0.2, 0.36], [0.05, 0.28, 0.44], [0.32, 0.18, 0.34]], main, [0, -0.38, 0]);
      part(knee, tube(), steel, [0, 0, 0], [0.17, 0.5, 0.17], [0, 0, HALF]);
      hull(knee, 'bot-shin', [[-0.38, 0.22, 0.42], [0, 0.36, 0.52], [0.42, 0.26, 0.44]], main, [0, -0.5, 0.03]); bar(knee, lit, [0, -0.45, -0.38], [0.12, 0.5, 0.05], [0, 0, 0], 1.9);
      hull(knee, 'bot-foot', [[-0.72, 0.2, 0.07, -0.02], [-0.1, 0.33, 0.2], [0.48, 0.24, 0.14]], dark, [0, -0.93, 0]);
      return { s, leg, knee };
    });
    hull(root, 'bot-hip', [[-0.35, 0.42, 0.24], [0, 0.62, 0.34], [0.4, 0.44, 0.26]], steel, [0, 0.95, 0.1]);
    torso.position.set(0, 1.75, 0.1); root.add(torso);
    hull(torso, 'bot-chest', [[-0.72, 0.5, 0.36, 0.1], [-0.3, 1, 0.68, 0.12], [0.3, 0.98, 0.7, 0.12], [0.75, 0.5, 0.46, 0.12]], main);
    part(torso, ball(), mat(lit, 2.2), [0, 0.1, -0.68], [0.22, 0.22, 0.12]); part(torso, ring(0.16), metal('#f0b63a'), [0, 0.1, -0.7], 0.28);
    both((s) => {
      hull(torso, 'bot-shoulder', [[-0.55, 0.22, 0.22], [0, 0.46, 0.44], [0.55, 0.26, 0.26]], acc, [s * 1.28, 0.52, 0]);
      const arm = new THREE.Group(); arm.name = 'arm'; arm.position.set(s * 1.4, 0.4, 0); torso.add(arm); // kicks back when its missile leaves
      hull(arm, 'bot-arm', [[-0.24, 0.16, 0.36], [0.24, 0.16, 0.36]], steel, [0, -0.45, 0]);
      hull(arm, 'bot-fore', [[-1.15, 0.16, 0.16], [-0.5, 0.29, 0.29], [0.45, 0.33, 0.32], [0.7, 0.16, 0.16]], main, [0, -0.9, -0.35]);
      for (const o of [-0.12, 0.12]) gun(arm, o, -0.95, -1.75, 1.1, '#ffcf5a', 0.075);
      part(arm, tube(), dark, [0, -0.46, -0.75], [0.24, 1.5, 0.24], [HALF, 0, 0]); part(arm, ball(), mat('#e4473f', 0.6), [0, -0.46, -1.5], [0.17, 0.17, 0.4]); // the missile in its tube
      bar(arm, lit, [s * 0.3, -0.88, -0.3], [0.05, 0.1, 0.8], [0, 0, 0], 1.9);
      engine(torso, flame, s * 0.42, 0.18, 1, 0.28, '#6fe6ff', 0.5);
      part(torso, blade('bot-crest', [[0, 0, -0.1, 0.35, 0.06], [0.75, 0, 0.3, 0.5, 0.02]]), acc, [s * 0.4, 0.95, 0.05], 1, [0, 0, HALF - s * 0.35]);
    });
    // the plane's wings, folded on its back
    pair(torso, 'bot-wing', [[0, 0, -0.25, 0.75, 0.1], [1.5, 0, 0.1, 0.75, 0.07], [2.5, 0, 0.55, 0.85, 0.02]], main, [0.5, 0.35, 0.75], 0.95);
    pair(torso, 'bot-wingedge', [[1.5, 0.03, 0.06, 0.4, 0.07], [2.54, 0.02, 0.52, 0.76, 0.03]], acc, [0.5, 0.35, 0.75], 0.95);
    cockpit(torso, 0.95, -0.1, '#7fe0ff', 0.85); // the pilot is its head
    move = (t) => { for (const { s, leg, knee } of limbs) { const a = Math.sin(t * 9) * s; leg.rotation.x = a * 0.62; knee.rotation.x = -0.3 - Math.max(0, Math.cos(t * 9) * s) * 0.9; } torso.position.y = 1.75 + Math.abs(Math.cos(t * 9)) * 0.1; torso.rotation.y = Math.sin(t * 9) * 0.06; };
  }

  const kit: Kit = { ...BOLT_ON[ride], energy: KIT[c.id].energy }, extra = tier ? upgrade(ride === 'robot' ? torso : root, c, tier, flame, kit) : null;
  return { root, flames, move: (t) => { move(t); extra?.(t); } };
}

/** The soft shadow every ground shape (and a low plane) drops. */
export function buildShadow(): THREE.Mesh {
  const g = geo('shadow', () => { const k = new THREE.CircleGeometry(1, 28); k.rotateX(-HALF); return k; });
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { k: { value: 0.5 } },
    vertexShader: 'varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform float k; void main(){ gl_FragColor = vec4(0., 0., .03, k * smoothstep(1., .25, length(q))); }',
  }));
}
