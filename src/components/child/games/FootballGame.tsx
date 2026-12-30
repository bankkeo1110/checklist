'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { sfx } from '@/lib/sfx';
import { getCredit } from '@/lib/mathfun/footballCredit';
import { CHARS, DEFAULT_DIFFICULTY, DIFFICULTIES, LEVELS, MATCH_SECONDS, SHORT_SEC, SO_ROUNDS, VH, VW, emptyInput, newGame, step, winner, type Input } from '@/lib/football/sim';
import { clockText, useParentGift, usePauseWhenHidden, usePlayClock } from './playClock';
import { draw, drawChar, newView, onEvents } from './footballDraw';
import { MY_SHIRT, playerPhotos } from './footballModels';
import { createFootball, type FootballScene } from './footballScene';
import FootballHud, { hudOf, type Hud } from './FootballHud';
import { useFullScreen } from './useFullScreen';

type Stage = 'menu' | 'play' | 'result' | 'over';
interface Cup { stage: number; trophies: number }
interface Result { mine: number; theirs: number; won: boolean; pens: [number, number] | null; cards: { yellow: [number, number]; red: [number, number] }; level: number; champion: boolean }

/** Where each pick lines up: the first one leads the attack. */
const POSITIONS = ['Tiền đạo', 'Tiền vệ', 'Tiền vệ', 'Hậu vệ'];

const CUP_KEY = 'football_cup_v1';
const DIFF_KEY = 'football_difficulty_v1';
const SCALE = 2; // the flat canvas backing store is 2× the logical view so sprites stay crisp

function loadCup(): Cup {
  try {
    const c = JSON.parse(localStorage.getItem(CUP_KEY) ?? '{}');
    return { stage: Math.min(LEVELS.length - 1, Math.max(0, Number(c.stage) || 0)), trophies: Math.max(0, Number(c.trophies) || 0) };
  } catch { return { stage: 0, trophies: 0 }; }
}
function saveCup(c: Cup) { try { localStorage.setItem(CUP_KEY, JSON.stringify(c)); } catch { /* storage blocked */ } }

function loadDiff(): number {
  try {
    const n = Number(localStorage.getItem(DIFF_KEY));
    return Number.isInteger(n) && n >= 0 && n < DIFFICULTIES.length ? n : DEFAULT_DIFFICULTY;
  } catch { return DEFAULT_DIFFICULTY; }
}

type Photos = Record<string, string> | null;
/** Studio photo of a warrior; the flat drawing stands in until it is taken, or for good without WebGL. */
function CharThumb({ ch, lv = 0, photos }: { ch: number; lv?: number; photos: Photos }) {
  const ref = useRef<HTMLCanvasElement>(null), src = photos?.[lv ? `${ch}-${lv}` : `${ch}`];
  useEffect(() => {
    const ctx = src ? null : ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 64, 70);
    drawChar(ctx, CHARS[ch], 32, 52, { fx: 0, fy: 1, shirt: MY_SHIRT, tick: 4, lv }, 1.5);
  }, [ch, lv, src]);
  // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this device
  return src ? <img src={src} alt="" className="h-[92px] w-auto sm:h-[116px]" /> : <canvas ref={ref} width={128} height={140} className="h-[70px] w-16" />;
}

function Stat({ label, n }: { label: string; n: number }) {
  return (
    <span className="flex items-center gap-0.5 text-[9px] font-black text-gray-500">
      {label}
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={`h-1.5 w-1.5 rounded-full ${i <= n ? 'bg-green-500' : 'bg-gray-200'}`} />)}
    </span>
  );
}

