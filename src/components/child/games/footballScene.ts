// Draws a football match with three.js: broadcast camera in open play, close-ups for cards, dead balls and specials.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CHARS, CHARGE_FULL, GY1, GY2, H, RUN_UP, SUPERS, W, keeperReach, type Ev, type Game, type P, type SupKind } from '@/lib/football/sim';
import { Actor, GK_SHIRT, MY_SHIRT, POSES, REST, ballTexture, buildReferee, runPose, type Pose } from './footballModels';
import { buildStadium } from './footballStadium';

export interface FootballScene { events: (evs: Ev[], g: Game) => void; render: (g: Game, dt: number) => void; dispose: () => void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const glow = (c: string, k = 2) => new THREE.Color(c).multiplyScalar(k);
const NOISE = 'float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }';
const SPARKS = 700, BITS = 320;

interface Fig { a: Actor; phase: number; x: number; y: number; speed: number; aura: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; ring: THREE.Mesh; kind: number }

/** Throws when the device has no WebGL; the caller falls back to the flat drawing. */
export function createFootball(host: HTMLElement, away: string): FootballScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const el = renderer.domElement; el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'; host.appendChild(el);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 16 / 9, 2, 4000);
  let composer: EffectComposer | null = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, cam)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 1.2)); composer.addPass(new OutputPass());
  const resize = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; renderer.setSize(w, h, false); composer?.setPixelRatio(ratio); composer?.setSize(w, h); cam.aspect = w / h; };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  const hemi = new THREE.HemisphereLight('#dfe9ff', '#3f5a48', 1.75), key = new THREE.DirectionalLight('#fff3dd', 2.5);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.6;
  Object.assign(key.shadow.camera, { left: -330, right: 330, top: 300, bottom: -300, near: 50, far: 1100 }); scene.add(hemi, key, key.target);
  const flash = new THREE.PointLight('#ffffff', 0, 420, 1.1); scene.add(flash);
  const stadium = buildStadium(away, MY_SHIRT); scene.add(stadium.root);

  // ── ball ──
  const ball = new THREE.Mesh(new THREE.SphereGeometry(4.3, 24, 18), new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.06 })); ball.castShadow = true; scene.add(ball);
  const TRAIL = 18, tp = new Float32Array(TRAIL * 6), ta = new Float32Array(TRAIL * 2), tg = new THREE.BufferGeometry(), pts: THREE.Vector3[] = [];
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('a', new THREE.BufferAttribute(ta, 1)); tg.setIndex(Array.from({ length: TRAIL - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const trailM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { color: { value: glow('#ffffff', 1) } }, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float v; uniform vec3 color; void main(){ gl_FragColor = vec4(color, v * v * .75); }' });
  const trail = new THREE.Mesh(tg, trailM); trail.frustumCulled = false; scene.add(trail);

  // ── sparks (glowing) and bits (confetti, grass, leaves) ──
  const sp = Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), life: 0, max: 1, size: 1, grav: 0 })), sPos = new Float32Array(SPARKS * 3), sCol = new Float32Array(SPARKS * 3), sSize = new Float32Array(SPARKS), sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sCol, 3)); sg.setAttribute('size', new THREE.BufferAttribute(sSize, 1));
  const scale = { value: 500 }, sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { scale }, vertexShader: 'attribute vec3 color; attribute float size; uniform float scale; varying vec3 c; void main(){ c = color; vec4 m = modelViewMatrix * vec4(position, 1.); gl_PointSize = size * scale / -m.z; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); gl_FragColor = vec4(c, a * a); }' }));
  sparks.frustumCulled = false; scene.add(sparks); let si = 0;
  const bits = Array.from({ length: BITS }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: new THREE.Euler(), life: 0, size: 1, drag: 1 })), bm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1.7), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#444444' }), BITS), o3 = new THREE.Object3D(), tint = new THREE.Color();
  bm.frustumCulled = false; for (let i = 0; i < BITS; i++) bm.setColorAt(i, tint.set('#fff')); scene.add(bm); let bi = 0;
  const v3 = new THREE.Vector3(), look = new THREE.Vector3(W / 2, 0, H / 2), toPos = new THREE.Vector3(), toLook = new THREE.Vector3();
  const spark = (x: number, y: number, z: number, n: number, color: string, speed: number, life = 0.5, size = 5, up = 0.5, grav = 60) => {
    tint.set(color).multiplyScalar(1.15);
    for (let i = 0; i < n; i++) { const s = sp[si]; s.p.set(x, y, z); s.v.set(rnd(-1, 1), rnd(-0.4, 1) + up, rnd(-1, 1)).normalize().multiplyScalar(speed * rnd(0.35, 1)); s.life = s.max = life * rnd(0.6, 1.2); s.size = size * rnd(0.6, 1.3); s.grav = grav; sCol.set([tint.r, tint.g, tint.b], si * 3); si = (si + 1) % SPARKS; }
  };
  const bit = (x: number, y: number, z: number, n: number, colors: string[], speed: number, life: number, size: number, up: number, spread = 0) => {
    for (let i = 0; i < n; i++) { const b = bits[bi]; b.p.set(x + rnd(-spread, spread), y, z + rnd(-spread, spread)); b.v.set(rnd(-1, 1) * speed, up * rnd(0.5, 1.2), rnd(-1, 1) * speed); b.r.set(rnd(0, 6), rnd(0, 6), 0); b.life = life * rnd(0.7, 1.2); b.size = size * rnd(0.7, 1.3); b.drag = life > 1.5 ? 1.6 : 0.2; bm.setColorAt(bi, tint.set(colors[i % colors.length])); bi = (bi + 1) % BITS; }
    bm.instanceColor!.needsUpdate = true;
  };
  const GRASS = ['#3ba34a', '#6b4e2a', '#2a7a37'];

  // ── players ──
  const auraG = new THREE.CylinderGeometry(4, 8.5, 44, 20, 12, true); auraG.translate(0, 21, 0);
  const auraM = (c: string) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide /* burns behind the player, never over the face */, blending: THREE.AdditiveBlending, uniforms: { color: { value: glow(c, 1.1) }, time: { value: Math.random() * 9 }, power: { value: 0 } },
    vertexShader: `uniform float time; varying vec2 u; varying float f; ${NOISE} void main(){ u = uv; vec3 p = position; float n = n2(vec2(uv.x * 12., uv.y * 3. - time * 4.)); p.xz *= 1. + (n - .4) * .7 * uv.y + sin(uv.y * 3.14) * .25; vec4 m = modelViewMatrix * vec4(p, 1.); vec3 n3 = normalize(normalMatrix * normal); f = abs(dot(n3, normalize(m.xyz))); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 color; uniform float time, power; varying vec2 u; varying float f; ${NOISE} void main(){ float n = n2(vec2(u.x * 16., u.y * 4. - time * 5.)) * .65 + n2(vec2(u.x * 34., u.y * 9. - time * 9.)) * .35; float a = smoothstep(u.y * .95 - .1, u.y * .95 + .3, n) * (1. - u.y) * 1.5; vec3 c = mix(color, vec3(1.1), clamp(a * a * .5, 0., .45)); a *= smoothstep(.05, .7, f) * smoothstep(0., .1, u.y); gl_FragColor = vec4(c, min(a, 1.) * power * .95); }` });
  const ringG = new THREE.RingGeometry(8.5, 11, 40); ringG.rotateX(-Math.PI / 2);
  const figs = new Map<P, Fig>(), numbers = [1, 4, 8, 10, 9];
  const add = (p: P): Fig => {
    const c = CHARS[p.ch], a = new Actor(c, { shirt: p.gk ? GK_SHIRT[p.side] : p.side === 0 ? MY_SHIRT : away, gk: p.gk, number: numbers[p.role], shorts: p.gk ? '#1f2937' : p.side === 0 ? '#f1f5f9' : '#1e2433' });
    const aura = new THREE.Mesh(auraG, auraM(c.aura)), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: glow(p.side === 0 ? '#5aa2ff' : '#ff6a5a', 0.9), transparent: true, opacity: 0.35, depthWrite: false }));
    aura.visible = false; ring.position.y = 0.35; a.root.add(aura); scene.add(a.root, ring); a.apply(POSES.idle(0), 1);
    const f = { a, phase: Math.random() * 6, x: p.x, y: p.y, speed: 0, aura, ring, kind: Math.floor(Math.random() * 3) }; figs.set(p, f); return f;
  };
  const marker = new THREE.Mesh(new THREE.ConeGeometry(4, 6.5, 4), new THREE.MeshBasicMaterial({ color: glow('#ffe14d', 1.15) })); marker.rotation.x = Math.PI; scene.add(marker);
  const meter = new THREE.Group(), meterBg = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#0b1020', depthTest: false })), meterFg = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#facc15', depthTest: false })); meterBg.scale.set(27, 4.2, 1); meterFg.center.set(0, 0.5); meterBg.renderOrder = 8; meterFg.renderOrder = 9; meter.add(meterBg, meterFg); scene.add(meter);

  // ── referee and card ──
  const ref = buildReferee(); scene.add(ref.root); ref.root.position.set(W / 2, 0, H / 2 - 60); let refPh = 0;
  const cardM = new THREE.MeshBasicMaterial({ color: '#ffd400', side: THREE.DoubleSide }), card = new THREE.Mesh(new THREE.BoxGeometry(3.6, 5.2, 0.25), cardM); card.position.set(0, -8.2, 0.4); card.visible = false; ref.hand.add(card);

  // ── set pieces: aim ring on the goal and a dotted flight path ──
  const aim = new THREE.Group(), aimM = new THREE.MeshBasicMaterial({ color: glow('#ffe14d', 1.5), transparent: true, depthTest: false, side: THREE.DoubleSide });
  aim.add(new THREE.Mesh(new THREE.RingGeometry(5.2, 6.8, 32), aimM), new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), aimM)); aim.rotation.y = -Math.PI / 2; aim.renderOrder = 7; scene.add(aim);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ color: glow('#ffffff', 1.1), transparent: true, opacity: 0.75 }), 16); dots.frustumCulled = false; scene.add(dots);

  // ── specials: one look each, built when first fired ──
  const fx = new Map<SupKind, THREE.Group>(), add2 = (c: string, op = 1) => new THREE.MeshBasicMaterial({ color: glow(c, 1.05), transparent: true, opacity: op * 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, color: { value: glow(SUPERS.kame.color, 1.4) } }, vertexShader: 'varying vec2 u; varying float f; void main(){ u = uv; vec4 m = modelViewMatrix * vec4(position, 1.); f = abs(dot(normalize(normalMatrix * normal), normalize(m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: `uniform float time; uniform vec3 color; varying vec2 u; varying float f; ${NOISE} void main(){ float n = n2(vec2(u.x * 14., u.y * 10. - time * 14.)); float a = pow(f, 1.4); gl_FragColor = vec4(mix(color * .8, vec3(1.35), smoothstep(.55, 1., a) * .8), a * (.5 + n * .4)); }` })); beam.visible = false; beam.frustumCulled = false; scene.add(beam);
  const effect = (k: SupKind): THREE.Group => {
    let g = fx.get(k); if (g) return g;
    g = new THREE.Group(); const c = SUPERS[k].color, m = (geo: THREE.BufferGeometry, mat: THREE.Material, s = 1) => { const x = new THREE.Mesh(geo, mat); x.scale.setScalar(s); g!.add(x); return x; };
    if (k === 'void') { m(new THREE.SphereGeometry(11, 24, 18), new THREE.MeshBasicMaterial({ color: '#05020c' })); m(new THREE.SphereGeometry(12.6, 24, 18), add2(c, 0.3)); for (const [r, t] of [[17, 1.6], [23, 0.9], [29, 0.5]]) { const x = m(new THREE.TorusGeometry(r, t, 6, 48), add2(c, 0.9)); x.rotation.x = 1.25; x.userData.spin = 6 / r * 8; } }
    else if (k === 'sky') { const geo = new THREE.IcosahedronGeometry(12, 2), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i); const s = 0.86 + 0.25 * Math.abs(Math.sin(v3.x * 0.6) * Math.cos(v3.y * 0.5 + v3.z * 0.4)); p.setXYZ(i, v3.x * s, v3.y * s, v3.z * s); } geo.computeVertexNormals(); m(geo, new THREE.MeshStandardMaterial({ color: '#6b4a38', emissive: '#ff4a10', emissiveIntensity: 0.55, flatShading: true, roughness: 1 })).userData.tumble = 1; m(new THREE.SphereGeometry(15.5, 20, 14), add2('#ff7a2a', 0.3)); }
    else if (k === 'boomerang') { const x = m(new THREE.TorusGeometry(10, 3, 10, 24, Math.PI * 0.95), new THREE.MeshToonMaterial({ color: '#ffd84d', emissive: '#a07000' })); x.rotation.x = Math.PI / 2; x.userData.flat = 1; m(new THREE.TorusGeometry(13, 1, 6, 40), add2(c, 0.5)).rotation.x = Math.PI / 2; }
    else if (k === 'arrow') { const tip = m(new THREE.ConeGeometry(6, 22, 6), new THREE.MeshStandardMaterial({ color: '#c9f1ff', emissive: '#3aa8ff', emissiveIntensity: 0.9, roughness: 0.1, flatShading: true })); tip.rotation.x = Math.PI / 2; tip.position.z = 10; const s = m(new THREE.CylinderGeometry(2, 1, 32, 6), add2(c, 0.9)); s.rotation.x = Math.PI / 2; s.position.z = -14; for (let i = 0; i < 6; i++) { const w = m(new THREE.ConeGeometry(2.4, 15, 4), add2('#bfeaff', 0.85)); const a = (i / 6) * Math.PI * 2; w.position.set(Math.cos(a) * 7, Math.sin(a) * 7, -6); w.rotation.set(Math.PI / 2, 0, 0); } g.userData.aim = 1; }
    else if (k === 'leaf') { const leaf = new THREE.SphereGeometry(3.4, 8, 6); leaf.scale(0.55, 0.12, 1.4); for (let i = 0; i < 26; i++) { const x = m(leaf, new THREE.MeshToonMaterial({ color: ['#3fae4c', '#7be07b', '#b8f06a'][i % 3], emissive: '#1c5a24' })); x.userData.orbit = [i * 2.4, 9 + (i % 7) * 2.6, ((i % 9) - 4) * 3]; } m(new THREE.SphereGeometry(8, 18, 12), add2(c, 0.35)); }
    else { m(new THREE.SphereGeometry(6, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.7) })); m(new THREE.SphereGeometry(10, 20, 14), add2(c, 0.6)); m(new THREE.SphereGeometry(16, 20, 14), add2(c, 0.22)); if (k === 'kame') for (const r of [15, 21]) m(new THREE.TorusGeometry(r, 0.7, 6, 40), add2('#ffffff', 0.7)).userData.face = 1; if (k === 'kame') g.userData.aim = 1; }
    fx.set(k, g); scene.add(g); return g;
  };
  const boltG = new THREE.BufferGeometry(), BOLT = 26, boltP = new Float32Array(BOLT * 6); boltG.setAttribute('position', new THREE.BufferAttribute(boltP, 3)); boltG.setIndex(Array.from({ length: BOLT - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
  const bolt = new THREE.Mesh(boltG, add2(SUPERS.zigzag.color)); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt);

  let time = 0, cheer = 0, shake = 0, mode = '', dim = 0, frames = 0, slow = 0;
  const beamFrom = new THREE.Vector3();

  function events(evs: Ev[], g: Game) {
    for (const e of evs) switch (e.t) {
      case 'kick': bit(e.x, 1, e.y, 4, GRASS, 18, 0.5, 1.2, 40); break;
      case 'bounce': bit(e.x, 1, e.y, 3, GRASS, 12, 0.4, 1, 26); break;
      case 'bigkick': bit(e.x, 1, e.y, 10, GRASS, 34, 0.7, 1.5, 62); spark(e.x, 5, e.y, 14, '#ffffff', 90, 0.3, 4); shake = Math.max(shake, 1.6); break;
      case 'slide': bit(e.x, 1, e.y, 14, GRASS, 34, 0.8, 1.6, 48, 5); break;
      case 'tackle': spark(e.x, 9, e.y, 12, '#ffe14d', 80, 0.4, 5); bit(e.x, 1, e.y, 8, GRASS, 30, 0.6, 1.4, 50); shake = Math.max(shake, 2); break;
      case 'steal': case 'recv': spark(e.x, 5, e.y, 6, '#9fd0ff', 50, 0.3, 4); break;
      case 'save': spark(e.x, 16, e.y, 26, '#9fe8ff', 110, 0.5, 6); shake = Math.max(shake, 2.4); cheer = Math.max(cheer, 1); break;
      case 'post': spark(g.ball.x, g.ball.z, g.ball.y, 24, '#ffffff', 120, 0.4, 5); shake = Math.max(shake, 4); break;
      case 'super': spark(e.x, 14, e.y, 60, e.color ?? '#ffffff', 130, 0.9, 7, 0.9, -40); dim = 1; cheer = 1.6; break;
      case 'awake': spark(e.x, 14, e.y, 70, e.side === 0 ? '#ffe14d' : '#ff6a5a', 170, 0.8, 7); shake = Math.max(shake, 3); break;
      case 'goal': case 'pengoal': {
        const s = e.x > W / 2 ? 1 : 0; stadium.goals[s].hit(g.ball.z, g.ball.y); shake = 5; cheer = 5;
        for (const z of [GY1 - 40, GY2 + 40]) { bit(s ? W - 10 : 10, 30, z, 90, ['#ffe14d', '#ff6b6b', '#4cc9ff', '#7be07b', '#ffffff', '#ff9ff3'], 46, 3.2, 3, 130, 20); for (let i = 0; i < 3; i++) spark(s ? W + 30 : -30, rnd(90, 150), z + rnd(-60, 60), 34, ['#ffe14d', '#ff5a8a', '#6fd3ff'][i], 120, 1.1, 8, 0, 50); }
        break;
      }
    }
  }

  function poseOf(g: Game, p: P, f: Fig): { pose: Pose; k: number } {
    const d = g.dead, b = g.ball, sp = f.speed;
    if (g.foul && p === g.foul.q) return { pose: POSES.hurt(time), k: 0.2 };
    if (g.foul && p === g.foul.p && g.phaseT < 110) return { pose: POSES.sad(), k: 0.12 };
    if (p.slide > 0) return { pose: POSES.slide(), k: 0.35 };
    if (p.down > 14) return { pose: POSES.down(), k: 0.24 };
    if (g.phase === 'goal' && sp < 1.4) return { pose: p.side === g.lastGoal ? POSES.cheer(time + f.phase, f.kind) : POSES.sad(), k: 0.14 };
    if (g.phase === 'full' || (d?.stage === 'end' && d.out)) {
      const happy = g.phase === 'full' ? endWinner(g) === p.side : (d!.out === 'goal') === (p.side === d!.side);
      if (!(d && p === d.gk && d.dive)) return { pose: happy ? POSES.cheer(time + f.phase, f.kind) : POSES.sad(), k: 0.12 };
    }
    if (b.sup && b.noP === p) return { pose: g.freeze > 14 ? POSES.charge(time) : POSES.beam(), k: 0.4 };
    if (d) {
      if (p === d.gk) return d.dive ? { pose: d.dive.y ? POSES.dive(d.dive.y * (d.side === 0 ? 1 : -1), d.dive.up) : d.dive.up ? POSES.leap() : POSES.ready(time), k: 0.22 } : { pose: POSES.ready(time), k: 0.2 };
      if (p === d.p && d.stage === 'run' && d.t > RUN_UP - 8) return { pose: POSES.windup(), k: 0.35 };
      if (d.wall.includes(p)) return { pose: d.stage === 'fly' ? { ...POSES.wall(), y: 5, kL: 0.8, kR: 0.8 } : POSES.wall(), k: 0.2 };
    }
    if (p.kickT > 0) return { pose: POSES.kick(p.kickT / 14), k: 0.5 };
    if (p.gk && !d) {
      if (b.owner === p) return { pose: POSES.hold(), k: 0.25 };
      if (p.dive && Math.abs(p.vy) > 1.6) return { pose: POSES.dive(p.dive * (p.side === 0 ? -1 : 1), b.z > 16), k: 0.3 };
      if (sp < 0.9) return { pose: POSES.ready(time), k: 0.15 };
    }
    if (sp > 0.35) return { pose: runPose(f.phase, clamp(sp / 2.7, 0.2, 1), b.owner === p), k: 0.4 };
    if (p.charge > 0) return { pose: POSES.windup(), k: 0.3 };
    return { pose: POSES.idle(time + f.phase), k: 0.16 };
  }
  const endWinner = (g: Game) => { const l = g.score[0] - g.score[1] || (g.so ? g.so.res[0].filter(Boolean).length - g.so.res[1].filter(Boolean).length : 0); return l > 0 ? 0 : l < 0 ? 1 : -1; };

  /** Picks the shot: where the camera stands and what it looks at. Returns [name, vertical fov, follow speed]. */
  function shot(g: Game): [string, number, number] {
    const b = g.ball, d = g.dead;
    if (g.foul) {
      const { p, q, card: c } = g.foul, at = c ? p : q; toPos.set(at.x + 26, 27, at.y + 66); toLook.set(at.x - 8, 17, at.y - 6);
      return ['foul', 40, 3];
    }
    if (d) {
      const goal = d.side === 0 ? W : 0, out = Math.hypot(goal - d.x, H / 2 - d.y), ux = (goal - d.x) / out, uz = (H / 2 - d.y) / out;
      if (d.side === 0) { toPos.set(d.x - ux * 90 - uz * 36, 48, d.y - uz * 90 + ux * 36); toLook.set(goal, 14, H / 2 + (d.y - H / 2) * 0.12); return ['kick', 40, 4]; }
      toPos.set(-76, 34, H / 2); toLook.set(d.x + 30, 5, H / 2 + (d.y - H / 2) * 0.6); return ['keep', 50, 4];
    }
    if (b.sup && b.noP) {
      const dir = b.noP.side === 0 ? 1 : -1;
      if (g.freeze > 0) { const s = b.noP, k = g.freeze / 54; toPos.set(s.x + dir * (34 + k * 16), 9 + k * 8, s.y + 44 + k * 14); toLook.set(s.x, 17, s.y); return ['charge', 40, 6]; }
      toPos.set(b.x - dir * (95 + b.z * 0.5), 44 + b.z * 0.35, b.y + 58); toLook.set(b.x + dir * 70, 14 + b.z * 0.7, b.y * 0.5 + H * 0.25); return ['charge', 48, 5];
    }
    if (g.phase === 'goal') {
      const s = g.scorer;
      if (g.phaseT > 105 || !s) { const x = g.lastGoal === 0 ? W : 0, dir = g.lastGoal === 0 ? 1 : -1; toPos.set(x - dir * 120, 46, H / 2 + 96); toLook.set(x + dir * 6, 14, clamp(b.y, GY1, GY2)); return ['net', 38, 3]; }
      toPos.set(s.x + 16 + Math.sin(time * 0.7) * 14, 22, s.y + 58); toLook.set(s.x, 18, s.y); return ['star', 40, 5];
    }
    if (g.phase === 'full') { const s = g.ps.find((p) => p.side === (endWinner(g) === 1 ? 1 : 0) && !p.gk)!; toPos.set(s.x + 40, 26, s.y + 66); toLook.set(s.x, 17, s.y); return ['star', 40, 3]; }
    const cx = clamp(b.x * 0.78 + g.ctl.x * 0.22 + b.vx * 14, 90, W - 90), cz = clamp(b.y * 0.8 + g.ctl.y * 0.2, 95, H - 60);
    toPos.set(cx, 222, cz + 292); toLook.set(cx, 4, cz - 8); return ['tv', 31, 5];
  }

  function render(g: Game, dt: number) {
    time += dt; cheer = Math.max(0, cheer - dt); shake *= Math.exp(-dt * 6);
    const b = g.ball, d = g.dead, frozen = g.freeze > 0;
    dim += ((frozen ? 1 : b.sup ? 0.55 : 0) - dim) * Math.min(1, dt * 10);
    hemi.intensity = 1.75 * (1 - dim * 0.72); key.intensity = 2.5 * (1 - dim * 0.68);

    // players
    for (const [p, f] of figs) if (!g.ps.includes(p)) { f.a.dispose(); f.aura.material.dispose(); f.ring.removeFromParent(); figs.delete(p); }
    for (const p of g.ps) {
      const f = figs.get(p) ?? add(p), gap = Math.hypot(p.x - f.x, p.y - f.y);
      const v = frozen ? 0 : Math.hypot(p.vx, p.vy); f.speed += (v - f.speed) * 0.25; f.phase += f.speed * dt * 7.4;
      if (gap > 60) { f.x = p.x; f.y = p.y; } else { const s = Math.min(1, dt * 30); f.x += (p.x - f.x) * s; f.y += (p.y - f.y) * s; }
      let gy = f.y; if (d && p === d.gk && d.dive) { gy = keeperReach(g, d).y; f.y = gy; }
      f.a.root.position.set(f.x, 0, gy);
      let face = Math.atan2(p.fx, p.fy);
      if (g.phase === 'full') face = 0.4; else if (g.phase === 'goal' && p.side === g.lastGoal && f.speed < 1.4) face = 0.3; else if (g.foul && p === g.foul.p) face = Math.atan2(ref.root.position.x - p.x, ref.root.position.z - p.y);
      let turn = face - f.a.root.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); f.a.root.rotation.y += turn * Math.min(1, dt * 14);
      const { pose, k } = poseOf(g, p, f); f.a.apply(pose ?? REST, 1 - Math.pow(1 - k, dt * 60));
      const lv = g.awake[p.side]; f.a.setLevel(lv);
      const hot = (g.ki[p.side] >= 100 && b.owner === p) || (!!b.sup && b.noP === p), pw = p.down ? 0 : Math.min(1.3, (p.gk ? 0 : lv * 0.24) + (hot ? 0.8 : 0)), um = f.aura.material.uniforms;
      um.power.value += (pw - um.power.value) * Math.min(1, dt * 6); um.time.value += dt; f.aura.visible = um.power.value > 0.02; f.aura.scale.set(1 + (hot ? 0.35 : 0), 0.8 + um.power.value * 0.35, 1 + (hot ? 0.35 : 0));
      f.ring.position.set(f.x, 0.35, gy); f.ring.scale.setScalar(p === g.ctl ? 1.15 + Math.sin(time * 6) * 0.06 : 0.8); const rm = f.ring.material as THREE.MeshBasicMaterial; rm.opacity = p === g.ctl ? 0.95 : 0.4; if (p.side === 0) rm.color.set(p === g.ctl ? '#ffe14d' : '#5aa2ff');
      f.ring.visible = mode === 'tv' && !p.gk;
    }
    const mf = figs.get(g.ctl);
    marker.visible = !!mf && g.phase === 'play' && !b.sup; if (mf) marker.position.set(mf.a.root.position.x, 45 + Math.sin(time * 6) * 1.5, mf.a.root.position.z); marker.rotation.y = time * 2;
    meter.visible = g.phase === 'play' && g.ctl.charge > 0 && !!mf;
    if (meter.visible) { const f = Math.min(1, g.ctl.charge / CHARGE_FULL); meter.position.set(mf!.x, 52, mf!.y); meterFg.position.x = -12.5; meterFg.scale.set(25 * f, 2.6, 1); meterFg.material.color.set(f >= 1 && g.ki[0] >= 100 ? '#8fe8ff' : f >= 1 ? '#ef4444' : f > 0.6 ? '#f59e0b' : '#facc15'); }

    // referee: keeps up with play, comes over to show the card
    const rp = ref.root.position; let rx = clamp(b.x - 50, 60, W - 60), rz = clamp(b.y - 78, 26, H - 40), show: Pose | null = null;
    if (g.foul) { const { p, card: c } = g.foul; rx = p.x - 24; rz = p.y - 3; if (g.phaseT > (c ? 142 : 60)) { rp.x += (rx - rp.x) * 0.3; rp.z += (rz - rp.z) * 0.3; } show = c && g.phaseT < 122 ? POSES.card() : POSES.point(); if (c) cardM.color.set(c === 1 || (c === 2 && g.phaseT > 78) ? '#ffd400' : '#ff2020'); }
    else if (d) { rx = d.x + (d.side === 0 ? 22 : -22); rz = d.y + (d.y > H / 2 ? -78 : 78); if (d.kind === 'pen') { rx = d.x; rz = H / 2 - 112; } }
    card.visible = !!g.foul?.card && g.phaseT < 126;
    const rdx = rx - rp.x, rdz = rz - rp.z, rl = Math.hypot(rdx, rdz), rs = frozen ? 0 : Math.min(rl > 8 ? 130 : 0, rl * 1.6); if (rl > 1) { rp.x += (rdx / rl) * rs * dt; rp.z += (rdz / rl) * rs * dt; }
    refPh += (rs / 60) * dt * 7.4; const rf = rs > 25 ? Math.atan2(rdx, rdz) : Math.atan2((g.foul ? g.foul.p.x : b.x) - rp.x, (g.foul ? g.foul.p.y : b.y) - rp.z); let rt = rf - ref.root.rotation.y; rt = Math.atan2(Math.sin(rt), Math.cos(rt)); ref.root.rotation.y += rt * Math.min(1, dt * 9);
    ref.apply(show ?? (rs > 25 ? runPose(refPh, clamp(rs / 150, 0.2, 0.9)) : POSES.idle(time)), 1 - Math.pow(0.82, dt * 60));

    // ball
    const hold = b.owner?.gk ? figs.get(b.owner) : null, bx = hold ? hold.x + b.owner!.fx * 6 : b.x, bz = hold ? hold.y : b.y, by = hold ? 17 : b.z + 4.3;
    v3.set(bx, by, bz); const moved = v3.clone().sub(ball.position); if (moved.length() < 60) { const ax = new THREE.Vector3(moved.z, 0, -moved.x), l = ax.length(); if (l > 0.01) ball.rotateOnWorldAxis(ax.divideScalar(l), l / 4.3); }
    ball.position.copy(v3);
    const fast = !!b.sup || (d?.stage === 'fly') || (!b.owner && Math.hypot(b.vx, b.vy) > 7);
    if (fast && !frozen) pts.push(v3.clone()); if ((!fast && pts.length) || pts.length > TRAIL) pts.shift();
    trail.visible = pts.length > 2; if (trail.visible) {
      const n = pts.length; for (let i = 0; i < TRAIL; i++) { const q = pts[Math.min(i, n - 1)], w = 3.8 * Math.min(1, i / n), a = Math.min(1, i / n); tp.set([q.x, q.y + w, q.z, q.x, q.y - w, q.z], i * 6); ta[i * 2] = ta[i * 2 + 1] = a; }
      tg.attributes.position.needsUpdate = tg.attributes.a.needsUpdate = true; trailM.uniforms.color.value.set(b.sup ? SUPERS[b.sup.kind].color : '#ffffff').multiplyScalar(b.sup ? 1.6 : 0.8);
    }

    // specials
    for (const [k, e] of fx) e.visible = !!b.sup && b.sup.kind === k && !frozen;
    ball.visible = !(b.sup && !frozen && b.sup.kind !== 'leaf'); bolt.visible = !!b.sup && b.sup.kind === 'zigzag' && !frozen;
    flash.intensity *= Math.exp(-dt * 7); beam.visible = false;
    if (b.sup) {
      const s = b.sup, c = SUPERS[s.kind].color, dir = b.noP?.side === 0 ? 1 : -1; flash.color.set(c);
      if (frozen) { // energy gathers in the hands
        const k = 1 - g.freeze / 54; beamFrom.set(s.x0 + dir * (g.freeze > 14 ? -3 : 9), 17, s.y0); flash.position.set(s.x0 + dir * 6, 20, s.y0 + 12); flash.intensity = 40 + k * 130;
        for (let i = 0; i < 4; i++) { const a = rnd(0, 6.28), r = rnd(22, 40), q = sp[si]; q.p.set(beamFrom.x + Math.cos(a) * r, 17 + rnd(-14, 24), beamFrom.z + Math.sin(a) * r); q.v.copy(beamFrom).sub(q.p).multiplyScalar(2.6); q.life = q.max = 0.36; q.size = 4.5; q.grav = 0; tint.set(c).multiplyScalar(1.8); sCol.set([tint.r, tint.g, tint.b], si * 3); si = (si + 1) % SPARKS; }
        spark(beamFrom.x, beamFrom.y, beamFrom.z, 2, c, 6 + k * 14, 0.1, 5 + k * 6, 0, 0); if (Math.random() < 0.5) bit(s.x0 + rnd(-20, 20), 1, s.y0 + rnd(-20, 20), 1, ['#8a7a5a', '#5b4a35'], 2, 0.9, 2, 46); shake = Math.max(shake, 0.5 + k);
      } else {
        const e = effect(s.kind); e.visible = true; e.position.copy(v3).setY(by + 6); if (e.userData.aim) { toPos.copy(e.position).add(v3.set(b.vx, 0, b.vy)); e.lookAt(toPos); }
        for (const c2 of e.children) { const u = c2.userData; if (u.spin) c2.rotation.z += u.spin * dt; if (u.tumble) { c2.rotation.x += 6 * dt; c2.rotation.z += 4 * dt; } if (u.flat) c2.rotation.z += 22 * dt; if (u.face) c2.scale.setScalar(0.7 + ((time * 2 + c2.id * 0.37) % 1) * 0.7); if (u.orbit) { const a = u.orbit[0] + time * (13 - u.orbit[1] * 0.25); c2.position.set(Math.cos(a) * u.orbit[1], u.orbit[2] + Math.sin(time * 6 + a) * 3, Math.sin(a) * u.orbit[1]); c2.rotation.set(a, a * 1.3, 0); } }
        flash.position.set(b.x, by + 14, b.y); flash.intensity = 170;
        const hot = { blast: 7, sky: 7, kame: 3, zigzag: 3, arrow: 4, leaf: 2, boomerang: 3, void: 4 }[s.kind]; spark(b.x, by + 6, b.y, hot, s.kind === 'blast' || s.kind === 'sky' ? (Math.random() < 0.5 ? '#ff6a1a' : '#ffc23d') : c, 38, 0.5, s.kind === 'blast' || s.kind === 'sky' ? 15 : 6, 0.3, -20);
        if (b.z < 25) bit(b.x, 1, b.y, 2, GRASS, 30, 0.8, 1.8, 60, 6);
        if (s.kind === 'kame') { beam.visible = true; const to = new THREE.Vector3(b.x, by + 6, b.y), l = Math.max(1, beamFrom.distanceTo(to)); beam.position.copy(beamFrom).add(to).multiplyScalar(0.5); beam.scale.set(7 + Math.sin(time * 50), l, 7 + Math.sin(time * 50)); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(beamFrom).normalize()); beam.material.uniforms.time.value = time; }
        if (s.kind === 'zigzag') { for (let i = 0; i < BOLT; i++) { const k = i / (BOLT - 1), j = i % (BOLT - 1) ? 1 : 0, x = s.x0 + (b.x - s.x0) * k, z = s.y0 + (b.y - s.y0) * k + rnd(-12, 12) * j, y = 17 + (by - 11) * k + rnd(-9, 9) * j; boltP.set([x, y + 1.6, z, x, y - 1.6, z], i * 6); } boltG.attributes.position.needsUpdate = true; }
        shake = Math.max(shake, 1.4);
      }
    }

    // aiming aids
    const mine = d?.side === 0 && d.stage === 'aim', hint = d?.side === 1 && ((g.diff.aim >= 0.6 && d.stage === 'run') || (g.diff.aim > 0 && d.stage === 'fly'));
    aim.visible = !!d && (mine || hint); dots.visible = !!d && mine && g.diff.aim > 0;
    if (d && aim.visible) {
      const gx = d.side === 0 ? W : 0; aim.position.set(gx - (d.side === 0 ? 1 : -1), d.az, H / 2 + d.ay); aim.scale.setScalar(1 + Math.sin(time * 9) * 0.1); aimM.color.copy(glow(hint ? '#ff5a4a' : '#ffe14d', 1.4));
      if (dots.visible) { const c = d.kind === 'free' ? (d.ay < 0 ? -24 : 24) : 0; for (let i = 0; i < 16; i++) { const k = (i + 1) / 17, arc = Math.sin(Math.PI * k); o3.position.set(d.x + (gx - d.x) * k, d.az * k + arc * (d.kind === 'free' ? 10 + d.az * 0.9 : 3) + 4, d.y + (H / 2 + d.ay - d.y) * k + arc * c); o3.rotation.set(0, 0, 0); o3.scale.setScalar(1.1 - k * 0.3); o3.updateMatrix(); dots.setMatrixAt(i, o3.matrix); } dots.instanceMatrix.needsUpdate = true; }
    }

    // particles
    for (let i = 0; i < SPARKS; i++) { const s = sp[i]; if (s.life > 0) { s.life -= dt; s.v.y -= s.grav * dt; s.v.multiplyScalar(1 - dt * 1.6); s.p.addScaledVector(s.v, dt); if (s.p.y < 0.4) s.p.y = 0.4; } sPos.set([s.p.x, s.p.y, s.p.z], i * 3); sSize[i] = s.life > 0 ? s.size * Math.min(1, (s.life / s.max) * 1.5) : 0; }
    sg.attributes.position.needsUpdate = sg.attributes.size.needsUpdate = sg.attributes.color.needsUpdate = true;
    for (let i = 0; i < BITS; i++) { const q = bits[i]; if (q.life > 0) { q.life -= dt; q.v.y -= 110 * dt; q.v.multiplyScalar(1 - Math.min(0.9, dt * q.drag)); if (q.drag > 1 && q.v.y < -28) q.v.y = -28; q.p.addScaledVector(q.v, dt); if (q.p.y > 0.4) { q.r.x += dt * 7; q.r.y += dt * 5; } else q.p.y = 0.4; } o3.position.copy(q.p); o3.rotation.copy(q.r); o3.scale.setScalar(q.life > 0 ? q.size : 0); o3.updateMatrix(); bm.setMatrixAt(i, o3.matrix); }
    bm.instanceMatrix.needsUpdate = true;

    // camera: cuts between shots, glides within one; a tall phone screen steps back
    const [name, base, speed] = shot(g), cut = name !== mode; if (cut) mode = name;
    const tall = clamp(1.5 / cam.aspect, 1, name === 'tv' ? 1.75 : name === 'keep' ? 2.6 : 1.9), k = cut ? 1 : 1 - Math.exp(-dt * speed);
    if (cut) { cam.userData.at = toPos.clone(); look.copy(toLook); } const at = cam.userData.at as THREE.Vector3; at.lerp(toPos, k); look.lerp(toLook, k);
    cam.position.copy(at); if (shake > 0.05) cam.position.add(v3.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(shake)); cam.lookAt(look);
    cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(base / 2)) * tall)); cam.updateProjectionMatrix(); scale.value = (host.clientHeight * ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) ;
    stadium.nearSide.visible = name !== 'tv'; stadium.goals[0].net.visible = name !== 'keep';
    key.target.position.set(look.x, 0, look.z); key.position.set(look.x - 190, 460, look.z + 210);
    stadium.tick(dt, clamp(cheer, 0, 1));
    if (composer) composer.render(dt); else renderer.render(scene, cam);

    // a slow phone loses the glow first, then pixels, then shadows
    frames++; slow += dt;
    if (frames >= 90) { if (slow / frames > 1 / 38) { if (composer) { composer.dispose(); composer = null; } else if (ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.75); renderer.setPixelRatio(ratio); resize(); } else key.castShadow = false; } frames = slow = 0; }
  }
  return { events, render, dispose: () => { ro.disconnect(); composer?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); } };
}
