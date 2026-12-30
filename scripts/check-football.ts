// Headless check for the football sim: `npx tsx scripts/check-football.ts`
// Two scripted players (a careful one and a clumsy young one) play full matches so the
// difficulty levels can be checked for real: Dễ has to be winnable, Khó has to bite.
import { newGame, step, emptyInput, winner, supHeight, supOffset, W, H, CHARS, LEVELS, DIFFICULTIES, SUP_KINDS, FIRST_SUP, MAX_AWAKE, CHARGE_FULL, MATCH_SECONDS, type Game } from '../src/lib/football/sim';

interface Skill { name: string; react: number; err: number; charge: number; sprintP: number; idleP: number; corner: boolean }
/** A 10-year-old: reacts a quarter-second late, runs crooked, taps the shoot button. */
const KID: Skill = { name: 'bé', react: 15, err: 0.75, charge: 10, sprintP: 0.2, idleP: 0.2, corner: false };
/** Someone who knows the controls: instant, straight, charges every shot and picks a corner. */
const PRO: Skill = { name: 'giỏi', react: 1, err: 0.03, charge: 44, sprintP: 0.9, idleP: 0, corner: true };

let awakened = false, shootouts = 0;
const count: Record<string, number> = {}, kicks = { mine: [0, 0], theirs: [0, 0] };
const kinds = new Set<string>();
/** The opening special of every match, per side, and everything fired after it. */
const firstSup: [string[], string[]] = [[], []];
const laterSups = new Set<string>();

function playMatch(level: number, difficulty: number, skill: Skill) {
  const g: Game = newGame([0, 1, 2, 3], [4, 5, 6, 7], level, difficulty);
  const seen = new Set<string>();
  let dx = 0, dy = 0, idle = false, hold = 0, frames = 0, corner = 1, aimY = 0, aimZ = 0, power = 0, sees = false;
  const fired: [number, number] = [0, 0];
  while (g.phase !== 'full') {
    if (++frames > MATCH_SECONDS * 60 * 3) throw new Error('match never ended');
    const inp = emptyInput(), b = g.ball, me = g.ctl, mine = b.owner === me;
    if (frames % skill.react === 0) {
      const t = mine ? { x: W, y: H / 2 } : (b.owner ?? b);
      const a = Math.atan2(t.y - me.y, t.x - me.x) + (Math.random() * 2 - 1) * skill.err;
      dx = Math.cos(a); dy = Math.sin(a);
      idle = Math.random() < skill.idleP;
    }
    if (mine) {
      inp.sprint = Math.random() < skill.sprintP;
      if (W - me.x < 240) {
        if (skill.corner) { dx = 1; dy = corner; }  // a good player shoots at a corner, not at the keeper
        hold++;
        const want = g.ki[0] >= 100 ? CHARGE_FULL + 4 : skill.charge; // full ki: hold for the special
        if (hold <= want) inp.shoot = true; else if (hold > want + 2) { hold = 0; corner = -corner; }
      } else hold = 0;
    } else {
      hold = 0;
      inp.tackle = !!b.owner && b.owner.side === 1 && Math.hypot(b.x - me.x, b.y - me.y) < 28 && frames % 40 === 0;
    }
    const d = g.dead;
    if (d) { // set pieces: pick a spot and strike it, or throw yourself at the ball
      if (d.t === 1 && d.stage === 'aim') { aimY = (Math.random() < 0.5 ? -1 : 1) * (skill.corner ? 46 : Math.random() * 60); aimZ = skill.corner ? 27 : 5 + Math.random() * 28; power = skill.corner ? 38 : 15 + Math.random() * 40; sees = Math.random() < (skill.corner ? 0.6 : 0.35); }
      inp.pass = inp.tackle = inp.sprint = inp.shoot = false; idle = false; dx = dy = 0;
      if (d.side === 0 && d.stage === 'aim') {
        if (d.t < 60) { dx = Math.sign(Math.round((aimY - d.ay) / 2)); dy = -Math.sign(Math.round((aimZ - d.az) / 2)); }
        else inp.shoot = d.charge < power;
      } else if (d.side === 1 && d.stage === 'fly' && d.t > 5) { dx = (sees ? 1 : -1) * Math.sign(d.ay); dy = d.az > 22 ? -1 : 0; }
    }
    if (!idle) { inp.dx = dx; inp.dy = dy; }
    step(g, inp);
    for (const s of [0, 1]) if (g.ps.filter((p) => p.side === s && !p.gk).length < 3) throw new Error('a side is down to two outfield players');
    if (!g.ps.includes(g.ctl)) throw new Error('controlling a player who was sent off');
    for (const e of g.ev) {
      seen.add(e.t); count[e.t] = (count[e.t] ?? 0) + 1;
      if (!e.kind) continue;
      kinds.add(e.kind);
      const side = e.side ?? 0;
      if (fired[side]++ === 0) firstSup[side].push(e.kind); else laterSups.add(e.kind);
    }
    for (const p of g.ps) if (![p.x, p.y, p.vx, p.vy].every(Number.isFinite) || p.x < 0 || p.x > W || p.y < 0 || p.y > H) throw new Error(`player out of bounds at frame ${frames}`);
    if (![b.x, b.y, b.z, b.vx, b.vy].every(Number.isFinite) || b.x < (g.dead ? -62 : -20) || b.x > W + (g.dead ? 62 : 20) || b.y < 0 || b.y > H || b.z < 0) throw new Error(`ball out of bounds at frame ${frames}: ${b.x},${b.y},${b.z}`);
    if (g.awake.some((a) => a < 0 || a > MAX_AWAKE) || g.awake[0] > g.score[0] + g.sups[0] || g.awake[1] > g.score[1] + g.sups[1]) throw new Error('awakening stage out of step with goals and specials');
    if (g.awake[0] > 0 || g.awake[1] > 0) awakened = true;
    if (g.ki.some((k) => k < 0 || k > 100) || g.stamina < 0 || g.stamina > 100) throw new Error('meter out of range');
  }
  if (g.so) shootouts++;
  return { score: g.score, seen, won: winner(g) };
}

