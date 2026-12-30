'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { sfx } from '@/lib/sfx';
import { getCredit } from '@/lib/mathfun/footballCredit';
import { BOOST_SEC, CRATE, DT, FOES, FOE_ORDER, FORMS, MAX_AMMO, MAX_HP, MILKY_WAY, MOM_EVERY, PLANETS, POWER_MAX, RIDES, RIDE_SEC, SKILLS, STAR2_HITS, STAR3_HITS, START_AMMO, comboTimes, formAfter, newSky, nextRide, rating, ridesOf, step, topForm, type Ev, type Ride, type SkillId, type Sky } from '@/lib/sky/sim';
import { LEVELS } from '@/lib/sky/levels';
import { PLANES, planeById } from '@/lib/sky/planes';
import { planePhotos } from './skyPlanes';
import { buildRide } from './skyRides';
import { clockText, useParentGift, usePauseWhenHidden, usePlayClock } from './playClock';
import { createSky } from './skyScene';

type Stage = 'menu' | 'play' | 'result' | 'over' | 'nogl';
interface Hud { hp: number; ammo: number; score: number; form: number; boost: number; foe: { name: string; emoji: string; pct: number } | null; mom: number; dad: number; wave: number; combo: number; power: number; cd: Sky['cd']; ride: Ride; next: Ride; tour: boolean; way: number }
interface Note { id: number; big: string; small?: string; sec: number }
interface Result { score: number; stars: number; downed: number; best: boolean; crashed: boolean; planets: number[]; level: number; rating: number; hits: number }
/** rate[i] = stars earned on level i (0 = not beaten); at = the fight to resume a half-flown level from. */
interface Progress { rate: number[]; at: { level: number; wave: number; hits: number } | null }

const BEST_KEY = 'sky_best_v1', ALBUM_KEY = 'sky_planets_v1', PLANE_KEY = 'sky_plane_v1';

function loadBest(): number { try { return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0); } catch { return 0; } }
function loadAlbum(): number[] {
  try {
    const a: unknown = JSON.parse(localStorage.getItem(ALBUM_KEY) ?? '[]');
    return Array.isArray(a) ? PLANETS.map((_, i) => i).filter((i) => a.includes(i)) : [];
  } catch { return []; }
}
/** Every ground shape a level has a use for. */
const shapesOf = (level: number): Ride[] => (['water', 'land'] as const).flatMap((t) => (LEVELS[level].ground === t || LEVELS[level].ground === 'mix' ? ridesOf(t).slice(1) : []));
const progressKey = (pilot: string) => `sky_progress_v1_${pilot}`; // each child has their own campaign, even on a shared tablet
function loadProgress(pilot: string): Progress {
  const none: Progress = { rate: LEVELS.map(() => 0), at: null };
  try {
    const p = JSON.parse(localStorage.getItem(progressKey(pilot)) ?? 'null');
    if (!Array.isArray(p?.rate)) return none;
    const lv = LEVELS[p.at?.level], ok = lv && Number.isInteger(p.at.wave) && p.at.wave > 0 && p.at.wave < lv.fights.length;
    return { rate: LEVELS.map((_, i) => Math.min(3, Math.max(0, Math.floor(Number(p.rate[i])) || 0))), at: ok ? { level: p.at.level, wave: p.at.wave, hits: Math.max(0, Math.floor(Number(p.at.hits)) || 0) } : null };
  } catch { return none; }
}
const save = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* storage blocked */ } };

const hudOf = (g: Sky): Hud => ({
  hp: g.hp, ammo: g.ammo, score: g.score, form: g.form, boost: g.boost, mom: Math.ceil(g.mom), dad: Math.ceil(g.dad),
  wave: g.wave, combo: comboTimes(g), power: g.power, cd: { ...g.cd }, ride: g.ride, next: nextRide(g), tour: !!g.tour, way: Math.floor(g.way * 100),
  foe: g.fight ? { name: g.fight.name, emoji: FOES[g.fight.kind].emoji, pct: (g.foes.reduce((a, f) => a + f.hp, 0) / g.fight.maxHp) * 100 } : null,
});

