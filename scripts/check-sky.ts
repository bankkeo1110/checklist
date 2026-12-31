// Headless check for the sky game: `npx tsx scripts/check-sky.ts`
// A clumsy child, a handy one, an expert and one who never touches the controls fly every level
// for real, so the ten levels keep getting harder and none of them is a wall.
import { above, aside, climb, heading, height } from '../src/lib/sky/path';
import { BEAM_WARN, BOUND_X, CORES, DT, FOE_EVERY, LOCK, MAX_AMMO, MAX_HP, MAX_Y, MIN_Y, MORPH_SEC, PLANETS, POWER_MAX, RIDE_SEC, SHIFT_RATE, START_AMMO, TOUR_STOPS, inRock, newSky, rating, ridesOf, step, terrainAt, topForm, tourStops, type EvType, type Ride, type Sky } from '../src/lib/sky/sim';
import { LEVELS } from '../src/lib/sky/levels';
import { PLANES, STAT_TOTAL } from '../src/lib/sky/planes';

let bad = 0;
const check = (ok: boolean, m: string) => { if (!ok) { bad++; console.log('FAIL', m); } };
const RUNS = Number(process.env.RUNS) || 40;

/** react = frames between decisions, err = how far off it aims, fire = missile and trick = skill chance per frame. */
interface Pilot { react: number; err: number; fire: number; trick: number; idle?: boolean }
const KID: Pilot = { react: 20, err: 3.6, fire: 0.004, trick: 0.004 };
const HANDY: Pilot = { react: 11, err: 1.8, fire: 0.01, trick: 0.02 };
const PRO: Pilot = { react: 4, err: 0.4, fire: 1, trick: 0.5 };
const IDLE: Pilot = { react: 60, err: 0, fire: 0, trick: 0, idle: true };

const crashes: number[] = [];
function fly(p: Pilot, level: number, plane = PLANES[0], ride?: Ride) {
  const g = newSky([], plane, level), n: Partial<Record<EvType, number>> = {}, gaps: number[] = [];
  let dx = 0, dy = 0, lastEnd = 0, dry = 0, top = 0;
  for (let f = 0; f < 900 * 60 && !g.over && !g.done; f++) {
    let scared = false;
    if (!p.idle && f % p.react === 0) {
      const danger = [...g.shots, ...g.mines].filter((s) => s.z > 0 && s.z < 26 && Math.hypot(s.x - g.x, s.y - g.y) < 3.4).sort((a, b) => a.z - b.z)[0];
      const wall = g.beams.find((b) => Math.abs((b.up ? g.x : g.y) - b.at) < 3);
      const it = g.items.filter((i) => i.z > 2 && i.z < 90).sort((a, b) => +(a.kind === 'star') - +(b.kind === 'star') || a.z - b.z)[0];
      const foe = g.foes[0], prize = it && it.kind !== 'star' && it.z < 50 ? it : null, goal = prize ?? (foe && foe.z < 80 ? foe : it);
      let tx = goal?.x ?? 0, ty = goal?.y ?? 1;
      if (danger) { tx = g.x + (danger.x > g.x ? -5 : 5); ty = g.y + (danger.y > g.y ? -4 : 4); scared = danger.z < 12; }
      if (wall?.up) tx = wall.at + (g.x < wall.at && wall.at > -BOUND_X + 4 || wall.at > BOUND_X - 4 ? -5 : 5);
      if (wall && !wall.up) ty = wall.at + (g.y < wall.at && wall.at > MIN_Y + 3 || wall.at > MAX_Y - 3 ? -4 : 4);
      const crag = g.crags.find((c) => c.z > -5 && c.z < 75 + p.react * 2);
      if (crag && !danger) { if (crag.kind === 'gorge' || g.ride !== 'plane') { if (crag.kind !== 'arch') tx = crag.x; } else ty = crag.kind === 'ridge' ? crag.y + 2.6 : crag.y - 2.6; }
      dx = tx + (Math.random() * 2 - 1) * p.err - g.x; dy = ty + (Math.random() * 2 - 1) * p.err - g.y;
      if (Math.hypot(dx, dy) < 0.6) dx = dy = 0;
    }
    step(g, { dx, dy, missile: g.foes.length > 0 && Math.random() < p.fire, roll: scared && Math.random() < p.trick * 8, loop: scared && Math.random() < p.trick * 4, shield: g.shots.length > 3 && Math.random() < p.trick, zap: g.foes.length > 0 && Math.random() < p.trick, blast: g.foes.length > 0 && Math.random() < p.trick, shift: ride ? (ride === 'plane' ? g.ride !== 'plane' : g.ride === 'plane' || (g.terrain === 'land' && g.ride !== ride)) : Math.random() < p.trick * 0.05 });
    if (!g.ammo) dry += DT;
    top = Math.max(top, g.form);
    for (const e of g.ev) {
      n[e.t] = (n[e.t] ?? 0) + 1;
      if (e.t === 'cleared' || e.t === 'escaped') lastEnd = g.t;
      if (e.t === 'warn') gaps.push(g.t - lastEnd);
    }
    sane(g);
  }
  crashes.push(n.crash ?? 0);
  return { g, n, gaps, top, dry: dry / g.t };
}
function sane(g: Sky) {
  if (![g.x, g.y, g.speed, g.score].every(Number.isFinite) || Math.abs(g.x) > BOUND_X || g.y < MIN_Y || g.y > MAX_Y) throw new Error('plane left the sky');
  if (g.hp > MAX_HP || g.ammo > MAX_AMMO || g.ammo < 0 || !Number.isInteger(g.ammo) || g.mom > RIDE_SEC || g.dad > RIDE_SEC || g.power > POWER_MAX) throw new Error('gauge overflow');
  if (g.items.length + g.mines.length + g.shots.length + g.missiles.length + g.bolts.length + g.beams.length > 220) throw new Error('objects are piling up');
  if (!(g.way >= 0 && g.way <= 1) || (g.way === 1 && !g.win && !g.done)) throw new Error(`progress ${g.way}`);
  if (!ridesOf(g.terrain).includes(g.ride)) throw new Error(`a ${g.ride} on ${g.terrain}`);
  if (!g.shore && g.terrain !== terrainAt(g.level, g.wave)) throw new Error('the coast never came');
  if (g.tour && g.ride !== 'plane') throw new Error('driving through the galaxy');
  if (g.tour && g.mines.length) throw new Error('bombs on the galaxy trip');
  if (g.wave >= LEVELS[g.level].fights.length) throw new Error('flew past the boss');
}
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

