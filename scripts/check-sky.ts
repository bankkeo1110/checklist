// Headless check for the sky game: `npx tsx scripts/check-sky.ts`
// A clumsy child, a good player and one who never touches the controls fly for real, so the
// pacing (foe every 15 s, every special reachable in a short session) stays honest.
import { BOUND_X, DT, FOE_EVERY, FORM_SEC, MAX_AMMO, MAX_HP, MAX_Y, MIN_Y, PLANETS, RIDE_SEC, SPACE_FOES, FOE_ORDER, TOUR_STOPS, newSky, step, tourStops, type EvType, type Sky } from '../src/lib/sky/sim';
import { PLANES, STAT_TOTAL } from '../src/lib/sky/planes';

let bad = 0;
const check = (ok: boolean, m: string) => { if (!ok) { bad++; console.log('FAIL', m); } };

interface Pilot { react: number; err: number; fire: number; idle?: boolean }
const KID: Pilot = { react: 18, err: 4, fire: 0.03 };
const PRO: Pilot = { react: 3, err: 0.3, fire: 1 };
const IDLE: Pilot = { react: 60, err: 0, fire: 0, idle: true };

function fly(p: Pilot, seconds: number, plane = PLANES[0]) {
  const g = newSky([], plane), n: Partial<Record<EvType, number>> = {}, first: Partial<Record<EvType, number>> = {};
  const calmGaps: number[] = [];
  let dx = 0, dy = 0, forms = 0, lastEnd = 0, dry = 0;
  const met = { sky: new Set<string>(), space: new Set<string>() };
  for (let f = 0; f < seconds * 60 && !g.over; f++) {
    if (!p.idle && f % p.react === 0) {
      const danger = [...g.shots, ...g.mines].find((s) => s.z > 0 && s.z < 25 && Math.hypot(s.x - g.x, s.y - g.y) < 3.2);
      const it = g.items.filter((i) => i.z > 2 && i.z < 90).sort((a, b) => +(a.kind === 'star') - +(b.kind === 'star') || a.z - b.z)[0];
      let tx = it?.x ?? 0, ty = it?.y ?? 1;
      if (danger) { tx = g.x + (danger.x > g.x ? -6 : 6); ty = g.y; }
      dx = tx + (Math.random() * 2 - 1) * p.err - g.x; dy = ty + (Math.random() * 2 - 1) * p.err - g.y;
      if (Math.hypot(dx, dy) < 0.6) dx = dy = 0;
    }
    step(g, { dx, dy, fire: Math.random() < p.fire && g.lock > 0 });
    if (!g.ammo) dry += DT;
    if (g.fight) met[g.tour ? 'space' : 'sky'].add(g.fight.kind);
    forms = Math.max(forms, g.form);
    for (const e of g.ev) {
      n[e.t] = (n[e.t] ?? 0) + 1; first[e.t] ??= g.t;
      if (e.t === 'cleared' || e.t === 'escaped') lastEnd = g.t;
      if (e.t === 'warn') calmGaps.push(g.t - lastEnd);
    }
    sane(g);
  }
  return { g, n, first, forms, calmGaps, dry: dry / g.t, met };
}
function sane(g: Sky) {
  if (![g.x, g.y, g.speed, g.score].every(Number.isFinite) || Math.abs(g.x) > BOUND_X || g.y < MIN_Y || g.y > MAX_Y) throw new Error('plane left the sky');
  if (g.hp > MAX_HP || g.ammo > MAX_AMMO || g.ammo < 0 || !Number.isInteger(g.ammo) || g.mom > RIDE_SEC || g.dad > RIDE_SEC || g.formT > FORM_SEC) throw new Error('gauge overflow');
  if (g.items.length + g.mines.length + g.shots.length + g.missiles.length > 200) throw new Error('objects are piling up');
  if (g.tour && g.mines.length) throw new Error('bomb balloons in space');
}
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

