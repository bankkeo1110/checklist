// The night stadium: striped turf, goals with moving nets, LED boards, stands full of fans, floodlights and sky.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BAR, BOX_D, BOX_HW, GY1, GY2, H, SPOT, W } from '@/lib/football/sim';

const EDGE = 100;                       // turf beyond the lines
export const NET = 26;                  // depth of the goal

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const texture = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function turf(): THREE.Mesh {
  const S = 1.75, [c, x] = canvas(Math.round((W + EDGE * 2) * S), Math.round((H + EDGE * 2) * S));
  x.scale(S, S); x.fillStyle = '#1f6b2e'; x.fillRect(0, 0, W + EDGE * 2, H + EDGE * 2); x.translate(EDGE, EDGE);
  for (let i = -1; i < 17; i++) { x.fillStyle = i % 2 ? '#2a8138' : '#359343'; x.fillRect((W / 16) * i, -36, W / 16, H + 72); }
  x.globalAlpha = 0.07; for (let j = 0; j < 10; j += 2) { x.fillStyle = '#d9ff9a'; x.fillRect(-36, (H / 10) * j, W + 72, H / 10); }
  x.globalAlpha = 1;
  for (const [px, py, r] of [[14, H / 2, 58], [W - 14, H / 2, 58], [SPOT, H / 2, 14], [W - SPOT, H / 2, 14], [W / 2, H / 2, 26]]) { // worn patches
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(150,130,70,.36)'); g.addColorStop(1, 'rgba(150,130,70,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  for (let i = 0; i < 26000; i++) { x.fillStyle = i % 2 ? 'rgba(10,50,15,.2)' : 'rgba(190,240,130,.13)'; x.fillRect(Math.random() * (W + EDGE * 2) - EDGE, Math.random() * (H + EDGE * 2) - EDGE, 0.9, 2.6); }
  x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.93)'; x.lineWidth = 3;
  const dot = (px: number, py: number, r: number) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  x.strokeRect(0, 0, W, H); x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke(); x.beginPath(); x.arc(W / 2, H / 2, 62, 0, 7); x.stroke(); dot(W / 2, H / 2, 4);
  for (const s of [0, 1]) {
    const f = (d: number) => (s ? W - d : d);
    x.strokeRect(Math.min(f(0), f(BOX_D)), H / 2 - BOX_HW, BOX_D, BOX_HW * 2); x.strokeRect(Math.min(f(0), f(48)), H / 2 - 85, 48, 170); dot(f(SPOT), H / 2, 3);
    const a = Math.acos((BOX_D - SPOT) / 58); x.beginPath(); x.arc(f(SPOT), H / 2, 58, s ? Math.PI - a : -a, s ? Math.PI + a : a); x.stroke();
    for (const y of [0, H]) { x.beginPath(); x.arc(f(0), y, 11, 0, 7); x.save(); x.clip(); x.restore(); x.beginPath(); x.arc(f(0), y, 11, s ? (y ? Math.PI : Math.PI / 2) : y ? -Math.PI / 2 : 0, s ? (y ? Math.PI * 1.5 : Math.PI) : y ? 0 : Math.PI / 2); x.stroke(); }
  }
  const [n, nx] = canvas(128, 128); // blades: a tiny bump pattern repeated all over
  nx.fillStyle = '#808080'; nx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) { const v = Math.floor(Math.random() * 255); nx.fillStyle = `rgba(${v},${v},${v},.6)`; nx.fillRect(Math.random() * 128, Math.random() * 128, 1.3, 5); }
  const bump = new THREE.CanvasTexture(n); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(24, 16);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W + EDGE * 2, H + EDGE * 2), new THREE.MeshStandardMaterial({ map: texture(c), bumpMap: bump, bumpScale: 1.6, roughness: 0.92 }));
  m.rotation.x = -Math.PI / 2; m.position.set(W / 2, 0, H / 2); m.receiveShadow = true;
  return m;
}

