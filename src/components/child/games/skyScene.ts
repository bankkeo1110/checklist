// Draws the sky game with three.js. The plane stays near the origin; the world scrolls past it.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { LEVELS } from '@/lib/sky/levels';
import { WAY_GLSL, above, aside, bend, climb, heading, height } from '@/lib/sky/path';
import { BEAM_BURN, BEAM_WARN, CRAG_FAR, FOES, LOCK, LOOP_SEC, MIN_Y, MORPH_BURST, MORPH_SEC, PLANETS, ROLL_SEC, SHIELD_SEC, TOUR_STOPS, gorgeHalf, stopTime, type Item, type Ride, type Sky } from '@/lib/sky/sim';
import { blobGeo, buildAirship, buildGalaxy, buildItem, buildMine, buildMissile, buildPlanet, buildShot, buildTag, planetSize, setReflections, type FoeModel } from './skyModels';
import { FOE_SCALE, buildFoe, repaint } from './skyFoes';
import { WORLDS, buildBoulder, buildCrag, buildScenery } from './skyWorlds';
import { reflections, seatParent } from './skyPlanes';
import { buildRide, buildShadow } from './skyRides';
import { foldParts } from './skyFold';
import { PLANES, type PlaneDef } from '@/lib/sky/planes';

const SPACE = new THREE.Color('#0a0722');

const NOISE = `
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.5 + n3(p*2.1)*.27 + n3(p*4.3)*.14 + n3(p*8.7)*.09; }`;

const CHUNK = 260, CHUNKS = 3, SPARKS = 700, RIBBON = 44, BOLTS = 5, JOINTS = 9, LINES = 70, STARS = 900;

/** The sea or the road: where a boat's keel, a car's wheels and a robot's feet meet it. */
const GROUND_Y = MIN_Y - 1.1;

export interface SkyScene { render: (g: Sky, dt: number) => void; dispose: () => void }