const wins: Record<string, number[]> = {}, seen = new Set<string>(), tiers: number[][] = LEVELS.map(() => []);
for (const [name, p] of [['vụng', KID], ['khá', HANDY], ['giỏi', PRO]] as const) {
  wins[name] = LEVELS.map((lv, l) => {
    const runs = Array.from({ length: RUNS }, () => fly(p, l)), won = runs.filter((r) => r.g.done);
    for (const r of runs) {
      Object.keys(r.n).forEach((k) => seen.add(k)); if (r.g.done) tiers[l].push(r.top);
      if (r.g.done) check(r.n.finish === 1 && r.g.way === 1 && r.g.gate === 0, `${lv.name}: a win must fly through the gate`);
      if (r.g.done) check(r.n.morph === CORES && r.n.rage === 2 && r.n.half === 1, `${lv.name}: a win must take two bosses and two cores`);
      check(r.g.done || r.g.over, `${lv.name}: a flight never ended`);
      for (const gap of r.gaps) check(gap > FOE_EVERY - 0.1 && gap < FOE_EVERY + 22, `a foe came after ${gap.toFixed(1)}s of calm`);
    }
    console.log(`${name.padEnd(5)} chặng ${String(l + 1).padStart(2)} · thắng ${String(Math.round((won.length / RUNS) * 100)).padStart(3)}% · ${avg((won.length ? won : runs).map((r) => r.g.t)).toFixed(0).padStart(3)}s · trúng đòn ${avg(runs.map((r) => r.g.hits)).toFixed(1)} · hết đạn ${(avg(runs.map((r) => r.dry)) * 100).toFixed(0)}% · ${won.length ? avg(won.map((r) => rating(r.g))).toFixed(1) : '-'}★`);
    console.log(`      tông núi ${avg(crashes.splice(0)).toFixed(1)} lần`);
    return won.length / RUNS;
  });
}
check(wins['vụng'][0] >= 0.6, 'the first level must welcome a clumsy child');
check(wins['khá'][0] >= 0.9 && wins['khá'][9] <= 0.6, 'a handy child should find level 1 easy and level 10 hard');
check(wins['giỏi'].every((w) => w >= 0.6), 'an expert must be able to finish every level');
check(avg(wins['khá'].slice(0, 3)) > avg(wins['khá'].slice(7)) + 0.1 && avg(wins['vụng'].slice(0, 3)) > avg(wins['vụng'].slice(7)) + 0.4, 'the campaign does not get harder');
check(Array.from({ length: 10 }, () => fly(IDLE, 0)).every((r) => r.g.over), 'doing nothing must not win');
for (const k of ['boost', 'heart', 'form', 'gun', 'ping', 'half', 'fire', 'mom', 'dad', 'care', 'bye', 'ammo', 'empty', 'portal', 'planet', 'tourend', 'foehit', 'foedown', 'boom', 'rage', 'roll', 'power', 'blast', 'beam', 'burn', 'win', 'morph', 'core', 'loop', 'shield', 'block', 'zap', 'shift', 'ride', 'shore', 'crag', 'crash']) check(seen.has(k), `"${k}" never happens`);

tiers.forEach((t, l) => check(Math.min(...t) === topForm(l) && Math.max(...t) === topForm(l), `level ${l + 1} can be won without reaching upgrade ${topForm(l)}`));

