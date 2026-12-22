'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { sfx } from '@/lib/sfx';
import { addCredit, getCredit } from '@/lib/mathfun/footballCredit';
import { BOOST_SEC, DT, FOES, FOE_ORDER, FORMS, FORM_SEC, MAX_AMMO, MAX_HP, MILKY_WAY, MOM_EVERY, PLANETS, RIDE_SEC, crateSize, newSky, step, type Ev, type Sky } from '@/lib/sky/sim';
import { PLANES, planeById } from '@/lib/sky/planes';
import { planePhotos } from './skyPlanes';
import { clockText, usePauseWhenHidden, usePlayClock } from './playClock';
import { createSky } from './skyScene';

type Stage = 'menu' | 'play' | 'result' | 'over' | 'nogl';
interface Hud { hp: number; ammo: number; score: number; form: number; formT: number; boost: number; foe: { name: string; emoji: string; pct: number } | null; mom: number; dad: number }
interface Note { id: number; big: string; small?: string; sec: number }
interface Result { score: number; stars: number; downed: number; best: boolean; crashed: boolean; planets: number[] }

const BEST_KEY = 'sky_best_v1', ALBUM_KEY = 'sky_planets_v1', PLANE_KEY = 'sky_plane_v1';

function loadBest(): number { try { return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0); } catch { return 0; } }
function loadAlbum(): number[] {
  try {
    const a: unknown = JSON.parse(localStorage.getItem(ALBUM_KEY) ?? '[]');
    return Array.isArray(a) ? PLANETS.map((_, i) => i).filter((i) => a.includes(i)) : [];
  } catch { return []; }
}
const save = (key: string, v: string) => { try { localStorage.setItem(key, v); } catch { /* storage blocked */ } };

const hudOf = (g: Sky): Hud => ({
  hp: g.hp, ammo: g.ammo, score: g.score, form: g.form, formT: g.formT, boost: g.boost, mom: Math.ceil(g.mom), dad: Math.ceil(g.dad),
  foe: g.fight ? { name: FOES[g.fight.kind].name, emoji: FOES[g.fight.kind].emoji, pct: (g.foes.reduce((a, f) => a + f.hp, 0) / g.fight.maxHp) * 100 } : null,
});

