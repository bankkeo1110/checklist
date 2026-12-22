// Draws the sky game with three.js. The plane stays near the origin; the world scrolls past it.
import * as THREE from 'three';
import { FOES, PLANETS, TOUR_STOPS, stopTime, type Item, type Sky } from '@/lib/sky/sim';
import { blobGeo, buildAirship, buildFoe, buildGalaxy, buildIsland, buildItem, buildMine, buildMissile, buildPlanet, buildShot, buildTag, planetSize, type FoeModel } from './skyModels';
import { buildPlane, seatParent, type Plane } from './skyPlanes';
import { PLANES, type PlaneDef } from '@/lib/sky/planes';

interface Theme { top: string; mid: string; low: string; sun: string; light: string; tone: string; shade: string; dir: [number, number, number]; night: number }
/** Sunset first, then a new sky after every galaxy trip. */
const THEMES: Theme[] = [
  { top: '#2350a8', mid: '#7d9fd8', low: '#ffc98a', sun: '#fff2c4', light: '#ffc9a0', tone: '#b594cb', shade: '#6f62a8', dir: [-0.62, 0.17, -0.77], night: 0 },
  { top: '#1c74d4', mid: '#69bdf0', low: '#d8f3ff', sun: '#fffdf0', light: '#f4f9ff', tone: '#b4d2f2', shade: '#6d9ad8', dir: [0.5, 0.42, -0.75], night: 0 },
  { top: '#0b1238', mid: '#2b2f7a', low: '#a45c9e', sun: '#f3f0ff', light: '#b7b6f0', tone: '#6460ae', shade: '#2d2b66', dir: [0.42, 0.32, -0.85], night: 1 },
];
const SPACE = new THREE.Color('#0a0722');

const NOISE = `
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.5 + n3(p*2.1)*.27 + n3(p*4.3)*.14 + n3(p*8.7)*.09; }`;

const CHUNK = 260, CHUNKS = 3, SPARKS = 700, LINES = 70, STARS = 900;

export interface SkyScene { render: (g: Sky, dt: number) => void; dispose: () => void }

