// "Phi đội mây vàng": the plane flies forward by itself, the child steers, aims a straight cannon and has a few homing missiles.
// Pure logic — skyScene.ts draws it in 3D and scripts/check-sky.ts plays it headless.
// Everything lives in the plane's frame: x right, y up, z = distance ahead of the plane.

import { LEVELS, type Terrain } from './levels';
import { bend, climb } from './path';

export const DT = 1 / 60;
export const BOUND_X = 12, MIN_Y = -5, MAX_Y = 7;
export const MAX_HP = 5;
/** Homing missiles: at take-off, in one crate, and the most a plane can carry. */
export const START_AMMO = 7, CRATE = 3, MAX_AMMO = START_AMMO + CRATE;
export const FOE_EVERY = 15;   // seconds of calm flying between two encounters
export const FOE_STAY = 20;    // an undefeated foe gives up and leaves
export const BOOST_SEC = 7;
/** Barrel roll: untouchable while it lasts. */
export const ROLL_SEC = 0.55, ROLL_EVERY = 2.2;
/** Somersault: a full loop, untouchable, that comes out firing. */
export const LOOP_SEC = 1.25;
export const SHIELD_SEC = 3;
const ZAP_HITS = 2, ZAP_MAX = 5;
/** The tricks, their keys and how long each needs to recharge (the finishing move fills up instead). */
export const SKILLS = [
  { id: 'missile', code: 'Space', key: 'Space', emoji: '🚀', name: 'Tên lửa', every: 0.6, text: `Tên lửa tầm nhiệt tự đuổi theo mục tiêu có vòng đỏ, sát thương lớn. Chỉ có ${START_AMMO} quả, mỗi thùng nhặt được thêm ${CRATE} quả.` },
  { id: 'roll', code: 'KeyC', key: 'C', emoji: '🌀', name: 'Lộn xoắn', every: ROLL_EVERY, text: 'Xoay tròn lách sang bên, xuyên qua đạn và laser.' },
  { id: 'loop', code: 'KeyV', key: 'V', emoji: '💫', name: 'Nhào lộn', every: 7, text: 'Lộn một vòng lớn trên không, không trúng đòn, lộn xong xả 5 luồng đạn thẳng.' },
  { id: 'shield', code: 'KeyZ', key: 'Z', emoji: '🛡️', name: 'Khiên phản đạn', every: 15, text: `Khiên năng lượng ${SHIELD_SEC} giây, đạn địch chạm vào bị bắn ngược lại.` },
  { id: 'zap', code: 'KeyF', key: 'F', emoji: '⚡', name: 'Sét chuỗi', every: 13, text: 'Sét đánh cùng lúc tới 5 kẻ địch hoặc quả bom phía trước.' },
  { id: 'blast', code: 'KeyX', key: 'X', emoji: '💥', name: 'Tuyệt chiêu', every: 0, text: 'Gom sao và bắn trúng để đầy thanh. Tung ra: xóa sạch đạn địch, phóng 10 tên lửa.' },
  { id: 'shift', code: 'KeyT', key: 'T', emoji: '🔁', name: 'Đổi dạng', every: 4, text: 'Trên biển: hóa thuyền chiến. Trên đất: hóa siêu xe, bấm nữa thành robot, bấm nữa về máy bay.' },
] as const;
export type SkillId = (typeof SKILLS)[number]['id'];
const every = (id: SkillId) => SKILLS.find((s) => s.id === id)!.every;
/** The finishing move is ready when the gauge is full. */
export const POWER_MAX = 100;
/** A beam or pillar glows for BEAM_WARN before it burns. */
export const BEAM_WARN = 1.1, BEAM_BURN = 0.55;
/** The last boss gone, the finish gate comes in GATE_SEC; behind it there is WIN_SEC to celebrate. */
const GATE_SEC = 3.2, WIN_SEC = 3.6;
export const FAR = 170;
const BASE_SPEED = 34, STEER = 19;

/** The chosen plane as it is, then its three upgrades: `barrels` firing side by side, `hit` damage a volley. */
export const FORMS = [
  { name: 'Nguyên bản', emoji: '🛩️', speed: 1, barrels: 1, hit: 0.3 },
  { name: 'Hỏa Lực', emoji: '🔫', speed: 1.12, barrels: 2, hit: 0.42 },
  { name: 'Thiết Giáp', emoji: '🛡️', speed: 1.24, barrels: 3, hit: 0.54 },
  { name: 'Tối Thượng', emoji: '👑', speed: 1.36, barrels: 4, hit: 0.66 },
] as const;

/** The shapes a plane can take where the ground below allows it. They stay on the surface, and their turret aims up and down by itself. */
export type Ride = 'plane' | 'boat' | 'car' | 'robot';
export const RIDES: Record<Ride, { name: string; emoji: string; speed: number; turn: number; hit: number; text: string }> = {
  plane: { name: 'Máy bay', emoji: '✈️', speed: 1, turn: 1, hit: 1, text: 'Bay lượn tự do lên xuống' },
  boat: { name: 'Thuyền chiến', emoji: '🚤', speed: 1.15, turn: 1.1, hit: 0.85, text: 'Lướt sóng, tháp pháo tự ngẩng lên bắn' },
  car: { name: 'Siêu xe', emoji: '🏎️', speed: 1.4, turn: 1.4, hit: 0.9, text: 'Nhanh nhất, lách đạn cực gắt' },
  robot: { name: 'Robot', emoji: '🤖', speed: 0.85, turn: 0.8, hit: 1.08, text: 'Chậm mà chắc, phóng tên lửa từ cả hai tay' },
};
/** In the order the key goes through them. */
export const ridesOf = (t: Terrain): Ride[] => (t === 'water' ? ['plane', 'boat'] : ['plane', 'car', 'robot']);
/** Sea or land under a given fight; mixed levels take turns. */
export const terrainAt = (level: number, wave: number): Terrain => { const t = LEVELS[level].ground; return t !== 'mix' ? t : (level + wave) % 2 ? 'land' : 'water'; };
export const nextRide = (g: Sky): Ride => { const all = ridesOf(g.terrain); return all[(all.indexOf(g.ride) + 1) % all.length]; };
/** Changing shape is slower than an upgrade: every part is seen folding into place. LOCK is when the last one snaps in. */
export const SHIFT_RATE = 0.75, LOCK = 2.95;