/** preview = parent view: no time limit, nothing is spent, every opponent unlocked. */
export default function FootballGame({ preview = false }: { preview?: boolean }) {
  const [stage, setStage] = useState<Stage>('menu');
  const [picked, setPicked] = useState<number[]>([0, 1, 2, 3]);
  const [cup, setCup] = useState<Cup>({ stage: 0, trophies: 0 });
  const [level, setLevel] = useState(0);
  const [diff, setDiff] = useState(DEFAULT_DIFFICULTY);
  const [result, setResult] = useState<Result | null>(null);
  const [paused, setPaused] = useState(false);
  // Running out mid-match lets the match finish (a 5-minute match never fits in exactly 5 minutes
  // of credit) — no new one starts.
  const gift = useParentGift(preview);
  const secondsLeft = usePlayClock(stage === 'play' && !paused, preview, gift);
  const [touch, setTouch] = useState(false);
  const [matchNo, setMatchNo] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [photos, setPhotos] = useState<Photos>(null);
  const { full, goFull, enter, toggle } = useFullScreen(stage === 'play', touch);
  const hostRef = useRef<HTMLDivElement>(null);
  const powerRef = useRef<HTMLDivElement>(null);
  const keys = useRef({ left: false, right: false, up: false, down: false, shoot: false, pass: false, tackle: false, sprint: false, ax: 0, ay: 0 });
  const pausedRef = useRef(false);
  const [stick, setStick] = useState({ x: 0, y: 0 });

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage / matchMedia are only readable after mount */
    const c = loadCup();
    setCup(c); setLevel(c.stage);
    setDiff(loadDiff());
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const lead = picked[0] ?? 0;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- needs a WebGL context, so only after mount
    setPhotos(playerPhotos(CHARS.map((_, ch) => ({ ch, lv: 0 }))));
  }, []);
  // the first pick's three awakenings, photographed when first picked
  useEffect(() => {
    const shots = playerPhotos([1, 2, 3].map((lv) => ({ ch: lead, lv })));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- as above
    if (shots) setPhotos((p) => ({ ...p, ...shots }));
  }, [lead]);

  useEffect(() => { pausedRef.current = paused; }, [paused]);

  usePauseWhenHidden(stage === 'play', useCallback(() => setPaused(true), []));

  // match loop: fixed 60 Hz simulation, drawn every animation frame
  useEffect(() => {
    if (stage !== 'play' || !hostRef.current) return;
    const host = hostRef.current;
    const others = CHARS.map((_, i) => i).filter((i) => !picked.includes(i)).sort(() => Math.random() - 0.5);
    const g = newGame(picked, others, level, diff);
    let scene: FootballScene, flat: HTMLCanvasElement | null = null;
    try { scene = createFootball(host, LEVELS[level].color); } catch { // no WebGL here: the flat drawing plays the same match
      flat = document.createElement('canvas'); flat.width = VW * SCALE; flat.height = VH * SCALE; flat.className = 'h-full w-full object-contain'; host.appendChild(flat);
      const ctx = flat.getContext('2d')!, view = newView();
      scene = { events: (e) => onEvents(view, e), render: (m) => draw(ctx, m, view, SCALE), dispose: () => flat?.remove() };
    }
    const k = keys.current;
    Object.assign(k, { left: false, right: false, up: false, down: false, shoot: false, pass: false, tackle: false, sprint: false, ax: 0, ay: 0 });
    const input = (): Input => {
      const i = emptyInput();
      i.dx = k.ax || +k.right - +k.left; i.dy = k.ay || +k.down - +k.up;
      i.shoot = k.shoot; i.pass = k.pass; i.tackle = k.tackle; i.sprint = k.sprint;
      return i;
    };
    const FX: Record<string, () => void> = {
      kick: sfx.kick, bigkick: sfx.kick, super: sfx.power, save: sfx.save, tackle: sfx.thud, post: sfx.post,
      whistle: sfx.whistle, fulltime: sfx.fulltime, goal: () => { sfx.goal(); sfx.cheer(); }, pengoal: () => { sfx.goal(); sfx.cheer(); },
      foul: sfx.whistle, yellow: sfx.alarm, red: sfx.alarm, miss: sfx.cheer, awake: sfx.magic,
    };
    let last = performance.now(), acc = 0, raf = 0, after = 0, done = false, n = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (pausedRef.current) { acc = 0; return; }
      acc += dt;
      while (acc >= 1 / 60) {
        step(g, input()); acc -= 1 / 60;
        for (const e of g.ev) FX[e.t]?.();
        scene.events(g.ev, g);
        if (g.phase === 'full' && !done && ++after > 200) {
          done = true;
          const won = winner(g) === 0;
          let champion = false;
          if (won && !preview) {
            const c = loadCup();
            if (level >= c.stage) {
              champion = level === LEVELS.length - 1;
              const next = champion ? { stage: 0, trophies: c.trophies + 1 } : { stage: level + 1, trophies: c.trophies };
              saveCup(next); setCup(next);
            }
          }
          setResult({ mine: g.score[0], theirs: g.score[1], won, pens: g.so ? [g.so.res[0].filter(Boolean).length, g.so.res[1].filter(Boolean).length] : null, cards: g.cards, level, champion });
          setStage('result');
        }
      }
      scene.render(g, dt);
      if (powerRef.current) powerRef.current.style.width = `${((g.dead?.charge ?? 0) / 60) * 100}%`;
      if (n++ % 4 === 0) setHud(hudOf(g));
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); scene.dispose(); setHud(null); };
  }, [stage, picked, level, diff, preview, matchNo]);

  // keyboard
  useEffect(() => {
    type Key = 'left' | 'right' | 'up' | 'down' | 'shoot' | 'pass' | 'tackle' | 'sprint';
    const map: Record<string, Key> = {
      ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
      Space: 'shoot', KeyJ: 'shoot', KeyX: 'pass', KeyK: 'pass', KeyZ: 'tackle', KeyL: 'tackle', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'sprint',
    };
    const on = (v: boolean) => (e: KeyboardEvent) => {
      if (stage !== 'play') return;
      if (v && (e.code === 'KeyP' || e.code === 'Escape')) { setPaused((p) => !p); return; }
      if (v && !e.repeat && e.code === 'KeyM') { toggle(); return; }
      const key = map[e.code];
      if (!key) return;
      e.preventDefault(); keys.current[key] = v;
    };
    const down = on(true), up = on(false);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [stage, toggle]);

  const hold = (key: 'shoot' | 'pass' | 'tackle' | 'sprint') => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); keys.current[key] = true; },
    onPointerUp: () => { keys.current[key] = false; },
    onPointerLeave: () => { keys.current[key] = false; },
    onPointerCancel: () => { keys.current[key] = false; },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const moveStick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / (R * 0.7), y = (e.clientY - r.top - R) / (R * 0.7);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    keys.current.ax = l < 0.2 ? 0 : x; keys.current.ay = l < 0.2 ? 0 : y;
    setStick({ x, y });
  };
  const endStick = () => { keys.current.ax = keys.current.ay = 0; setStick({ x: 0, y: 0 }); };

  const pickDiff = (i: number) => {
    setDiff(i);
    try { localStorage.setItem(DIFF_KEY, String(i)); } catch { /* storage blocked */ }
  };

  const startMatch = (lv: number) => {
    if (!preview && getCredit() <= 0) { setStage('over'); return; }
    setLevel(lv); setResult(null); setPaused(false); setMatchNo((n) => n + 1); setStage('play'); enter();
  };

  if (secondsLeft === null) return <p className="text-center font-semibold text-gray-500">Đang tải…</p>;

  if (stage === 'over' || (secondsLeft <= 0 && stage === 'menu')) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-white p-10 text-center shadow-xl">
        <h2 className="mb-2 text-2xl font-bold text-green-700">⏱️ Hết giờ chơi rồi!</h2>
        <p className="mb-6 font-semibold text-gray-600">Hạ gục một bài toán mới để được chơi thêm (đúng hết: 7 phút, càng ít sai càng nhiều phút) nhé. Giải đấu vẫn được lưu lại!</p>
        <Link href="/mathfun" className="rounded-full bg-green-500 px-8 py-3 text-lg font-bold text-white shadow-lg">
          🗺️ Đi làm toán
        </Link>
      </div>
    );
  }

  const unlocked = preview ? LEVELS.length - 1 : cup.stage;
  const clock = clockText(secondsLeft);

  if (stage === 'result' && result) {
    const won = result.won, lv = LEVELS[result.level];
    const nextLv = won && !result.champion ? Math.min(result.level + 1, LEVELS.length - 1) : result.level;
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl bg-white p-8 text-center shadow-xl">
        <div className="text-6xl">{result.champion ? '🏆' : won ? '🎉' : '😤'}</div>
        <h2 className="text-2xl font-black">
          {result.champion ? 'VÔ ĐỊCH GIẢI ĐẤU!' : won ? 'CHIẾN THẮNG!' : 'Thua mất rồi…'}
        </h2>
        <p className="text-4xl font-black tabular-nums">
          <span style={{ color: MY_SHIRT }}>{result.mine}</span> – <span style={{ color: lv.color }}>{result.theirs}</span>
        </p>
        {result.pens && <p className="-mt-2 font-black text-gray-600">Luân lưu {result.pens[0]} – {result.pens[1]}</p>}
        <p className="text-sm font-bold text-gray-500">Thẻ của bạn: 🟨 {result.cards.yellow[0]} 🟥 {result.cards.red[0]} · Đối thủ: 🟨 {result.cards.yellow[1]} 🟥 {result.cards.red[1]}</p>
        <p className="font-semibold text-gray-600">
          {result.champion ? 'Bạn đã hạ cả 5 đội! Nhận 1 cúp vàng, giải đấu bắt đầu lại từ đầu.'
            : won ? `Đã hạ ${lv.emoji} ${lv.name}. Đối thủ tiếp theo: ${LEVELS[nextLv].emoji} ${LEVELS[nextLv].name}!`
              : `Đấu lại với ${lv.emoji} ${lv.name} nhé — nhắm vào góc khung thành và chuyền nhiều hơn!`}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={() => startMatch(result.champion ? 0 : nextLv)} className="rounded-full bg-green-500 px-6 py-3 font-bold text-white shadow-lg">
            {!preview && secondsLeft <= 0 ? '⏱️ Hết giờ chơi' : `▶ ${won ? 'Trận tiếp theo' : 'Đá lại'}`}
          </button>
          <button onClick={() => setStage('menu')} className="rounded-full bg-gray-100 px-6 py-3 font-bold text-gray-700">Đổi đội hình</button>
        </div>
        <p className="text-sm font-bold text-gray-400">
          Mức {DIFFICULTIES[diff].emoji} {DIFFICULTIES[diff].name}
          {!preview && <> · ⏱️ Giờ chơi còn {clock}</>}
        </p>
        {won && diff < DIFFICULTIES.length - 1 && (
          <button onClick={() => { pickDiff(diff + 1); setStage('menu'); }} className="text-sm font-black text-blue-600 underline">
            Thấy dễ quá? Thử mức {DIFFICULTIES[diff + 1].emoji} {DIFFICULTIES[diff + 1].name} →
          </button>
        )}
        {!won && diff > 0 && (
          <button onClick={() => { pickDiff(diff - 1); setStage('menu'); }} className="text-sm font-black text-blue-600 underline">
            Khó quá? Chuyển về mức {DIFFICULTIES[diff - 1].emoji} {DIFFICULTIES[diff - 1].name} →
          </button>
        )}
      </div>
    );
  }

  if (stage === 'menu') {
    const toggle = (i: number) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length < 4 ? [...p, i] : p));
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div className="text-center">
          <h2 className="text-2xl font-black">⚽ Giải đấu chiến binh</h2>
          <p className="text-sm font-semibold text-gray-600">
            Hạ 5 đội để vô địch! {cup.trophies > 0 && <b>Cúp vàng: {'🏆'.repeat(Math.min(cup.trophies, 5))}{cup.trophies > 5 ? ` ×${cup.trophies}` : ''}</b>}
            {!preview && <> · ⏱️ Giờ chơi còn <b>{clock}</b></>}
          </p>
          {gift > 0 && <p className="mx-auto mt-2 w-fit rounded-full bg-yellow-300 px-4 py-1 font-black">🎁 Ba mẹ tặng {gift / 60} phút chơi!</p>}
        </div>

        <div>
          <p className="mb-1 text-center text-sm font-black">Mức chơi</p>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTIES.map((d, i) => (
              <button key={d.id} onClick={() => pickDiff(i)} aria-pressed={i === diff}
                className={`flex flex-col items-center rounded-2xl border-4 bg-white p-2 ${i === diff ? 'border-yellow-400 shadow-lg' : 'border-transparent opacity-70'}`}>
                <span className="text-2xl">{d.emoji}</span>
                <span className="text-sm font-black">{d.name}{i === DEFAULT_DIFFICULTY ? ' ⭐' : ''}</span>
              </button>
            ))}
          </div>
          <p className="mt-1 text-center text-xs font-semibold text-gray-500">{DIFFICULTIES[diff].blurb}</p>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {LEVELS.map((lv, i) => {
            const locked = i > unlocked, sel = i === level;
            return (
              <button key={lv.name} disabled={locked} onClick={() => setLevel(i)} aria-pressed={sel}
                className={`flex flex-col items-center rounded-2xl border-4 bg-white p-2 text-center ${sel ? 'border-yellow-400 shadow-lg' : 'border-transparent'} ${locked ? 'opacity-45' : ''}`}>
                <span className="text-2xl">{locked ? '🔒' : i < unlocked ? '✅' : lv.emoji}</span>
                <span className="text-[11px] font-black leading-tight">{lv.name}</span>
                <span className="text-[10px] font-bold text-gray-400">{'★'.repeat(i + 1)}</span>
              </button>
            );
          })}
        </div>

        <div>
          <p className="mb-1 text-center text-sm font-black">Chọn 4 chiến binh ({picked.length}/4)</p>
          <p className="mb-1 text-center text-xs font-semibold text-gray-500">Người chọn đầu tiên đá tiền đạo — bạn điều khiển bạn ấy khi giao bóng. Thủ môn tự vào sân.</p>
          <p className="mb-1 text-center text-xs font-semibold text-gray-500">Tuyệt chiêu không phụ thuộc nhân vật: lần đầu luôn là <b>Sóng Ánh Sao</b>, những lần sau bốc ngẫu nhiên trong 7 chiêu còn lại.</p>
          <div className="grid grid-cols-4 gap-2">
            {CHARS.map((c, i) => (
              <button key={c.id} onClick={() => toggle(i)} aria-pressed={picked.includes(i)}
                className={`relative flex flex-col items-center rounded-2xl border-4 bg-white p-1.5 ${picked.includes(i) ? 'border-yellow-400 shadow-lg' : 'border-transparent opacity-70'}`}>
                {picked.includes(i) && (
                  <span className="absolute left-1 top-1 rounded-full bg-[#1a1a1a] px-1.5 text-[10px] font-black text-white">
                    {POSITIONS[picked.indexOf(i)]}
                  </span>
                )}
                <CharThumb ch={i} photos={photos} />
                <span className="text-xs font-black">{c.name}</span>
                <Stat label="Tốc" n={c.spd} /><Stat label="Sút" n={c.pow} /><Stat label="Xoạc" n={c.tac} />
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white p-3 shadow">
          <p className="text-center text-sm font-black">🔥 Thức tỉnh — mỗi bàn thắng và mỗi tuyệt chiêu làm cả đội mạnh lên một cấp</p>
          <div className="mt-1 grid grid-cols-4 gap-1 text-center text-[11px] font-black">
            {['Thường', 'Thức tỉnh I', 'Thức tỉnh II', 'Cực hạn'].map((name, lv) => (
              <div key={name} className="flex flex-col items-center rounded-lg bg-slate-800 py-1 text-white">
                <CharThumb ch={lead} lv={lv} photos={photos} />{name}
              </div>
            ))}
          </div>
          <p className="mt-1 text-center text-xs font-semibold text-gray-500">Mỗi cấp chạy nhanh hơn 3% và sút mạnh hơn 4%. Đối thủ cũng thức tỉnh được, nên đừng để thủng lưới!</p>
        </div>

        <div className="grid gap-2 text-sm font-semibold leading-relaxed text-gray-600 sm:grid-cols-2">
          {[
            ['🟨', 'Phạm lỗi và thẻ', `Xoạc từ phía sau hoặc xoạc người không có bóng dễ bị thổi phạt. 2 thẻ vàng là 1 thẻ đỏ: rời sân, đội đá thiếu người ${SHORT_SEC} giây rồi mới có dự bị vào.`],
            ['🎯', 'Phạt đền', 'Bị phạm lỗi trong vòng cấm là được đá penalty. Đưa vòng ngắm vào góc, giữ SÚT rồi thả khi thanh lực ở vùng xanh. Quá tay là vọt xà!'],
            ['🧱', 'Đá phạt', 'Bị phạm lỗi gần khung thành thì sút phạt thẳng. Ngắm cao để bóng vòng qua hàng rào.'],
            ['🧤', 'Làm thủ môn', 'Khi đối thủ đá phạt, bạn bắt gôn: bấm ← hoặc → để bay người, thêm ↑ để với bóng cao.'],
            ['🏁', 'Luân lưu', `Hết giờ mà hòa thì đá luân lưu: mỗi đội ${SO_ROUNDS} quả, vẫn hòa thì đá tới khi có đội thắng.`],
          ].map(([icon, name, text]) => (
            <div key={name} className="flex gap-3 rounded-xl bg-white p-3 shadow"><span className="text-2xl">{icon}</span><span><b className="text-gray-900">{name}</b><br />{text}</span></div>
          ))}
        </div>

        <div className="rounded-xl bg-white p-3 text-[12.5px] font-semibold leading-relaxed text-gray-600 shadow">
          <p>🕹️ <b>Mũi tên / WASD</b> chạy · <b>Shift</b> tăng tốc · <b>Space</b> sút — giữ càng lâu sút càng mạnh, bấm thêm ↑/↓ để nhắm <b>góc khung thành</b>.</p>
          <p><b>X</b> chuyền (không có bóng: đổi cầu thủ) · <b>Z</b> xoạc bóng · <b>P</b> tạm dừng · <b>M</b> toàn màn hình.</p>
          <p>⚡ Chuyền và cướp bóng để nạp <b>KI</b>. KI đầy → giữ SÚT thật lâu rồi thả = <b>tuyệt chiêu</b>! Chiêu đầu tiên là Sóng Ánh Sao, sau đó mỗi lần một chiêu khác nhau.</p>
        </div>

        <button disabled={picked.length !== 4} onClick={() => startMatch(level)}
          className="rounded-full bg-green-500 py-3 text-lg font-bold text-white shadow-lg disabled:opacity-40">
          ▶ Vào trận gặp {LEVELS[level].emoji} {LEVELS[level].name} · mức {DIFFICULTIES[diff].name} ({MATCH_SECONDS / 60} phút){preview ? ' — phụ huynh chơi thử' : ''}
        </button>
      </div>
    );
  }

  return (
    <div className={full ? 'fixed inset-0 z-[60] flex touch-none select-none flex-col bg-[#0f172a] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)]' : 'mx-auto flex w-full max-w-5xl flex-col gap-2'}>
      <div className={`flex items-center justify-between gap-2 text-sm font-black ${full ? 'px-3 py-1 text-white' : 'rounded-xl bg-white px-4 py-1.5 shadow'}`}>
        <span>⏱️ {clock}{preview && ' (chơi thử)'}{!preview && secondsLeft <= 0 && ' · đá nốt trận này'}</span>
        <span className="flex shrink-0 gap-2">
          <button onClick={() => goFull(!full)} className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-900">{full ? '✕ Thu nhỏ' : '⛶ Toàn màn hình'}</button>
          <button onClick={() => setPaused((p) => !p)} className="rounded-lg bg-gray-100 px-3 py-1.5 text-gray-900">{paused ? '▶ Tiếp' : '⏸ Dừng'}</button>
        </span>
      </div>
      <div className={`relative w-full select-none overflow-hidden bg-[#0f172a] ${full ? 'min-h-0 flex-1' : 'aspect-[4/5] rounded-xl border-4 border-white shadow-xl sm:aspect-video'}`}>
        <div ref={hostRef} className="absolute inset-0" data-testid="pitch" />
        {hud && <FootballHud hud={hud} foe={LEVELS[level]} touch={touch} full={full} powerRef={powerRef} />}
        {paused && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/60 p-2 text-white">
            <p className="text-3xl font-black">⏸ TẠM DỪNG</p>
            {!preview && <p className="font-bold text-white/80">Đồng hồ đã dừng · giờ chơi còn {clock} được giữ lại</p>}
            <button onClick={() => setPaused(false)} className="rounded-full bg-green-600 px-6 py-2 font-bold shadow-lg">▶ Chơi tiếp</button>
            <button onClick={() => { setPaused(false); setStage('menu'); }} className="rounded-full bg-white/20 px-6 py-2 font-bold">Thoát trận (giữ giờ chơi)</button>
          </div>
        )}
      </div>
      {!touch && !full && <p className="rounded-xl bg-white px-3 py-2 text-center text-xs font-bold text-gray-600 shadow">Mũi tên / WASD chạy · Shift tăng tốc · Space sút · X chuyền · Z xoạc · P dừng · M toàn màn hình</p>}
      {touch && (
        <div className={full ? `pointer-events-none absolute inset-x-0 bottom-[calc(8px+env(safe-area-inset-bottom))] flex items-end justify-between px-3 opacity-85 *:pointer-events-auto ${paused ? 'hidden' : ''}` : 'flex select-none items-center justify-between gap-2 pl-2 pr-[72px] md:pr-2'}>{/* room for the chat bubble, bottom right on phones */}
          <div className="relative h-32 w-32 shrink-0 touch-none rounded-full bg-white/70 shadow-inner" data-testid="stick"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); moveStick(e); }}
            onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') moveStick(e); }}
            onPointerUp={endStick} onPointerCancel={endStick}>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-blue-500 shadow-lg"
              style={{ transform: `translate(calc(-50% + ${stick.x * 34}px), calc(-50% + ${stick.y * 34}px))` }} />
          </div>
          {hud?.dead?.side !== 1 && (
            <div className="grid grid-cols-2 gap-2 [&>button]:min-w-[76px] [&>button]:touch-none [&>button]:rounded-2xl [&>button]:px-2 [&>button]:py-3.5 [&>button]:text-sm [&>button]:font-black [&>button]:text-white [&>button]:shadow-lg active:[&>button]:brightness-110">
              <button className={`bg-emerald-700 ${hud?.dead ? 'invisible' : ''}`} {...hold('sprint')}>🏃 Chạy</button>
              <button className={`bg-sky-700 ${hud?.dead ? 'invisible' : ''}`} {...hold('pass')}>🎯 Chuyền</button>
              <button className={`bg-orange-700 ${hud?.dead ? 'invisible' : ''}`} {...hold('tackle')}>💥 Xoạc</button>
              <button className="bg-red-600" {...hold('shoot')}>⚽ SÚT</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