interface Goal { root: THREE.Group; hit: (y: number, z: number) => void; tick: (dt: number) => void; net: THREE.Group }
function goalFrame(right: boolean): Goal {
  const root = new THREE.Group(), net = new THREE.Group(), w = GY2 - GY1, white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25, emissive: '#8fa3c0', emissiveIntensity: 0.25 });
  const rod = (len: number, r: number, x: number, y: number, z: number, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), white); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; root.add(m); };
  rod(BAR + 2, 2, 0, BAR / 2, -w / 2); rod(BAR + 2, 2, 0, BAR / 2, w / 2); rod(w + 4, 2, 0, BAR, 0, Math.PI / 2);
  for (const s of [-1, 1]) { rod(NET, 0.7, NET / 2, 0.7, (s * w) / 2, 0, Math.PI / 2); rod(Math.hypot(NET - 10, BAR), 0.7, NET - 5, BAR / 2, (s * w) / 2, 0, Math.atan2(10, BAR)); rod(NET - 10, 0.7, (NET - 10) / 2, BAR, (s * w) / 2, 0, Math.PI / 2); }
  rod(w, 0.7, NET, 0.7, 0, Math.PI / 2);
  const [c, x] = canvas(64, 64); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 6; x.strokeRect(0, 0, 64, 64);
  const mat = (u: number, v: number) => { const t = texture(c).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(u, v); t.needsUpdate = true; return new THREE.MeshBasicMaterial({ map: t, color: '#cfd9ea', transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.8 }); };
  const back = new THREE.PlaneGeometry(w, BAR, 24, 8), bp = back.attributes.position; // leans from the crossbar down to the ground
  back.rotateY(Math.PI / 2); for (let i = 0; i < bp.count; i++) bp.setX(i, NET - 10 * ((bp.getY(i) + BAR / 2) / BAR));
  const rest = Float32Array.from(bp.array), bm = new THREE.Mesh(back, mat(26, 8)); bm.position.y = BAR / 2;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(NET - 10, w), mat(3, 26)); top.rotation.x = -Math.PI / 2; top.position.set((NET - 10) / 2, BAR, 0);
  net.add(bm, top);
  for (const s of [-1, 1]) { const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(NET, 0), new THREE.Vector2(NET - 10, BAR), new THREE.Vector2(0, BAR)]), side = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat(0.21, 0.21)); side.position.z = (s * w) / 2; net.add(side); }
  root.add(net); root.position.set(right ? W : 0, 0, H / 2); if (!right) root.rotation.y = Math.PI;
  let t = 9, hy = 0, hz = 0;
  return {
    root, net, hit: (y, z) => { t = 0; hy = Math.min(BAR - 6, y); hz = right ? z - H / 2 : H / 2 - z; },
    tick: (dt) => {
      if (t > 2) return; t += dt;
      const amp = t > 2 ? 0 : 13 * Math.exp(-t * 2.4) * Math.cos(t * 9);
      for (let i = 0; i < bp.count; i++) { const d = Math.hypot(rest[i * 3 + 1] + BAR / 2 - hy, rest[i * 3 + 2] - hz); bp.setX(i, rest[i * 3] + amp * Math.exp(-d * d / 420)); }
      bp.needsUpdate = true;
    },
  };
}

/** One low-poly fan: shirt, head and two raised arms. White parts take the instance colour. */
function fanGeo() {
  const paint = (g: THREE.BufferGeometry, c: string, arm = 0) => { const n = g.attributes.position.count, k = new THREE.Color(c); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [k.r, k.g, k.b]).flat()), 3)); g.setAttribute('arm', new THREE.BufferAttribute(new Float32Array(n).fill(arm), 1)); g.deleteAttribute('uv'); return g; };
  const body = new THREE.CylinderGeometry(2.7, 2, 8, 6, 1); body.translate(0, 4, 0);
  const head = new THREE.SphereGeometry(2, 6, 4); head.translate(0, 10, 0);
  const arms = [-1, 1].map((s) => { const a = new THREE.BoxGeometry(1.2, 5, 1.2); a.translate(s * 3.3, 6, 0); return paint(a, '#ffffff', 1); });
  return mergeGeometries([paint(body, '#ffffff'), paint(head, '#eab98f', -1), ...arms])!;
}

export interface Stadium { root: THREE.Group; goals: [Goal, Goal]; nearSide: THREE.Object3D; tick: (dt: number, cheer: number) => void }