/** An upgrade stops the world while a ring of light rebuilds the plane; at MORPH_BURST light floods the screen and clears again. */
export const MORPH_SEC = 3.4, MORPH_BURST = 2.2;
/** Every level holds exactly two upgrade cores: one at take-off, one after the first boss. An upgrade lasts to the end. */
export const CORES = 2;
/** The upgrade each core brings: 1 then 2 on the first levels, 2 then 3 from level 3 on. */
export const formAfter = (level: number, cores: number) => (level < 2 || !cores ? cores : cores + 1);
export const topForm = (level: number) => formAfter(level, CORES);
const midFight = (level: number) => LEVELS[level].fights.findIndex((f) => f.boss);

export interface Planet { name: string; emoji: string; fact: string }
export const PLANETS: Planet[] = [
  { name: 'Sao Thủy', emoji: '🌑', fact: 'Nhỏ nhất và gần Mặt Trời nhất. Một năm ở đây chỉ dài 88 ngày!' },
  { name: 'Sao Kim', emoji: '🟡', fact: 'Hành tinh nóng nhất: khoảng 465°C, đủ làm chảy cả chì.' },
  { name: 'Trái Đất', emoji: '🌍', fact: 'Ngôi nhà của chúng ta — khoảng 71% bề mặt là nước.' },
  { name: 'Sao Hỏa', emoji: '🔴', fact: 'Có ngọn núi lửa Olympus cao gấp khoảng 2,5 lần đỉnh Everest.' },
  { name: 'Sao Mộc', emoji: '🟠', fact: 'Hành tinh lớn nhất: bên trong chứa vừa hơn 1.300 Trái Đất!' },
  { name: 'Sao Thổ', emoji: '🪐', fact: 'Vành đai tuyệt đẹp được tạo từ vô số mảnh băng và đá.' },
  { name: 'Sao Thiên Vương', emoji: '🔵', fact: 'Quay nghiêng gần như nằm ngang, giống một quả bóng đang lăn.' },
  { name: 'Sao Hải Vương', emoji: '🌀', fact: 'Nơi có gió mạnh nhất Hệ Mặt Trời: hơn 2.000 km/h.' },
];
export const MILKY_WAY: Planet = { name: 'Dải Ngân Hà', emoji: '🌌', fact: 'Có hơn 100 tỉ ngôi sao. Ánh sáng phải đi khoảng 100.000 năm mới hết bề ngang!' };
export const TOUR_STOPS = 4;
/** When (seconds into the tour) the plane passes stop i; the stop after the planets is the galaxy. */
export const stopTime = (i: number) => 7 + i * 8;
export const TOUR_SEC = stopTime(TOUR_STOPS) + 5;

export type ItemKind = 'star' | 'boost' | 'core' | 'portal' | 'heart' | 'mom' | 'dad' | 'ammo';
export type FoeKind = 'ptero' | 'octopus' | 'dragon' | 'alien' | 'monster' | 'jets' | 'robot' | 'ace' | 'mother';
export const FOES: Record<FoeKind, { name: string; emoji: string; hp: number; count: number; reload: number; points: number; r: number }> = {
  ptero: { name: 'Đàn khủng long bay', emoji: '🦖', hp: 1, count: 5, reload: 1.7, points: 100, r: 2.6 },
  octopus: { name: 'Bạch Tuộc Khổng Lồ', emoji: '🐙', hp: 9, count: 1, reload: 2.1, points: 500, r: 4 },
  dragon: { name: 'Rồng Bão Lửa', emoji: '🐉', hp: 8, count: 1, reload: 1.8, points: 500, r: 3.4 },
  alien: { name: 'Đĩa Bay Ngoài Hành Tinh', emoji: '🛸', hp: 3, count: 3, reload: 1.5, points: 200, r: 3 },
  monster: { name: 'Quái Vật Mây Đen', emoji: '👾', hp: 10, count: 1, reload: 2.1, points: 600, r: 4 },
  jets: { name: 'Phi Đội Bóng Đêm', emoji: '✈️', hp: 2, count: 3, reload: 1.5, points: 150, r: 2.8 },
  robot: { name: 'Người Máy Khổng Lồ', emoji: '🤖', hp: 12, count: 1, reload: 1.8, points: 800, r: 4.5 },
  ace: { name: 'Át Chủ Bài', emoji: '🦇', hp: 12, count: 1, reload: 1.35, points: 800, r: 3.6 },
  mother: { name: 'Tàu Mẹ', emoji: '🛸', hp: 20, count: 1, reload: 1.9, points: 2000, r: 7 },
};
export const FOE_ORDER: FoeKind[] = ['ptero', 'octopus', 'dragon', 'alien', 'monster', 'jets', 'robot', 'ace', 'mother'];
/** Who lurks out in the galaxy. */
export const SPACE_FOES: FoeKind[] = ['alien', 'octopus'];
export type Move = 'aim' | 'burst' | 'fan' | 'ring' | 'beam' | 'cross';
/** What each big foe does in turn; a boss below half health switches to its second list. */
const MOVES: Partial<Record<FoeKind, [calm: Move[], rage: Move[]]>> = {
  dragon: [['aim', 'burst'], ['fan', 'burst']],
  octopus: [['ring', 'aim'], ['ring', 'fan']],
  monster: [['fan', 'beam'], ['beam', 'fan', 'ring']],
  robot: [['beam', 'burst'], ['cross', 'burst', 'fan']],
  ace: [['burst', 'aim'], ['burst', 'fan', 'beam']],
  mother: [['ring', 'burst', 'beam'], ['cross', 'ring', 'fan', 'burst']],
};
/** The gifts that come round in order between fights, a missed one again. */
export const SPECIALS: ItemKind[] = ['boost', 'mom', 'dad', 'portal', 'heart'];
/** Mom and Dad ride along this long, then parachute off until they are picked up again. */
export const RIDE_SEC = 30;
/** Mom heals a heart this often, Dad takes an aimed shot this often while a foe is around. */
export const MOM_EVERY = 10, DAD_EVERY = 1.6;
const SPECIAL_EVERY = 5;
/** Seconds between missile crates. */
const CRATE_EVERY = 24;