/** What the pilot reads on screen when something big happens. */
function noteFor(e: Ev, who: string, g: Sky): Omit<Note, 'id'> | null {
  switch (e.t) {
    case 'boost': return { big: '⚡ TĂNG TỐC X2!', small: 'Bất tử và nhân đôi điểm — cứ húc thẳng!', sec: 2 };
    case 'form': return { big: `${FORMS[e.n].emoji} BIẾN HÌNH CẤP ${e.n}: ${FORMS[e.n].name.toUpperCase()}!`, small: ['', 'Bắn 2 nòng song song, mạnh hơn', 'Đại bác vai, thêm giáp và cánh · bắn 3 nòng', 'Cánh năng lượng, pháo điện từ · bắn 4 nòng'][e.n], sec: 2.8 };
    case 'morph': return { big: '✨ BIẾN HÌNH! ✨', small: '', sec: 0.9 };
    case 'ride': { const r = RIDES[g.ride]; return { big: `${r.emoji} ${r.name.toUpperCase()}!`, small: r.text, sec: 1.8 }; }
    case 'shore': { const r = RIDES[nextRide(g)]; return { big: g.terrain === 'water' ? '🌊 RA TỚI BIỂN!' : '🛣️ VÀO ĐẤT LIỀN!', small: `Bấm nút ${r.emoji} hoặc phím T để hóa ${r.name.toLowerCase()}`, sec: 2.2 }; }
    case 'core': return { big: '🔷 LÕI BIẾN HÌNH TỚI RỒI!', small: `Bay vào cột sáng xanh để lên cấp ${formAfter(g.level, g.cores + 1)}`, sec: 2.6 };
    case 'heart': return { big: '💖 +2 tim', sec: 1.4 };
    case 'mom': return { big: '👩 Mẹ lên máy bay!', small: `“Mẹ bay cùng ${who} nhé!” — mẹ đi cùng ${RIDE_SEC} giây, hồi 1 tim mỗi ${MOM_EVERY} giây`, sec: 3.2 };
    case 'dad': return { big: '👨 Ba lên máy bay!', small: `“Để ba bắn phụ ${who}!” — ba đi cùng ${RIDE_SEC} giây, tự ngắm bắn thêm`, sec: 3.2 };
    case 'care': return { big: '💗 Mẹ hồi cho con 1 tim', sec: 1.4 };
    case 'bye': return { big: e.n ? '👨 Ba nhảy dù về nhé!' : '👩 Mẹ nhảy dù về nhé!', small: 'Lát nữa bay ngang nhớ đón lại', sec: 2.2 };
    case 'ammo': return { big: `📦 +${e.n} tên lửa tầm nhiệt`, sec: 1.2 };
    case 'empty': return { big: '🚫 HẾT TÊN LỬA!', small: 'Tìm thùng ĐẠN màu xanh, súng thẳng vẫn bắn thoải mái', sec: 1.4 };
    case 'portal': return { big: '🌌 CỔNG NGÂN HÀ MỞ RA!', small: 'Ngồi vững nhé, ta bay ra ngoài vũ trụ', sec: 3 };
    case 'planet': { const p = PLANETS[e.n] ?? MILKY_WAY; return { big: `${p.emoji} ${p.name}`, small: p.fact, sec: 6.5 }; }
    case 'tourend': return { big: '🌤️ Về lại bầu trời', small: 'Trùm của chặng này đang chờ đó!', sec: 2.5 };
    case 'warn': if (g.fight?.boss) return { big: `☠️ ${g.fight.last ? 'TRÙM CUỐI' : 'TRÙM GIỮA'}: ${g.fight.name.toUpperCase()}!`, small: 'Tránh vệt sáng nhấp nháy trước khi nó bùng cháy', sec: 3.5 }; else { const f = FOES[FOE_ORDER[e.n]]; return { big: `⚠️ ${f.emoji} ${f.name.toUpperCase()}!`, small: 'Súng tự bắn: lái cho tâm ngắm trùng mục tiêu', sec: 3 }; }
    case 'rage': return { big: `🔥 ${(g.fight?.name ?? 'Trùm').toUpperCase()} NỔI GIẬN!`, small: 'Nó đánh nhanh hơn và có chiêu mới', sec: 2.4 };
    case 'power': return { big: '💥 TUYỆT CHIÊU SẴN SÀNG!', small: 'Bấm nút 💥 hoặc phím X', sec: 2 };
    case 'blast': return { big: '💥 MƯA TÊN LỬA!', sec: 1.4 };
    case 'win': return { big: '🏆 HẠ TRÙM CUỐI!', small: '🏁 Cổng đích ngay phía trước, lao qua nào!', sec: 2.9 };
    case 'finish': return { big: '🏁 VỀ ĐÍCH! 🏁', small: `Hoàn thành chặng ${g.level + 1}: ${LEVELS[g.level].name}`, sec: 3.4 };
    case 'cleared': return { big: '🏅 HẠ GỤC! +200', small: `Đã đánh bại ${FOES[FOE_ORDER[e.n]].name}`, sec: 2.4 };
    case 'half': return { big: '🏅 HẠ TRÙM GIỮA! +2 ❤️', small: `Còn trùm cuối: ${LEVELS[g.level].boss.name}`, sec: 3 };
    case 'escaped': return { big: `${FOES[FOE_ORDER[e.n]].emoji} Kẻ địch bỏ chạy!`, small: 'Tâm ngắm chuyển vàng là bắn trúng đấy', sec: 2.4 };
    default: return null;
  }
}
const SOUND: Partial<Record<Ev['t'], () => void>> = {
  star: sfx.coin, boost: sfx.power, morph: sfx.morph, shift: sfx.shift, ride: sfx.unleash, form: sfx.unleash, heart: sfx.correct, care: sfx.correct, ammo: sfx.power, empty: sfx.wrong, bye: sfx.magic, mom: sfx.goal, dad: sfx.goal, portal: sfx.magic, planet: sfx.magic, warn: sfx.alarm,
  foehit: sfx.thud, foedown: sfx.boom, cleared: () => { sfx.goal(); sfx.cheer(); }, boom: sfx.boom, hit: sfx.wrong, fire: sfx.missile, gun: sfx.gun,
  rage: sfx.alarm, power: sfx.magic, blast: () => { sfx.boom(); sfx.power(); }, roll: sfx.whoosh, loop: sfx.loop, shield: sfx.shield, zap: sfx.zap, block: sfx.post, burn: sfx.laser, win: () => { sfx.boom(); sfx.alarm(); }, finish: () => { sfx.goal(); sfx.cheer(); sfx.unleash(); },
};

function Album({ seen }: { seen: number[] }) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
      {PLANETS.map((p, i) => (
        <div key={p.name} className={`flex flex-col items-center rounded-xl p-1.5 text-center ${seen.includes(i) ? 'bg-indigo-100' : 'bg-gray-100 opacity-60'}`}>
          <span className="text-2xl">{seen.includes(i) ? p.emoji : '❔'}</span>
          <span className="text-[10.5px] font-black leading-tight">{seen.includes(i) ? p.name : 'Chưa tới'}</span>
        </div>
      ))}
    </div>
  );
}