export function buildStadium(away: string, mine: string): Stadium {
  const root = new THREE.Group(), nearSide = new THREE.Group(), goals: [Goal, Goal] = [goalFrame(false), goalFrame(true)];
  root.add(turf(), goals[0].root, goals[1].root, nearSide);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: '#141b2e' })); ground.rotation.x = -Math.PI / 2; ground.position.set(W / 2, -1, H / 2); root.add(ground);

  // corner flags
  const pole = new THREE.CylinderGeometry(0.4, 0.4, 24, 6), cloth = new THREE.PlaneGeometry(9, 6), flagM = new THREE.MeshLambertMaterial({ color: '#ffd23f', side: THREE.DoubleSide, emissive: '#7a5a00' }), poleM = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  for (const x of [0, W]) for (const z of [0, H]) { const p = new THREE.Mesh(pole, poleM), f = new THREE.Mesh(cloth, flagM); p.position.set(x, 12, z); f.position.set(4.6, 9, 0); p.castShadow = true; p.add(f); root.add(p); }

  // LED boards: one long scrolling strip
  const [bc, bx] = canvas(2048, 64), words = ['★ MATH FUN CUP ★', 'HỌC GIỎI – ĐÁ HAY', '100 ĐIỂM!', 'FAIR PLAY', 'CỐ LÊN!'], bg = ['#12297a', '#8a1238', '#0c6b4d', '#6a2c00', '#4a1680'];
  words.forEach((t, i) => { bx.fillStyle = bg[i]; bx.fillRect(i * 409.6, 0, 410, 64); bx.fillStyle = ['#8fd8ff', '#ffd1e0', '#b8ffd9', '#ffe08a', '#e3c8ff'][i]; bx.font = '900 38px system-ui, sans-serif'; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.fillText(t, i * 409.6 + 205, 34); });
  const strips: THREE.Texture[] = [];
  const board = (len: number, x: number, z: number, ry: number, to: THREE.Object3D, h = 13) => {
    const t = texture(bc); t.wrapS = THREE.RepeatWrapping; t.repeat.x = len / 620; strips.push(t);
    const lit = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.25, 1.25, 1.25) }), dark = new THREE.MeshLambertMaterial({ color: '#0d1326' });
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 3), [dark, dark, dark, dark, lit, dark]); m.position.set(x, h / 2, z); m.rotation.y = ry; m.castShadow = true; to.add(m);
  };
  board(W + 120, W / 2, -34, 0, root); board(H + 60, -62, H / 2, Math.PI / 2, root); board(H + 60, W + 62, H / 2, -Math.PI / 2, root); board(W + 120, W / 2, H + 44, Math.PI, nearSide);

  // stands: a lower bowl with real fans, an upper deck painted with a crowd, a roof with lamps
  const ROWS = 10, STEP = 11, RISE = 7.5, concrete = new THREE.MeshLambertMaterial({ color: '#2a3553' }), roofM = new THREE.MeshLambertMaterial({ color: '#1b2440', side: THREE.DoubleSide }), lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.7, 3) });
  const [cc, cx] = canvas(512, 256); cx.fillStyle = '#1a2340'; cx.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 14; r++) for (let i = 0; i < 46; i++) { if (Math.random() < 0.12) continue; const px = i * 11.1 + (r % 2) * 5, py = r * 18 + 8; cx.fillStyle = [mine, away, '#e8edf7', '#f3b93b', '#7f8db0'][Math.floor(Math.random() * 5)]; cx.beginPath(); cx.roundRect(px - 4, py + 2, 8, 11, 3); cx.fill(); cx.fillStyle = '#d9a67f'; cx.beginPath(); cx.arc(px, py, 3, 0, 7); cx.fill(); }
  const u = { time: { value: 0 }, cheer: { value: 0 } }, fan = fanGeo(), fanM = new THREE.MeshLambertMaterial({ vertexColors: true });
  fanM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `attribute float arm; uniform float time, cheer;\n${s.vertexShader}`.replace('#include <begin_vertex>', `vec3 transformed = position; float ph = fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23))) * 43758.5) * 6.28;
      transformed.y += max(0., arm) * cheer * (4.5 + sin(time * 11. + ph) * 1.2) + abs(sin(time * (2. + cheer * 6.) + ph)) * (.5 + cheer * 3.4);`);
    s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (arm < 0.) vColor.rgb = color;'); // faces keep their own colour
  };
  const o = new THREE.Object3D(), tint = new THREE.Color();
  const stand = (len: number, x: number, z: number, ry: number, to: THREE.Object3D, home: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; // local: the pitch lies towards +z
    const pts = [new THREE.Vector2(0, 0)]; for (let i = 0; i < ROWS; i++) pts.push(new THREE.Vector2(i * STEP, 14 + i * RISE), new THREE.Vector2((i + 1) * STEP, 14 + i * RISE)); pts.push(new THREE.Vector2(ROWS * STEP, 0));
    const ex = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: len, bevelEnabled: false }); ex.rotateY(Math.PI / 2); ex.translate(-len / 2, 0, 0); g.add(new THREE.Mesh(ex, concrete));
    const seats = Math.floor(len / 9.5), fans = new THREE.InstancedMesh(fan, fanM, seats * ROWS); let n = 0;
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < seats; i++) {
      if (Math.random() < 0.09 || i % 22 === 0) continue; // empty seats and aisles
      o.position.set(-len / 2 + (i + 0.5) * 9.5, 14 + r * RISE, -(r + 0.55) * STEP); o.rotation.y = (Math.random() - 0.5) * 0.5; o.scale.setScalar(0.95 + Math.random() * 0.2); o.updateMatrix();
      fans.setMatrixAt(n, o.matrix); const k = Math.random(); tint.set(k < 0.62 ? (Math.random() < home ? mine : away) : ['#f1f5f9', '#fbbf24', '#94a3b8', '#fb7185'][Math.floor(Math.random() * 4)]); fans.setColorAt(n++, tint);
    }
    fans.count = n; fans.frustumCulled = false; g.add(fans);
    const top = 14 + ROWS * RISE, back = -ROWS * STEP, tex = texture(cc); tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = Math.round(len / 330);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(len, 24, 4), concrete); wall.position.set(0, top + 8, back - 2); g.add(wall);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(len, 150), new THREE.MeshBasicMaterial({ map: tex, color: '#8a93ad' })); deck.rotation.x = -0.72; deck.position.set(0, top + 74, back - 50); g.add(deck);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 3, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(home > 0.5 ? mine : away).multiplyScalar(2.2) })); strip.position.set(0, top + 20, back + 1); g.add(strip);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(len + 60, 6, 150), roofM); roof.position.set(0, top + 160, back - 40); roof.rotation.x = -0.1; g.add(roof);
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(26, 5, 3), lampM, Math.floor(len / 60)); for (let i = 0; i < lamps.count; i++) { o.position.set(-len / 2 + 30 + i * 60, top + 158, back + 36); o.rotation.set(0.6, 0, 0); o.scale.setScalar(1); o.updateMatrix(); lamps.setMatrixAt(i, o.matrix); } o.rotation.set(0, 0, 0); g.add(lamps);
    to.add(g);
  };
  stand(W + 160, W / 2, -58, 0, root, 0.6); stand(H + 120, -92, H / 2, Math.PI / 2, root, 0.85); stand(H + 120, W + 92, H / 2, -Math.PI / 2, root, 0.2); stand(W + 160, W / 2, H + 72, Math.PI, nearSide, 0.5);

  // sky: a night glow in the rival's colour, stars, and a ringed planet hanging over the far stand
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { tone: { value: new THREE.Color(away) } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 tone; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
      void main(){ vec3 v = normalize(d); vec3 c = mix(mix(vec3(.05,.07,.2), tone, .45) * .75, vec3(.008,.012,.05), smoothstep(-.02, .55, v.y));
        vec3 g = v * 120.; c += step(.988, h(floor(g))) * smoothstep(.4, .0, length(fract(g) - .5)) * smoothstep(.05, .3, v.y) * 1.4;
        vec3 q = normalize(vec3(.62, .36, -.7)); vec3 r = normalize(cross(q, vec3(0,1,0))), t = cross(r, q); vec2 e = vec2(dot(v, r), dot(v, t)) / max(.001, dot(v, q)); float l = length(e);
        if (dot(v, q) > 0.) { float a = .1; vec2 k = mat2(.9, .43, -.43, .9) * e; float ring = length(k * vec2(1., 3.6));
          if (l < a) { vec3 n = vec3(e / a, sqrt(max(0., 1. - l * l / a / a))); c = mix(vec3(.95,.62,.35), vec3(.75,.35,.4), .5 + .5 * sin(k.y * 130.)) * (.12 + .9 * max(0., dot(n, normalize(vec3(-.5,.5,.6))))); }
          if (ring > .135 && ring < .2 && (l > a || k.y < 0.)) c = mix(c, vec3(.95,.85,.65), .6 * (.6 + .4 * sin(ring * 420.))); }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  sky.position.set(W / 2, 0, H / 2); root.add(sky);
  let mood = 0;
  return { root, goals, nearSide, tick: (dt, cheer) => {
    mood += (cheer - mood) * Math.min(1, dt * 4); u.time.value += dt; u.cheer.value = mood;
    for (const t of strips) t.offset.x += dt * 0.035;
    goals[0].tick(dt); goals[1].tick(dt);
  } };
}