const N = 14;
/** The boss fight swings a lot match to match, so it is measured over more of them. */
const N_BOSS = 50;
function run(label: string, level: number, difficulty: number, skill: Skill, n = N) {
  let w = 0, d = 0, l = 0, gf = 0, ga = 0;
  const seen = new Set<string>();
  for (let i = 0; i < n; i++) {
    const m = playMatch(level, difficulty, skill);
    gf += m.score[0]; ga += m.score[1];
    if (m.won === 0) w++; else if (m.won === 1) l++; else d++;
    m.seen.forEach((e) => seen.add(e));
  }
  console.log(`${label.padEnd(30)} ${n} trận: T${w} H${d} B${l} · bàn ${gf}-${ga} (${(gf / n).toFixed(1)} / ${(ga / n).toFixed(1)} mỗi trận)`);
  return { w, d, l, gf, ga, n, winRate: w / n, seen };
}

let bad = 0;
const fail = (m: string) => { bad++; console.log('FAIL', m); };

// The default experience: a child, easiest setting, first team on the ladder.
const kidEasy = run(`${DIFFICULTIES[0].name} · ${LEVELS[0].name} · bé`, 0, 0, KID, 30);
// Same child, same opponent, all three settings — a controlled comparison.
const kidD = run(`${DIFFICULTIES[0].name} · ${LEVELS[1].name} · bé`, 1, 0, KID);
const kidV = run(`${DIFFICULTIES[1].name} · ${LEVELS[1].name} · bé`, 1, 1, KID);
const kidK = run(`${DIFFICULTIES[2].name} · ${LEVELS[1].name} · bé`, 1, 2, KID);
// The boss fight: best team, hardest setting, played well.
const proBoss = run(`${DIFFICULTIES[2].name} · ${LEVELS[4].name} · giỏi`, 4, 2, PRO, N_BOSS);

const diff = (r: { gf: number; ga: number; n: number }) => (r.gf - r.ga) / r.n;
// Goal bounds were set for a 2-minute match; a longer match scales them in proportion.
const K = MATCH_SECONDS / 120;