interface Thing { id: number; x: number; y: number; z: number }
/** Rock across the way with one opening: a gorge open around x, a ridge to fly over (y) or slip through a notch at x, an arch to dive under (y). */
export interface Crag extends Thing { kind: 'gorge' | 'ridge' | 'arch' }
export const CRAG_FAR = 240, CRAG_DEEP = 5, NOTCH = 3.2;
export const gorgeHalf = (level: number) => 4.6 - level * 0.12;
export const inRock = (c: Crag, x: number, y: number, level: number) =>
  c.kind === 'gorge' ? Math.abs(x - c.x) > gorgeHalf(level) : c.kind === 'ridge' ? y < c.y && Math.abs(x - c.x) > NOTCH : y > c.y;
export interface Item extends Thing { kind: ItemKind }
export interface Mine extends Thing { vx: number; vy: number }
export interface Foe extends Thing { kind: FoeKind; hp: number; t: number; phase: number }
export interface Missile extends Thing { vx: number; vy: number; vz: number; target: number; life: number; hit: number }
/** One volley of the straight cannon: `n` barrels wide. */
export interface Bolt extends Thing { vx: number; vy: number; hit: number; n: number }
export interface Shot extends Thing { from: FoeKind; vx: number; vy: number; vz: number }
/** A wall of light: `up` stands at x = at, otherwise it lies flat at y = at. */
export interface Beam { id: number; up: boolean; at: number; t: number; from: FoeKind | 'bolt' | 'lava' }
export interface Input { dx: number; dy: number; missile?: boolean; roll?: boolean; loop?: boolean; shield?: boolean; zap?: boolean; blast?: boolean; shift?: boolean }

export type EvType = 'star' | 'boost' | 'form' | 'heart' | 'mom' | 'dad' | 'care' | 'bye' | 'ammo' | 'empty' | 'portal' | 'planet' | 'tourend' | 'warn'
  | 'foehit' | 'foedown' | 'cleared' | 'escaped' | 'boom' | 'hit' | 'fire' | 'over' | 'rage' | 'roll' | 'power' | 'blast' | 'beam' | 'burn' | 'win' | 'finish' | 'gun' | 'ping' | 'half' | 'morph' | 'core' | 'loop' | 'shield' | 'block' | 'zap' | 'shift' | 'ride' | 'shore' | 'crag' | 'crash';
export interface Ev { t: EvType; x: number; y: number; z: number; n: number }

export interface Sky {
  /** From the chosen plane: three multipliers. */
  k: { speed: number; turn: number; gun: number };
  t: number; x: number; y: number; vx: number; vy: number; speed: number;
  hp: number; safe: number; ammo: number; cool: number;
  /** Index into FORMS. */
  ride: Ride;
  /** What is below now, how far ahead the coast is (0 = none in sight), and what to become on the next land. */
  terrain: Terrain; shore: number; wheels: 'car' | 'robot';
  form: number; morph: number; morphRate: number; boost: number;
  score: number; stars: number; downed: number; cleared: number;
  /** Distance flown along the winding way (path.ts), and how much of its winding is felt: 0 in space and at the finish. */
  dist: number; wind: number; crags: Crag[]; cragged: number;
  items: Item[]; mines: Mine[]; foes: Foe[]; missiles: Missile[]; bolts: Bolt[]; shots: Shot[]; beams: Beam[];
  calm: number; fight: { kind: FoeKind; name: string; boss: boolean; last: boolean; rage: boolean; t: number; reload: number; maxHp: number; turn: number; burst: number } | null;
  /** Index into LEVELS, and how many of its fights are behind us (two of them are bosses). */
  level: number; wave: number;
  hits: number;
  /** Stars and kills in a row without being hit. */
  combo: number; power: number; roll: number; loop: number; shield: number; cd: Record<Exclude<SkillId, 'blast'>, number>; strikeT: number;
  /** Counts down the lap of honour once the boss is beaten. */
  win: number; done: boolean; toured: boolean;
  /** Distance to the finish gate once the last boss is down (0 = none, or behind us), and how much of the level is flown, 0 to 1. */
  gate: number; way: number;
  spaceFights: number; crateT: number;
  waveIn: number; specialT: number; special: number;
  /** Upgrade cores picked up on this level. */
  cores: number;
  tour: { t: number; stops: number[]; passed: number } | null; visited: number[];
  /** Seconds each parent still rides along; 0 = not aboard. */
  mom: number; dad: number; momT: number; dadT: number;
  lock: number; over: boolean; ev: Ev[]; nextId: number;
}

