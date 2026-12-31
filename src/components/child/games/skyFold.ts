// Robot to car and back, the way toy transformers do it: every part of the old shape swings over
// to a place in the new one and is swapped for the new part half-way, the ends of the body last.
import * as THREE from 'three';
import type { Ride } from '@/lib/sky/sim';
import type { Plane } from './skyPlanes';

interface Bit { mesh: THREE.Mesh; mid: THREE.Vector3; at: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; size: number; front: number }
const smooth = (t: number) => t * t * (3 - 2 * t);

function bitsOf(p: Plane, ride: Ride): Bit[] {
  p.root.updateMatrixWorld(true);
  const home = p.root.matrixWorld.clone().invert(), out: Bit[] = [], m = new THREE.Matrix4();
  p.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || p.flames.includes(o)) return;
    o.geometry.computeBoundingSphere(); m.multiplyMatrices(home, o.matrixWorld);
    const b: Bit = { mesh: new THREE.Mesh(o.geometry, o.material), mid: o.geometry.boundingSphere.center.clone(), at: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), size: 0, front: 0 };
    m.decompose(new THREE.Vector3(), b.q, b.s); b.at.copy(b.mid).applyMatrix4(m);
    b.size = Math.max(0.05, o.geometry.boundingSphere.radius * Math.max(Math.abs(b.s.x), Math.abs(b.s.y), Math.abs(b.s.z)));
    b.front = ride === 'robot' ? b.at.y : -b.at.z; // the chest becomes the bonnet, the legs the tail
    out.push(b);
  });
  return out.sort((a, b) => a.front - b.front);
}

/** `pose(k)` puts every part where it is at 0..1 and returns one that is on the move, for the welding sparks. */
export function foldParts(from: Plane, to: Plane, was: Ride, now: Ride) {
  const root = new THREE.Group(), a = bitsOf(from, was), b = bitsOf(to, now);
  const side = (x: Bit) => (Math.abs(x.at.x) < 0.25 ? 0 : Math.sign(x.at.x)), mate = (x: Bit, own: Bit[], other: Bit[]) => { // same side of the body, same place from tail to nose
    const mine = own.filter((o) => side(o) === side(x)), near = other.filter((o) => side(o) === side(x)), pool = near.length ? near : other;
    return pool[Math.floor((mine.indexOf(x) / mine.length) * pool.length)];
  };
  const moves = [...a.map((x, i) => ({ bit: x, start: x, end: mate(x, a, b), old: true, lag: i / a.length })), ...b.map((x, i) => ({ bit: x, start: mate(x, b, a), end: x, old: false, lag: i / b.length }))];
  for (const m of moves) root.add(m.bit.mesh);
  const c = new THREE.Vector3(), out = new THREE.Vector3(), turn = new THREE.Quaternion(), axis = new THREE.Vector3(1, 0, 0);
  const pose = (k: number) => {
    let busy: THREE.Vector3 | null = null;
    for (const { bit, start, end, old, lag } of moves) {
      const t = Math.min(1, Math.max(0, (k - lag * 0.5) / 0.5)), e = smooth(t), arc = Math.sin(t * Math.PI), o = bit.mesh;
      o.visible = old ? t < 0.5 : t >= 0.5;
      if (!o.visible) continue;
      out.set(start.at.x + end.at.x, start.at.y + end.at.y, 0); if (out.lengthSq() < 0.01) out.set(0, 1, 0);
      c.lerpVectors(start.at, end.at, e).addScaledVector(out.normalize(), arc * 1.1);
      o.scale.copy(bit.s).multiplyScalar((end.size / start.size) ** (old ? e : e - 1));
      o.quaternion.copy(turn.setFromAxisAngle(axis, (old ? e : e - 1) * Math.PI)).multiply(bit.q);
      o.position.copy(bit.mid).multiply(o.scale).applyQuaternion(o.quaternion).negate().add(c);
      if (t > 0 && t < 1 && (!busy || Math.random() < 0.1)) busy = o.localToWorld(bit.mid.clone());
    }
    return busy && root.worldToLocal(busy);
  };
  pose(0);
  return { root, pose };
}