// A child on the default setting wins comfortably, scores plenty and is not buried…
if (kidEasy.winRate < 0.8) fail(`Dễ: a kid wins only ${(kidEasy.winRate * 100).toFixed(0)}% of matches — still too hard`);
if (kidEasy.gf / kidEasy.n < 2 * K) fail(`Dễ: a kid scores ${(kidEasy.gf / kidEasy.n).toFixed(1)} goals a match — not rewarding enough`);
if (kidEasy.ga / kidEasy.n > 1.2 * K) fail(`Dễ: a kid concedes ${(kidEasy.ga / kidEasy.n).toFixed(1)} a match — too punishing`);
if (kidEasy.gf / kidEasy.n > 11 * K) fail(`Dễ: ${(kidEasy.gf / kidEasy.n).toFixed(1)} goals a match is a walkover, not a game`);
// …and against one and the same opponent each step up has to bite.
if (diff(kidD) <= diff(kidV)) fail('Vừa is not harder than Dễ');
if (diff(kidV) <= diff(kidK)) fail('Khó is not harder than Vừa');
if (kidK.winRate >= kidD.winRate) fail('a kid should win less often on Khó than on Dễ');
// The last team on Khó is a boss: an even fight for someone who plays well, decided by a goal or two.
if (Math.abs(diff(proBoss)) > 1.5 * K) fail(`Khó: the final team ends ${diff(proBoss).toFixed(1)} goals apart on average — not an even fight`);
if (proBoss.winRate < 0.2) fail(`Khó: the final team is won ${(proBoss.winRate * 100).toFixed(0)}% of the time even played well`);
if (proBoss.winRate > 0.8) fail('Khó: the final team is no challenge');

// Your first pick leads the line and is the one you start controlling; the keeper is someone else.
{
  const mine = [2, 5, 0, 7];
  const g = newGame(mine, [1, 3, 4, 6], 0, 0);
  const striker = g.ps.find((p) => p.side === 0 && p.role === 4)!;
  const keeper = g.ps.find((p) => p.side === 0 && p.gk)!;
  if (striker.ch !== mine[0]) fail(`the first pick should be the striker, got ${CHARS[striker.ch].name}`);
  if (g.ctl !== striker) fail('the kick-off should hand you the striker');
  if (mine.includes(keeper.ch)) fail(`${CHARS[keeper.ch].name} is both keeper and outfielder`);
  const outfield = g.ps.filter((p) => p.side === 0 && !p.gk).map((p) => p.ch).sort();
  if (outfield.join() !== [...mine].sort().join()) fail('the four picks must each take one outfield spot');
}

// Whoever takes it, the first special of the match is the beam; the rest are drawn from the others.
for (const side of [0, 1] as const) {
  const firsts = new Set(firstSup[side]);
  if (firsts.size !== 1 || !firsts.has(FIRST_SUP)) fail(`side ${side} opened with ${[...firsts].join('/')} instead of ${FIRST_SUP}`);
}
if (laterSups.has(FIRST_SUP)) fail(`${FIRST_SUP} should not come round again after the opening special`);
if (laterSups.size < SUP_KINDS.length - 2) fail(`only ${laterSups.size} different specials followed the opening one`);

// Every special has to stay on the pitch.
for (const k of SUP_KINDS) {
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, off = supOffset(k, t), z = supHeight(k, t);
    if (!Number.isFinite(off) || Math.abs(off) > 110) fail(`${k}: swings ${off.toFixed(0)}px sideways — off the pitch`);
    if (!Number.isFinite(z) || z < 0 || z > 130) fail(`${k}: flies at height ${z.toFixed(0)}`);
  }
  if (Math.abs(supOffset(k, 0)) > 0.01 || Math.abs(supOffset(k, 1)) > 0.01) fail(`${k}: must leave the foot and reach the goal on the aim line`);
}
if (kinds.size < SUP_KINDS.length - 1) fail(`only ${kinds.size} of ${SUP_KINDS.length} specials were ever fired in the test matches`);
console.log(`tuyệt chiêu đã bắn trong lúc test: ${[...kinds].sort().join(', ')}`);

if (!awakened) fail('no side ever awakened');