{ // an upgrade freezes everything for MORPH_SEC, then the flight goes on
  const g = newSky([], PLANES[0], 0), idle = { dx: 1, dy: 0, missile: true };
  while (!g.morph && g.t < 60) step(g, { dx: 0, dy: 0 });
  const still = () => JSON.stringify([g.t, g.x, g.ammo, g.items, g.mines, g.shots]), was = still(); let n = 0;
  while (g.morph > 0) { step(g, idle); n++; check(still() === was, 'the world moved during a transformation'); }
  step(g, idle);
  check(g.form === 1 && Math.abs(n / 60 - MORPH_SEC) < 0.05 && still() !== was, `the transformation took ${n / 60}s`);
}

{ // a robot fires a pair for one round, and folds slowly enough to be watched
  const g = newSky([], PLANES[0], 2); g.ride = 'robot'; g.y = MIN_Y; step(g, { dx: 0, dy: 0, missile: true });
  check(g.missiles.length === 2 && g.ammo === START_AMMO - 1 && g.missiles[0].x < g.x && g.missiles[1].x > g.x, 'a robot must fire from both hands');
  g.missiles = []; step(g, { dx: 0, dy: 0, shift: true }); let n = 0, lock = 0; while (g.morph > 0) { step(g, { dx: 0, dy: 0 }); n++; if (g.ev.some((e) => e.t === 'ride')) lock = n; }
  check(Math.abs(n / 60 - MORPH_SEC / SHIFT_RATE) < 0.05 && Math.abs(lock / 60 - LOCK / SHIFT_RATE) < 0.05, `the change of shape took ${n / 60}s`);
}
{ // the way: what lies ahead matches where the plane then is; every mountain has an opening in reach, on the ground too
  for (let d = 0; d < 5000; d += 37) {
    check(height(d) >= 0 && Math.abs(climb(d)) < 0.3 && Math.abs(heading(d)) < 0.7, `the way is too steep at ${d}`);
    check(Math.abs(above(d, 60) - (height(d + 60) - height(d) - 60 * climb(d))) < 1e-6 && aside(d, 0) === 0, 'the way does not add up');
  }
  for (const kind of ['gorge', 'ridge', 'arch'] as const) for (const [x, y] of [[-7, -2], [7, 2], [0, 0]]) {
    const c = { id: 1, kind, x, y, z: 0 }; let air = 0, road = 0;
    for (let i = -BOUND_X; i <= BOUND_X; i += 0.5) { if (!inRock(c, i, MIN_Y, 9)) road++; for (let j = MIN_Y; j <= MAX_Y; j += 0.5) if (!inRock(c, i, j, 9)) air++; }
    check(road >= 6 && air > 60, `no way through a ${kind}`);
  }
}

// every shape a level offers must be a fair way to fly it, and never the only one
LEVELS.forEach((lv, l) => {
  const all: Ride[] = lv.ground === 'water' ? ['plane', 'boat'] : ['plane', 'car', 'robot']; // at sea both land shapes are the boat
  const won = all.map((ride) => Array.from({ length: RUNS }, () => fly(HANDY, l, PLANES[0], ride)).filter((r) => r.g.done).length / RUNS);
  console.log(`chặng ${l + 1} · ${all.map((r, i) => `${r} ${Math.round(won[i] * 100)}%`).join(' · ')}`);
  check(Math.max(...won) - Math.min(...won) <= 0.45, `${lv.name}: one shape is far better than another`);
});
check(LEVELS[1].fights.every((_, w) => terrainAt(1, w) === 'water') && LEVELS[2].fights.every((_, w) => terrainAt(2, w) === 'land'), 'level 2 is all sea, level 3 all land');
LEVELS.forEach((lv, l) => check(lv.ground !== 'mix' || new Set(lv.fights.map((_, w) => terrainAt(l, w))).size === 2, `${lv.name} does not mix sea and land`));

// a beam always leaves time to get out from under it
check(BEAM_WARN * 19 * 0.79 > 1.8 * 3, 'a beam burns before a slow plane can leave');
// landing between fights and coming back picks up at the same fight
{ const g = newSky([], PLANES[0], 4, 2); check(g.wave === 2 && g.level === 4 && g.form === 2 && newSky([], PLANES[0], 4, 4).form === 3, 'a saved flight does not resume'); }

// Ten planes, all fair: no plane may be a trap for a clumsy child or a must-have.
check(PLANES.length === 10 && new Set(PLANES.map((p) => p.id)).size === 10, 'the hangar needs ten different planes');
const scores = PLANES.map((p) => {
  check(p.spd + p.turn + p.load === STAT_TOTAL, `${p.name} has ${p.spd + p.turn + p.load} stars`);
  const runs = Array.from({ length: 30 }, () => fly(HANDY, 2, p));
  return avg(runs.map((r) => r.g.score));
});
console.log(PLANES.map((p, i) => `${p.name} ${scores[i].toFixed(0)}`).join(' · '));
check(Math.max(...scores) / Math.min(...scores) < 1.8, 'one plane scores far more than another');

check(tourStops([]).join() === '0,1,2,3' && tourStops([0, 1, 2, 3]).join() === '4,5,6,7', 'the second trip must show the four other planets');
check(tourStops([...PLANETS.keys()]).length === TOUR_STOPS, 'a full album still gets a tour');
console.log(bad ? `${bad} lỗi` : 'OK');
process.exit(bad ? 1 : 0);