/** Throws when the device has no WebGL; the caller shows a message instead. */
export function createSky(host: HTMLElement, model: PlaneDef = PLANES[0], pilotName = ''): SkyScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  const el = renderer.domElement;
  el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  host.appendChild(el);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1400);
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // ── light and sky ──
  const col = (s: string) => new THREE.Color(s);
  const u = {
    top: { value: col(THEMES[0].top) }, mid: { value: col(THEMES[0].mid) }, low: { value: col(THEMES[0].low) }, sun: { value: col(THEMES[0].sun) },
    light: { value: col(THEMES[0].light) }, tone: { value: col(THEMES[0].tone) }, shade: { value: col(THEMES[0].shade) },
    dir: { value: new THREE.Vector3(...THEMES[0].dir).normalize() }, night: { value: 0 }, space: { value: 0 }, time: { value: 0 }, deep: { value: SPACE },
  };
  const hemi = new THREE.HemisphereLight('#ffffff', '#8d7fc0', 1.35), key = new THREE.DirectionalLight('#ffe2b8', 1.9), fill = new THREE.DirectionalLight('#dfe6ff', 1.05);
  fill.position.set(3, 6, 10); scene.add(hemi, key, fill);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, dir, shade, tone, deep, light; uniform float night, space, time; ${NOISE}
      float starField(vec3 v){ vec3 c = floor(v * 90.); float h = h3(c + 3.); vec3 f = fract(v * 90.) - .5;
        return step(.985, h) * smoothstep(.34, .0, length(f)) * (.6 + .4 * sin(time * 2. + h * 900.)); }
      void main(){
        vec3 v = normalize(d); float y = v.y, s = max(0., dot(v, dir));
        vec3 c = mix(low, mid, smoothstep(-.02, .28, y + (1. - s) * .12)); c = mix(c, top, smoothstep(.12, .75, y + (1. - s) * .16));
        c += low * pow(s, 5.) * .35;
        float streak = smoothstep(.52, .74, fbm(vec3(v.x * 3. + v.y * 2., v.y * 13., v.z * 3.) + vec3(time * .008, 0., 4.)));
        c = mix(c, light, streak * smoothstep(.05, .2, y) * smoothstep(.85, .4, y) * .75 * (1. - night * .6));
        c = mix(c, sun, smoothstep(.9875, .9895, s)); c += sun * pow(s, 40.) * .4;
        c += vec3(starField(v)) * night * smoothstep(.08, .4, y);
        c = mix(c, shade, smoothstep(-.03, -.12, y));
        if (space > .001) {
          float band = exp(-pow(dot(v, normalize(vec3(.5, .8, .25))) * 2.6, 2.)), n = fbm(v * 4.), n2 = fbm(v * 9. + 7.);
          vec3 k = deep + vec3(.16,.07,.34) * smoothstep(.35, .8, n) + vec3(.02,.16,.24) * smoothstep(.45,.8,n2) * .7;
          k += band * (vec3(.42,.30,.55) * smoothstep(.25,.75,n) + vec3(.5,.35,.22) * smoothstep(.5,.8,n2) * .7);
          k *= 1. - band * smoothstep(.52,.7, fbm(v * 7. + 30.)) * .55;
          k = deep * .6 + (k - deep) * .34; // dark enough for planets and stars to glow
          k += starField(v) * 1.3 + starField(v.zxy * 1.7) * (.5 + band);
          c = mix(c, k, space);
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);

  // ── clouds: three identical-length chunks that leapfrog, so no instance is ever touched again ──
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 n, p, view; varying float dist, up;
      void main(){ vec4 l = instanceMatrix * vec4(position, 1.); p = l.xyz; up = position.y;
        n = normalize(mat3(instanceMatrix) * normal); vec4 m = modelViewMatrix * l; dist = -m.z; view = cameraPosition - (modelMatrix * l).xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 n, p, view; varying float dist, up; uniform vec3 light, tone, shade, low, dir, sun; ${NOISE}
      void main(){
        float brush = n3(p * .3) * .65 + n3(p * 1.1) * .35 - .5;
        float l = dot(normalize(n), normalize(dir + vec3(0., .55, .35))) * .5 + .5 + brush * .16 + up * .1;
        vec3 c = mix(shade, tone, smoothstep(.26, .56, l)); c = mix(c, light, smoothstep(.56, .84, l)); c = mix(c, sun, smoothstep(.9, 1.08, l) * .55);
        float rim = 1. - abs(dot(normalize(n), normalize(view))); c = mix(c, light, smoothstep(.55, 1., rim) * .45);
        c = mix(c, mix(low, tone, .25), smoothstep(120., 620., dist) * .85);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const world = new THREE.Group(); scene.add(world);
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const chunks = Array.from({ length: CHUNKS }, (_, ci) => {
    const chunk = new THREE.Group(), lists: THREE.Matrix4[][] = [[], [], [], []];
    const puff = (x: number, y: number, z: number, s: number, flat = 0.75) => {
      e.set(rnd(0, 6), rnd(0, 6), 0);
      lists[Math.floor(Math.random() * 4)].push(new THREE.Matrix4().compose(v3.set(x, y, z), q.setFromEuler(e), s3.set(s, s * flat, s)));
    };
    for (let i = 0; i < 105; i++) puff(rnd(-190, 190), rnd(-33, -23), rnd(-CHUNK, 0), rnd(13, 24), 0.75);
    for (let i = 0; i < 11; i++) { // towers on both sides, never in the flying lane
      const side = i % 2 ? 1 : -1, x = side * rnd(48, 170), z = rnd(-CHUNK, 0), h = rnd(12, 40);
      for (let k = 0; k < 8; k++) { const f = k / 8; puff(x + rnd(-14, 14) * (1.1 - f), -20 + h * f, z + rnd(-12, 12) * (1.1 - f), rnd(9, 15) * (1.15 - f * 0.55), 1); }
    }
    for (let i = 0; i < 7; i++) {
      const x = (i % 2 ? 1 : -1) * rnd(24, 60), y = rnd(-12, 16), z = rnd(-CHUNK, 0), n = 4;
      for (let k = 0; k < n; k++) puff(x + (k - n / 2) * 3.6, y + rnd(-0.8, 0.8), z + rnd(-2, 2), rnd(2.4, 4.4), 0.7);
    }
    lists.forEach((l, i) => {
      const im = new THREE.InstancedMesh(blobGeo(i), cloudMat, l.length);
      l.forEach((mm, k) => im.setMatrixAt(k, mm)); im.frustumCulled = false; chunk.add(im);
    });
    const isle = buildIsland(ci); isle.position.set((ci % 2 ? 1 : -1) * rnd(27, 38), rnd(-9, -3), -CHUNK * 0.35); chunk.add(isle);
    if (ci !== 1) { const ship = buildAirship(); ship.position.set((ci ? 1 : -1) * rnd(34, 48), rnd(9, 17), -CHUNK * 0.8); ship.rotation.y = rnd(-0.6, 0.6); ship.name = 'ship'; chunk.add(ship); }
    world.add(chunk);
    return chunk;
  });

  // ── sparks (smoke, fire, glitter) ──
  const sp = { pos: new Float32Array(SPARKS * 3), vel: new Float32Array(SPARKS * 3), col: new Float32Array(SPARKS * 3), size: new Float32Array(SPARKS), life: new Float32Array(SPARKS), fade: new Float32Array(SPARKS), next: 0 };
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp.pos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sp.col, 3));
  sparkGeo.setAttribute('size', new THREE.BufferAttribute(sp.size, 1)); sparkGeo.setAttribute('life', new THREE.BufferAttribute(sp.life, 1));
  const sparks = new THREE.Points(sparkGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { h: { value: 500 } },
    vertexShader: 'attribute float size, life; attribute vec3 color; varying vec3 c; varying float a; uniform float h; void main(){ c = color; a = life; vec4 m = modelViewMatrix * vec4(position, 1.); gl_PointSize = life > 0. ? size * (1.6 - life * .6) * h / max(1., -m.z) : 0.; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'varying vec3 c; varying float a; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(c, min(1., a * 1.6) * smoothstep(.5, .3, r)); }',
  }));
  sparks.frustumCulled = false; scene.add(sparks);
  const tint = new THREE.Color();
  const spark = (x: number, y: number, z: number, n: number, color: string, power: number, size: number, sec: number) => {
    for (let i = 0; i < n; i++) {
      const k = sp.next = (sp.next + 1) % SPARKS, a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), v = power * (0.4 + Math.random() * 0.6);
      sp.pos.set([x, y, z], k * 3); sp.vel.set([Math.cos(a) * Math.sin(b) * v, Math.sin(a) * Math.sin(b) * v, Math.cos(b) * v], k * 3);
      tint.set(color).convertLinearToSRGB(); sp.col.set([tint.r, tint.g, tint.b], k * 3); // the point shader writes colours straight out
      sp.size[k] = size * (0.6 + Math.random() * 0.8); sp.life[k] = 1; sp.fade[k] = 1 / sec;
    }
  };

  // ── speed lines and the stars that rush by in space ──
  const lineP = new Float32Array(LINES * 6), lineSeed = Array.from({ length: LINES }, () => [Math.random() * 6.28, rnd(9, 26), rnd(0, 160)]);
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(lineP, 3));
  const lineMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
  const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; scene.add(lines);
  const dust = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) { const a = Math.random() * 6.28, r = rnd(16, 190); dust.set([Math.cos(a) * r, Math.sin(a) * r, -rnd(0, 420)], i * 3); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.PointsMaterial({ color: '#dfe6ff', size: 0.7, transparent: true, opacity: 0, depthWrite: false });
  const dustPts = new THREE.Points(dustGeo, dustMat); dustPts.frustumCulled = false; scene.add(dustPts);

  // ── moving things ──
  const galaxy = buildGalaxy(); galaxy.visible = false; scene.add(galaxy);
  const tourGroup = new THREE.Group(); scene.add(tourGroup);
  let plane: Plane = buildPlane(0, model), form = 0, pop = 0; scene.add(plane.root);
  const nameTag = pilotName ? buildTag(pilotName, '#26324d') : null; if (nameTag) scene.add(nameTag);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff9a3d', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(shield);
  const items = new Map<number, THREE.Object3D>(), mines = new Map<number, THREE.Object3D>(), missiles = new Map<number, THREE.Object3D>(), shots = new Map<number, THREE.Object3D>();
  const leavers: { o: THREE.Object3D; side: number; t: number }[] = [];
  const foes = new Map<number, FoeModel & { flash: number }>();

  const aimTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
    x.strokeStyle = '#ff3b30'; x.lineWidth = 9; x.lineCap = 'round';
    for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(64, 64, 50, i * 1.571 + 0.35, i * 1.571 + 1.22); x.stroke(); }
    x.lineWidth = 6; for (let i = 0; i < 4; i++) { const a = i * 1.571; x.beginPath(); x.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34); x.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const aim = new THREE.Sprite(new THREE.SpriteMaterial({ map: aimTex, depthTest: false, transparent: true, opacity: 0.8 })); aim.renderOrder = 10; scene.add(aim);

  function sync<T extends { id: number; x: number; y: number; z: number }>(list: T[], map: Map<number, THREE.Object3D>, make: (t: T) => THREE.Object3D, move?: (o: THREE.Object3D, t: T) => void) {
    for (const [id, o] of map) if (!list.some((t) => t.id === id)) { scene.remove(o); map.delete(id); }
    for (const t of list) {
      let o = map.get(t.id);
      if (!o) { o = make(t); map.set(t.id, o); scene.add(o); }
      o.position.set(t.x, t.y, -t.z); move?.(o, t);
    }
  }

  let time = 0, scroll = 0, shake = 0, space = 0, theme = 0, slow = 0, frames = 0;
  const camPos = new THREE.Vector3(0, 3, 11), look = new THREE.Vector3();
  const mixTo = (t: Theme, k: number) => {
    (['top', 'mid', 'low', 'sun', 'light', 'tone', 'shade'] as const).forEach((n) => u[n].value.lerp(tint.set(t[n]), k));
    u.dir.value.lerp(v3.set(...t.dir).normalize(), k).normalize(); u.night.value += (t.night - u.night.value) * k;
  };

  function onEvents(g: Sky) {
    for (const ev of g.ev) {
      const z = -ev.z;
      if (ev.t === 'star') spark(ev.x, ev.y, z, 7, '#ffe27a', 7, 0.5, 0.45);
      else if (ev.t === 'ammo') spark(ev.x, ev.y, z, 22, '#b8ff6a', 10, 0.8, 0.6);
      else if (ev.t === 'bye') { const o = buildItem(ev.n ? 'dad' : 'mom'), side = ev.n ? 1 : -1; o.position.set(ev.x + side * 1.6, ev.y + 1, -1); o.scale.setScalar(0.7); scene.add(o); leavers.push({ o, side, t: 0 }); }
      else if (ev.t === 'heart' || ev.t === 'mom' || ev.t === 'dad' || ev.t === 'care') spark(ev.x, ev.y, z, 26, '#ff7da0', 10, 0.9, 0.7);
      else if (ev.t === 'boost') { spark(ev.x, ev.y, z, 34, '#ffb03d', 16, 1, 0.7); shake = 0.25; }
      else if (ev.t === 'form') { spark(ev.x, ev.y, z, 60, ev.n === 2 ? '#a98bff' : '#7ff0ff', 18, 1.1, 0.9); shake = 0.35; }
      else if (ev.t === 'boom') { spark(ev.x, ev.y, z, 26, '#ff8a3d', 14, 1.7, 0.7); spark(ev.x, ev.y, z, 14, '#fff1c9', 9, 1.2, 0.5); }
      else if (ev.t === 'foehit') { spark(ev.x, ev.y, z + 2, 22, '#ffd36b', 16, 1.6, 0.55); for (const f of foes.values()) f.flash = 1; }
      else if (ev.t === 'foedown') { spark(ev.x, ev.y, z, 60, '#ff9a3d', 24, 3, 1); spark(ev.x, ev.y, z, 40, '#ffffff', 16, 2, 0.8); shake = 0.5; }
      else if (ev.t === 'hit') { spark(ev.x, ev.y, z, 24, '#6b6275', 8, 1.5, 0.9); shake = 0.8; }
    }
  }

  function render(g: Sky, dt: number) {
    time += dt; scroll += g.speed * dt; u.time.value = time;
    const inSpace = !!g.tour, k = Math.min(1, dt * 1.6);
    space += ((inSpace ? 1 : 0) - space) * Math.min(1, dt * 2.2); u.space.value = space;
    // swap to the next sky while the stars still hide it
    if (theme !== g.theme && space > 0.4) theme = g.theme;
    mixTo(THEMES[theme % THEMES.length], space > 0.4 ? 1 : k);
    key.position.copy(u.dir.value).multiplyScalar(50); key.color.copy(u.sun.value);
    hemi.intensity = 1.35 - u.night.value * 0.3;

    // clouds
    world.visible = space < 0.97; world.position.y = -space * space * 90;
    chunks.forEach((c, i) => {
      c.position.z = ((scroll + i * CHUNK) % (CHUNK * CHUNKS)) - CHUNK * (CHUNKS - 1) + 30;
      for (const o of c.children) if (o.name === 'ship') o.position.y += Math.sin(time * 0.6 + i) * 0.006;
    });

    // plane
    if (form !== g.form) { scene.remove(plane.root); plane = buildPlane(g.form, model); form = g.form; pop = 1; scene.add(plane.root); }
    for (const who of ['mom', 'dad'] as const) if (g[who] && !plane.root.getObjectByName(who)) { seatParent(plane, who); pop = Math.max(pop, 0.35); }
    for (const who of ['mom', 'dad'] as const) { const pod = plane.root.getObjectByName(who); if (pod && !g[who]) plane.root.remove(pod); }
    for (const l of [...leavers]) { // Mom or Dad parachuting off, up and out of the picture
      l.t += dt; l.o.position.x += l.side * 7 * dt; l.o.position.y += (4 + l.t * 5) * dt; l.o.position.z -= 5 * dt;
      if (l.t > 2.2) { scene.remove(l.o); leavers.splice(leavers.indexOf(l), 1); }
    }
    pop = Math.max(0, pop - dt * 1.3);
    const p = plane.root;
    p.position.set(g.x, g.y + Math.sin(time * 2.2) * 0.08, 0);
    p.rotation.set(g.vy * 0.022, -g.vx * 0.014, -g.vx * 0.04 + pop * pop * 12);
    p.scale.setScalar(0.92 + Math.sin(pop * 3.14) * 0.5);
    nameTag?.position.set(p.position.x, p.position.y - 1.75, 1); // below the plane, clear of whatever flies in
    p.visible = g.safe <= 0 || g.boost > 0 || g.t < 2 || Math.floor(time * 12) % 2 === 0;
    plane.move?.(time);
    for (const f of plane.flames) f.scale.y = f.userData.k * (g.boost > 0 ? 4.2 : 2) * (0.85 + Math.random() * 0.3);
    if (g.boost > 0) spark(g.x + rnd(-1, 1), g.y, 2.4, 1, Math.random() < 0.5 ? '#ffb03d' : '#ff5a2a', 3, 0.6, 0.35);
    shield.position.copy(p.position); (shield.material as THREE.MeshBasicMaterial).opacity = g.boost > 0 ? 0.16 + Math.sin(time * 14) * 0.05 : 0;

    // things in the air
    sync<Item>(g.items, items, (t) => buildItem(t.kind), (o, t) => {
      if (t.kind === 'portal') { o.rotation.z = time * 0.5; const s = o.getObjectByName('swirl') as THREE.Mesh; (s.material as THREE.ShaderMaterial).uniforms.t.value = time; }
      else if (t.kind === 'mom' || t.kind === 'dad' || t.kind === 'ammo') { o.rotation.z = Math.sin(time * 2) * 0.14; o.rotation.y = Math.sin(time * 1.3) * 0.3; }
      else { o.rotation.y = time * 2.4 + t.id; if (t.kind !== 'star') o.position.y += Math.sin(time * 3) * 0.3; }
    });
    sync(g.mines, mines, buildMine, (o, t) => { o.rotation.z = Math.sin(time * 1.5 + t.id) * 0.12; });
    sync(g.missiles, missiles, buildMissile, (o, t) => {
      o.lookAt(t.x - t.vx, t.y - t.vy, -t.z + t.vz);
      spark(t.x, t.y, -t.z + 0.8, 1, '#fff3e0', 1, 0.75, 0.55);
    });
    sync(g.shots, shots, (t) => buildShot(t.from), (o) => { o.scale.setScalar(1 + Math.sin(time * 25) * 0.15); });

    for (const [id, f] of foes) if (!g.foes.some((x) => x.id === id)) { scene.remove(f.root); f.tail?.forEach((s) => scene.remove(s)); foes.delete(id); }
    for (const t of g.foes) {
      let f = foes.get(t.id);
      if (!f) {
        f = { ...buildFoe[t.kind](), flash: 0 }; foes.set(t.id, f); scene.add(f.root);
        f.tail?.forEach((s, i) => { s.position.set(t.x, t.y, -t.z - 3 - i * 2); scene.add(s); });
      }
      f.flash = Math.max(0, f.flash - dt * 4);
      f.animate(time + t.phase);
      f.root.position.set(t.x + Math.sin(time * 70) * f.flash * 0.5, t.y, -t.z);
      f.root.rotation.y = Math.atan2(g.x - t.x, t.z) * 0.7;
      if (t.kind !== 'monster') f.root.scale.setScalar({ ptero: 1.4, dragon: 1.9, octopus: 1.9, alien: 1.3 }[t.kind]);
      else f.root.scale.multiplyScalar(1.35);
      let prev = f.root.position;
      f.tail?.forEach((s, i) => { // a rope of segments dragged behind the head, swaying as it goes
        s.scale.setScalar(1.9);
        s.position.z -= dt * 9; s.position.x += (Math.cos(time * 1.3 - i * 0.5) * 16 - t.x * 0.8) * dt; s.position.y += Math.sin(time * 2.1 - i * 0.6) * dt * 15;
        v3.copy(s.position).sub(prev).setLength(i ? 2.2 * (1 - i / 34) : 2.5); s.position.copy(prev).add(v3);
        s.lookAt(prev); prev = s.position;
      });
    }

    // lock-on
    const foe = g.foes.find((f) => f.id === g.lock), locked = foe ?? g.mines.find((x) => x.id === g.lock);
    aim.visible = !!locked;
    if (locked) { aim.position.set(locked.x, locked.y + (foe ? 0 : 0.6), -locked.z); aim.scale.setScalar((foe ? (FOES[foe.kind].count > 1 ? 7 : 16) : 4.5) + Math.sin(time * 8) * 0.4); aim.material.rotation = time * 1.4; }

    // galaxy tour
    tourGroup.visible = galaxy.visible = inSpace && space > 0.3;
    if (g.tour) {
      const tr = g.tour;
      tr.stops.forEach((id, i) => {
        const o = buildPlanet(id), side = i % 2 ? 1 : -1, r = planetSize(id);
        if (o.parent !== tourGroup) tourGroup.add(o);
        o.position.set(side * (r + 13), 2 + (i % 3) * 2, -(stopTime(i) - tr.t) * 30);
        o.visible = o.position.z < 40 && o.position.z > -330;
        o.getObjectByName('body')!.rotation.y = time * 0.25;
      });
      for (const o of tourGroup.children) if (!tr.stops.some((id) => id < PLANETS.length && buildPlanet(id) === o)) o.visible = false;
      galaxy.position.set(0, 6, -(stopTime(TOUR_STOPS) - tr.t) * 30 - 25); galaxy.rotation.set(0.75, time * 0.12, 0.25); galaxy.visible &&= galaxy.position.z > -420;
    }
    dustMat.opacity = space * 0.9; dustPts.visible = space > 0.02;
    if (dustPts.visible) { for (let i = 2; i < dust.length; i += 3) { dust[i] += g.speed * dt; if (dust[i] > 10) dust[i] -= 420; } dustGeo.attributes.position.needsUpdate = true; }

    // sparks drift back with the wind
    for (let i = 0; i < SPARKS; i++) {
      if (sp.life[i] <= 0) continue;
      sp.life[i] -= dt * sp.fade[i] * (sp.pos[i * 3 + 2] > 5 ? 5 : 1); // no smoke in the camera's face
      sp.pos[i * 3] += sp.vel[i * 3] * dt; sp.pos[i * 3 + 1] += sp.vel[i * 3 + 1] * dt; sp.pos[i * 3 + 2] += (sp.vel[i * 3 + 2] + g.speed * 0.25) * dt;
    }
    for (const n of ['position', 'color', 'size', 'life']) sparkGeo.attributes[n].needsUpdate = true;
    (sparks.material as THREE.ShaderMaterial).uniforms.h.value = el.height * 0.6;

    const rush = g.boost > 0 ? 0.75 : inSpace && g.tour!.t < 2.5 ? 0.9 : 0;
    lineMat.opacity += (rush - lineMat.opacity) * Math.min(1, dt * 6); lines.visible = lineMat.opacity > 0.02;
    if (lines.visible) {
      lineSeed.forEach(([a, r, o], i) => { const z = ((o + scroll * 2) % 160) - 150; lineP.set([Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - 11], i * 6); });
      lineGeo.attributes.position.needsUpdate = true;
    }

    onEvents(g);

    // camera: trails the plane, pulls back and widens with speed; a tall phone screen sits further away
    const tall = Math.max(0, 1.25 - cam.aspect);
    shake = Math.max(0, shake - dt * 1.4);
    camPos.lerp(v3.set(g.x * 0.72, g.y * 0.68 + 2.9, 10.5 + tall * 9 + (g.boost > 0 ? 1.6 : 0)), Math.min(1, dt * 7));
    cam.position.copy(camPos).add(s3.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(shake * 0.6));
    cam.lookAt(look.set(g.x * 0.82, g.y * 0.72 + 1.2, -26)); cam.rotateZ(-g.vx * 0.004);
    const fov = 58 + tall * 14 + (g.boost > 0 ? 20 : 0);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix(); }
    dome.position.copy(cam.position);
    renderer.render(scene, cam);

    // a slow tablet gets fewer pixels rather than a slideshow
    frames++; slow += dt;
    if (frames >= 90) { if (slow / frames > 1 / 38 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.75); renderer.setPixelRatio(ratio); resize(); } frames = slow = 0; }
  }

  return { render, dispose: () => { ro.disconnect(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); } };
}