/** Three stars is neutral; one star more or less is felt but never decides a flight. */
export function newSky(visited: number[] = [], p: { spd: number; turn: number; load: number } = { spd: 3, turn: 3, load: 3 }, level = 0, wave = 0): Sky {
  const mid = midFight(level), cores = !wave ? 0 : wave <= mid + 1 ? 1 : CORES; // a saved flight has already flown through these
  return {
    k: { speed: 0.88 + p.spd * 0.04, turn: 0.79 + p.turn * 0.07, gun: 0.79 + p.load * 0.07 },
    t: 0, x: 0, y: 0, vx: 0, vy: 0, speed: BASE_SPEED, hp: MAX_HP, safe: 2, ammo: START_AMMO, cool: 0,
    form: formAfter(level, cores), morph: 0, morphRate: 1, ride: 'plane', terrain: terrainAt(level, wave), shore: 0, wheels: 'car', boost: 0, score: 0, stars: 0, downed: 0, cleared: 0,
    dist: 0, wind: 0, crags: [], cragged: 0,
    items: [], mines: [], foes: [], missiles: [], bolts: [], shots: [], beams: [],
    level, wave, hits: 0, combo: 0, power: 0, roll: 0, loop: 0, shield: 0, cd: { missile: 0, roll: 0, loop: 0, shield: 0, zap: 0, shift: 0 }, strikeT: 7, win: 0, done: false, toured: false, gate: 0, way: wave / LEVELS[level].fights.length * TO_GATE,
    calm: FOE_EVERY, fight: null, spaceFights: 0, crateT: 14, waveIn: 30, specialT: 2.5, special: 0, cores,
    tour: null, visited: [...visited], mom: 0, dad: 0, momT: MOM_EVERY, dadT: DAD_EVERY, lock: 0, over: false, ev: [], nextId: 1,
  };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const emit = (g: Sky, t: EvType, p: { x: number; y: number; z: number } = { x: g.x, y: g.y, z: 0 }, n = 0) => g.ev.push({ t, x: p.x, y: p.y, z: p.z, n });

/** Stars and kills in a row raise every score, up to x5. */
export const comboTimes = (g: Sky) => 1 + Math.min(4, Math.floor(g.combo / 12));
const gain = (g: Sky, n: number) => { g.score += n * comboTimes(g) * (g.boost > 0 ? 2 : 1); };
function charge(g: Sky, n: number) {
  if (g.power >= POWER_MAX) return;
  g.power = Math.min(POWER_MAX, g.power + n);
  if (g.power >= POWER_MAX) emit(g, 'power');
}
/** Beating the boss is worth a star; the other two are for flying clean. */
export const STAR3_HITS = 2, STAR2_HITS = 6;
export const rating = (g: Sky) => (g.hits <= STAR3_HITS ? 3 : g.hits <= STAR2_HITS ? 2 : 1);

/** The next planets the child has not seen yet, then round again. */
export function tourStops(visited: number[]): number[] {
  const fresh = PLANETS.map((_, i) => i).filter((i) => !visited.includes(i));
  const seen = PLANETS.map((_, i) => i).filter((i) => visited.includes(i));
  return [...fresh, ...seen].slice(0, TOUR_STOPS);
}

function add(g: Sky, kind: ItemKind, x: number, y: number, z: number) {
  g.items.push({ id: g.nextId++, kind, x: clamp(x, -BOUND_X + 1, BOUND_X - 1), y: clamp(y, MIN_Y + 1, MAX_Y - 1), z });
}

/** Mountains only between fights, every other wave, with a line of stars through the opening. */
function spawnCrag(g: Sky): boolean {
  if (g.tour || g.fight || g.win || g.wind < 0.9 || g.calm * g.speed < CRAG_FAR + 30 || g.crags.some((c) => c.z > CRAG_FAR - 100)) return false;
  const slope = climb(g.dist + CRAG_FAR), kind = g.ride !== 'plane' ? 'gorge' : slope > 0.08 ? 'ridge' : slope < -0.08 ? 'arch' : 'gorge';
  const x = rnd(-7, 7), y = kind === 'ridge' ? rnd(-0.5, 2) : kind === 'arch' ? rnd(-2, 0.5) : 0;
  g.crags.push({ id: g.nextId++, kind, x, y, z: CRAG_FAR });
  for (let i = -3; i <= 3; i++) add(g, 'star', x, kind === 'ridge' ? y + 2.6 : kind === 'arch' ? y - 2.4 : rnd(-1, 1), CRAG_FAR + i * 6);
  if (!g.cragged++) emit(g, 'crag');
  g.waveIn = 62;
  return true;
}

function spawnWave(g: Sky) {
  if (spawnCrag(g)) return;
  const x = rnd(-8, 8), y = rnd(-3, 5), pick = Math.random();
  if (pick < 0.35) for (let i = 0; i < 7; i++) add(g, 'star', x + Math.sin(i * 0.7) * 4, y, FAR + i * 6);
  else if (pick < 0.7) for (let i = 0; i < 8; i++) add(g, 'star', x + Math.cos((i * Math.PI) / 4) * 3.2, y + Math.sin((i * Math.PI) / 4) * 3.2, FAR + 10);
  else for (let i = 0; i < 6; i++) add(g, 'star', x, y + i * 0.8 - 2, FAR + i * 6);
  if (!g.tour && !g.fight && !g.win) {
    const n = Math.min(9, 2 + Math.ceil(g.level * 0.8)), drift = g.level * 0.3;
    for (let i = 0; i < n; i++) g.mines.push({ id: g.nextId++, x: rnd(-10, 10), y: rnd(-4, 6), z: FAR + rnd(20, 60), vx: rnd(-drift, drift), vy: rnd(-drift, drift) * 0.6 });
  }
  g.waveIn = 62;
}

function startFight(g: Sky) {
  const next = LEVELS[g.level].fights[g.wave], boss = g.tour ? undefined : next.boss;
  const kind = g.tour ? SPACE_FOES[g.spaceFights++ % SPACE_FOES.length] : next.kind, f = FOES[kind];
  const hp = boss ? boss.hp : f.count > 1 ? f.hp + Math.floor(g.level / 3) : Math.round(f.hp * (1 + g.level * 0.06));
  g.fight = { kind, name: boss ? boss.name : f.name, boss: !!boss, last: !!boss && g.wave === LEVELS[g.level].fights.length - 1, rage: false, t: 0, reload: boss ? 3.4 : 3, maxHp: hp * f.count, turn: 0, burst: 0 };
  for (let i = 0; i < f.count; i++) g.foes.push({ id: g.nextId++, kind, x: 0, y: 4, z: FAR + i * 6, hp, t: 0, phase: i * 1.35 });
  g.mines = g.mines.filter((m) => m.z < 60); // give the child a clear sky to fight in
  g.items = g.items.filter((i) => i.kind !== 'portal'); // no leaving mid-fight; it is offered again afterwards
  emit(g, 'warn', undefined, FOE_ORDER.indexOf(kind));
}

function startTour(g: Sky) {
  g.tour = { t: 0, stops: tourStops(g.visited), passed: 0 }; g.toured = true; g.ride = 'plane'; // no road out there
  g.items = []; g.mines = []; g.crags = []; g.shots = []; g.beams = []; g.waveIn = 60; g.calm = Math.max(g.calm, 5);
  emit(g, 'portal');
}

function take(g: Sky, it: Item) {
  if (it.kind === 'star') { g.stars++; g.combo++; gain(g, 10); charge(g, 1.5); emit(g, 'star', it); return; }
  if (it.kind === 'ammo') { g.ammo = Math.min(MAX_AMMO, g.ammo + CRATE); gain(g, 20); emit(g, 'ammo', it, CRATE); return; }
  if (it.kind !== 'core') g.special++;
  gain(g, 50);
  if (it.kind === 'boost') { g.boost = BOOST_SEC; emit(g, 'boost', it); }
  else if (it.kind === 'heart') { g.hp = Math.min(MAX_HP, g.hp + 2); emit(g, 'heart', it); }
  else if (it.kind === 'mom' || it.kind === 'dad') { g[it.kind] = RIDE_SEC; if (it.kind === 'mom') g.momT = MOM_EVERY; else g.dadT = DAD_EVERY; emit(g, it.kind, it); }
  else if (it.kind === 'core') {
    g.form = formAfter(g.level, ++g.cores); g.specialT = 1;
    g.morph = MORPH_SEC; g.morphRate = 1; g.roll = g.loop = 0; emit(g, 'morph', it, g.form);
  }
  else startTour(g);
}

function hurt(g: Sky) {
  if (g.safe > 0 || g.boost > 0 || g.roll > 0 || g.loop > 0 || g.shield > 0 || g.win) return;
  g.hp--; g.safe = 1.6; g.hits++; g.combo = 0; emit(g, 'hit');
  if (g.hp <= 0) { g.over = true; emit(g, 'over'); }
}

/** What a missile fired now would chase: the least-targeted foe, else the closest bomb balloon. */
function pickTarget(g: Sky): number {
  const aimed = (id: number) => g.missiles.filter((m) => m.target === id).length;
  const foe = g.foes.filter((f) => f.z < 110).sort((a, b) => aimed(a.id) - aimed(b.id) || a.z - b.z)[0];
  if (foe) return foe.id;
  return g.mines.filter((m) => m.z > 8 && m.z < 110).sort((a, b) => aimed(a.id) - aimed(b.id) || a.z - b.z)[0]?.id ?? 0;
}

function damage(g: Sky, id: number, m: { x: number; y: number; z: number }, n: number) {
  const foe = g.foes.find((f) => f.id === id);
  if (!foe) {
    g.mines = g.mines.filter((k) => k.id !== id);
    gain(g, 30); charge(g, 2); emit(g, 'boom', m); return;
  }
  foe.hp -= n; gain(g, Math.ceil(20 * n)); charge(g, 2.5 * n);
  if (foe.hp > 0.001) { emit(g, n < 1 ? 'ping' : 'foehit', n < 1 ? m : foe); return; }
  g.foes = g.foes.filter((f) => f !== foe);
  g.downed++; g.combo += 3; gain(g, FOES[foe.kind].points);
  emit(g, 'foedown', foe);
  for (let i = 0; i < 4; i++) add(g, 'star', foe.x + rnd(-3, 3), foe.y + rnd(-2, 2), foe.z + i * 4);
}

/** A boss shoots faster bolts, and more often, than the foes on the way to it. */
const BOSS_SHOT = 1.6, BOSS_RELOAD = 0.68;
function shoot(g: Sky, e: Foe, ox: number, oy: number) {
  const v = (22 + g.level * 1.5) * (g.fight?.boss ? BOSS_SHOT : 1), dx = g.x + ox - e.x, dy = g.y + oy - e.y, d = Math.hypot(dx, dy, e.z);
  g.shots.push({ id: g.nextId++, from: e.kind, x: e.x, y: e.y, z: e.z, vx: (dx / d) * v, vy: (dy / d) * v, vz: (-e.z / d) * v });
}
function beam(g: Sky, up: boolean, at: number, from: Beam['from']) { g.beams.push({ id: g.nextId++, up, at, t: 0, from }); emit(g, 'beam'); }

function attack(g: Sky, e: Foe, move: Move) {
  if (move === 'aim') shoot(g, e, 0, 0);
  else if (move === 'burst') g.fight!.burst = 4;                                        // keep moving
  else if (move === 'fan') for (const o of g.ride === 'plane' ? [-8, -4, 0, 4, 8] : [-12, -6, 0, 6, 12]) shoot(g, e, o, 0); // climb or dive; on the ground, slip through
  else if (move === 'ring') { shoot(g, e, 0, 0); for (let i = 0; i < 7; i++) shoot(g, e, Math.cos(i * 0.898) * 5, Math.sin(i * 0.898) * 5); } // small steps
  else { // walls of light through where the plane is now: get out before they burn
    const up = g.ride !== 'plane' || Math.random() < 0.6; // nobody can duck on the ground
    if (move === 'cross' || up) beam(g, true, g.x, e.kind);
    if (!up || (move === 'cross' && g.ride === 'plane')) beam(g, false, g.y, e.kind);
  }
}

function stepFight(g: Sky) {
  const f = g.fight;
  if (!f) {
    if (!g.win && (g.calm -= DT) <= 0 && !(g.tour && g.tour.t > TOUR_SEC - 10)) startFight(g); // not when the trip is about to end
    return;
  }
  f.t += DT;
  const leaving = !f.boss && f.t > FOE_STAY, small = FOES[f.kind].count > 1;
  for (const e of g.foes) {
    e.t += DT;
    const p = (e.t + e.phase) * (f.kind === 'ace' ? 1.7 : f.rage ? 1.35 : 1), wide = f.kind === 'mother' ? 4 : 9;
    const tx = Math.sin(p * (small ? 0.9 : 0.65)) * wide, ty = 1.5 + Math.sin(p * 1.25) * 3.5;
    e.x += (tx - e.x) * 0.05; e.y += (ty - e.y) * 0.05;
    if (leaving) { e.z += 70 * DT; e.y += 9 * DT; }
    else e.z += ((small ? 26 + e.phase * 2.2 : f.kind === 'mother' ? 44 : 33) - e.z) * 0.02;
  }
  if (f.boss && !f.rage && g.foes[0] && g.foes[0].hp <= f.maxHp / 2) { f.rage = true; f.turn = 0; f.reload = 1.6; emit(g, 'rage', g.foes[0]); }
  if (!leaving && g.foes.length && (f.reload -= DT) <= 0) {
    const e = g.foes[Math.floor(Math.random() * g.foes.length)], every = FOES[f.kind].reload * (1 - g.level * 0.05) * (f.rage ? 0.75 : 1) * (f.boss ? BOSS_RELOAD : 1);
    if (f.burst > 0) { shoot(g, e, 0, 0); f.burst--; f.reload = f.burst ? (f.boss ? 0.15 : 0.2) : every; }
    else {
      const list = MOVES[f.kind]?.[f.rage ? 1 : 0] ?? ['aim' as const];
      f.reload = every; attack(g, e, list[f.turn++ % list.length]);
      if (f.burst) f.reload = 0;
    }
  }
  if (g.foes.length && !(leaving && g.foes.every((e) => e.z > FAR))) return;
  const won = !g.foes.length;
  emit(g, won ? 'cleared' : 'escaped', undefined, FOE_ORDER.indexOf(f.kind));
  if (won) gain(g, 200);
  g.cleared++; g.foes = []; g.shots = []; g.beams = []; g.fight = null; g.calm = FOE_EVERY; g.specialT = 1;
  if (f.last) { g.win = WIN_SEC; g.gate = g.speed * GATE_SEC; g.mines = []; gain(g, 1000); emit(g, 'win'); }
  else if (!g.tour) { g.wave++; if (terrainAt(g.level, g.wave) !== g.terrain) g.shore = SHORE; }
  if (f.boss && !f.last) { g.hp = Math.min(MAX_HP, g.hp + 2); gain(g, 500); emit(g, 'half'); }
}

function stepBeams(g: Sky) {
  const strike = LEVELS[g.level].strike;
  if (strike && !g.fight && !g.tour && !g.win && (g.strikeT -= DT) <= 0) {
    g.strikeT = 7 - g.level * 0.3;
    beam(g, true, clamp(g.x + rnd(-8, 8), -BOUND_X, BOUND_X), strike);
  }
  for (const b of g.beams) {
    const was = b.t; b.t += DT;
    if (was < BEAM_WARN && b.t >= BEAM_WARN) emit(g, 'burn', b.up ? { x: b.at, y: 0, z: 10 } : { x: 0, y: b.at, z: 10 });
    if (b.t >= BEAM_WARN && Math.abs((b.up ? g.x : g.y) - b.at) < (b.from === 'bolt' || b.from === 'lava' ? 1.4 : b.up ? 1.8 : 1.4)) hurt(g);
  }
  g.beams = g.beams.filter((b) => b.t < BEAM_WARN + BEAM_BURN);
}

/** The coast comes in sight this far ahead once a fight is over. */
const SHORE = 190;
function reshape(g: Sky, to: Ride) {
  g.ride = to; if (to === 'car' || to === 'robot') g.wheels = to;
  g.morph = MORPH_SEC; g.morphRate = SHIFT_RATE; g.roll = g.loop = 0; emit(g, 'shift');
}
function stepTour(g: Sky) {
  const tr = g.tour;
  if (!tr) return;
  tr.t += DT;
  // The caption opens three seconds before the plane passes, while the planet is in full view.
  while (tr.passed <= TOUR_STOPS && tr.t > stopTime(tr.passed) - 3) {
    const id = tr.stops[tr.passed] ?? PLANETS.length;
    if (id < PLANETS.length && !g.visited.includes(id)) g.visited.push(id);
    gain(g, 100); emit(g, 'planet', undefined, id); tr.passed++;
  }
  if (tr.t < TOUR_SEC || g.fight) return;
  g.tour = null; g.items = []; g.waveIn = 30; g.specialT = 5; g.safe = 2;
  g.calm = Math.max(g.calm, 8);
  emit(g, 'tourend');
}

function launch(g: Sky, side: number, hit: number, hand = false) {
  g.missiles.push({ id: g.nextId++, x: g.x + side * 1.4, y: g.y + (hand ? 1.3 : -0.3), z: hand ? 2.4 : 1, vx: side * (hand ? 7 : 14), vy: hand ? 1 : 4, vz: 45, target: pickTarget(g), life: 3, hit });
}

function stepFamily(g: Sky) {
  for (const who of ['mom', 'dad'] as const) if (g[who] > 0 && (g[who] -= DT) <= 0) { g[who] = 0; emit(g, 'bye', undefined, who === 'mom' ? 0 : 1); }
  if (g.mom && g.hp < MAX_HP && (g.momT -= DT) <= 0) { g.momT = MOM_EVERY; g.hp++; emit(g, 'care'); }
  if (g.dad && g.foes.some((f) => f.z < 110) && (g.dadT -= DT) <= 0) {
    const f = g.foes.find((e) => e.z < 110)!, sec = f.z / BOLT_SPEED;
    g.dadT = DAD_EVERY; bolt(g, g.x + 1, g.y, 1, 1, (f.x - g.x - 1) / sec, (f.y - g.y) / sec); emit(g, 'gun', undefined, 1);
  }
}

/** The cannon fires by itself, dead ahead, and never runs dry: the child has to line the foe up. */
const GUN_EVERY = 0.16, BOLT_SPEED = 150, BOLT_RANGE = 120, MISSILE_HIT = 4;
function bolt(g: Sky, x: number, y: number, hit: number, n: number, vx = 0, vy = 0) {
  g.bolts.push({ id: g.nextId++, x, y, z: 2, vx, vy, hit, n });
}
/** How fast a shot must climb to meet what is ahead: only the turret of a ground shape does this. */
function tilt(g: Sky): number {
  if (g.ride === 'plane') return 0;
  const side = (t: Thing) => Math.abs(t.x - g.x), ahead = (t: Thing) => t.z > 8 && t.z < BOLT_RANGE;
  const t = g.foes.filter(ahead).sort((a, b) => side(a) - side(b))[0] ?? g.mines.filter((m) => ahead(m) && side(m) < 3).sort((a, b) => a.z - b.z)[0];
  return t ? ((t.y - g.y) / t.z) * BOLT_SPEED : 0;
}
function stepBolts(g: Sky) {
  for (const b of g.bolts) {
    b.x += b.vx * DT; b.y += b.vy * DT; b.z += BOLT_SPEED * DT;
    const on = (t: Thing, r: number) => Math.abs(t.z - b.z) < 2.6 && Math.hypot(t.x - b.x, t.y - b.y) < r;
    const t = g.foes.find((f) => on(f, FOES[f.kind].r)) ?? g.mines.find((m) => on(m, 2));
    if (t) { damage(g, t.id, b, b.hit); b.z = Infinity; }
  }
  g.bolts = g.bolts.filter((b) => b.z < BOLT_RANGE);
}

function stepTricks(g: Sky, inp: Input) {
  g.roll = Math.max(0, g.roll - DT); g.shield = Math.max(0, g.shield - DT);
  for (const k of ['missile', 'roll', 'loop', 'shield', 'zap', 'shift'] as const) g.cd[k] = Math.max(0, g.cd[k] - DT);
  if (g.loop > 0 && (g.loop -= DT) <= 0) { g.loop = 0; g.safe = Math.max(g.safe, 0.3); for (const o of [-5, -2.5, 0, 2.5, 5]) bolt(g, g.x + o, g.y, 1, 2, 0, tilt(g)); emit(g, 'gun', undefined, 5); }
  if (inp.loop && !g.cd.loop && !g.roll) { g.loop = LOOP_SEC; g.cd.loop = every('loop'); charge(g, 4); emit(g, 'loop'); }
  if (inp.shield && !g.cd.shield) { g.shield = SHIELD_SEC; g.cd.shield = every('shield'); emit(g, 'shield'); }
  if (inp.zap && !g.cd.zap) {
    const ahead = (t: Thing) => t.z > 3 && t.z < 110, foes = g.foes.filter(ahead), hit = [...foes, ...g.mines.filter(ahead).sort((a, b) => a.z - b.z)].slice(0, ZAP_MAX);
    if (!hit.length) return; // nothing to strike: keep it charged
    g.cd.zap = every('zap');
    for (const t of hit) { const at = { ...t }; emit(g, 'zap', at); damage(g, t.id, at, ZAP_HITS); }
  }
}

/** The share of the level that ends with the last boss; the rest is the way to the gate. */
const TO_GATE = 0.96;
/** Half of every leg is the calm before a fight, half the fight itself. */
function wayFlown(g: Sky): number {
  if (g.win) return TO_GATE;
  if (g.tour) return 0; // a trip to the stars is not on the way
  const leg = g.fight ? 1 - g.foes.reduce((a, f) => a + f.hp, 0) / g.fight.maxHp / 2 : (1 - Math.min(1, g.calm / FOE_EVERY)) / 2;
  return ((g.wave + leg) / LEVELS[g.level].fights.length) * TO_GATE;
}

export function step(g: Sky, inp: Input) {
  g.ev = [];
  if (g.over || g.done) return;
  if (g.morph > 0) { // nothing else moves
    const was = g.morph; g.morph = Math.max(0, was - DT * g.morphRate);
    const shift = g.morphRate !== 1, at = MORPH_SEC - (shift ? LOCK : MORPH_BURST);
    if (was > at && g.morph <= at) emit(g, shift ? 'ride' : 'form', undefined, g.form);
    if (!g.morph) g.shield = Math.max(g.shield, g.morphRate !== 1 ? 0.6 : 1.2); // shots left hanging in front of the plane must not land at once
    return;
  }
  g.t += DT;
  if (g.win && !g.gate && (g.win -= DT) <= 0) { g.win = 0; g.done = true; return; }

  if (inp.shift && !g.cd.shift && !g.tour && !g.win) {
    reshape(g, nextRide(g)); g.cd.shift = every('shift');
    if (g.ride === 'plane') g.vy = 26; // lifts off
    return;
  }
  stepTricks(g, inp);
  if (inp.roll && !g.cd.roll && !g.loop) { g.roll = ROLL_SEC; g.cd.roll = ROLL_EVERY; emit(g, 'roll', undefined, inp.dx < 0 ? -1 : 1); }
  const R = RIDES[g.ride], dash = (g.roll > 0 ? 1.9 : 1) * R.turn, l = Math.max(1, Math.hypot(inp.dx, inp.dy));
  g.vx += ((inp.dx / l) * STEER * g.k.turn * dash - g.vx) * 0.14; g.vy += ((inp.dy / l) * STEER * g.k.turn * 0.8 * dash - g.vy) * 0.14;
  g.wind += ((g.tour || g.win ? 0 : 1) - g.wind) * 0.02;
  const push = clamp(bend(g.dist) * g.wind * g.speed * 30, -6, 6) * (g.fight ? 0.35 : 1); // a bend carries the plane outwards: steer into it
  g.x = clamp(g.x + (g.vx - push) * DT, -BOUND_X, BOUND_X); g.y = clamp(g.y + g.vy * DT, MIN_Y, MAX_Y);
  if (g.ride !== 'plane') { g.vy = 0; g.y += (MIN_Y - g.y) * 0.12; } // down to the surface, and there it stays
  g.speed += (BASE_SPEED * FORMS[g.form].speed * g.k.speed * R.speed * (g.boost > 0 ? 2 : 1) - g.speed) * 0.06;

  g.safe = Math.max(0, g.safe - DT); g.boost = Math.max(0, g.boost - DT); g.cool -= DT;

  stepFight(g);
  stepTour(g);
  stepBeams(g);
  if (g.over) return;

  const dz = g.speed * DT; g.dist += dz;
  if (g.gate && (g.gate -= dz) <= 0) { g.gate = 0; g.way = 1; emit(g, 'finish'); }
  g.way = Math.max(g.way, wayFlown(g));
  if (g.shore && (g.shore -= dz) <= 0) { // a boat grows wheels on the beach, a car a keel
    g.shore = 0; g.terrain = g.terrain === 'water' ? 'land' : 'water';
    if (g.ride !== 'plane') reshape(g, g.terrain === 'water' ? 'boat' : g.wheels); else emit(g, 'shore');
  }
  if ((g.waveIn -= dz) <= 0) spawnWave(g);
  // specials wait for calm sky, and only one is on its way at a time
  if (!g.fight && !g.tour && !g.win && !g.items.some((i) => i.kind !== 'star' && i.kind !== 'ammo') && !g.crags.some((c) => Math.abs(c.z - FAR) < 25) && (g.specialT -= DT) <= 0) {
    if (g.cores < (g.wave > midFight(g.level) ? CORES : 1)) { add(g, 'core', rnd(-6, 6), rnd(-2, 4), FAR); emit(g, 'core'); } else {
    const skip: Partial<Record<ItemKind, boolean>> = { mom: g.mom > 0, dad: g.dad > 0, portal: g.toured || LEVELS[g.level].space }; // aboard already; one trip a level
    while (skip[SPECIALS[g.special % SPECIALS.length]]) g.special++;
    add(g, SPECIALS[g.special % SPECIALS.length], rnd(-6, 6), rnd(-2, 4), FAR);
    }
    g.specialT = SPECIAL_EVERY;
  }

  if ((g.crateT -= DT) <= 0 && !g.crags.some((c) => Math.abs(c.z - FAR) < 25) && !g.items.some((i) => i.kind === 'ammo')) { add(g, 'ammo', rnd(-7, 7), rnd(-3, 5), FAR); g.crateT = CRATE_EVERY; }

  const near = (p: Thing, r: number) => Math.abs(p.z) < dz + 1 && Math.hypot(p.x - g.x, p.y - g.y) < r;
  for (const it of g.items) {
    it.z -= dz;
    if (it.kind === 'core' && it.z < 80) { it.x += (g.x - it.x) * 0.03; it.y += (g.y - it.y) * 0.03; } // it homes in: nobody should fly a level without an upgrade
  }
  if (g.ride !== 'plane') { // what floats above comes down to the road, bombs too
    for (const it of g.items) if (it.z < 80) it.y += (g.y - it.y) * 0.05;
    for (const m of g.mines) if (m.z < 90 && m.id % 2) m.y += (g.y - m.y) * 0.03;
  }
  const got = g.items.filter((it) => near(it, it.kind === 'star' ? 2.2 : 3.6));
  g.items = g.items.filter((it) => it.z > -2 && !got.includes(it));
  for (const it of got) take(g, it); // after the filter: the portal clears the sky

  for (const c of g.crags) c.z -= dz;
  const wall = g.crags.find((c) => Math.abs(c.z) < CRAG_DEEP && inRock(c, g.x, g.y, g.level));
  if (wall) { emit(g, 'crash', undefined, 0); hurt(g); } // it bursts, so one mountain costs one heart
  g.crags = g.crags.filter((c) => c !== wall && c.z > -30);

  for (const m of g.mines) { m.z -= dz; m.x += m.vx * DT; m.y += m.vy * DT; }
  const bumped = g.mines.filter((m) => near(m, 2));
  g.mines = g.mines.filter((m) => m.z > -8 && !bumped.includes(m));
  for (const m of bumped) { emit(g, 'boom', m); if (g.boost > 0) gain(g, 30); hurt(g); }

  for (const s of g.shots) { s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; }
  const struck = g.shots.filter((s) => Math.abs(s.z) < 1 && Math.hypot(s.x - g.x, s.y - g.y) < (g.shield > 0 ? 3.2 : 1.5));
  g.shots = g.shots.filter((s) => s.z > -8 && !struck.includes(s));
  if (struck.length && g.shield > 0) for (const s of struck) { bolt(g, s.x, s.y, 1, 1, -s.vx, -s.vy); emit(g, 'block', s); } // back where it came from
  else if (struck.length) hurt(g);

  if (g.over) return;
  stepFamily(g);
  g.lock = pickTarget(g);
  if (inp.blast && g.power >= POWER_MAX) { // the finishing move wipes the sky and sends a swarm
    g.power = 0; g.safe = Math.max(g.safe, 1.8); g.shots = []; g.beams = [];
    for (const m of g.mines) { emit(g, 'boom', m); gain(g, 30); }
    g.mines = [];
    for (let i = 0; i < 10; i++) launch(g, (i - 4.5) * 0.9, 1.5);
    emit(g, 'blast');
  }
  if (g.cool <= 0 && !g.win) { const f = FORMS[g.form]; g.cool = GUN_EVERY; bolt(g, g.x, g.y, f.hit * g.k.gun * R.hit, f.barrels, 0, tilt(g)); emit(g, 'gun', undefined, f.barrels); }
  if (inp.missile && !g.cd.missile) {
    g.cd.missile = every('missile');
    if (!g.ammo) emit(g, 'empty');
    else { // a robot spends one round on a pair, one from each hand
      g.ammo--; emit(g, 'fire');
      if (g.ride === 'robot') for (const s of [-1, 1]) launch(g, s, MISSILE_HIT * 0.6, true); else launch(g, g.ammo % 2 ? 1 : -1, MISSILE_HIT);
    }
  }
  stepBolts(g);
  for (const m of g.missiles) {
    m.life -= DT;
    let t: Thing | undefined = g.foes.find((f) => f.id === m.target) ?? g.mines.find((k) => k.id === m.target);
    if (!t) { m.target = pickTarget(g); t = g.foes.find((f) => f.id === m.target) ?? g.mines.find((k) => k.id === m.target); }
    if (t) {
      const dx = t.x - m.x, dy = t.y - m.y, dzz = t.z - m.z, d = Math.hypot(dx, dy, dzz) || 1, v = 85;
      m.vx += ((dx / d) * v - m.vx) * 0.11; m.vy += ((dy / d) * v - m.vy) * 0.11; m.vz += ((dzz / d) * v - m.vz) * 0.11;
      const foe = g.foes.find((f) => f.id === m.target);
      if (d < (foe ? FOES[foe.kind].r : 2.4)) { m.life = 0; damage(g, m.target, m, m.hit); }
    }
    m.x += m.vx * DT; m.y += m.vy * DT; m.z += m.vz * DT;
  }
  g.missiles = g.missiles.filter((m) => m.life > 0);
}