const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** Throws when the device has no WebGL; the caller shows a message instead. */
export function createSky(host: HTMLElement, model: PlaneDef = PLANES[0], pilotName = '', level = 0): SkyScene {
  const W = WORLDS[level], lv = LEVELS[level];
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  const el = renderer.domElement;
  el.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  host.appendChild(el);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1400);
  // glow: everything is drawn to a float buffer, then bright spots bleed. Dropped first when the device struggles.
  let composer: EffectComposer | null = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, cam)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), W.bloom, 0.5, 0.98)); composer.addPass(new OutputPass());
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false); composer?.setPixelRatio(ratio); composer?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  setReflections(reflections(renderer, W.top, W.low, W.shade));

  // ── light and sky ──
  const col = (s: string) => new THREE.Color(s);
  const u = {
    top: { value: col(W.top) }, mid: { value: col(W.mid) }, low: { value: col(W.low) }, sun: { value: col(W.sun) },
    light: { value: col(W.light) }, tone: { value: col(W.tone) }, shade: { value: col(W.shade) },
    dir: { value: new THREE.Vector3(...W.dir).normalize() }, night: { value: W.night }, space: { value: lv.space ? 1 : 0 }, time: { value: 0 }, deep: { value: SPACE },
    aurora: { value: W.aurora ? col(W.aurora) : col('#000') }, neb: { value: col(W.neb ?? '#2c0f52') }, flash: { value: 0 },
    gone: { value: 0 }, wind: { value: 0 }, air: { value: 1 },
  };
  const sunDir = u.dir.value.clone(), lit = { ...u, dir: { value: sunDir } }; // the sun swings round in a bend: `u.dir` is where it stands in the sky, this where it is from here
  const hemi = new THREE.HemisphereLight('#ffffff', '#8d7fc0', 1.35), key = new THREE.DirectionalLight('#ffe2b8', 1.9), fill = new THREE.DirectionalLight('#dfe6ff', 1.7);
  fill.position.set(3, 6, 10); scene.add(hemi, key, fill);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, dir, shade, tone, deep, light, aurora, neb; uniform float night, space, time, flash; ${NOISE}
      float starField(vec3 v){ vec3 c = floor(v * 90.); float h = h3(c + 3.); vec3 f = fract(v * 90.) - .5;
        return step(.985, h) * smoothstep(.34, .0, length(f)) * (.6 + .4 * sin(time * 2. + h * 900.)); }
      void main(){
        vec3 v = normalize(d); float y = v.y, s = max(0., dot(v, dir));
        vec3 c = mix(low, mid, smoothstep(-.02, .28, y + (1. - s) * .12)); c = mix(c, top, smoothstep(.12, .75, y + (1. - s) * .16));
        c += low * pow(s, 5.) * .35;
        float streak = smoothstep(.52, .74, fbm(vec3(v.x * 3. + v.y * 2., v.y * 13., v.z * 3.) + vec3(time * .008, 0., 4.)));
        c = mix(c, light, streak * smoothstep(.05, .2, y) * smoothstep(.85, .4, y) * .75 * (1. - night * .6));
        float rim = mix(.9875, .9945, night); // a moon is smaller than the sun
        c += sun * pow(s, 40.) * mix(.35, .16, night); c = mix(min(c, vec3(1.)), sun * 1.12, smoothstep(rim, rim + .0015, s));
        c += vec3(starField(v)) * night * smoothstep(.08, .4, y);
        float veil = fbm(vec3(v.x * 5. + time * .05, v.z * 5., time * .06)); // northern lights hang in folds
        c += aurora * pow(veil, 2.5) * 3. * smoothstep(.1, .24, y) * smoothstep(.62, .26, y) * (.65 + .35 * sin(v.x * 42. + veil * 22.));
        c += flash * vec3(.55, .65, .85) * (.4 + fbm(v * 6.));
        c = mix(c, shade, smoothstep(-.03, -.12, y));
        if (space > .001) {
          float band = exp(-pow(dot(v, normalize(vec3(.5, .8, .25))) * 2.6, 2.)), n = fbm(v * 4.), n2 = fbm(v * 9. + 7.);
          vec3 k = deep + neb * 3. * smoothstep(.35, .8, n) + vec3(.02,.16,.24) * smoothstep(.45,.8,n2) * .7;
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
    uniforms: lit,
    vertexShader: `${WAY_GLSL} varying vec3 n, p, view; varying float dist, up;
      void main(){ vec4 l = instanceMatrix * vec4(position, 1.); p = l.xyz; up = position.y;
        n = normalize(mat3(instanceMatrix) * normal); vec4 w = modelMatrix * l; w.xy += way(-w.z); vec4 m = viewMatrix * w; dist = -m.z; view = cameraPosition - w.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 n, p, view; varying float dist, up; uniform float flash; uniform vec3 light, tone, shade, low, dir, sun; ${NOISE}
      void main(){
        float brush = n3(p * .3) * .65 + n3(p * 1.1) * .35 - .5;
        float l = dot(normalize(n), normalize(dir + vec3(0., .55, .35))) * .5 + .5 + brush * .16 + up * .1;
        vec3 c = mix(shade, tone, smoothstep(.26, .56, l)); c = mix(c, light, smoothstep(.56, .84, l)); c = mix(c, sun, smoothstep(.9, 1.08, l) * .55);
        float rim = 1. - abs(dot(normalize(n), normalize(view))); c = mix(c, light, smoothstep(.55, 1., rim) * .45);
        c = mix(c, mix(low, tone, .25), smoothstep(120., 620., dist) * .85) + flash * .25;
        c = min(c, vec3(1.)); // clouds are lit, they do not glow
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
    for (let i = 0; i < 11; i++) { // towers on both sides, never in the flying lane
      const side = i % 2 ? 1 : -1, x = side * rnd(110, 210), z = rnd(-CHUNK, 0), h = rnd(12, 40);
      for (let k = 0; k < 8; k++) { const f = k / 8; puff(x + rnd(-14, 14) * (1.1 - f), -20 + h * f, z + rnd(-12, 12) * (1.1 - f), rnd(9, 15) * (1.15 - f * 0.55), 1); }
    }
    for (let i = 0; i < 7; i++) {
      const x = (i % 2 ? 1 : -1) * rnd(24, 60), y = rnd(9, 22), z = rnd(-CHUNK, 0), n = 4;
      for (let k = 0; k < n; k++) puff(x + (k - n / 2) * 3.6, y + rnd(-0.8, 0.8), z + rnd(-2, 2), rnd(2.4, 4.4), 0.7);
    }
    lists.forEach((l, i) => {
      const im = new THREE.InstancedMesh(blobGeo(i), cloudMat, l.length);
      l.forEach((mm, k) => im.setMatrixAt(k, mm)); im.frustumCulled = false; chunk.add(im);
    });
    for (let i = 0; i < 3; i++) {
      const o = buildScenery(W.scenery, ci * 3 + i); o.position.set(((ci + i) % 2 ? 1 : -1) * rnd(24, 40), lv.space ? rnd(-10, -3) : GROUND_Y - 0.3, -CHUNK * (0.15 + i * 0.33)); chunk.add(o);
    }
    if (W.scenery === 'isle' && ci !== 1) { const ship = buildAirship(); ship.position.set((ci ? 1 : -1) * rnd(34, 48), rnd(9, 17), -CHUNK * 0.8); ship.rotation.y = rnd(-0.6, 0.6); ship.name = 'ship'; chunk.add(ship); }
    if (lv.space) for (const o of chunk.children) if (o instanceof THREE.InstancedMesh) o.visible = false; // only the rocks are left out there
    for (const o of chunk.children) o.userData.at = o.position.clone();
    world.add(chunk);
    return chunk;
  });

  // ── the sea and the land, one plane painted and scrolled in the shader; `edge` is the coast between them ──
  const [s1, s2, s3c, l1, l2, l3] = [...W.sea, ...W.land].map((c) => ({ value: col(c) })), nocturnal = W.night > 0.5;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1300, 1, 110), new THREE.ShaderMaterial({
    transparent: !!lv.space, uniforms: { ...lit, scroll: { value: 0 }, edge: { value: 1e5 }, back: { value: 0 }, front: { value: 0 }, s1, s2, s3: s3c, l1, l2, l3, lamp: { value: nocturnal || W.scenery === 'volcano' ? 1.6 : 0.95 } },
    vertexShader: WAY_GLSL + 'varying vec3 w, at; void main(){ vec4 k = modelMatrix * vec4(position, 1.); w = k.xyz; k.xy += way(-k.z); at = k.xyz; gl_Position = projectionMatrix * viewMatrix * k; }',
    fragmentShader: `varying vec3 w, at; uniform vec3 s1, s2, s3, l1, l2, l3, low, mid, top, sun, dir; uniform float scroll, time, flash, lamp, edge, back, front; ${NOISE}
      float wave(vec2 p){ return n3(vec3(p * vec2(.16, .1), time * .7)) + .5 * n3(vec3(p * .42 + time * .3, time * 1.1)) + .22 * n3(vec3(p * 1.3, time * 1.7)); }
      void main(){
        vec2 p = vec2(w.x, w.z - scroll); vec3 v = normalize(cameraPosition - at); float d = distance(cameraPosition, at), near = 1. - smoothstep(30., 260., d); vec3 c, glow = vec3(0.);
        float px = fwidth(p.x) + .02, pz = fwidth(p.y) + .02, coast = w.z - edge + (n3(vec3(w.x * .07, 3., 0.)) - .5) * 16., shore = abs(coast);
        if ((coast > 0. ? back : front) > .5) {
          float side = abs(p.x), road = 1. - smoothstep(14.6, 14.9, side);
          float rough = n3(vec3(p * .06, 2.)) * .6 + n3(vec3(p * .31, 5.)) * .4, grain = n3(vec3(p * 2.2, 1.)) * near;
          float crack = 1. - smoothstep(0., .035 + px * .02, abs(n3(vec3(p * .11, 9.)) - .5)); crack *= smoothstep(.35, .6, n3(vec3(p * .03, 4.)));
          vec3 wild = mix(l1, l2, smoothstep(.25, .75, rough)) * (.86 + .28 * grain);
          vec3 deck = mix(l1, l2, .3 + .16 * rough) * (.9 + .16 * grain);
          float joint = 1. - smoothstep(.06, .06 + pz * 1.5, abs(fract(p.y / 18.) - .5) * 18.); deck *= 1. - joint * .4 * near;
          c = mix(wild, deck, road);
          float rail = 1. - smoothstep(.22, .22 + px * 1.5, abs(side - 14.2)), lane = (1. - smoothstep(.11, .11 + px * 1.5, abs(side - 4.7))) * step(.45, fract(p.y / 11.));
          float arrow = (1. - smoothstep(.2, .2 + px * 2., abs(fract((p.y + side * 1.4) / 46.) - .5) * 46. - .5)) * step(side, 2.6);
          glow = l3 * lamp * (rail + lane * .75 + arrow * .55 + crack * (1. - road) * ${W.night > 0.2 ? '1.1' : '.0'});
          vec3 r = reflect(-v, vec3(0., 1., 0.)); c += mix(low, mid, smoothstep(0., .4, r.y)) * pow(1. - v.y, 5.) * .5 * road; // a wet shine on the road
          float beach = 1. - smoothstep(4., 11., shore); c = mix(c, mix(l2, vec3(.93, .84, .66), ${nocturnal ? '.15' : '.6'}) * (.85 + .2 * grain), beach); glow *= 1. - beach;
        } else {
          float e = .35 + d * .012, h = wave(p), hx = wave(p + vec2(e, 0.)), hz = wave(p + vec2(0., e));
          vec3 n = normalize(vec3((h - hx) / e * (.5 + near), 1., (h - hz) / e * (.5 + near)));
          float f = .04 + .96 * pow(1. - max(dot(n, v), 0.), 4.); vec3 r = reflect(-v, n);
          vec3 sky = mix(low, mid, smoothstep(.02, .3, r.y)); sky = mix(sky, top, smoothstep(.3, .9, r.y));
          c = mix(mix(s1, s2, smoothstep(.55, 1.25, h)), sky, min(${W.scenery === 'fort' ? '.35' : '.8'}, f)) + sun * pow(max(dot(r, normalize(dir)), 0.), 160.) * .8;
          float surf = (1. - smoothstep(0., 3.5, abs(shore - 2.5 - sin(time * 2.) * 1.2))), foam = max(smoothstep(1.2, 1.36, h + .16 * n3(vec3(p * 2.6, time))) * near, surf);
          ${nocturnal || W.scenery === 'volcano' ? 'glow = s3 * (foam * .9 + pow(n3(vec3(p * .07, time * .25)), 5.) * 2.2 * near);' : 'c = mix(c, s3, foam * .8);'}
        }
        c = min(c, vec3(1.)) + glow * (1. - smoothstep(120., 420., d)) + flash * .2;
        ${lv.space ? 'gl_FragColor = vec4(c, (1. - smoothstep(20., 62., abs(w.x))) * (1. - smoothstep(130., 330., d))); // a ribbon through the stars' : 'gl_FragColor = vec4(mix(c, low, smoothstep(130., 620., d)), 1.);'}
        #include <colorspace_fragment>
      }`,
  }));
  ground.rotation.x = -Math.PI / 2; ground.frustumCulled = false; ground.renderOrder = -1; scene.add(ground);
  // mountains in the colours of the land, their openings edged with light
  const cragMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...lit, l1, l2, l3 },
    vertexShader: 'attribute float rim; varying float r; varying vec3 w, o; void main(){ r = rim; o = position; vec4 k = modelMatrix * vec4(position, 1.); w = k.xyz; gl_Position = projectionMatrix * viewMatrix * k; }',
    fragmentShader: `varying float r; varying vec3 w, o; uniform vec3 l1, l2, l3, low, mid, sun, dir, light, shade; uniform float flash; ${NOISE}
      void main(){
        vec3 v = normalize(cameraPosition - w), n = normalize(cross(dFdx(w), dFdy(w))); if (dot(n, v) < 0.) n = -n;
        float d = distance(cameraPosition, w), layer = n3(vec3(o.x * .12, o.y * .9 + n3(o * .25) * 3., o.z * .12)), grit = n3(o * 1.6);
        float l = max(dot(n, normalize(dir + vec3(0., .5, .4))), 0.), up = smoothstep(.45, .8, n.y);
        vec3 c = mix(mix(l1, l2, .25 + layer * .75), shade, .25) * (.75 + .45 * grit); c = mix(c, light, up * .4);
        c = c * (.45 + .2 * n.y + l * .55) + sun * l * .06 + mid * pow(1. - max(dot(n, v), 0.), 3.) * .3;
        c = mix(min(c, vec3(.86)), low * .92, smoothstep(70., 300., d) * .8) + flash * .2;
        c += l3 * smoothstep(.55, .9, r) * (.45 + .55 * step(.45, fract((o.x + o.y) * .3))) * .8;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const shade = buildShadow(); shade.visible = false; scene.add(shade);

  // ── sparks (smoke, fire, glitter) ──
  const sp = { pos: new Float32Array(SPARKS * 3), vel: new Float32Array(SPARKS * 3), col: new Float32Array(SPARKS * 3), size: new Float32Array(SPARKS), life: new Float32Array(SPARKS), fade: new Float32Array(SPARKS), next: 0 };
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp.pos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sp.col, 3));
  sparkGeo.setAttribute('size', new THREE.BufferAttribute(sp.size, 1)); sparkGeo.setAttribute('life', new THREE.BufferAttribute(sp.life, 1));
  const sparks = new THREE.Points(sparkGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { h: { value: 500 } },
    vertexShader: 'attribute float size, life; attribute vec3 color; varying vec3 c; varying float a; uniform float h; void main(){ c = color; a = life; vec4 m = modelViewMatrix * vec4(position, 1.); gl_PointSize = life > 0. ? size * (1.6 - life * .6) * h / max(1., -m.z) : 0.; gl_Position = life > 0. ? projectionMatrix * m : vec4(2., 2., 2., 1.); }',
    fragmentShader: 'varying vec3 c; varying float a; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(c, min(1., a * 1.6) * smoothstep(.5, .12, r));\n#include <colorspace_fragment>\n}',
  }));
  sparks.frustumCulled = false; scene.add(sparks);
  const tint = new THREE.Color();
  const spark = (x: number, y: number, z: number, n: number, color: string, power: number, size: number, sec: number) => {
    for (let i = 0; i < n; i++) {
      const k = sp.next = (sp.next + 1) % SPARKS, a = Math.random() * 6.28, b = Math.acos(Math.random() * 2 - 1), v = power * (0.4 + Math.random() * 0.6);
      sp.pos.set([x, y, z], k * 3); sp.vel.set([Math.cos(a) * Math.sin(b) * v, Math.sin(a) * Math.sin(b) * v, Math.cos(b) * v], k * 3);
      tint.set(color); sp.col.set([tint.r, tint.g, tint.b], k * 3);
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
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!, r = x.createRadialGradient(16, 16, 2, 16, 16, 16);
    r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const dustMat = new THREE.PointsMaterial({ color: '#dfe6ff', map: dot, size: 1.1, transparent: true, opacity: 0, depthWrite: false });
  const dustPts = new THREE.Points(dustGeo, dustMat); dustPts.frustumCulled = false; scene.add(dustPts);

  // ── weather: a box of drops around the camera, each wrapped back in when it leaves ──
  const kind = W.weather, DROPS = kind === 'rain' ? 420 : kind ? 260 : 0, drop = new Float32Array(DROPS * 3), rainP = new Float32Array(DROPS * 6);
  for (let i = 0; i < DROPS; i++) drop.set([rnd(-32, 32), rnd(-20, 24), rnd(-75, 8)], i * 3);
  const fall = { rain: [-3, -46, 1.5], snow: [1.5, -5, 0.6], embers: [2, 6, 0.55], spores: [0.8, 1.2, 0.35] }[kind ?? 'snow'];
  const dropGeo = new THREE.BufferGeometry(); dropGeo.setAttribute('position', new THREE.BufferAttribute(kind === 'rain' ? rainP : drop, 3));
  const wet = kind === 'rain'
    ? new THREE.LineSegments(dropGeo, new THREE.LineBasicMaterial({ color: '#b9dcea', transparent: true, opacity: 0.38, depthWrite: false }))
    : new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: { snow: '#ffffff', embers: '#ff8a2a', spores: '#7dffdc' }[kind as string] ?? '#fff', map: dot, size: kind === 'snow' ? 0.5 : 0.42, transparent: true, opacity: 0.9, depthWrite: false }));
  wet.frustumCulled = false; if (DROPS) scene.add(wet);

  // out in space a giant planet hangs beside the lane
  if (lv.space) { const o = buildPlanet(level === 7 ? 4 : 7); o.position.set(-120, 24, -330); o.scale.setScalar(4.2); scene.add(o); }

  // ── walls of light and shock waves ──
  const beamCol: Record<string, string> = { bolt: '#9fd8ff', lava: '#ff6a1f', octopus: '#c77dff', monster: '#c77dff', ace: '#c04dff' };
  const beams = new Map<number, { o: THREE.Group; wall: THREE.MeshBasicMaterial; core: THREE.MeshBasicMaterial }>();
  const slab = new THREE.BoxGeometry(1, 1, 1), hoop = new THREE.RingGeometry(0.82, 1, 48);
  const waves: { o: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; t: number; big: number }[] = [];
  const shock = (x: number, y: number, z: number, big: number, color: string) => {
    const o = new THREE.Mesh(hoop, new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
    o.position.set(x, y, z); scene.add(o); waves.push({ o, t: 0, big });
  };

  // ── moving things ──
  const galaxy = buildGalaxy(); galaxy.visible = false; scene.add(galaxy);
  const tourGroup = new THREE.Group(); scene.add(tourGroup);
  let plane = buildRide('plane', 0, model), form = 0, ride: Ride = 'plane', landed = false, pop = 0; scene.add(plane.root);
  const nameTag = pilotName ? buildTag(pilotName, '#26324d') : null; if (nameTag) scene.add(nameTag);
  const shield = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 16), new THREE.MeshBasicMaterial({ color: '#ff9a3d', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(shield);
  // the shield skill: a ball of glowing hexagons, brightest at its rim
  const ward = new THREE.Mesh(new THREE.SphereGeometry(3.5, 40, 28), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: u.time, k: { value: 0 }, hit: { value: 0 } },
    vertexShader: 'varying vec3 n, p, e; void main(){ p = position; n = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 n, p, e; uniform float t, k, hit;
      float hex(vec2 q){ q = abs(q); return max(dot(q, vec2(.5, .8660254)), q.x); }
      void main(){
        vec2 q = p.xy * 1.15 + vec2(0., t * .25), s = vec2(1., 1.7320508);
        vec2 a = mod(q, s) - s * .5, b = mod(q - s * .5, s) - s * .5;
        float edge = smoothstep(.41, .49, hex(dot(a, a) < dot(b, b) ? a : b)), rim = pow(1. - abs(dot(n, e)), 2.2);
        float wave = .55 + .45 * sin(length(p.xy) * 3. - t * 7.);
        gl_FragColor = vec4(mix(vec3(.12, .55, 1.), vec3(.65, 1., 1.), edge) * (1. + hit), (edge * (.2 + .3 * wave) + rim * .75 + hit * .25) * k);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(ward);
  // ribbons of light from both wing tips: they draw every roll, loop and hard turn in the air
  const [rMain, rEdge] = [new THREE.Color(model.main), new THREE.Color(model.accent)].map((c) => { const h = c.getHSL({ h: 0, s: 0, l: 0 }); return c.setHSL(h.h, Math.max(h.s, 0.5), Math.max(h.l, 0.58)); });
  const ribbons = [-1, 1].map((side) => {
    const pos = new Float32Array(RIBBON * 6), col = new Float32Array(RIBBON * 6), index: number[] = [];
    for (let i = 0; i < RIBBON - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const geo = new THREE.BufferGeometry(); geo.setIndex(index); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    o.frustumCulled = false; scene.add(o);
    return { side, pos, col, geo, color: side < 0 ? rMain : rEdge, pts: Array.from({ length: RIBBON }, () => ({ p: new THREE.Vector3(), glow: 0 })) };
  });
  // chain lightning: jagged rods, shaken afresh every frame
  const rods = new THREE.InstancedMesh(slab, new THREE.MeshBasicMaterial({ color: new THREE.Color('#a8e4ff').multiplyScalar(1.7), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), BOLTS * JOINTS);
  rods.frustumCulled = false; rods.count = 0; scene.add(rods);
  const rod = new THREE.Object3D(), bolts: { to: THREE.Vector3; t: number }[] = [];
  // ───── the transformation: a dimmed, frozen world, a column of light, and a ring that turns the old plane into the new one
  const aura = rEdge.clone(), glowMat = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 }, c: { value: aura }, mid: { value: new THREE.Vector2() }, aspect: { value: 1 } }, vertexShader, fragmentShader, ...more });
  const uvVert = 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowMat('varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', `varying vec2 q; uniform float t, k, aspect; uniform vec2 mid; uniform vec3 c;
    float h(float n){ return fract(sin(n * 91.7) * 4375.5); }
    void main(){
      vec2 d = (q - mid) * vec2(aspect, 1.); float r = length(d), a = (atan(d.y, d.x) + 3.14159) * 12.7324 + t * 2.2, id = mod(floor(a), 80.);
      float ray = step(.68, h(id + 1.)) * smoothstep(.5, .1, abs(fract(a) - .5)) * smoothstep(.55, 1.5, r);
      gl_FragColor = vec4(mix(vec3(.01, .015, .05), c * .9, ray), k * mix(.62 + .26 * smoothstep(.2, 1.3, r), .8, ray));
      #include <colorspace_fragment>
    }`, { depthTest: false, blending: THREE.NormalBlending }));
  const column = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 26, 48, 1, true), glowMat(uvVert, `varying vec2 q; uniform float t, k; uniform vec3 c;
    void main(){
      float a = q.x * 6.2832, up = q.y * 9. - t * 3.4;
      float streak = pow(.5 + .5 * sin(a * 9. + sin(up) * .6), 14.) * (.4 + .6 * step(.5, fract(up * .5 + sin(floor(q.x * 9.) * 7.))));
      float swirl = pow(.5 + .5 * sin(a * 2. - up * 2.2), 22.);
      gl_FragColor = vec4(c, (streak * .22 + swirl * .3) * k * smoothstep(0., .3, q.y) * smoothstep(1., .6, q.y));
      #include <colorspace_fragment>
    }`));
  const ringFrag = (fill: string) => `varying vec2 q; uniform float t, k; uniform vec3 c;
    float line(float r, float at, float w){ return smoothstep(w, 0., abs(r - at)); }
    float hexa(vec2 p, float a){ float d = -9.; for (int i = 0; i < 6; i++) { float b = a + float(i) * 1.0472; d = max(d, dot(p, vec2(cos(b), sin(b)))); } return line(d, .68, .012); }
    void main(){
      vec2 p = (q - .5) * 2.; float r = length(p), a = atan(p.y, p.x);
      float g = line(r, .93, .03) * 1.4 + line(r, .82, .01);
      g += step(.82, r) * step(r, .93) * smoothstep(.12, .0, abs(fract((a + t) * 5.7296) - .5)) * .7;
      g += hexa(p, t * .7) + hexa(p * 1.45, -t) * .7;
      gl_FragColor = vec4(c * 1.05 + .06, min(1., g * .7 + ${fill}) * k * step(r, 1.));
      #include <colorspace_fragment>
    }`;
  // the finale: light pours out of the plane until it fills the screen, then opens from the middle on the new plane
  const nova = new THREE.Mesh(veil.geometry, glowMat('varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', `varying vec2 q; uniform float k, aspect; uniform vec2 mid; uniform vec3 c;
    float ease(float x){ x = clamp(x, 0., 1.); return 1. - pow(1. - x, 3.); }
    void main(){
      vec2 d = (q - mid) * vec2(aspect, 1.); float r = length(d) / max(1., aspect * .75), a = atan(d.y, d.x);
      float ray = pow(.5 + .5 * sin(a * 9. + k * .9) * sin(a * 5. - k * .6 + 1.), 2.) * .8 + .2 * pow(.5 + .5 * sin(a * 23. - k), 3.);
      float front = ease(k / .42) * 3.6 - .25, hole = pow(clamp((k - .52) / .68, 0., 1.), 1.5) * 4.6;
      float lit = smoothstep(front, front - .9, r - ray * 1.1 * smoothstep(0., .25, k));
      float left = smoothstep(hole - 1.5, hole, r + ray * .55) * step(.001, hole) + step(hole, .001);
      float rim = exp(-pow((r - hole + .55) * 2.4, 2.)) * step(.02, hole);
      float wave = pow(.5 + .5 * sin(r * 11. - k * 26.), 5.) * smoothstep(.1, .5, r);
      vec3 col = mix(vec3(1., .97, .88), c * .82 + .1, smoothstep(.05, 1.25, r - ray * .35)) + (ray * .1 + wave * .09) * (c + .4) + rim * .12;
      gl_FragColor = vec4(col, clamp(lit * left, 0., 1.) * .97 * smoothstep(1.2, 1.02, k));
      #include <colorspace_fragment>
    }`, { depthTest: false, blending: THREE.NormalBlending }));
  const disc = new THREE.PlaneGeometry(11, 11), gate = new THREE.Mesh(disc, glowMat(uvVert, ringFrag('.1 * (1. - r)'))), floor = new THREE.Mesh(disc, glowMat(uvVert, ringFrag('0.')));
  const stage = [veil, column, floor, gate, nova]; // in drawing order: three behind the plane, the gate through it, the light around the new plane
  stage.forEach((o, i) => { o.frustumCulled = false; o.visible = false; o.renderOrder = o === nova ? 22.5 : 20 + i + (o === gate ? 5 : 0); scene.add(o); });
  floor.rotation.x = -Math.PI / 2;
  const cutOld = new THREE.Plane(), cutNew = new THREE.Plane(); renderer.localClippingEnabled = true;
  /** Gives a plane private materials cut by `cut` and drawn over the dimmed world; returns the undo. */
  function sliced(root: THREE.Object3D, cut: THREE.Plane) {
    const twin = new Map<THREE.Material, THREE.Material>(), was: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
    const slice = (m: THREE.Material) => {
      let n = twin.get(m);
      if (!n) { n = m.clone(); n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.clippingPlanes = [cut]; n.transparent = true; twin.set(m, n); }
      return n;
    };
    root.traverse((o) => { if (o instanceof THREE.Mesh) { was.push([o, o.material]); o.material = Array.isArray(o.material) ? o.material.map(slice) : slice(o.material); o.renderOrder = 23; } });
    return () => was.forEach(([o, m]) => { o.material = m; o.renderOrder = 0; });
  }
  let morph: { old: THREE.Object3D; undo: () => void; from: number; to: number; fold?: ReturnType<typeof foldParts> } | null = null;
  let arms: THREE.Object3D[] = [], kick = 0, air = 1, hug = 0;
  let way: Record<'x' | 'y', (z: number) => number> = { x: () => 0, y: () => 0 }; // where the lane lies at a distance ahead
  const crags = new Map<number, THREE.Object3D>();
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
      o.position.set(t.x + way.x(t.z), t.y + way.y(t.z), -t.z); move?.(o, t);
    }
  }

  // ── the finish: a gate from the ground up, then fireworks and paper ──
  const gateway = new THREE.Group(); gateway.visible = false; scene.add(gateway);
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d')!;
    for (let i = 0; i < 32; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#10131f' : '#ffffff'; x.fillRect(i * 32, j * 32, 32, 32); }
    x.fillStyle = '#e0321f'; x.fillRect(272, 10, 480, 140); x.fillStyle = '#ffffff'; x.font = '900 104px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VỀ ĐÍCH', 512, 86);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(36, 5.6), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, fog: false })); banner.position.y = 14; gateway.add(banner);
    const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc83d').multiplyScalar(1.5), fog: false }), steel = new THREE.MeshStandardMaterial({ color: '#39415a', roughness: 0.4, metalness: 0.6 });
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(slab, steel); post.position.set(s * 18.6, 5, 0); post.scale.set(1.8, 23, 1.8); gateway.add(post);
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(slab, gold); b.position.set(s * 18.6, -4 + i * 3.6, 0); b.scale.set(2.1, 0.4, 2.1); gateway.add(b); }
    }
    for (const y of [10.9, 17.1]) { const b = new THREE.Mesh(slab, gold); b.position.y = y; b.scale.set(38, 0.3, 0.5); gateway.add(b); }
  }
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(35.4, 17), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: u.time },
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform float t; void main(){ float s = pow(.5 + .5 * sin(q.x * 40. + sin(q.y * 6. - t * 3.)), 6.); gl_FragColor = vec4(1., .78, .3, (.1 + s * .35) * smoothstep(0., .25, q.y)); }',
  }));
  curtain.position.y = 2.4; gateway.add(curtain);
  const PAPERS = 170, papers = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), PAPERS), sheet = new THREE.Object3D();
  const paper = Array.from({ length: PAPERS }, (_, i) => { papers.setColorAt(i, new THREE.Color(['#ff4d5e', '#ffd23f', '#3ddc84', '#3aa8ff', '#c06bff', '#ffffff'][i % 6])); return { x: rnd(-13, 13), y: rnd(2, 26), z: rnd(-14, 4), v: rnd(3, 6.5), s: rnd(2, 7) }; });
  papers.frustumCulled = false; papers.visible = false; scene.add(papers);
  let finished = 0, nextRocket = 0;

  let time = 0, scroll = 0, shake = 0, space = lv.space ? 1 : 0, flash = 0, slow = 0, frames = 0, loopUp = 1, lookY = 1.2, coast = 1e5;
  const camPos = new THREE.Vector3(0, 3, 11), look = new THREE.Vector3();

  // the straight cannon: a row of glowing rounds per volley
  const bolts3d = new Map<number, THREE.Object3D>(), roundMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(1.8), fog: false });
  const buildVolley = (n: number) => {
    const o = new THREE.Group();
    for (let i = 0; i <= n; i++) { const r = new THREE.Mesh(slab, roundMat); r.userData.lane = (i / n - 0.5) * 2; r.scale.set(0.2, 0.2, 5); o.add(r); } // one barrel per wing at least
    return o;
  };
  // the gun sight, straight ahead of the nose: gold when the shot would land
  const sightTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
    x.strokeStyle = '#ffffff'; x.lineWidth = 11; x.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.beginPath(); x.moveTo(64 + sx * 46, 64 + sy * 22); x.lineTo(64 + sx * 46, 64 + sy * 46); x.lineTo(64 + sx * 22, 64 + sy * 46); x.stroke(); }
    x.beginPath(); x.arc(64, 64, 5, 0, 7); x.fillStyle = '#ffffff'; x.fill();
    return new THREE.CanvasTexture(c);
  })();
  const sights = [1.7, 5.4].map((size) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: sightTex, depthTest: false, transparent: true, fog: false })); o.scale.setScalar(size); o.renderOrder = 11; scene.add(o); return o; });

  function onEvents(g: Sky) {
    for (const raw of g.ev) {
      const ev = { ...raw, x: raw.x + way.x(raw.z), y: raw.y + way.y(raw.z) }, z = -ev.z;
      if (ev.t === 'star') spark(ev.x, ev.y, z, 7, '#ffe27a', 7, 0.5, 0.45);
      else if (ev.t === 'ammo') spark(ev.x, ev.y, z, 22, '#b8ff6a', 10, 0.8, 0.6);
      else if (ev.t === 'bye') { const o = buildItem(ev.n ? 'dad' : 'mom'), side = ev.n ? 1 : -1; o.position.set(ev.x + side * 1.6, ev.y + 1, -1); o.scale.setScalar(0.7); scene.add(o); leavers.push({ o, side, t: 0 }); }
      else if (ev.t === 'heart' || ev.t === 'mom' || ev.t === 'dad' || ev.t === 'care') spark(ev.x, ev.y, z, 26, '#ff7da0', 10, 0.9, 0.7);
      else if (ev.t === 'boost') { spark(ev.x, ev.y, z, 34, '#ffb03d', 16, 1, 0.7); shake = 0.25; }
      else if (ev.t === 'form') { for (const c of ['#' + aura.getHexString(), '#ffffff']) { spark(g.x, g.y, 0, 70, c, 22, 1, 0.9); shock(g.x, g.y, 0, 8 + ev.n * 5, c); } shock(g.x, g.y, -2, 26, '#ffffff'); shake = 0.2 + ev.n * 0.1; }
      else if (ev.t === 'ride') { for (const c of ['#' + aura.getHexString(), '#ffffff']) { spark(g.x, g.y + 0.5, 0, 45, c, 18, 0.9, 0.7); shock(g.x, g.y, 0, 11, c); } shake = 0.25; }
      else if (ev.t === 'finish') {
        finished = 0.001; flash = 1; shake = 0.7;
        for (const [i, c] of ['#ffffff', '#ffd23f', '#ff8a3d', '#7fe9ff'].entries()) { shock(g.x, g.y, -i * 5, 16 + i * 9, c); spark(g.x, g.y, -4, 45, c, 30, 1.5, 1); }
      }
      else if (ev.t === 'crash') { for (const [c, n] of [[W.land[1], 70], ['#8b8478', 40], ['#fff1d0', 24]] as const) spark(ev.x, ev.y, -5, n, c, 26, 1.1, 0.8); shock(ev.x, ev.y, -2, 14, '#ffd9a0'); shake = 1; }
      else if (ev.t === 'fire') { if (g.ride === 'robot') { kick = 1; for (const s of [-1, 1]) { spark(g.x + s * 1.5, g.y + 1.4, -2.6, 10, '#ffd08a', 7, 1, 0.3); spark(g.x + s * 1.5, g.y + 1.4, -2, 12, '#e9e4dc', 5, 1.5, 0.7); } } }
      else if (ev.t === 'gun') for (const s of [-1, 1]) spark(g.x + s * 2.4, g.y + (g.ride === 'robot' ? 1.4 : 0), -2, 1, '#ffe9a8', 2, 0.8, 0.1);
      else if (ev.t === 'ping') { spark(ev.x, ev.y, z, 3, '#ffd36b', 11, 0.6, 0.25); for (const [id, f] of foes) if (g.foes.some((x) => x.id === id && Math.hypot(x.x - ev.x, x.y - ev.y) < 8)) f.flash = Math.max(f.flash, 0.25); }
      else if (ev.t === 'half') { shock(0, 2, -34, 26, '#ffe2b0'); flash = 0.6; }
      else if (ev.t === 'loop') { loopUp = g.y < 1.5 ? 1 : -1; shock(g.x, g.y, 1, 5, model.accent); }
      else if (ev.t === 'shield') { shock(g.x, g.y, 0, 7, '#5fd0ff'); spark(g.x, g.y, 0, 30, '#8fe4ff', 12, 0.8, 0.6); }
      else if (ev.t === 'block') { ward.material.uniforms.hit.value = 1; spark(ev.x, ev.y, z, 16, '#b8f2ff', 14, 0.9, 0.4); shock(ev.x, ev.y, z, 3, '#8fe4ff'); }
      else if (ev.t === 'zap') { bolts.push({ to: new THREE.Vector3(ev.x, ev.y, z), t: 0 }); spark(ev.x, ev.y, z, 26, '#bfeaff', 18, 1.3, 0.5); shock(ev.x, ev.y, z, 7, '#7fd0ff'); shake = Math.max(shake, 0.45); flash = Math.max(flash, 0.45); }
      else if (ev.t === 'boom') { spark(ev.x, ev.y, z, 26, '#ff8a3d', 14, 1.7, 0.7); spark(ev.x, ev.y, z, 14, '#fff1c9', 9, 1.2, 0.5); shock(ev.x, ev.y, z, 5, '#ffb066'); }
      else if (ev.t === 'foehit') { spark(ev.x, ev.y, z + 2, 16, '#ffb52e', 18, 0.8, 0.45); for (const f of foes.values()) f.flash = 1; }
      else if (ev.t === 'foedown') { spark(ev.x, ev.y, z, 60, '#ff9a3d', 24, 3, 1); spark(ev.x, ev.y, z, 40, '#ffffff', 16, 2, 0.8); shock(ev.x, ev.y, z, 14, '#ffd9a0'); shake = 0.5; }
      else if (ev.t === 'win') { for (let i = 0; i < 5; i++) { spark(rnd(-9, 9), rnd(-3, 8), -rnd(20, 34), 50, ['#ffd23f', '#ff6a2a', '#ffffff', '#7fe9ff'][i % 4], 26, 3, 1.4); shock(rnd(-6, 6), rnd(-2, 6), -30, 18 + i * 6, '#ffe2b0'); } shake = 1; flash = 1; }
      else if (ev.t === 'rage') { spark(ev.x, ev.y, z, 60, '#ff2a2a', 22, 2.4, 1); shock(ev.x, ev.y, z, 22, '#ff3a2a'); shake = 0.7; }
      else if (ev.t === 'blast') { for (let i = 0; i < 3; i++) shock(ev.x, ev.y, -4 - i * 10, 16 + i * 9, '#8ff0ff'); spark(ev.x, ev.y, z, 60, '#8ff0ff', 26, 1.4, 0.8); shake = 0.6; flash = 0.7; }
      else if (ev.t === 'burn') { shake = Math.max(shake, 0.25); if (lv.strike === 'bolt' && !g.fight) flash = 0.9; }
      else if (ev.t === 'hit') { spark(ev.x, ev.y, z, 24, '#6b6275', 8, 1.5, 0.9); shake = 0.8; }
    }
  }

  function render(g: Sky, real: number) {
    const still = g.morph > 0, dt = still ? 0 : real; // `real` drives the camera and the light show, `dt` the world
    time += dt; scroll += g.speed * dt; u.time.value = time;
    way = { x: (z) => aside(g.dist, z) * g.wind, y: (z) => above(g.dist, z) * g.wind };
    air += ((g.ride === 'plane' ? 1 : 0) - air) * Math.min(1, real * 2.2); // a shape on the ground sinks to it while it folds
    u.gone.value = g.dist; u.wind.value = g.wind; u.air.value = air;
    const under = (z: number) => way.y(z) * (1 - air) - (height(g.dist) + climb(g.dist) * z) * air * g.wind; // the ground, as in WAY_GLSL
    dome.rotation.set(-Math.atan(climb(g.dist)) * g.wind, Math.atan(heading(g.dist)) * g.wind, 0); sunDir.copy(u.dir.value).applyEuler(dome.rotation);
    const inSpace = !!g.tour;
    space += ((inSpace || lv.space ? 1 : 0) - space) * Math.min(1, dt * 2.2); u.space.value = space;
    flash = Math.max(0, flash - real * 2.2); if (W.scenery === 'spire' && Math.random() < dt * 0.22) flash = 0.7; // sheet lightning
    u.flash.value = flash;
    key.position.copy(sunDir).multiplyScalar(50); key.color.copy(u.sun.value);
    hemi.intensity = 1.35 - u.night.value * 0.3 + flash;

    // clouds
    world.visible = lv.space || space < 0.97; world.position.y = lv.space ? 0 : -space * space * 90;
    ground.visible = lv.space || space < 0.97; ground.position.set(g.x, GROUND_Y + world.position.y, -560);
    if (g.shore) coast = -g.shore; else if (coast < 60) coast += g.speed * dt; // it stays drawn until it is behind the camera
    const gu = ground.material.uniforms, onLand = g.terrain === 'land';
    gu.scroll.value = scroll; gu.edge.value = coast < 60 ? coast : 1e5; gu.front.value = +(g.shore ? !onLand : onLand); gu.back.value = +(g.shore ? onLand : !onLand);
    chunks.forEach((c, i) => {
      c.position.z = ((scroll + i * CHUNK) % (CHUNK * CHUNKS)) - CHUNK * (CHUNKS - 1) + 30;
      for (const o of c.children) if (!(o instanceof THREE.InstancedMesh)) { // clouds bend in their shader
        const at = o.userData.at as THREE.Vector3, z = -(c.position.z + at.z); o.position.set(at.x + way.x(z), at.y + under(z) + (o.name === 'ship' ? Math.sin(time * 0.6 + i) * 0.6 : 0), at.z);
      }
    });

    // plane
    if (form !== g.form || ride !== g.ride) {
      const last = plane, old = last.root, was = ride; plane = buildRide(g.ride, g.form, model); form = g.form; if (ride !== g.ride) landed = false; ride = g.ride;
      arms = plane.root.getObjectsByProperty('name', 'arm'); plane.move?.(time);
      if (still) {
        const box = new THREE.Box3().setFromObject(plane.root), from = Math.max(-6, box.min.z) - 0.4, to = Math.min(5, box.max.z) + 0.4;
        for (const who of ['mom', 'dad'] as const) if (g[who]) seatParent(plane, who);
        if (g.morphRate !== 1) {
          const fold = foldParts(last, plane, was, ride); cutNew.set(v3.set(0, 1, 0), 1e6); sliced(fold.root, cutNew); scene.remove(old); scene.add(fold.root); // drawn over the dimmed world, cut nowhere
          morph = { old: fold.root, undo: () => {}, from, to, fold };
        } else { sliced(old, cutOld); morph = { old, undo: sliced(plane.root, cutNew), from, to }; }
      } else { scene.remove(old); pop = 1; }
      scene.add(plane.root);
    }
    if (morph && !still) { scene.remove(morph.old); morph.undo(); morph = null; for (const o of stage) o.visible = false; }
    for (const who of ['mom', 'dad'] as const) if (g[who] && !plane.root.getObjectByName(who)) { seatParent(plane, who); pop = Math.max(pop, 0.35); }
    for (const who of ['mom', 'dad'] as const) { const pod = plane.root.getObjectByName(who); if (pod && !g[who]) plane.root.remove(pod); }
    for (const l of [...leavers]) { // Mom or Dad parachuting off, up and out of the picture
      l.t += dt; l.o.position.x += l.side * 7 * dt; l.o.position.y += (4 + l.t * 5) * dt; l.o.position.z -= 5 * dt;
      if (l.t > 2.2) { scene.remove(l.o); leavers.splice(leavers.indexOf(l), 1); }
    }
    pop = Math.max(0, pop - dt * 1.3);
    const p = plane.root, low = g.ride !== 'plane';
    p.position.set(g.x, g.y + (low && g.ride !== 'boat' ? 0 : Math.sin(time * 2.2) * 0.08), 0);
    p.rotation.set(g.vy * 0.022, -g.vx * 0.014, -g.vx * (low ? (g.ride === 'boat' ? 0.022 : -0.004) : 0.04) + pop * pop * 12 - (g.roll > 0 && !low ? (1 - g.roll / ROLL_SEC) * Math.PI * 2 * (g.vx < 0 ? -1 : 1) : 0));
    if (!low) p.rotation.z -= bend(g.dist) * g.wind * 110; // leans into the bend
    if (low) { p.rotation.y = -g.vx * 0.03 - (g.roll > 0 ? (1 - g.roll / ROLL_SEC) * Math.PI * 2 * (g.vx < 0 ? -1 : 1) : 0); if (g.ride === 'boat') p.rotation.x = 0.06 + Math.sin(time * 5) * 0.03; loopUp = 1; } // spins like a drift instead of rolling into the road
    const turn = g.loop > 0 ? (1 - g.loop / LOOP_SEC) * Math.PI * 2 : 0, lift = (1 - Math.cos(turn)) * 2.7 * loopUp; // the somersault
    p.position.y += lift; p.position.z -= Math.sin(turn) * 4; p.rotation.x += turn * loopUp;
    p.scale.setScalar((0.92 + g.form * 0.03) + Math.sin(pop * 3.14) * 0.5);
    const at = MORPH_SEC - g.morph, near = still ? smooth(at / 0.45) * smooth((MORPH_SEC - 0.1 - at) / 0.65) : 0; // how far into the light show, how close the camera is
    if (morph?.fold) { // every part travels to its place in the new shape, seen from a little to the side
      const k = Math.min(1, Math.max(0, (at - 0.35) / (LOCK - 0.35))), lamp = near * 0.6;
      p.rotation.set(near * 0.12, Math.sin(k * Math.PI) * 0.95 + p.rotation.y * (1 - near), 0); p.scale.multiplyScalar(1 + near * 0.1); p.updateMatrixWorld();
      morph.old.position.copy(p.position); morph.old.rotation.copy(p.rotation); morph.old.scale.copy(p.scale); morph.old.updateMatrixWorld();
      const busy = morph.fold.pose(k); morph.old.visible = k < 1;
      if (busy) { morph.old.localToWorld(v3.copy(busy)); spark(v3.x, v3.y, v3.z, 2, Math.random() < 0.5 ? '#ffd98a' : '#' + aura.getHexString(), 5, 0.4, 0.35); }
      floor.position.copy(p.position); floor.position.y -= g.ride === 'plane' ? 2.4 : 1; floor.scale.setScalar(1.25 * smooth(at / 0.5));
      v3.copy(p.position).project(cam); veil.material.uniforms.mid.value.set(v3.x, v3.y); veil.material.uniforms.aspect.value = cam.aspect;
      for (const [o, a] of [[veil, lamp], [floor, near * 0.8]] as const) { o.visible = a > 0.01; o.material.uniforms.k.value = a; o.material.uniforms.t.value = at; }
    } else if (morph) {
      const done = smooth((at - 0.55) / (MORPH_BURST - 0.55)), burst = Math.max(0, 1 - Math.abs(at - MORPH_BURST - 0.12) / 0.3), light = smooth(at / 0.4) * smooth((MORPH_BURST + 0.5 - at) / 0.12);
      p.rotation.set(p.rotation.x * (1 - near) + near * 0.22, p.rotation.y + smooth((at - 0.15) / 2.45) * Math.PI * 2, p.rotation.z * (1 - near));
      p.scale.multiplyScalar(1 + near * 0.12 + burst * 0.2); p.updateMatrixWorld();
      morph.old.position.copy(p.position); morph.old.rotation.copy(p.rotation); morph.old.scale.copy(p.scale);
      gate.position.set(0, 0, morph.from + (morph.to - morph.from) * done).applyMatrix4(p.matrixWorld); gate.quaternion.copy(p.quaternion); gate.scale.setScalar(p.scale.x * (0.75 + 0.15 * Math.sin(at * 9)) + burst * 1.5);
      v3.set(0, 0, 1).applyQuaternion(p.quaternion); cutOld.setFromNormalAndCoplanarPoint(v3, gate.position); cutNew.copy(cutOld).negate();
      morph.old.visible = done < 1; column.position.copy(p.position); floor.position.copy(p.position); floor.position.y -= 2.4; floor.scale.setScalar(1.25 * smooth(at / 0.5));
      v3.copy(p.position).project(cam); for (const o of [veil, nova]) { o.material.uniforms.mid.value.set(v3.x, v3.y); o.material.uniforms.aspect.value = cam.aspect; }
      for (const [o, k] of [[veil, light], [column, light], [floor, light * 0.7], [gate, smooth((at - 0.3) / 0.25) * smooth((MORPH_BURST + 0.25 - at) / 0.25)], [nova, at - MORPH_BURST]] as const) { o.visible = k > 0.01; o.material.uniforms.k.value = k; o.material.uniforms.t.value = at; }
      if (done > 0 && done < 1) { const a = rnd(0, 6.283); v3.set(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0).applyQuaternion(gate.quaternion).add(gate.position); spark(v3.x, v3.y, v3.z, 1, '#' + aura.getHexString(), 5, 0.4, 0.35); }
    }
    if (g.gate) { gateway.visible = true; gateway.position.set(way.x(g.gate), way.y(g.gate), -g.gate); } else if (gateway.visible && (gateway.position.z += g.speed * dt) > 30) gateway.visible = false;
    if (finished) { // a victory roll under fireworks and falling paper
      finished += dt; const spin = smooth(finished / 1.3) * Math.PI * 4; if (low) p.rotation.y += spin; else p.rotation.z += spin;
      if ((nextRocket -= dt) <= 0) {
        nextRocket = 0.26; const x = g.x + rnd(-20, 20), y = rnd(5, 17), far = -rnd(24, 44), c = ['#ffd23f', '#ff5a6e', '#7fe9ff', '#8dff9a', '#d59bff'][Math.floor(rnd(0, 5))];
        spark(x, y, far, 60, c, 17, 1.7, 1.2); spark(x, y, far, 14, '#ffffff', 8, 2, 0.5); shock(x, y, far, 7, c);
      }
      papers.visible = true;
      paper.forEach((f, i) => { f.y -= f.v * dt; if (f.y < -7) f.y += 26; sheet.position.set(g.x + f.x + Math.sin(finished * 2 + i) * 0.7, f.y, f.z); sheet.rotation.set(finished * f.s, finished * f.s * 0.7, i); sheet.updateMatrix(); papers.setMatrixAt(i, sheet.matrix); });
      papers.instanceMatrix.needsUpdate = true;
    }
    if (low && !landed && g.y < MIN_Y + 0.4 && !still) { landed = true; shock(g.x, GROUND_Y + 0.4, 0, 7, onLand ? '#ffe2b0' : '#e8fbff'); spark(g.x, GROUND_Y + 0.3, 0, 40, onLand ? '#d8c4a8' : '#f2fdff', 13, 1.5, 0.7); shake = 0.45; }
    if (low && landed && !still && !lift) for (const s of [-1, 1]) { // wake, or dust and sparks off the tyres
      if (g.ride === 'boat') { spark(g.x + s * 1.1, GROUND_Y + 0.25, 2.6, 1, '#f2fdff', 4.5, 1.5, 0.5); if (Math.random() < 0.5) spark(g.x + s * 1.2, GROUND_Y + 0.3, -1.6, 1, '#d6f4ff', 3.5, 0.8, 0.35); }
      else if (Math.random() < (g.ride === 'car' ? 0.25 + Math.abs(g.vx) * 0.05 : 0.12)) spark(g.x + s * (g.ride === 'car' ? 1.4 : 0.5), GROUND_Y + 0.2, g.ride === 'car' ? 2 : 0.4, 1, Math.abs(g.vx) > 12 ? '#ffc25a' : W.land[1], 3, 0.9, 0.4);
    }
    shade.visible = ground.visible && !inSpace; if (shade.visible) { const h = p.position.y - GROUND_Y - under(0), k = Math.max(0, 1 - h / 15); shade.position.set(p.position.x, GROUND_Y + under(0) + 0.06, p.position.z); shade.scale.set(2.4 + h * 0.1, 1, 3.6 + h * 0.1); (shade.material as THREE.ShaderMaterial).uniforms.k.value = 0.6 * k; }
    if (low) nameTag?.position.set(p.position.x, p.position.y - 0.75, 3.6); else nameTag?.position.set(p.position.x, p.position.y - 1.75, 1); // below the plane, clear of whatever flies in
    if (g.roll > 0) spark(p.position.x, p.position.y, 0.5, 2, '#bff4ff', 4, 0.6, 0.4);
    p.visible = morph?.fold ? !morph.old.visible : still || g.safe <= 0 || g.roll > 0 || g.loop > 0 || !!g.win || g.boost > 0 || g.t < 2 || Math.floor(time * 12) % 2 === 0;
    plane.move?.(time); kick = Math.max(0, kick - dt * 3.2); for (const a of arms) { a.position.z = kick * 0.7; a.rotation.x = kick * 0.4; }
    p.updateMatrix();
    const show = g.loop > 0 || g.roll > 0 ? 1 : Math.min(0.5, Math.max(0, Math.hypot(g.vx, g.vy) - 9) * 0.05);
    if (!still) for (const r of ribbons) {
      const tip = r.pts.pop()!; tip.p.set(r.side * 3, 0.1, 0.8).applyMatrix4(p.matrix); tip.glow = show; r.pts.unshift(tip);
      r.pts.forEach((q, i) => {
        if (i) { q.p.z += dt * (show === 1 ? 5 : 16); q.glow = Math.max(0, q.glow - dt * 1.15); }
        const n = r.pts[Math.min(i + 1, RIBBON - 1)].p, w = 0.16 * (0.3 + q.glow);
        s3.copy(n).sub(q.p); v3.copy(cam.position).sub(q.p).cross(s3); if (v3.lengthSq() > 1e-8) v3.setLength(w); else v3.set(0, w, 0);
        r.pos.set([q.p.x + v3.x, q.p.y + v3.y, q.p.z + v3.z, q.p.x - v3.x, q.p.y - v3.y, q.p.z - v3.z], i * 6);
        const k = q.glow * q.glow * (q.p.z > 6 ? 0 : 1.5); r.col.set([r.color.r * k, r.color.g * k, r.color.b * k, r.color.r * k, r.color.g * k, r.color.b * k], i * 6);
      });
      r.geo.attributes.position.needsUpdate = r.geo.attributes.color.needsUpdate = true;
    }
    ward.visible = g.shield > 0; ward.position.copy(p.position);
    ward.material.uniforms.k.value = Math.min(1, g.shield * 2.5, (SHIELD_SEC - g.shield) * 5 + 0.2); ward.material.uniforms.hit.value = Math.max(0, ward.material.uniforms.hit.value - dt * 4);
    for (const f of plane.flames) f.scale.y = f.userData.k * (g.boost > 0 ? 4.2 : 2) * (0.85 + Math.random() * 0.3);
    if (g.boost > 0) spark(g.x + rnd(-1, 1), g.y, 2.4, 1, Math.random() < 0.5 ? '#ffb03d' : '#ff5a2a', 3, 0.6, 0.35);
    shield.position.copy(p.position); (shield.material as THREE.MeshBasicMaterial).opacity = g.boost > 0 ? 0.16 + Math.sin(time * 14) * 0.05 : 0;

    // things in the air
    sync<Item>(g.items, items, (t) => buildItem(t.kind), (o, t) => {
      if (t.kind === 'portal') { o.rotation.z = time * 0.5; const s = o.getObjectByName('swirl') as THREE.Mesh; (s.material as THREE.ShaderMaterial).uniforms.t.value = time; }
      else if (t.kind === 'mom' || t.kind === 'dad' || t.kind === 'ammo') { o.rotation.z = Math.sin(time * 2) * 0.14; o.rotation.y = Math.sin(time * 1.3) * 0.3; }
      else { o.rotation.y = time * 2.4 + t.id; if (t.kind !== 'star') o.position.y += Math.sin(time * 3) * 0.3; }
    });
    sync(g.mines, mines, (t) => (lv.mine === 'rock' ? buildBoulder(t.id) : buildMine()), (o, t) => { if (lv.mine === 'rock') o.rotation.set(time * 0.9 + t.id, time * 0.7, 0); else o.rotation.z = Math.sin(time * 1.5 + t.id) * 0.12; });
    sync(g.crags, crags, (t) => buildCrag(t, gorgeHalf(g.level), cragMat), (o, t) => { o.position.y -= 50 * (1 - smooth((CRAG_FAR - t.z) / 45)); o.rotation.y = -Math.atan((way.x(t.z + 5) - way.x(t.z)) / 5); }); // they rise out of the haze
    sync(g.missiles, missiles, buildMissile, (o, t) => {
      o.lookAt(o.position.x - t.vx, o.position.y - t.vy, -t.z + t.vz);
      spark(o.position.x, o.position.y, -t.z + 0.8, 1, '#fff3e0', 1, 0.75, 0.55);
    });
    sync(g.shots, shots, (t) => buildShot(t.from), (o) => { o.scale.setScalar(1 + Math.sin(time * 25) * 0.15); });

    for (const [id, f] of foes) if (!g.foes.some((x) => x.id === id)) { scene.remove(f.root); f.tail?.forEach((s) => scene.remove(s)); foes.delete(id); }
    for (const t of g.foes) {
      let f = foes.get(t.id);
      if (!f) {
        f = { ...buildFoe[t.kind](), flash: 0 }; if (g.fight?.boss && W.bossTurn) repaint(f, W.bossTurn); foes.set(t.id, f); scene.add(f.root);
        f.tail?.forEach((s, i) => { s.position.set(t.x, t.y, -t.z - 3 - i * 2); scene.add(s); });
      }
      f.flash = Math.max(0, f.flash - dt * 4);
      f.animate(time * (g.fight?.rage ? 1.7 : 1) + t.phase);
      if (g.fight?.rage && Math.random() < dt * 14) spark(t.x + rnd(-3, 3), t.y + rnd(-3, 3), -t.z + 1, 1, '#ff3a1f', 4, 1.6, 0.8);
      f.root.position.set(t.x + way.x(t.z) + Math.sin(time * 70) * f.flash * 0.5, t.y + way.y(t.z), -t.z);
      f.root.rotation.y = Math.atan2(g.x - t.x, t.z) * 0.7;
      const size = FOE_SCALE[t.kind] * (g.fight?.boss ? 1.2 : 1);
      if (t.kind === 'monster') f.root.scale.multiplyScalar(size); else f.root.scale.setScalar(size); // the cloud monster breathes on its own
      let prev = f.root.position;
      f.tail?.forEach((s, i) => { // a rope of segments dragged behind the head, swaying as it goes
        s.scale.setScalar(size);
        s.position.z -= dt * 9; s.position.x += (Math.cos(time * 1.3 - i * 0.5) * 16 - t.x * 0.8) * dt; s.position.y += Math.sin(time * 2.1 - i * 0.6) * dt * 15;
        v3.copy(s.position).sub(prev).setLength(i ? 2.2 * (1 - i / 34) : 2.5); s.position.copy(prev).add(v3);
        s.lookAt(prev); prev = s.position;
      });
    }

    // lock-on
    const foe = g.foes.find((f) => f.id === g.lock), locked = foe ?? g.mines.find((x) => x.id === g.lock);
    aim.visible = !!locked && g.ammo > 0;
    if (locked) { aim.position.set(locked.x + way.x(locked.z), locked.y + way.y(locked.z) + (foe ? 0 : 0.6), -locked.z); aim.scale.setScalar((foe ? (FOES[foe.kind].count > 1 ? 7 : foe.kind === 'mother' ? 20 : 16) : 4.5) + Math.sin(time * 8) * 0.4); aim.material.rotation = time * 1.4; }

    // walls of light: a thin flicker first, then the burn
    for (const [id, b] of beams) if (!g.beams.some((x) => x.id === id)) { scene.remove(b.o); beams.delete(id); }
    for (const b of g.beams) {
      let m = beams.get(b.id);
      if (!m) {
        const glow = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
        m = { o: new THREE.Group(), wall: glow(beamCol[b.from] ?? '#ff3a2a'), core: glow('#ffffff') };
        m.o.add(new THREE.Mesh(slab, m.wall), new THREE.Mesh(slab, m.core)); scene.add(m.o); beams.set(b.id, m);
      }
      const hot = b.t >= BEAM_WARN, k = hot ? 1 - (b.t - BEAM_WARN) / BEAM_BURN : b.t / BEAM_WARN, pillar = b.from === 'bolt' || b.from === 'lava';
      const wide = hot ? (pillar ? 2.6 : 3) * (0.6 + k * 0.5) : 0.25 + k * 0.2, deep = pillar ? 5 : 90;
      m.o.position.set(b.up ? b.at : 0, b.up ? 0 : b.at, pillar ? -2 : -deep / 2 + 1);
      m.o.children.forEach((c, i) => { const w = i ? wide * 0.3 : wide; c.scale.set(b.up ? w : 90, b.up ? 90 : w * 0.8, deep); });
      m.wall.opacity = hot ? 0.42 * k + 0.08 : 0.2 + 0.14 * Math.sin(b.t * 40); m.core.opacity = hot ? 0.5 * k : 0.08;
    }
    sync(g.bolts, bolts3d, (t) => buildVolley(t.n), (o, t) => { const wide = 2.4 - Math.min(1, t.z / 38) * 2; for (const c of o.children) c.position.x = c.userData.lane * wide; }); // from the wings, closing in on the sight
    const off = (f: { x: number; y: number }) => (low ? Math.abs(f.x - g.x) : Math.hypot(f.x - g.x, f.y - g.y)), prey = g.foes.filter((f) => f.z < 120).sort((q, r) => off(q) - off(r))[0], onIt = !!prey && off(prey) < FOES[prey.kind].r;
    sights.forEach((o, i) => { o.visible = !still && !g.win; const far = prey?.z ?? 36, at = i ? far : 14; o.position.set(g.x + way.x(at), way.y(at) + (low && prey ? g.y + ((prey.y - g.y) * at) / far : g.y), -at); o.material.color.set(onIt ? '#ffc21a' : '#dff6ff'); o.material.opacity = onIt ? 1 : 0.75; });
    rods.count = 0;
    for (const b of [...bolts]) {
      if ((b.t += dt) > 0.4) { bolts.splice(bolts.indexOf(b), 1); continue; }
      v3.copy(p.position); v3.z -= 2.5; const away = b.to.distanceTo(v3), start = v3.clone();
      for (let i = 1; i <= JOINTS && rods.count < BOLTS * JOINTS; i++) {
        s3.lerpVectors(start, b.to, i / JOINTS); if (i < JOINTS) { s3.x += rnd(-1, 1) * away * 0.035; s3.y += rnd(-1, 1) * away * 0.035; }
        rod.position.copy(v3).add(s3).multiplyScalar(0.5); rod.lookAt(s3); const w = 0.26 * (1 - b.t / 0.45) * rnd(0.5, 1); rod.scale.set(w, w, v3.distanceTo(s3)); rod.updateMatrix();
        rods.setMatrixAt(rods.count++, rod.matrix); v3.copy(s3);
      }
    }
    rods.instanceMatrix.needsUpdate = true;
    for (const w of [...waves]) {
      w.t += real; w.o.scale.setScalar(1 + (1 - (1 - w.t / 0.7) ** 3) * w.big); w.o.material.opacity = Math.max(0, 0.8 * (1 - w.t / 0.7));
      if (w.t > 0.7) { scene.remove(w.o); w.o.material.dispose(); waves.splice(waves.indexOf(w), 1); }
    }

    // weather
    wet.visible = !inSpace;
    if (DROPS && wet.visible) {
      for (let i = 0; i < DROPS; i++) {
        const x = i * 3, sway = kind === 'rain' ? 0 : Math.sin(time * 1.4 + i) * 1.6;
        drop[x] += (fall[0] + sway) * dt; drop[x + 1] += fall[1] * dt; drop[x + 2] += g.speed * fall[2] * dt;
        if (drop[x + 2] > 9) drop[x + 2] -= 84;
        if (drop[x + 1] < -20) drop[x + 1] += 44; else if (drop[x + 1] > 24) drop[x + 1] -= 44;
        if (drop[x] < -32) drop[x] += 64; else if (drop[x] > 32) drop[x] -= 64;
        if (kind === 'rain') rainP.set([drop[x], drop[x + 1], drop[x + 2], drop[x] - 0.12, drop[x + 1] - 1.9, drop[x + 2] + 0.8], i * 6);
      }
      dropGeo.attributes.position.needsUpdate = true;
    }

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
      sp.life[i] -= real * sp.fade[i] * (sp.pos[i * 3 + 2] > 5 ? 5 : 1); // no smoke in the camera's face
      sp.pos[i * 3] += sp.vel[i * 3] * real; sp.pos[i * 3 + 1] += sp.vel[i * 3 + 1] * real; sp.pos[i * 3 + 2] += sp.vel[i * 3 + 2] * real + g.speed * 0.25 * dt;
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
    shake = Math.max(0, shake - real * 1.4);
    const rock = g.crags.find((c) => c.z < 22), roof = rock?.kind === 'arch' ? rock.y - 0.2 : 99; hug += ((rock ? 1 : 0) - hug) * Math.min(1, dt * 6); // follows through the opening instead of through the rock
    camPos.lerp(v3.set(g.x * (0.72 + 0.28 * hug), Math.min(roof, g.y * 0.68 + 2.9 + lift * 0.3 + (g.ride === 'robot' ? 5.4 : low ? 1.9 : 0)), (g.loop > 0 ? 13.5 : 10.5) + g.form * 0.45 + tall * 9 + (g.boost > 0 ? 1.6 : 0)), Math.min(1, dt * 7));
    cam.position.copy(camPos).lerp(v3.set(g.x, g.y + (g.ride === 'robot' ? 3.6 : 2.2), 9.5 + tall * 9), near).add(s3.set(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(shake * 0.6));
    lookY += ((g.ride === 'robot' ? -8.2 : low ? -5.6 : g.y * 0.72 + 1.2) - lookY) * (g.ride === 'plane' && lookY > g.y * 0.72 ? 1 : Math.min(1, dt * 6)); look.set(g.x * 0.82, lookY, -26); if (near) look.sub(cam.position).normalize().lerp(v3.set(g.x, g.y + 0.5, 0).sub(cam.position).normalize(), near).add(cam.position);
    cam.lookAt(look); cam.rotateZ(-g.vx * 0.004 - bend(g.dist) * g.wind * 38);
    const fov = 58 + tall * 14 + (g.boost > 0 && !still ? 20 : 0);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, real * 5); cam.updateProjectionMatrix(); }
    dome.position.copy(cam.position);
    if (composer) composer.render(real); else renderer.render(scene, cam);

    // a slow tablet loses the glow first, then pixels, rather than turning into a slideshow
    if (!still) { frames++; slow += dt; } // the light show is heavier than the game
    if (frames >= 90) { if (slow / frames > 1 / 38 && composer) { composer.dispose(); composer = null; } else if (slow / frames > 1 / 38 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.75); renderer.setPixelRatio(ratio); resize(); } frames = slow = 0; }
  }

  return { render, dispose: () => { ro.disconnect(); composer?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); } };
}