// Referee and set pieces: often enough to matter, rare enough not to stop the game all the time.
const matches = kidEasy.n + kidD.n + kidV.n + kidK.n + proBoss.n, per = (e: string) => (count[e] ?? 0) / matches;
console.log(`mỗi trận: ${['foul', 'yellow', 'red', 'free', 'pen', 'pengoal'].map((e) => `${e} ${per(e).toFixed(2)}`).join(' · ')} · luân lưu ${shootouts}`);
if (per('foul') < 1.5 || per('foul') > 12) fail(`${per('foul').toFixed(1)} fouls a match`);
if (per('yellow') < 0.4 || per('yellow') > 4) fail(`${per('yellow').toFixed(1)} yellow cards a match`);
if (per('red') > 0.8) fail(`${per('red').toFixed(1)} red cards a match`);

// A level match goes to a shoot-out and always produces a winner; count how the kicks go on each setting.
for (const [diff, lo, hi] of [[0, 0.5, 0.95], [1, 0.4, 0.9], [2, 0.3, 0.85]] as const) {
  kicks.mine = [0, 0]; kicks.theirs = [0, 0]; let won = 0;
  for (let i = 0; i < 150; i++) {
    const g = newGame([0, 1, 2, 3], [4, 5, 6, 7], 1, diff, 0.05);
    let ay = 0, az = 0, n = 0;
    while (g.phase !== 'full') {
      if (++n > 60000) throw new Error('the shoot-out never ended');
      const inp = emptyInput(), d = g.dead;
      if (d?.stage === 'aim' && d.t < 2) { ay = (Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 42); az = 5 + Math.random() * 28; }
      if (d && d.side === 0 && d.stage === 'aim') { if (d.t < 60) { inp.dx = Math.sign(Math.round((ay - d.ay) / 2)); inp.dy = -Math.sign(Math.round((az - d.az) / 2)); } else inp.shoot = d.charge < 24 + (i % 24); }
      if (d && d.side === 1 && d.stage === 'fly' && d.t > 5) inp.dx = Math.sign(d.ay) * (i % 2 ? 1 : -1);
      step(g, inp);
      if (g.score[0] || g.score[1]) { g.score = [0, 0]; }
    }
    if (winner(g) === null) fail('a shoot-out ended level');
    if (winner(g) === 0) won++;
    g.so!.res[0].forEach((r) => kicks.mine[+r]++); g.so!.res[1].forEach((r) => kicks.theirs[+r]++);
  }
  const rate = kicks.mine[1] / (kicks.mine[0] + kicks.mine[1]), theirs = kicks.theirs[1] / (kicks.theirs[0] + kicks.theirs[1]);
  console.log(`luân lưu ${DIFFICULTIES[diff].name}: bé sút vào ${(rate * 100).toFixed(0)}%, đối thủ ${(theirs * 100).toFixed(0)}%, bé thắng ${(won / 1.5).toFixed(0)}%`);
  if (rate < lo || rate > hi) fail(`${DIFFICULTIES[diff].name}: ${(rate * 100).toFixed(0)}% of the kid's penalties go in`);
}

// Two bookings send a player off, the side plays short, and a substitute comes on a minute later.
{
  const g = newGame([0, 1, 2, 3], [4, 5, 6, 7], 0, 2);
  const bad1 = g.ps.find((p) => p.side === 1 && p.role === 1)!, on = g.ps.find((p) => p.side === 0 && p.role === 2)!;
  g.phase = 'foul'; g.phaseT = 1; g.foul = { p: bad1, q: on, card: 2, pen: true, x: 900, y: 280 };
  step(g, null);
  if (g.ps.includes(bad1)) fail('a red card must send the player off');
  if (!g.dead || g.dead.kind !== 'pen' || g.dead.side !== 0) fail('a foul in the box must give a penalty');
  for (let i = 0; i < 60 * 200 && g.bench.length; i++) step(g, null);
  if (g.ps.filter((p) => p.side === 1).length !== 5) fail('no substitute came on after a red card');
}

const need = ['foul', 'yellow', 'red', 'free', 'pen', 'awake', 'goal', 'kick', 'save', 'super', 'tackle', 'whistle', 'fulltime'];
const allSeen = new Set([...kidEasy.seen, ...kidD.seen, ...kidV.seen, ...kidK.seen, ...proBoss.seen]);
for (const e of need) if (!allSeen.has(e)) fail(`event "${e}" never happened`);

console.log(bad ? `${bad} problem(s)` : 'ok');
process.exit(bad ? 1 : 0);
