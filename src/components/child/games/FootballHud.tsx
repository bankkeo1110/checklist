import type { RefObject } from 'react';
import { AWAKE, H, SO_ROUNDS, W, type Dead, type Game, type Level } from '@/lib/football/sim';
import { MY_SHIRT } from './footballModels';

export interface Hud {
  score: [number, number]; sec: number; ki: [number, number]; stamina: number; awake: [number, number];
  cards: Game['cards']; short: [number, number]; diff: string; ready: boolean;
  dead: { kind: Dead['kind']; side: 0 | 1; stage: Dead['stage'] } | null; so: [boolean[], boolean[]] | null;
  msgs: { id: string; text: string; color: string }[]; dots: { x: number; y: number; c: string }[]; ball: { x: number; y: number };
}

export const hudOf = (g: Game): Hud => ({
  score: [...g.score], sec: Math.max(0, Math.ceil(g.time / 60)), ki: [...g.ki], stamina: g.stamina, awake: [...g.awake],
  cards: { yellow: [...g.cards.yellow], red: [...g.cards.red] }, diff: g.diff.name, ready: g.kick > 0 && g.phase === 'play',
  short: [0, 1].map((s) => Math.ceil((g.bench.find((b) => b.side === s)?.t ?? 0) / 60)) as [number, number],
  dead: g.dead && { kind: g.dead.kind, side: g.dead.side, stage: g.dead.stage }, so: g.so && [[...g.so.res[0]], [...g.so.res[1]]],
  msgs: g.msgs.map((m) => ({ id: `${m.text}${g.frame - (m.max - m.ttl)}`, text: m.text, color: m.color })),
  dots: g.ps.map((p) => ({ x: p.x, y: p.y, c: p === g.ctl ? '#ffe14d' : p.side === 0 ? '#60a5fa' : '#f87171' })), ball: { x: g.ball.x, y: g.ball.y },
});

const Bar = ({ pct, color, w }: { pct: number; color: string; w: string }) => (
  <div className={`h-2 overflow-hidden rounded-full bg-[#0f172a]/80 ${w}`}><div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} /></div>
);
const Pips = ({ n, color, who }: { n: number; color: string; who: string }) => (
  <span className="flex gap-1" role="img" aria-label={`${who} thức tỉnh cấp ${n}`}>{AWAKE.slice(1).map((a, i) => <i key={a} className="h-2 w-2 rotate-45 border border-white/60" style={{ background: i < n ? color : '#0f172acc' }} />)}</span>
);
const Cards = ({ y, r, short }: { y: number; r: number; short: number }) => (
  <span className="flex items-center gap-1 text-[11px] font-black">
    {y > 0 && <span className="rounded-sm bg-yellow-300 px-1 text-black">{y}</span>}
    {r > 0 && <span className="rounded-sm bg-red-600 px-1">{r}</span>}
    {short > 0 && <span className="rounded bg-[#0f172a]/80 px-1">thiếu người {short}s</span>}
  </span>
);