/** pilot = who is signed in. preview = parent view: no time limit, nothing is spent or saved. */
export default function SkyGame({ pilot, preview = false }: { pilot: string; preview?: boolean }) {
  const [stage, setStage] = useState<Stage>('menu');
  const [paused, setPaused] = useState(false);
  const [best, setBest] = useState(0);
  const [album, setAlbum] = useState<number[]>([]);
  const [planeId, setPlaneId] = useState(PLANES[0].id);
  const [photos, setPhotos] = useState<Record<string, string> | null>(null);
  const [progress, setProgress] = useState<Progress>({ rate: LEVELS.map(() => 0), at: null });
  const [level, setLevel] = useState(0);
  const [touch, setTouch] = useState(false);
  const [full, setFull] = useState(false);
  const wantFull = useRef<boolean | null>(null); // the last choice, kept for the next flight; phones start full
  const [hud, setHud] = useState<Hud>(() => hudOf(newSky()));
  const [note, setNote] = useState<Note | null>(null);
  const [planet, setPlanet] = useState<Note | null>(null); // on its own line, so a space fight cannot wipe the fact
  const [result, setResult] = useState<Result | null>(null);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const gift = useParentGift(preview);
  const hostRef = useRef<HTMLDivElement>(null);
  const keys = useRef({ left: false, right: false, up: false, down: false, missile: false, roll: false, loop: false, shield: false, zap: false, blast: false, shift: false, ax: 0, ay: 0 });
  const pausedRef = useRef(false);
  const timeUp = useRef(false);
  const secondsLeft = usePlayClock(stage === 'play' && !paused, preview, gift);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage / matchMedia are only readable after mount */
    setBest(loadBest()); setAlbum(loadAlbum());
    try { setPlaneId(planeById(localStorage.getItem(PLANE_KEY)).id); } catch { /* storage blocked */ }
    const mine = preview ? { rate: LEVELS.map(() => 0), at: null } : loadProgress(pilot), next = mine.rate.indexOf(0);
    setProgress(mine); setLevel(mine.at?.level ?? (next < 0 ? 0 : next));
    setPhotos(planePhotos(PLANES.map((plane) => ({ plane, tier: 0 }))));
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [pilot, preview]);
  // the chosen plane's three upgrades, photographed when first picked
  useEffect(() => {
    const mine = planeById(planeId), shots = planePhotos([...[1, 2, 3].map((tier) => ({ plane: mine, tier })), ...(['boat', 'car', 'robot'] as const).map((r) => ({ plane: mine, tier: 1, key: `${mine.id}-${r}`, make: () => buildRide(r, 1, mine) }))]);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs a WebGL context, so only after mount
    if (shots) setPhotos((p) => ({ ...p, ...shots }));
  }, [planeId]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { timeUp.current = secondsLeft !== null && secondsLeft <= 0; }, [secondsLeft]);
  usePauseWhenHidden(stage === 'play', useCallback(() => setPaused(true), []));

  // flight loop: fixed 60 Hz simulation, drawn every animation frame
  useEffect(() => {
    if (stage !== 'play' || !hostRef.current) return;
    let scene: ReturnType<typeof createSky>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known once a WebGL context is requested
    try { scene = createSky(hostRef.current, planeById(planeId), pilot, level); } catch { setStage('nogl'); return; }
    const mine = loadProgress(pilot), g = newSky(loadAlbum(), planeById(planeId), level, !preview && mine.at?.level === level ? mine.at.wave : 0), k = keys.current;
    if (g.wave) g.hits = mine.at!.hits; // no washing off hits by leaving and coming back
    Object.assign(k, { left: false, right: false, up: false, down: false, missile: false, roll: false, loop: false, shield: false, zap: false, blast: false, shift: false, ax: 0, ay: 0 });
    const keep = (p: Progress) => { if (preview) return; save(progressKey(pilot), JSON.stringify(p)); setProgress(p); };
    let last = performance.now(), acc = 0, raf = 0, hudT = 0, noteT = 0, planetT = 0, noteId = 0, crash = 0;
    const finish = () => {
      const newBest = !preview && g.score > loadBest();
      if (newBest) { save(BEST_KEY, String(g.score)); setBest(g.score); }
      if (g.done) keep({ rate: mine.rate.map((r, i) => (i === level ? Math.max(r, rating(g)) : r)), at: null });
      else if (g.over) keep({ ...mine, at: null });
      setResult({ level, rating: g.done ? rating(g) : 0, hits: g.hits, score: g.score, stars: g.stars, downed: g.downed, best: newBest, crashed: g.over, planets: g.visited });
      setStage('result');
    };
    noteT = 3; setNote({ id: ++noteId, big: `${LEVELS[level].emoji} CHẶNG ${level + 1}: ${LEVELS[level].name}`, small: g.wave ? `Bay tiếp từ đợt ${g.wave + 1}` : LEVELS[level].blurb, sec: 3 });
    let hint = true; // tell the child once what the ground is good for
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (pausedRef.current) { acc = 0; return; }
      acc += dt * (g.win > 2.7 ? 0.35 : 1); // the boss falls in slow motion
      const seen: Ev[] = [];
      while (acc >= DT) {
        step(g, { dx: k.ax || +k.right - +k.left, dy: k.ay || +k.up - +k.down, missile: k.missile, roll: k.roll, loop: k.loop, shield: k.shield, zap: k.zap, blast: k.blast, shift: k.shift });
        acc -= DT; seen.push(...g.ev);
        k.missile = k.roll = k.loop = k.shield = k.zap = k.blast = k.shift = false; // a press counts once, even one shorter than a frame
      }
      for (const e of seen) {
        if (e.t !== 'gun' || g.foes.length) SOUND[e.t]?.(); // the cannon never stops, its rattle would
        const n = noteFor(e, preview ? 'con' : pilot, g);
        if (n && e.t === 'planet') { planetT = n.sec; setPlanet({ ...n, id: ++noteId }); }
        else if (n && !(e.t === 'ammo' && noteT > 0)) { noteT = n.sec; setNote({ ...n, id: ++noteId }); }
        if ((e.t === 'cleared' || e.t === 'escaped') && !g.tour && !g.win) keep({ ...mine, at: { level, wave: g.wave, hits: g.hits } }); // leaving now loses nothing
        if (e.t === 'planet' && !preview) { save(ALBUM_KEY, JSON.stringify(g.visited)); setAlbum([...g.visited]); }
      }
      if (g.ride !== 'plane') hint = false;
      if (hint && g.cores && !g.morph && noteT <= 0 && !g.tour) { hint = false; noteT = 4; const r = RIDES[nextRide(g)]; setNote({ id: ++noteId, big: `${r.emoji} ${g.terrain === 'water' ? 'BÊN DƯỚI LÀ BIỂN' : 'BÊN DƯỚI LÀ MẶT ĐẤT'}!`, small: `Bấm nút ${r.emoji} Đổi dạng hoặc phím T để hóa ${r.name.toLowerCase()}`, sec: 4 }); }
      if (noteT > 0 && (noteT -= dt) <= 0) setNote(null);
      if (planetT > 0 && (planetT -= dt) <= 0) setPlanet(null);
      if ((hudT -= dt) <= 0) { hudT = 0.1; setHud(hudOf(g)); }
      g.ev = seen; scene.render(g, dt); g.ev = [];
      // Out of play time: the fight or the galaxy trip under way may finish, then the plane lands.
      if (g.over ? (crash += dt) > 1.2 : g.done || (timeUp.current && !g.fight && !g.tour && !g.win)) finish();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); scene.dispose(); setNote(null); setPlanet(null); };
  }, [stage, preview, planeId, pilot, level]);

  /** The game covers the page by itself; the browser's own full screen comes on top where there is one (not on iPhone). */
  const goFull = useCallback((on: boolean) => {
    wantFull.current = on; setFull(on);
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);
  useEffect(() => {
    if (stage !== 'play') return;
    // Esc leaves full screen on a computer. A tablet can drop out from a swipe while steering, so there the game stays large.
    const onChange = () => { if (!document.fullscreenElement && !touch) { wantFull.current = false; setFull(false); } };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange); setFull(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [stage, touch]);
  useEffect(() => {
    if (!full) return;
    const was = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = was; };
  }, [full]);

  const press = useCallback((key: SkillId) => { keys.current[key] = true; }, []); // the flight loop lets go of it itself

  // keyboard
  useEffect(() => {
    if (stage !== 'play') return;
    const map: Record<string, 'left' | 'right' | 'up' | 'down' | SkillId> = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ...Object.fromEntries(SKILLS.map((s) => [s.code, s.id])),
    };
    const on = (v: boolean) => (e: KeyboardEvent) => {
      if (v && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) { setPaused((p) => !p); return; }
      if (v && !e.repeat && e.code === 'KeyM') { goFull(!wantFull.current); return; }
      const key = map[e.code];
      if (!key) return;
      e.preventDefault(); if (e.repeat) return;
      if (key === 'left' || key === 'right' || key === 'up' || key === 'down') keys.current[key] = v; else if (v) press(key);
    };
    const down = on(true), up = on(false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [stage, goFull, press]);

  const moveStick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / (R * 0.7), y = (e.clientY - r.top - R) / (R * 0.7);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    keys.current.ax = l < 0.15 ? 0 : x; keys.current.ay = l < 0.15 ? 0 : -y;
    setStick({ x, y });
  };
  const endStick = () => { keys.current.ax = keys.current.ay = 0; setStick({ x: 0, y: 0 }); };
  const hold = (key: SkillId) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); press(key); },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const pickPlane = (id: string) => { setPlaneId(id); save(PLANE_KEY, id); };
  const plane = planeById(planeId);

  const open = (i: number) => preview || i === 0 || progress.rate[i - 1] > 0;
  const lv = LEVELS[level];

  const start = () => {
    if (!preview && getCredit() <= 0) { setStage('over'); return; }
    setResult(null); setPaused(false); setStage('play');
    if (wantFull.current ?? touch) goFull(true); // inside the tap, or the browser refuses
  };

  if (secondsLeft === null) return <p className="text-center font-semibold text-gray-500">Đang tải…</p>;
  const clock = clockText(secondsLeft);

  if (stage === 'nogl') {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">
        <h2 className="mb-2 text-2xl font-black">🛩️ Máy này chưa bay được</h2>
        <p className="mb-5 font-semibold text-gray-600">Trình duyệt đang tắt hoặc không hỗ trợ đồ họa 3D (WebGL). Con chơi đá bóng hoặc đổi sang máy khác nhé — giờ chơi vẫn còn nguyên.</p>
        <Link href={preview ? '/phu-huynh/games/football' : '/child/games/football'} className="rounded-full bg-green-500 px-6 py-3 font-bold text-white shadow-lg">⚽ Chơi đá bóng</Link>
      </div>
    );
  }

  if (stage === 'over' || (secondsLeft <= 0 && stage === 'menu')) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-10 text-center shadow-xl">
        <h2 className="mb-2 text-2xl font-bold text-blue-700">⏱️ Hết nhiên liệu rồi!</h2>
        <p className="mb-6 font-semibold text-gray-600">Hạ gục một bài toán mới để đổ đầy bình (đúng hết: 7 phút, càng ít sai càng nhiều phút) nhé. Bộ sưu tập hành tinh vẫn được lưu lại!</p>
        <Link href="/mathfun" className="rounded-full bg-blue-600 px-8 py-3 text-lg font-bold text-white shadow-lg">🗺️ Đi làm toán</Link>
      </div>
    );
  }

  if (stage === 'result' && result) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center shadow-xl">
        <div className="text-6xl">{result.rating ? '🏆' : result.crashed ? '🪂' : '🛬'}</div>
        <h2 className="text-2xl font-black">{result.rating ? `QUA CHẶNG ${result.level + 1}!` : result.crashed ? `${LEVELS[result.level].boss.name} vẫn đang chờ con!` : 'Hạ cánh an toàn!'}</h2>
        {result.rating > 0 && <Rate n={result.rating} big />}
        <p className="text-sm font-bold text-gray-500">
          {result.rating ? `Trúng đòn ${result.hits} lần. ${result.rating < 3 ? `Muốn 3 sao: trúng không quá ${STAR3_HITS} lần (2 sao: ${STAR2_HITS} lần).` : 'Bay hoàn hảo!'}`
            : result.crashed ? 'Mẹo: 🌀 Lộn xoắn (phím C) và 💫 Nhào lộn (phím V) giúp con xuyên qua đạn.' : 'Hết giờ chơi — lần sau con bay tiếp đúng đợt này, không mất gì cả.'}
        </p>
        {result.best && <p className="rounded-full bg-[#ffb01f] px-4 py-1 font-black">🎉 Kỷ lục điểm mới!</p>}
        <p className="text-5xl font-black tabular-nums text-blue-700">{result.score.toLocaleString('vi-VN')}</p>
        <p className="font-semibold text-gray-600">⭐ {result.stars} sao · 💥 hạ {result.downed} kẻ địch{!preview && <> · kỷ lục {best.toLocaleString('vi-VN')}</>}</p>
        <p className="text-sm font-black">Hành tinh đã ghé thăm: {result.planets.length}/{PLANETS.length}</p>
        <Album seen={result.planets} />
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <button onClick={start} className="rounded-full bg-blue-600 px-6 py-3 font-bold text-white shadow-lg">{secondsLeft <= 0 ? '⏱️ Hết giờ chơi' : result.rating ? '↻ Bay lại chặng này' : '▶ Bay lại'}</button>
          {result.rating > 0 && result.level < LEVELS.length - 1 && secondsLeft > 0 && (
            <button onClick={() => { setLevel(result.level + 1); start(); }} className="rounded-full bg-[#ffb01f] px-6 py-3 font-black text-[#171c33] shadow-lg">▶ Chặng {result.level + 2}: {LEVELS[result.level + 1].name}</button>
          )}
          <button onClick={() => setStage('menu')} className="rounded-full bg-gray-100 px-6 py-3 font-bold text-gray-700">Về sân bay</button>
        </div>
        {!preview && <p className="text-sm font-bold text-gray-500">⏱️ Giờ chơi còn {clock}</p>}
      </div>
    );
  }

  if (stage === 'menu') {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <div className="overflow-hidden rounded-2xl p-5 text-center text-white shadow-xl [text-shadow:0_2px_4px_rgba(10,8,30,.6)]" style={{ background: `linear-gradient(${lv.card[0]}, ${lv.card[1]})` }}>
          <h2 className="text-3xl font-black">Phi công bầu trời</h2>
          <p className="mt-1 text-sm font-bold">{!preview && <>⏱️ Giờ chơi còn {clock} · </>}🏆 Kỷ lục {best.toLocaleString('vi-VN')}</p>
          {gift > 0 && <p className="mx-auto mt-2 w-fit rounded-full bg-[#ffb01f] px-4 py-1 font-black text-[#171c33]">🎁 Ba mẹ tặng {pilot} {gift / 60} phút chơi!</p>}
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL drawn on this device */}
          {photos ? <img src={photos[plane.id]} alt={plane.name} className="mx-auto aspect-[3/2] w-full max-w-md object-contain" /> : <div className="py-8 text-7xl">{plane.emoji}</div>}
          {photos && (
            <div className="mx-auto mb-3 grid max-w-lg grid-cols-3 gap-2">
              {[1, 2, 3].map((n) => (
                <div key={n} className="rounded-xl bg-black/30 p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a data URL drawn on this device */}
                  {photos[`${plane.id}-${n}`] && <img src={photos[`${plane.id}-${n}`]} alt="" className="aspect-[3/2] w-full object-contain" />}
                  <p className="text-xs font-black">Cấp {n} · {FORMS[n].name}</p>{n > topForm(level) && <p className="text-[11px] font-bold text-[#ffd98a]">Có từ chặng 3</p>}
                </div>
              ))}
            </div>
          )}
          <p className="text-2xl font-black">{lv.emoji} Chặng {level + 1}: {lv.name}</p>
          <p className="font-semibold">{lv.blurb} · 2 trùm: {FOES[lv.mid.kind].emoji} {lv.mid.name}, {FOES[lv.boss.kind].emoji} {lv.boss.name}</p>
            <div className="mx-auto mt-2 flex w-fit max-w-full items-center gap-3 rounded-xl bg-black/30 px-3 py-1.5">
              <span className="text-left text-sm font-black">{lv.ground === 'water' ? '🌊 Map biển' : lv.ground === 'land' ? '🛣️ Map mặt đất' : '🌊🛣️ Biển xen đất liền'}<br /><span className="text-[#ffd98a]">Đổi dạng giữa trận:</span></span>
              {shapesOf(level).map((r) => (
                <span key={r} className="text-center text-xs font-black">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a data URL drawn on this device */}
                  {photos?.[`${plane.id}-${r}`] ? <img src={photos[`${plane.id}-${r}`]} alt="" className="aspect-[3/2] w-16 object-contain sm:w-28" /> : <span className="block text-4xl">{RIDES[r].emoji}</span>}
                  {RIDES[r].emoji} {RIDES[r].name}
                </span>
              ))}
            </div>
          {progress.at?.level === level && <p className="text-sm font-black">⏯️ Bay tiếp từ đợt {progress.at.wave + 1}</p>}
          <button onClick={start} className="mt-3 rounded-full bg-[#ffb01f] px-10 py-3 text-lg font-black text-[#171c33] shadow-lg">▶ Cất cánh với {plane.name}</button>
        </div>

        <div>
          <p className="mb-2 text-center text-lg font-black">🗺️ Chiến dịch 10 chặng · {progress.rate.reduce((a, b) => a + b, 0)}/{LEVELS.length * 3} ⭐</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Chọn chặng">
            {LEVELS.map((l, i) => (
              <button key={l.name} disabled={!open(i)} onClick={() => setLevel(i)} aria-pressed={i === level}
                className={`flex min-h-32 flex-col items-center justify-between rounded-2xl border-4 p-2 text-center text-white [text-shadow:0_1px_3px_rgba(10,8,30,.8)] ${i === level ? 'border-[#ffb01f] shadow-lg' : 'border-white shadow'} disabled:opacity-60 disabled:grayscale`}
                style={{ background: `linear-gradient(${l.card[0]}, ${l.card[1]})` }}>
                <span className="text-xs font-black">CHẶNG {i + 1}</span>
                <span className="text-3xl">{open(i) ? l.emoji : '🔒'}</span>
                <span className="text-sm font-black leading-tight">{l.name}</span>
                <span className="text-[11px] font-black">{shapesOf(i).map((r) => RIDES[r].emoji).join(' ')}</span>
                {open(i) ? <Rate n={progress.rate[i]} /> : <span className="text-[11px] font-bold">Hạ trùm chặng {i} để mở</span>}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-center text-lg font-black">🛫 Phi công {pilot}, chọn máy bay nào</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Chọn máy bay">
            {PLANES.map((p) => (
              <button key={p.id} onClick={() => pickPlane(p.id)} aria-pressed={p.id === planeId}
                className={`flex flex-col items-center rounded-2xl border-4 bg-[#171c33] p-1.5 text-center text-white ${p.id === planeId ? 'border-[#ffb01f] shadow-lg' : 'border-[#2d3560] shadow'}`}>
                <span className="flex aspect-[3/2] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#27356e] via-[#6b4a86] to-[#d9774f] text-5xl">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a data URL drawn on this device */}
                  {photos ? <img src={photos[p.id]} alt="" className="h-full w-full object-contain" /> : p.emoji}
                </span>
                <span className="mt-1 text-sm font-black">{p.name}</span>
                <span className="mb-1 min-h-[2.4em] text-[11px] font-semibold leading-tight text-[#aeb8dc]">{p.blurb}</span>
                <Stat label="Tốc độ" n={p.spd} /><Stat label="Lượn" n={p.turn} /><Stat label="Sức bắn" n={p.load} />
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs font-semibold text-gray-500">Máy bay nào cũng có 9 điểm sức mạnh. Mỗi chiếc có 3 cấp biến hình riêng.</p>
        </div>

        <div className="rounded-xl bg-white p-3 shadow">
          <p className="mb-2 text-center text-lg font-black">🎮 {touch ? 'Chiêu thức' : 'Phím tắt và chiêu thức'}</p>
          {!touch && <KeyRow />}
          <div className="mt-2 grid grid-cols-1 gap-2 text-sm font-semibold text-gray-600 sm:grid-cols-2">
            {SKILLS.map((s) => <div key={s.id} className="flex gap-3 rounded-xl bg-gray-50 p-2"><span className="text-2xl">{s.emoji}</span><span><b className="text-gray-900">{s.name}</b> {!touch && <Key k={s.key} />}<br />{s.text}{s.every > 0 && ` Hồi ${String(s.every).replace('.', ',')} giây.`}</span></div>)}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 text-sm font-semibold text-gray-600 sm:grid-cols-2">
          {[
            ['🟠', 'Tăng tốc X2', `Nhanh gấp đôi, bất tử và nhân đôi điểm trong ${BOOST_SEC} giây.`],
            ['🔷', 'Lõi biến hình', 'Mỗi chặng có đúng 2 lõi trong cột sáng xanh: một lõi lúc cất cánh, một lõi sau trùm giữa. Chặng 1–2 lên cấp 1 rồi cấp 2, từ chặng 3 lên cấp 2 rồi cấp 3, giữ tới hết chặng.'],
            ['🔫', 'Súng bắn thẳng', 'Tự bắn liên tục, đạn bay thẳng theo tâm ngắm, không bao giờ hết. Mỗi cấp biến hình thêm một nòng và mạnh hơn.'],
            ['🚤', 'Đổi dạng theo địa hình', 'Chặng 2 là biển: hóa thuyền chiến. Chặng 3 là mặt đất: hóa siêu xe hoặc robot. Các chặng khác xen kẽ, qua bờ biển là tự đổi dạng. Các dạng này chạy sát mặt đất, pháo tự ngẩng lên bắn, con chỉ cần lái trái phải.'],
            ['🌌', 'Cổng Ngân Hà', 'Bay ra vũ trụ, mỗi chuyến ghé 4 hành tinh.'],
            ['👩', 'Đón mẹ', `Mẹ bay cùng ${RIDE_SEC} giây, hồi 1 tim mỗi ${MOM_EVERY} giây.`],
            ['👨', 'Đón ba', `Ba bay cùng ${RIDE_SEC} giây, tự ngắm bắn thêm khi có kẻ địch.`],
            ['📦', 'Thùng đạn', `Cất cánh với ${START_AMMO} tên lửa tầm nhiệt, để dành cho trùm! Mỗi thùng thêm ${CRATE} quả, mang tối đa ${MAX_AMMO}.`],
            ['💖', 'Trái tim', 'Hồi 2 tim. Né bom, thiên thạch và cầu lửa nhé.'],
            ['🔥', 'Chuỗi combo', 'Ăn sao và hạ địch liên tiếp mà không trúng đòn để nhân điểm tới x5.'],
          ].map(([icon, name, text]) => (
            <div key={name} className="flex gap-3 rounded-xl bg-white p-3 shadow"><span className="text-2xl">{icon}</span><span><b className="text-gray-900">{name}</b><br />{text}</span></div>
          ))}
        </div>

        <div className="rounded-xl bg-white p-3 text-sm font-semibold leading-relaxed text-gray-600 shadow">
          <p>🎯 Mỗi chặng có hai trùm: một ở giữa, một ở cuối, xen kẽ các đợt quái cách nhau khoảng 15 giây. Trùm còn nửa máu sẽ nổi giận. Lái cho tâm ngắm trùng mục tiêu, tâm ngắm chuyển vàng là bắn trúng. Vệt sáng nhấp nháy là chỗ laser sắp cháy: bay ra ngay!</p>
          {touch && <p>🕹️ <b>Cần lái</b> bên trái để bay · súng tự bắn liên tục · nút <b>🚀 TÊN LỬA</b> phóng tên lửa tầm nhiệt · hàng nút tròn là các chiêu. Xoay ngang máy để nhìn rộng hơn.</p>}
        </div>

        <div className="rounded-xl bg-white p-3 shadow">
          <p className="mb-2 text-center text-sm font-black">🌌 Bộ sưu tập hành tinh ({album.length}/{PLANETS.length})</p>
          <Album seen={album} />
        </div>
      </div>
    );
  }

  return (
    <div className={full ? 'fixed inset-0 z-[60] flex touch-none select-none flex-col bg-[#171c33] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]' : 'mx-auto flex w-full flex-col gap-2'}>
      <div className={`flex items-center justify-between gap-2 text-sm font-black ${full ? 'px-3 py-1 text-white' : 'rounded-xl bg-white px-4 py-1.5 shadow'}`}>
        <span>{lv.emoji} Chặng {level + 1} · ⏱️ {clock}{preview && ' (chơi thử)'}{secondsLeft <= 0 && ' · chuẩn bị hạ cánh'}</span>
        <span className="flex shrink-0 gap-2">
          <button onClick={() => goFull(!full)} className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-900">{full ? '✕ Thu nhỏ' : '⛶ Toàn màn hình'}</button>
          <button onClick={() => setPaused((p) => !p)} className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-900">{paused ? '▶ Tiếp' : '⏸ Dừng'}</button>
        </span>
      </div>
      <div className={`relative w-full select-none overflow-hidden bg-[#2350a8] ${full ? 'min-h-0 flex-1' : 'aspect-[4/5] rounded-xl border-4 border-white shadow-xl sm:aspect-video'}`}>
        <div ref={hostRef} className="absolute inset-0" data-testid="sky" />
        <div className={`pointer-events-none absolute inset-0 text-white [text-shadow:0_2px_4px_rgba(20,15,50,.65)] ${touch ? 'p-2' : 'p-3'}`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <Way pct={hud.way} fights={lv.fights} emoji={hud.ride === 'plane' ? plane.emoji : RIDES[hud.ride].emoji} small={touch} />
              <div className={`leading-none ${touch ? 'text-sm' : 'text-lg sm:text-2xl'}`} role="img" aria-label={`Còn ${hud.hp} trên ${MAX_HP} tim`}>{'❤️'.repeat(Math.max(0, hud.hp))}<span className="opacity-35 grayscale">{'❤️'.repeat(MAX_HP - Math.max(0, hud.hp))}</span></div>
              <div className="mt-1.5 w-fit rounded-lg bg-[#1f2048]/60 px-2 py-1">
              <div className={`font-black ${touch ? 'text-[11px] leading-tight' : 'text-sm sm:text-base'}`}>{hud.ride === 'plane' ? plane.emoji : RIDES[hud.ride].emoji} {plane.name}{hud.form > 0 && <span className="text-[#ffd23f]"> · CẤP {hud.form}</span>}</div>
              <div className={`font-black ${touch ? 'text-[11px] leading-tight' : 'text-sm sm:text-base'}`}>🧑‍✈️ {pilot}{hud.mom > 0 && ` · 👩 ${hud.mom}s`}{hud.dad > 0 && ` · 👨 ${hud.dad}s`}</div>
              </div>
              {hud.boost > 0 && <><div className="mt-1 text-sm font-black">⚡ X2</div><Bar pct={(hud.boost / BOOST_SEC) * 100} color="#ffb03d" /></>}
            </div>
            <div className="text-right">
              <div className={`font-black tabular-nums ${touch ? 'text-lg leading-none' : 'text-2xl sm:text-4xl'}`}>{hud.score.toLocaleString('vi-VN')}{hud.combo > 1 && <span className={`ml-2 text-[#ffd23f] ${touch ? 'text-sm' : 'text-lg sm:text-2xl'}`}>x{hud.combo}</span>}</div>
              <div className={`ml-auto w-fit rounded-lg px-2 py-0.5 font-black tabular-nums ${touch ? 'text-xs' : 'text-base sm:text-xl'} ${hud.ammo > 2 ? 'bg-[#1f2048]/60' : 'bg-[#d62418]'}`} aria-label={`Còn ${hud.ammo} tên lửa tầm nhiệt`}>
                🚀 {hud.ammo}/{MAX_AMMO}
              </div>
              <div className="mt-1 flex items-center justify-end gap-1 text-sm font-black" role="img" aria-label={`Tuyệt chiêu ${Math.floor((hud.power / POWER_MAX) * 100)}%`}>💥<Bar pct={(hud.power / POWER_MAX) * 100} color={hud.power >= POWER_MAX ? '#ffd23f' : '#ff7a4a'} /></div>
            </div>
          </div>
          {/* a phone keeps every message in one small stack at the top, clear of the flight */}
          <div className={`absolute inset-x-0 flex flex-col items-center gap-1 ${touch ? 'top-[92px] landscape:top-1.5' : 'top-[116px] sm:top-3'}`}>
            {hud.foe && (
              <div className={`text-center font-black ${touch ? 'w-1/2 max-w-60 text-[11px] leading-tight landscape:w-2/5' : 'w-3/5 max-w-sm text-sm'}`}>
                {hud.foe.emoji} {hud.foe.name}
                <div className={`overflow-hidden rounded-full border-white bg-black/40 ${touch ? 'h-1.5 border' : 'mt-1 h-3 border-2'}`}><div className="h-full bg-[#ff4d3d] transition-[width]" style={{ width: `${hud.foe.pct}%` }} /></div>
              </div>
            )}
            {touch && note && <NoteCard key={note.id} note={note} small />}
            {touch && planet && <NoteCard key={planet.id} note={planet} small />}
          </div>
          {!touch && planet && <div className="absolute inset-x-0 bottom-20 flex justify-center sm:bottom-24"><NoteCard key={planet.id} note={planet} /></div>}
          {!touch && note && <div className="absolute inset-x-0 top-[38%] flex justify-center sm:top-[24%]"><NoteCard key={note.id} note={note} /></div>}
        </div>
        {!paused && (
          <div className={`absolute inset-x-0 flex select-none justify-center gap-1 sm:gap-1.5 ${full && touch ? 'bottom-[150px] landscape:bottom-2 lg:gap-3' : 'bottom-2 sm:gap-3'}`}>
            {SKILLS.filter((s) => (!touch || s.id !== 'missile')).map((s) => {
              const left = (s.id === 'missile' && !hud.ammo) || (s.id === 'shift' && hud.tour) ? 1 : s.id === 'blast' ? 1 - hud.power / POWER_MAX : hud.cd[s.id] / s.every, ready = left <= 0;
              return (
                <button key={s.id} {...hold(s.id)} tabIndex={-1} aria-label={`${s.name}${touch ? '' : `, phím ${s.key}`}${ready ? '' : ', đang hồi'}`}
                  className={`relative h-12 w-12 touch-none rounded-full border-2 text-white shadow-lg sm:h-14 sm:w-14 md:h-16 md:w-16 ${ready ? (s.id === 'blast' ? 'border-white bg-[#ff7a1f] motion-safe:animate-pulse' : s.id === 'shift' ? 'border-white bg-[#0f9f7a]' : 'border-white bg-[#4b3aa8]') : 'border-white/50 bg-[#1f2048]/80'}`}>
                  {!ready && <span className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(#7a68e0aa ${(1 - left) * 360}deg, transparent 0)` }} />}
                  <span className={`relative block text-xl leading-none sm:text-2xl ${ready ? '' : 'opacity-60'}`}>{s.id === 'shift' ? RIDES[hud.next].emoji : s.emoji}</span>
                  <span className="relative block text-[8.5px] font-black leading-tight sm:text-[9.5px] [text-shadow:0_1px_2px_#0008]">{s.id === 'shield' ? 'Khiên' : s.id === 'shift' ? RIDES[hud.next].name : s.name}</span>
                  {s.id === 'missile' && <b className="absolute -bottom-1.5 -right-1 rounded-full bg-[#d62418] px-1.5 text-xs font-black tabular-nums text-white">{hud.ammo}</b>}
                  {!touch && <kbd className="absolute -right-1 -top-2 rounded-md border-b-2 border-gray-400 bg-white px-1.5 font-sans text-xs font-black text-[#171c33]">{s.key}</kbd>}
                </button>
              );
            })}
          </div>
        )}
        {paused && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/60 p-2 text-white">
            <p className="text-3xl font-black">⏸ TẠM DỪNG</p>
            {!preview && <p className="font-bold text-white/80">Đồng hồ đã dừng · giờ chơi còn {clock} được giữ lại</p>}
            {!touch && <div className="rounded-xl bg-white/90 p-2 text-gray-700"><KeyRow all /></div>}
            <button onClick={() => setPaused(false)} className="rounded-full bg-blue-600 px-6 py-2 font-bold shadow-lg">▶ Bay tiếp</button>
            <button onClick={() => { setPaused(false); setStage('menu'); }} className="rounded-full bg-white/20 px-6 py-2 font-bold">Về sân bay (giữ giờ chơi)</button>
          </div>
        )}
      </div>
      {!touch && !full && <div className="rounded-xl bg-white px-3 py-2 shadow"><KeyRow all /></div>}
      {touch && (
        <div className={full ? `pointer-events-none absolute inset-x-0 bottom-[calc(8px+env(safe-area-inset-bottom))] flex items-end justify-between px-3 opacity-85 *:pointer-events-auto ${paused ? 'hidden' : ''}` : 'flex select-none items-center justify-between gap-2 pl-2 pr-[72px] md:pr-2'}>{/* room for the chat bubble, bottom right on phones */}
          <div className="relative h-32 w-32 touch-none rounded-full bg-white/80 shadow-inner"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moveStick(e); }}
            onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') moveStick(e); }}
            onPointerUp={endStick} onPointerCancel={endStick}>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-blue-500 shadow-lg"
              style={{ transform: `translate(calc(-50% + ${stick.x * 34}px), calc(-50% + ${stick.y * 34}px))` }} />
          </div>
          <button className="h-28 w-28 shrink-0 touch-none rounded-full bg-[#ef4b3f] text-sm font-black text-white shadow-lg active:scale-95"
            {...hold('missile')}>
            <span className="block text-4xl">🚀</span>TÊN LỬA
          </button>
        </div>
      )}
    </div>
  );
}

function Key({ k }: { k: string }) {
  return <kbd className="inline-block min-w-6 rounded-md border border-b-[3px] border-gray-400 bg-white px-1.5 text-center font-sans text-xs font-black text-[#171c33]">{k}</kbd>;
}

/** Every key on one line; `all` adds the tricks. */
function KeyRow({ all = false }: { all?: boolean }) {
  const rows: [string[], string][] = [[['↑', '←', '↓', '→'], 'hoặc'], [['W', 'A', 'S', 'D'], 'Lái'], ...(all ? SKILLS.map((s): [string[], string] => [[s.key], s.name]) : []), [['M'], 'Toàn màn hình'], [['P'], 'Tạm dừng']];
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-bold text-gray-600">
      {rows.map(([ks, what]) => <span key={what} className="flex items-center gap-1">{ks.map((k) => <Key key={k} k={k} />)} {what}</span>)}
    </div>
  );
}

function Stat({ label, n }: { label: string; n: number }) {
  return (
    <span className="flex w-full items-center justify-between px-1 text-[10px] font-black text-[#c9d1ee]" aria-label={`${label} ${n} trên 5`}>
      {label}
      <span className="flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={`h-1.5 w-1.5 rounded-full ${i <= n ? 'bg-[#ffb01f]' : 'bg-white/15'}`} />)}</span>
    </span>
  );
}

function Rate({ n, big = false }: { n: number; big?: boolean }) {
  return <span className={big ? 'text-4xl' : 'text-sm'} role="img" aria-label={`${n} trên 3 sao`}>{[1, 2, 3].map((i) => <span key={i} className={i <= n ? '' : 'opacity-30 grayscale'}>⭐</span>)}</span>;
}

function NoteCard({ note, small = false }: { note: Note; small?: boolean }) {
  return (
    <div role="status" className={`w-fit bg-[#1f2048]/75 text-center motion-safe:animate-[sky-pop_.25s_ease-out] ${small ? 'max-w-[92%] rounded-lg px-2.5 py-1 leading-tight landscape:max-w-[46%]' : 'max-w-[88%] rounded-2xl px-5 py-2.5'}`}>
      <p className={`font-black ${small ? 'text-xs' : 'text-lg sm:text-2xl'}`}>{note.big}</p>
      {note.small && <p className={`font-bold ${small ? 'text-[11px]' : 'text-sm sm:text-base'}`}>{note.small}</p>}
    </div>
  );
}

/** How much of the level is flown: the plane on its way past two bosses to the flag. */
function Way({ pct, fights, emoji, small }: { pct: number; fights: { kind: keyof typeof FOES; boss?: unknown }[]; emoji: string; small: boolean }) {
  return (
    <div role="progressbar" aria-label="Tiến độ chặng" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={`flex items-center gap-1 font-black tabular-nums ${small ? 'mb-1 text-[11px]' : 'mb-2 text-sm'}`}>
      <div className={`relative rounded-full border border-white bg-black/40 ${small ? 'h-2 w-24' : 'h-3 w-44'}`}>
        <div className="h-full rounded-full bg-[#3ddc84] transition-[width] duration-300" style={{ width: `${pct}%` }} />
        {fights.map((f, i) => f.boss ? <span key={i} className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 leading-none ${pct >= ((i + 1) / fights.length) * 96 ? 'opacity-40 grayscale' : ''}`} style={{ left: `${((i + 0.5) / fights.length) * 96}%` }}>{FOES[f.kind].emoji}</span> : null)}
        <span className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 leading-none transition-[left] duration-300 ${small ? 'text-sm' : 'text-lg'}`} style={{ left: `${pct}%` }}>{emoji}</span>
      </div>
      <span className="ml-1 leading-none">🏁 {pct}%</span>
    </div>
  );
}

function Bar({ pct, color }: { pct: number; color: string }) {
  return <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-black/35"><div className="h-full" style={{ width: `${pct}%`, background: color }} /></div>;
}