for (const [name, p] of [['bé', KID], ['giỏi', PRO], ['không bấm gì', IDLE]] as const) {
  const runs = Array.from({ length: 40 }, () => fly(p, 300));
  const alive = avg(runs.map((r) => r.g.t)), beat = avg(runs.map((r) => r.n.cleared ?? 0)), tour = runs.filter((r) => r.first.portal).map((r) => r.first.portal!);
  const ship = runs.filter((r) => r.forms === 2).length;
  console.log(`${name.padEnd(13)} bay ${alive.toFixed(0)}s/300 · hạ ${beat.toFixed(1)} đợt · thoát ${avg(runs.map((r) => r.n.escaped ?? 0)).toFixed(1)} · tàu vũ trụ ${ship}/40 · ngân hà ${tour.length}/40 (lần đầu ${tour.length ? avg(tour).toFixed(0) : '-'}s) · hết đạn ${(avg(runs.map((r) => r.dry)) * 100).toFixed(0)}% thời gian · điểm ${avg(runs.map((r) => r.g.score)).toFixed(0)}`);
  for (const r of runs) for (const gap of r.calmGaps) check(gap > FOE_EVERY - 0.1 && gap < FOE_EVERY + 20, `a foe came after ${gap.toFixed(1)}s of calm`);
  if (p === KID) {
    check(alive > 120, `a clumsy child only survives ${alive.toFixed(0)}s`);
    check(beat >= 1, 'a clumsy child never beats a foe');
    check(runs.filter((r) => r.n.mom && r.n.dad).length >= 25, 'most children must get Mom and Dad aboard');
    check(runs.some((r) => r.n.care), 'Mom never heals'); // a good player is hardly ever hurt, so ask here
    check(avg(runs.map((r) => r.dry)) < 0.25, 'a clumsy child is out of missiles too much');
    check(ship >= 25 && tour.length >= 25, 'most children must see the spaceship and the galaxy');
  }
  if (p === PRO) {
    check(tour.length === 40 && avg(tour) < 130, 'the galaxy comes too late for a short session');
    check(beat >= 3, 'a good player should clear every wave');
    for (const r of runs) check((r.first.dad ?? 999) < 110, 'Dad comes too late for a short session');
    check(FOE_ORDER.every((k) => runs.some((r) => r.met.sky.has(k))) && SPACE_FOES.every((k) => runs.some((r) => r.met.space.has(k))), 'some foe never shows up');
    check(runs.some((r) => (r.n.mom ?? 0) > 1), 'Mom never comes back for a second ride');
    for (const k of ['boost', 'heart', 'form', 'revert', 'mom', 'dad', 'bye', 'ammo', 'empty', 'planet', 'tourend', 'foehit', 'foedown', 'boom'] as EvType[]) check(runs.some((r) => r.n[k]), `"${k}" never happens`);
  }
}

// Ten planes, all fair: no plane may be a trap for a clumsy child or a must-have.
check(PLANES.length === 10 && new Set(PLANES.map((p) => p.id)).size === 10, 'the hangar needs ten different planes');
const scores = PLANES.map((p) => {
  check(p.spd + p.turn + p.load === STAT_TOTAL, `${p.name} has ${p.spd + p.turn + p.load} stars`);
  const runs = Array.from({ length: 30 }, () => fly(KID, 180, p));
  check(avg(runs.map((r) => r.g.t)) > 120, `a clumsy child crashes ${p.name} too soon`);
  return avg(runs.map((r) => r.g.score));
});
console.log(PLANES.map((p, i) => `${p.name} ${scores[i].toFixed(0)}`).join(' · '));
check(Math.max(...scores) / Math.min(...scores) < 1.5, 'one plane scores far more than another');

check(tourStops([]).join() === '0,1,2,3' && tourStops([0, 1, 2, 3]).join() === '4,5,6,7', 'the second trip must show the four other planets');
check(tourStops([...PLANETS.keys()]).length === TOUR_STOPS, 'a full album still gets a tour');
console.log(bad ? `${bad} lỗi` : 'OK');
process.exit(bad ? 1 : 0);