export default function FootballHud({ hud, foe, touch, full, powerRef }: { hud: Hud; foe: Level; touch: boolean; full: boolean; powerRef: RefObject<HTMLDivElement | null> }) {
  const d = hud.dead, kiFull = hud.ki[0] >= 100;
  const tip = !d ? null : d.side === 0
    ? d.stage === 'aim' ? (touch ? 'Gạt cần để ngắm · giữ SÚT, thả ở vùng xanh' : 'Mũi tên để ngắm · giữ Space, thả ở vùng xanh') : null
    : d.stage === 'end' ? null : touch ? '🧤 Bạn bắt gôn: gạt cần trái / phải, chếch lên để với bóng cao' : '🧤 Bạn bắt gôn: ← hoặc → để bay người, thêm ↑ để với bóng cao';
  return (
    <div className={`pointer-events-none absolute inset-0 text-white [text-shadow:0_1px_3px_#000a] ${touch ? 'p-1.5' : 'p-3'}`}>
      <div className="flex flex-col items-center gap-1">
        <div className={`flex items-stretch overflow-hidden rounded-lg [&>span]:flex [&>span]:items-center [&>span]:justify-center bg-[#0f172a]/90 font-black shadow-lg ${touch ? 'text-xs' : 'text-sm sm:text-base'}`}>
          <span className="px-3 py-1" style={{ background: MY_SHIRT }}>BẠN</span>
          <span className="px-3 py-1 text-lg leading-6 tabular-nums">{hud.score[0]}</span>
          <span className={`min-w-14 bg-black/40 px-2 py-1 text-center tabular-nums ${hud.so ? 'text-yellow-300' : hud.sec <= 10 ? 'text-red-300' : ''}`}>{hud.so ? 'PEN' : `${Math.floor(hud.sec / 60)}:${String(hud.sec % 60).padStart(2, '0')}`}</span>
          <span className="px-3 py-1 text-lg leading-6 tabular-nums">{hud.score[1]}</span>
          <span className="px-3 py-1" style={{ background: foe.color }}>{foe.emoji} {foe.name.replace('Đội ', '')}</span>
        </div>
        <div className="flex items-center gap-4"><Cards y={hud.cards.yellow[0]} r={hud.cards.red[0]} short={hud.short[0]} /><Cards y={hud.cards.yellow[1]} r={hud.cards.red[1]} short={hud.short[1]} /></div>
        {hud.so && (
          <div className="flex gap-4 rounded-lg bg-[#0f172a]/85 px-3 py-1.5">
            {hud.so.map((r, s) => <span key={s} className="flex items-center gap-1" role="img" aria-label={`${s ? foe.name : 'Bạn'}: vào ${r.filter(Boolean).length} trên ${r.length} quả`}>
              <i className="mr-1 h-3 w-1 rounded" style={{ background: s ? foe.color : MY_SHIRT }} />
              {Array.from({ length: Math.max(SO_ROUNDS, r.length) }, (_, i) => <i key={i} className={`h-3 w-3 rounded-full border border-white/70 ${r[i] === undefined ? '' : r[i] ? 'bg-green-500' : 'bg-red-500'}`} />)}
            </span>)}
          </div>
        )}
        {hud.msgs.map((m) => <p key={m.id} role="status" className={`text-center font-black motion-safe:animate-[sky-pop_.25s_ease-out] [text-shadow:2px_0_0_#0f172a,-2px_0_0_#0f172a,0_2px_0_#0f172a,0_-2px_0_#0f172a,0_4px_10px_#000c] ${touch ? 'text-xl leading-tight' : 'text-2xl sm:text-4xl'}`} style={{ color: m.color }}>{m.text}</p>)}
        {hud.ready && !hud.msgs.length && <p className={`font-black ${touch ? 'text-base' : 'text-2xl'}`}>Sẵn sàng…</p>}
      </div>

      {d ? tip && (
        <div className={`absolute inset-x-0 flex flex-col items-center gap-1.5 px-2 ${full && touch ? 'bottom-[150px] landscape:bottom-2' : 'bottom-3'}`}>
          <p className={`rounded-lg bg-[#0f172a]/85 px-3 py-1 text-center font-black ${touch ? 'max-w-[60vw] text-[11px]' : 'text-sm'}`}>{tip}</p>
          {d.side === 0 && (
            <div className="relative h-4 w-56 overflow-hidden rounded-full border-2 border-white" role="img" aria-label="Thanh lực sút"
              style={{ background: 'linear-gradient(90deg,#334155 0 40%,#15803d 40% 67%,#b91c1c 67%)' }}>
              <div ref={powerRef} className="h-full border-r-4 border-white bg-white/25" />
            </div>
          )}
        </div>
      ) : (
        <>
          <div className={`absolute left-2 flex flex-col gap-1 rounded-lg bg-[#0f172a]/55 p-1.5 ${touch ? 'top-[38px] landscape:top-1.5' : 'bottom-3 left-3'}`}>
            <div className="flex items-center gap-1.5 text-[11px] font-black"><span className="w-6">KI</span><Bar pct={hud.ki[0]} color={kiFull ? '#fff7ae' : '#f59e0b'} w={touch ? 'w-20' : 'w-36'} /><Pips n={hud.awake[0]} color="#ffe14d" who="Bạn" /></div>
            <div className="flex items-center gap-1.5 text-[11px]"><span className="w-6">🏃</span><Bar pct={hud.stamina} color="#4ade80" w={touch ? 'w-20' : 'w-36'} /></div>
            {kiFull && <p className="text-[11px] font-black text-yellow-200 motion-safe:animate-pulse">⚡ Giữ SÚT thật lâu!</p>}
          </div>
          <div className={`absolute right-2 flex flex-col items-end gap-1 ${touch ? 'top-[38px] landscape:top-1.5' : 'bottom-3 right-3'}`}>
            <span className="flex items-center gap-1.5 rounded-lg bg-[#0f172a]/55 p-1.5"><Pips n={hud.awake[1]} color="#ff6b6b" who={foe.name} /><Bar pct={hud.ki[1]} color="#f87171" w="w-14" /></span>
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className={`rounded-md bg-[#0f172a]/60 ${touch ? 'w-20' : 'w-36'}`}>
              <path d={`M${W / 2} 0V${H}`} stroke="#ffffff66" strokeWidth="6" />
              {hud.dots.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="20" fill={p.c} />)}
              <circle cx={hud.ball.x} cy={hud.ball.y} r="15" fill="#fff" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}