/** What the pilot reads on screen when something big happens. */
function noteFor(e: Ev, who: string): Omit<Note, 'id'> | null {
  switch (e.t) {
    case 'boost': return { big: '⚡ TĂNG TỐC X2!', small: 'Bất tử và nhân đôi điểm — cứ húc thẳng!', sec: 2 };
    case 'form': return { big: `${FORMS[e.n].emoji} BIẾN HÌNH: ${FORMS[e.n].name.toUpperCase()}!`, small: `Bắn ${FORMS[e.n].missiles} tên lửa một lúc`, sec: 2.6 };
    case 'revert': return { big: '🛩️ Trở lại hình dạng ban đầu', small: 'Tìm lõi năng lượng xanh để biến hình tiếp', sec: 2 };
    case 'heart': return { big: '💖 +2 tim', sec: 1.4 };
    case 'mom': return { big: '👩 Mẹ lên máy bay!', small: `“Mẹ bay cùng ${who} nhé!” — mẹ đi cùng ${RIDE_SEC} giây, hồi 1 tim mỗi ${MOM_EVERY} giây`, sec: 3.2 };
    case 'dad': return { big: '👨 Ba lên máy bay!', small: `“Để ba bắn phụ ${who}!” — ba đi cùng ${RIDE_SEC} giây, tự bắn thêm tên lửa`, sec: 3.2 };
    case 'care': return { big: '💗 Mẹ hồi cho con 1 tim', sec: 1.4 };
    case 'bye': return { big: e.n ? '👨 Ba nhảy dù về nhé!' : '👩 Mẹ nhảy dù về nhé!', small: 'Lát nữa bay ngang nhớ đón lại', sec: 2.2 };
    case 'ammo': return { big: `📦 +${e.n} tên lửa`, sec: 1.2 };
    case 'empty': return { big: '🚫 HẾT ĐẠN!', small: 'Né đạn và tìm thùng ĐẠN màu xanh', sec: 1.4 };
    case 'portal': return { big: '🌌 CỔNG NGÂN HÀ MỞ RA!', small: 'Ngồi vững nhé, ta bay ra ngoài vũ trụ', sec: 3 };
    case 'planet': { const p = PLANETS[e.n] ?? MILKY_WAY; return { big: `${p.emoji} ${p.name}`, small: p.fact, sec: 6.5 }; }
    case 'tourend': return { big: '🌤️ Về lại bầu trời', small: 'Bầu trời đã đổi màu rồi kìa!', sec: 2.5 };
    case 'warn': { const f = FOES[FOE_ORDER[e.n]]; return { big: `⚠️ ${f.emoji} ${f.name.toUpperCase()}!`, small: 'Bấm TÊN LỬA — tên lửa tầm nhiệt tự đuổi theo', sec: 3 }; }
    case 'cleared': return { big: '🏅 HẠ GỤC! +200', small: `Đã đánh bại ${FOES[FOE_ORDER[e.n]].name}`, sec: 2.4 };
    case 'escaped': return { big: `${FOES[FOE_ORDER[e.n]].emoji} Kẻ địch bỏ chạy!`, small: 'Lần sau bắn nhiều tên lửa hơn nhé', sec: 2.4 };
    default: return null;
  }
}
const SOUND: Partial<Record<Ev['t'], () => void>> = {
  star: sfx.coin, boost: sfx.power, form: sfx.magic, heart: sfx.correct, care: sfx.correct, ammo: sfx.power, empty: sfx.wrong, bye: sfx.magic, mom: sfx.goal, dad: sfx.goal, portal: sfx.magic, planet: sfx.magic, warn: sfx.alarm,
  foehit: sfx.thud, foedown: sfx.boom, cleared: () => { sfx.goal(); sfx.cheer(); }, boom: sfx.boom, hit: sfx.wrong, fire: sfx.missile,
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
  const [touch, setTouch] = useState(false);
  const [hud, setHud] = useState<Hud>(() => hudOf(newSky()));
  const [note, setNote] = useState<Note | null>(null);
  const [planet, setPlanet] = useState<Note | null>(null); // on its own line, so a space fight cannot wipe the fact
  const [result, setResult] = useState<Result | null>(null);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [gift, setGift] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const keys = useRef({ left: false, right: false, up: false, down: false, fire: false, ax: 0, ay: 0 });
  const pausedRef = useRef(false);
  const timeUp = useRef(false);
  const secondsLeft = usePlayClock(stage === 'play' && !paused, preview, gift);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage / matchMedia are only readable after mount */
    setBest(loadBest()); setAlbum(loadAlbum());
    try { setPlaneId(planeById(localStorage.getItem(PLANE_KEY)).id); } catch { /* storage blocked */ }
    setPhotos(planePhotos());
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  // minutes from the parents: the server pays each child once
  useEffect(() => {
    if (preview) return;
    fetch('/api/games/gift', { method: 'POST' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.seconds > 0) { addCredit(d.seconds); setGift(d.seconds); }
    }).catch(() => { /* offline: claimed next time */ });
  }, [preview]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { timeUp.current = secondsLeft !== null && secondsLeft <= 0; }, [secondsLeft]);
  usePauseWhenHidden(stage === 'play', useCallback(() => setPaused(true), []));

  // flight loop: fixed 60 Hz simulation, drawn every animation frame
  useEffect(() => {
    if (stage !== 'play' || !hostRef.current) return;
    let scene: ReturnType<typeof createSky>;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known once a WebGL context is requested
    try { scene = createSky(hostRef.current, planeById(planeId), pilot); } catch { setStage('nogl'); return; }
    const g = newSky(loadAlbum(), planeById(planeId)), k = keys.current;
    Object.assign(k, { left: false, right: false, up: false, down: false, fire: false, ax: 0, ay: 0 });
    let last = performance.now(), acc = 0, raf = 0, hudT = 0, noteT = 0, planetT = 0, noteId = 0, crash = 0;
    const finish = () => {
      const newBest = !preview && g.score > loadBest();
      if (newBest) { save(BEST_KEY, String(g.score)); setBest(g.score); }
      setResult({ score: g.score, stars: g.stars, downed: g.downed, best: newBest, crashed: g.over, planets: g.visited });
      setStage('result');
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (pausedRef.current) { acc = 0; return; }
      acc += dt;
      const seen: Ev[] = [];
      while (acc >= DT) {
        step(g, { dx: k.ax || +k.right - +k.left, dy: k.ay || +k.up - +k.down, fire: k.fire });
        acc -= DT; seen.push(...g.ev);
      }
      for (const e of seen) {
        SOUND[e.t]?.();
        const n = noteFor(e, preview ? 'con' : pilot);
        if (n && e.t === 'planet') { planetT = n.sec; setPlanet({ ...n, id: ++noteId }); }
        else if (n && !(e.t === 'ammo' && noteT > 0)) { noteT = n.sec; setNote({ ...n, id: ++noteId }); }
        if (e.t === 'planet' && !preview) { save(ALBUM_KEY, JSON.stringify(g.visited)); setAlbum([...g.visited]); }
      }
      if (noteT > 0 && (noteT -= dt) <= 0) setNote(null);
      if (planetT > 0 && (planetT -= dt) <= 0) setPlanet(null);
      if ((hudT -= dt) <= 0) { hudT = 0.1; setHud(hudOf(g)); }
      g.ev = seen; scene.render(g, dt); g.ev = [];
      // Out of play time: the fight or the galaxy trip under way may finish, then the plane lands.
      if (g.over ? (crash += dt) > 1.2 : timeUp.current && !g.fight && !g.tour) finish();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); scene.dispose(); setNote(null); setPlanet(null); };
  }, [stage, preview, planeId, pilot]);

  // keyboard
  useEffect(() => {
    if (stage !== 'play') return;
    const map: Record<string, 'left' | 'right' | 'up' | 'down' | 'fire'> = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'fire', KeyX: 'fire',
    };
    const on = (v: boolean) => (e: KeyboardEvent) => {
      if (v && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) { setPaused((p) => !p); return; }
      const key = map[e.code];
      if (!key) return;
      e.preventDefault(); keys.current[key] = v;
    };
    const down = on(true), up = on(false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [stage]);

  const moveStick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / (R * 0.7), y = (e.clientY - r.top - R) / (R * 0.7);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    keys.current.ax = l < 0.15 ? 0 : x; keys.current.ay = l < 0.15 ? 0 : -y;
    setStick({ x, y });
  };
  const endStick = () => { keys.current.ax = keys.current.ay = 0; setStick({ x: 0, y: 0 }); };
  const release = () => { keys.current.fire = false; };

  const pickPlane = (id: string) => { setPlaneId(id); save(PLANE_KEY, id); };
  const plane = planeById(planeId);

  const start = () => {
    if (!preview && getCredit() <= 0) { setStage('over'); return; }
    setResult(null); setPaused(false); setStage('play');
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
        <div className="text-6xl">{result.best ? '🏆' : result.crashed ? '🪂' : '🛬'}</div>
        <h2 className="text-2xl font-black">{result.best ? 'KỶ LỤC MỚI!' : result.crashed ? 'Nhảy dù an toàn!' : 'Hạ cánh an toàn!'}</h2>
        <p className="text-5xl font-black tabular-nums text-blue-700">{result.score.toLocaleString('vi-VN')}</p>
        <p className="font-semibold text-gray-600">⭐ {result.stars} sao · 💥 hạ {result.downed} kẻ địch{!preview && <> · kỷ lục {best.toLocaleString('vi-VN')}</>}</p>
        <p className="text-sm font-black">Hành tinh đã ghé thăm: {result.planets.length}/{PLANETS.length}</p>
        <Album seen={result.planets} />
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <button onClick={start} className="rounded-full bg-blue-600 px-6 py-3 font-bold text-white shadow-lg">{secondsLeft <= 0 ? '⏱️ Hết giờ chơi' : '▶ Bay tiếp'}</button>
          <button onClick={() => setStage('menu')} className="rounded-full bg-gray-100 px-6 py-3 font-bold text-gray-700">Về sân bay</button>
        </div>
        {!preview && <p className="text-sm font-bold text-gray-500">⏱️ Giờ chơi còn {clock}</p>}
      </div>
    );
  }

  if (stage === 'menu') {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-[#141b3d] via-[#53397a] to-[#d9774f] p-5 text-center text-white shadow-xl">
          <h2 className="text-3xl font-black">Phi công bầu trời</h2>
          <p className="mt-1 text-sm font-bold">{!preview && <>⏱️ Giờ chơi còn {clock} · </>}🏆 Kỷ lục {best.toLocaleString('vi-VN')}</p>
          {gift > 0 && <p className="mx-auto mt-2 w-fit rounded-full bg-[#ffb01f] px-4 py-1 font-black text-[#171c33]">🎁 Ba mẹ tặng {pilot} {gift / 60} phút chơi!</p>}
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URL drawn on this device */}
          {photos ? <img src={photos[plane.id]} alt={plane.name} className="mx-auto aspect-[3/2] w-full max-w-md object-contain" /> : <div className="py-8 text-7xl">{plane.emoji}</div>}
          <p className="text-2xl font-black">{plane.name}</p>
          <p className="font-semibold">{plane.blurb}</p>
          <button onClick={start} className="mt-3 rounded-full bg-[#ffb01f] px-10 py-3 text-lg font-black text-[#171c33] shadow-lg">▶ Cất cánh với {plane.name}</button>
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
                <Stat label="Tốc độ" n={p.spd} /><Stat label="Lượn" n={p.turn} /><Stat label="Tiếp đạn" n={p.load} />
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-xs font-semibold text-gray-500">Máy bay nào cũng có 9 điểm sức mạnh. Khi biến hình, phản lực và tàu vũ trụ sẽ mang màu máy bay con chọn.</p>
        </div>

        <div className="grid grid-cols-1 gap-2 text-sm font-semibold text-gray-600 sm:grid-cols-2">
          {[
            ['🟠', 'Tăng tốc X2', `Nhanh gấp đôi, bất tử và nhân đôi điểm trong ${BOOST_SEC} giây.`],
            ['🔷', 'Lõi năng lượng', 'Biến thành phản lực ✈️, nhặt thêm một lõi nữa thành tàu vũ trụ 🚀.'],
            ['🌀', 'Cổng Ngân Hà', 'Bay ra vũ trụ, mỗi chuyến ghé 4 hành tinh.'],
            ['👩', 'Đón mẹ', `Mẹ bay cùng ${RIDE_SEC} giây, hồi 1 tim mỗi ${MOM_EVERY} giây.`],
            ['👨', 'Đón ba', `Ba bay cùng ${RIDE_SEC} giây, tự bắn thêm tên lửa khi có kẻ địch.`],
            ['📦', 'Thùng đạn', `Con chỉ có ${MAX_AMMO} tên lửa, đừng bắn phí! Nhặt thùng được thêm ${crateSize(plane.load)} viên.`],
            ['💖', 'Trái tim', 'Hồi 2 tim. Né khinh khí cầu mang bom và cầu lửa nhé.'],
          ].map(([icon, name, text]) => (
            <div key={name} className="flex gap-3 rounded-xl bg-white p-3 shadow"><span className="text-2xl">{icon}</span><span><b className="text-gray-900">{name}</b><br />{text}</span></div>
          ))}
        </div>

        <div className="rounded-xl bg-white p-3 text-sm font-semibold leading-relaxed text-gray-600 shadow">
          <p>🎯 Cứ khoảng 15 giây lại có kẻ địch: 🦖 khủng long bay, 🐙 bạch tuộc khổng lồ, 🐉 rồng, 🛸 người ngoài hành tinh, 👾 quái vật mây. Ngoài dải Ngân Hà cũng có! Tên lửa tầm nhiệt tự đuổi theo mục tiêu có vòng đỏ.</p>
          <p>🕹️ {touch ? <><b>Cần lái</b> bên trái để bay · nút <b>🚀 TÊN LỬA</b> để bắn.</> : <><b>Mũi tên / WASD</b> để bay · <b>Space</b> bắn tên lửa · <b>P</b> tạm dừng.</>}</p>
        </div>

        <div className="rounded-xl bg-white p-3 shadow">
          <p className="mb-2 text-center text-sm font-black">🌌 Bộ sưu tập hành tinh ({album.length}/{PLANETS.length})</p>
          <Album seen={album} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full flex-col gap-2">
      <div className="flex items-center justify-between rounded-xl bg-white px-4 py-1.5 text-sm font-black shadow">
        <span>⏱️ {clock}{preview && ' (chơi thử)'}{secondsLeft <= 0 && ' · chuẩn bị hạ cánh'}</span>
        <button onClick={() => setPaused((p) => !p)} className="rounded-lg bg-gray-100 px-3 py-1">{paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>
      </div>
      <div className="relative aspect-[4/5] w-full select-none overflow-hidden rounded-xl border-4 border-white bg-[#2350a8] shadow-xl sm:aspect-video">
        <div ref={hostRef} className="absolute inset-0" data-testid="sky" />
        <div className="pointer-events-none absolute inset-0 p-3 text-white [text-shadow:0_2px_4px_rgba(20,15,50,.65)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-lg leading-none sm:text-2xl" role="img" aria-label={`Còn ${hud.hp} trên ${MAX_HP} tim`}>{'❤️'.repeat(Math.max(0, hud.hp))}<span className="opacity-35 grayscale">{'❤️'.repeat(MAX_HP - Math.max(0, hud.hp))}</span></div>
              <div className="mt-1.5 w-fit rounded-lg bg-[#1f2048]/60 px-2 py-1">
              <div className="text-sm font-black sm:text-base">{hud.form ? `${FORMS[hud.form].emoji} ${FORMS[hud.form].name}` : `${plane.emoji} ${plane.name}`}</div>
              <div className="text-sm font-black sm:text-base">🧑‍✈️ {pilot}{hud.mom > 0 && ` · 👩 ${hud.mom}s`}{hud.dad > 0 && ` · 👨 ${hud.dad}s`}</div>
              {hud.form > 0 && <Bar pct={(hud.formT / FORM_SEC) * 100} color="#5ff2ff" />}
              </div>
              {hud.boost > 0 && <><div className="mt-1 text-sm font-black">⚡ X2</div><Bar pct={(hud.boost / BOOST_SEC) * 100} color="#ffb03d" /></>}
            </div>
            <div className="text-right">
              <div className="text-2xl font-black tabular-nums sm:text-4xl">{hud.score.toLocaleString('vi-VN')}</div>
              <div className={`ml-auto w-fit rounded-lg px-2 py-0.5 text-base font-black tabular-nums sm:text-xl ${hud.ammo > 5 ? 'bg-[#1f2048]/60' : 'bg-[#d62418]'}`} aria-label={`Còn ${hud.ammo} tên lửa`}>
                🚀 {hud.ammo}/{MAX_AMMO}
              </div>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2">
            {planet && <NoteCard key={planet.id} note={planet} />}
            {hud.foe && (
              <div className="w-3/5 max-w-sm text-center text-sm font-black">
                {hud.foe.emoji} {hud.foe.name}
                <div className="mt-1 h-3 overflow-hidden rounded-full border-2 border-white bg-black/40"><div className="h-full bg-[#ff4d3d] transition-[width]" style={{ width: `${hud.foe.pct}%` }} /></div>
              </div>
            )}
          </div>
          {note && <div className="absolute inset-x-0 top-[24%] flex justify-center"><NoteCard key={note.id} note={note} /></div>}
        </div>
        {paused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 text-white">
            <p className="text-3xl font-black">⏸ TẠM DỪNG</p>
            {!preview && <p className="font-bold text-white/80">Đồng hồ đã dừng · giờ chơi còn {clock} được giữ lại</p>}
            <button onClick={() => setPaused(false)} className="rounded-full bg-blue-600 px-6 py-2 font-bold shadow-lg">▶ Bay tiếp</button>
            <button onClick={() => { setPaused(false); setStage('menu'); }} className="rounded-full bg-white/20 px-6 py-2 font-bold">Về sân bay (giữ giờ chơi)</button>
          </div>
        )}
      </div>
      {touch && (
        <div className="flex select-none items-center justify-between gap-2 pl-2 pr-[72px] md:pr-2">{/* room for the chat bubble, bottom right on phones */}
          <div className="relative h-32 w-32 touch-none rounded-full bg-white/80 shadow-inner"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moveStick(e); }}
            onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') moveStick(e); }}
            onPointerUp={endStick} onPointerCancel={endStick}>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-blue-500 shadow-lg"
              style={{ transform: `translate(calc(-50% + ${stick.x * 34}px), calc(-50% + ${stick.y * 34}px))` }} />
          </div>
          <button className="h-28 w-28 touch-none rounded-full bg-[#ef4b3f] text-sm font-black text-white shadow-lg active:scale-95"
            onPointerDown={(e) => { e.preventDefault(); keys.current.fire = true; }} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}
            onContextMenu={(e) => e.preventDefault()}>
            <span className="block text-4xl">🚀</span>TÊN LỬA
          </button>
        </div>
      )}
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

function NoteCard({ note }: { note: Note }) {
  return (
    <div role="status" className="w-fit max-w-[88%] rounded-2xl bg-[#1f2048]/75 px-5 py-2.5 text-center motion-safe:animate-[sky-pop_.25s_ease-out]">
      <p className="text-lg font-black sm:text-2xl">{note.big}</p>
      {note.small && <p className="text-sm font-bold sm:text-base">{note.small}</p>}
    </div>
  );
}

function Bar({ pct, color }: { pct: number; color: string }) {
  return <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-black/35"><div className="h-full" style={{ width: `${pct}%`, background: color }} /></div>;
}
