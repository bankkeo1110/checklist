"use client";

// Hình minh họa cho phần lý thuyết. Trong theory.ts, một dòng `[[loại tham số… # chú thích]]`
// được vẽ thành hình (xem VIZ_TYPES). Mọi hình đều vẽ bằng SVG/HTML, không cần ảnh ngoài.
import katex from "katex";
import type { ReactNode } from "react";
import MathText from "./MathText";
import { shiftResult } from "@/lib/mathfun/theoryViz";

const INK = "#1a1a1a";
const C = { yellow: "#FFD015", blue: "#4A6CF7", green: "#22c55e", pink: "#f472b6", orange: "#fb923c", red: "#ef4444", sky: "#bae6fd", cream: "#fef3c7" };
const CYCLE = [C.blue, C.pink, C.green, C.orange, C.yellow, "#a78bfa"];

function K({ tex }: { tex: string }) {
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(tex, { throwOnError: false }) }} />;
}

const num = (s: string) => parseFloat(s.replace(",", "."));
/** "4386512" → "4 386 512", "0,075" stays. */
function fmt(s: string) {
  const [i, d] = s.split(",");
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return d !== undefined ? `${g},${d}` : g;
}
const T = (p: { x: number; y: number; children: ReactNode; size?: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: number }) => (
  <text x={p.x} y={p.y} fontSize={p.size ?? 14} fill={p.fill ?? INK} textAnchor={p.anchor ?? "middle"} fontWeight={p.weight ?? 800} dominantBaseline="middle">{p.children}</text>
);
const Svg = ({ w, h, children, max = 360 }: { w: number; h: number; children: ReactNode; max?: number }) => (
  <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxWidth: max }} className="mx-auto block" fontFamily="inherit">{children}</svg>
);

/* ─── place: bảng hàng ─── [[place 54,376 @2,4]] */
const INT_NAMES = ["đơn vị", "chục", "trăm", "nghìn", "chục nghìn", "trăm nghìn", "triệu", "chục triệu", "trăm triệu"];
const DEC_NAMES = ["phần mười", "phần trăm", "phần nghìn", "phần chục nghìn"];
function Place({ args }: { args: string[] }) {
  const [n, hlArg] = args;
  const [ip, dp = ""] = n.split(",");
  const hl = (hlArg ?? "").replace("@", "").split(",").filter(Boolean).map(Number);
  const cols = [
    ...ip.split("").map((d, i) => ({ d, name: INT_NAMES[ip.length - 1 - i], dec: false, value: d + "0".repeat(ip.length - 1 - i) })),
    ...dp.split("").map((d, k) => ({ d, name: DEC_NAMES[k], dec: true, value: `0,${"0".repeat(k)}${d}` })),
  ];
  const W = 58, comma = dp ? 18 : 0, w = cols.length * W + comma + 4;
  let x = 2;
  return (
    <Svg w={w} h={hl.length ? 140 : 108} max={Math.min(w * 1.15, 520)}>
      {cols.map((c, i) => {
        if (i === ip.length && dp) {
          x += comma;
        }
        const cx = x, on = hl.includes(i + 1);
        x += W;
        const words = c.name.split(" ");
        return (
          <g key={i}>
            <rect x={cx} y={2} width={W} height={46} fill={c.dec ? "#fde68a" : "#dbeafe"} stroke={INK} strokeWidth={2} />
            {words.map((wd, j) => <T key={j} x={cx + W / 2} y={words.length === 1 ? 25 : 17 + j * 15} size={11}>{wd}</T>)}
            <rect x={cx} y={48} width={W} height={52} fill={on ? C.yellow : "#fff"} stroke={INK} strokeWidth={2} />
            <T x={cx + W / 2} y={75} size={26}>{c.d}</T>
            {on && c.d !== "0" && <T x={cx + W / 2} y={114 + (hl.indexOf(i + 1) % 2) * 16} size={12} fill={C.red}>{`= ${fmt(c.value)}`}</T>}
          </g>
        );
      })}
      {dp && <T x={2 + ip.length * W + comma / 2} y={80} size={30} fill={C.red}>,</T>}
    </Svg>
  );
}

/* ─── frac: thanh phân số ─── [[frac 1/2 + 1/3 = 3/6 + 2/6]] */
function FracBar({ a, b, color, W = 120 }: { a: number; b: number; color: string; W?: number }) {
  const H = 26, bars = Math.max(1, Math.ceil(a / b));
  return (
    <svg width={W + 4} height={bars * (H + 4) + 2} className="block">
      {Array.from({ length: bars }, (_, r) =>
        Array.from({ length: b }, (_, i) => (
          <rect key={`${r}-${i}`} x={2 + (i * W) / b} y={2 + r * (H + 4)} width={W / b} height={H}
            fill={r * b + i < a ? color : "#fff"} stroke={INK} strokeWidth={2} />
        )))}
    </svg>
  );
}
function Frac({ args }: { args: string[] }) {
  // operands after "=" are results (green); the ones before alternate blue/pink
  const eq = args.indexOf("=");
  const fracIdx = args.map((t, i) => (/^\d+\/\d+$/.test(t) ? i : -1)).filter((i) => i >= 0);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
      {args.map((t, i) => {
        const m = t.match(/^(\d+)\/(\d+)$/);
        if (!m) return <span key={i} className="text-2xl font-black">{t.replace("x", "×")}</span>;
        const color = eq >= 0 && i > eq ? C.green : CYCLE[fracIdx.indexOf(i) % 2];
        return (
          <div key={i} className="flex flex-col items-center gap-1">
            <FracBar a={+m[1]} b={+m[2]} color={color} W={fracIdx.length > 3 ? 80 : 120} />
            <K tex={`\\dfrac{${m[1]}}{${m[2]}}`} />
          </div>
        );
      })}
    </div>
  );
}

/* ─── mixed: hỗn số bằng bánh tròn ─── [[mixed 2 3/5]] */
function Pie({ a, b, color, size = 70 }: { a: number; b: number; color: string; size?: number }) {
  const r = size / 2 - 3, c = size / 2;
  const pt = (k: number) => [c + r * Math.sin((2 * Math.PI * k) / b), c - r * Math.cos((2 * Math.PI * k) / b)];
  return (
    <svg width={size} height={size}>
      {Array.from({ length: b }, (_, k) => {
        const [x1, y1] = pt(k), [x2, y2] = pt(k + 1);
        return <path key={k} d={b === 1 ? `M${c},${c - r}A${r},${r} 0 1 1 ${c - 0.01},${c - r}Z` : `M${c},${c}L${x1},${y1}A${r},${r} 0 0 1 ${x2},${y2}Z`}
          fill={k < a ? color : "#fff"} stroke={INK} strokeWidth={2} strokeLinejoin="round" />;
      })}
    </svg>
  );
}
function Mixed({ args }: { args: string[] }) {
  const whole = +args[0], [a, b] = args[1].split("/").map(Number);
  return (
    <div className="flex flex-wrap items-end justify-center gap-3">
      {Array.from({ length: whole }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-1"><Pie a={b} b={b} color={C.orange} size={whole > 2 ? 52 : 70} /><span className="text-xs font-black">1 cái</span></div>
      ))}
      <span className="text-2xl font-black self-center">+</span>
      <div className="flex flex-col items-center gap-1"><Pie a={a} b={b} color={C.yellow} /><K tex={`\\dfrac{${a}}{${b}}`} /></div>
    </div>
  );
}

/* ─── round: trục số làm tròn ─── [[round 4386512 4386000 4387000]] */
function Round({ args }: { args: string[] }) {
  const [v, lo, hi] = args, x0 = 30, x1 = 330, L = x1 - x0;
  const t = (num(v) - num(lo)) / (num(hi) - num(lo));
  const px = x0 + t * L, toHi = t >= 0.5, mid = x0 + L / 2;
  const tx = toHi ? x1 : x0;
  return (
    <Svg w={360} h={120}>
      <line x1={x0} y1={70} x2={x1} y2={70} stroke={INK} strokeWidth={3} />
      {[x0, mid, x1].map((x, i) => <line key={i} x1={x} y1={60} x2={x} y2={80} stroke={INK} strokeWidth={i === 1 ? 1.5 : 3} strokeDasharray={i === 1 ? "3 3" : undefined} />)}
      <T x={mid} y={95} size={10} fill="#6b7280">điểm giữa</T>
      <rect x={tx - 52} y={98} width={104} height={20} rx={10} fill={C.green} stroke={INK} strokeWidth={2} />
      <T x={tx} y={109} size={12}>{fmt(toHi ? hi : lo)}</T>
      <T x={toHi ? x0 : x1} y={108} size={12} fill="#6b7280">{fmt(toHi ? lo : hi)}</T>
      <path d={`M${px + (toHi ? 6 : -6)},${58} Q${(px + tx) / 2},${34} ${tx},${58}`} fill="none" stroke={C.green} strokeWidth={2.5} markerEnd="url(#mf-ah)" />
      <defs><marker id="mf-ah" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0,0L8,4L0,8Z" fill={C.green} /></marker></defs>
      <circle cx={px} cy={70} r={8} fill={C.red} stroke={INK} strokeWidth={2} />
      <T x={px} y={22} size={13} fill={C.red}>{fmt(v)}</T>
    </Svg>
  );
}

/* ─── ladder: bậc thang đơn vị ─── [[ladder 10 km hm dam m dm cm mm]] */
const unit = (u: string) => (/^[a-z]+(\^\d)?$/.test(u) ? <K tex={u.replace(/^([a-z]+)/, "\\mathrm{$1}")} /> : u);
function Ladder({ args }: { args: string[] }) {
  const [step, ...units] = args;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-y-2 gap-x-1">
        {units.map((u, i) => (
          <div key={i} className="flex items-center gap-1">
            <span className="card-comic-sm rounded-lg px-2 py-1 font-black text-sm text-center min-w-10"
              style={{ background: CYCLE[i % CYCLE.length] + "55" }}>{unit(u)}</span>
            {i < units.length - 1 && <span className="text-[11px] font-black text-blue-700">×{step}→</span>}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2 text-xs font-black">
        <span className="rounded-full bg-blue-100 px-2 py-0.5">lớn → bé: NHÂN ×{step} mỗi bậc</span>
        <span className="rounded-full bg-pink-100 px-2 py-0.5">bé → lớn: CHIA :{step} mỗi bậc</span>
      </div>
    </div>
  );
}

/* ─── shift: dấu phẩy nhảy ─── [[shift 3,4 2]] (dương: sang phải, âm: sang trái) */
function Shift({ args }: { args: string[] }) {
  const steps = +args[1];
  const { digits, comma, from, added, text } = shiftResult(args[0], steps);
  const W = 36, x0 = 10, w = digits.length * W + 20;
  const gx = (k: number) => x0 + k * W;
  return (
    <div className="flex flex-col items-center gap-1">
      <Svg w={w} h={112} max={Math.min(w * 1.3, 380)}>
        <defs><marker id="mf-hop" markerWidth="7" markerHeight="7" refX="4" refY="3.5" orient="auto"><path d="M0,0L7,3.5L0,7Z" fill={C.blue} /></marker></defs>
        {digits.map((d, i) => {
          const isAdded = added.includes(i);
          return (
            <g key={i}>
              <rect x={gx(i) + 2} y={44} width={W - 4} height={40} rx={6} fill={isAdded ? "#ffedd5" : "#fff"} stroke={isAdded ? C.orange : INK} strokeWidth={2} strokeDasharray={isAdded ? "4 3" : undefined} />
              <T x={gx(i) + W / 2} y={65} size={22} fill={isAdded ? C.orange : INK}>{d}</T>
            </g>
          );
        })}
        {from !== digits.length && from !== comma && <T x={gx(from)} y={96} size={34} fill="#9ca3af">,</T>}
        {comma !== digits.length && <T x={gx(comma)} y={96} size={38} fill={C.green}>,</T>}
        {Array.from({ length: Math.abs(steps) }, (_, s) => {
          const a = gx(from + Math.sign(steps) * s), b = gx(from + Math.sign(steps) * (s + 1));
          return <path key={s} d={`M${a},40 Q${(a + b) / 2},10 ${b},38`} fill="none" stroke={C.blue} strokeWidth={2.5} markerEnd="url(#mf-hop)" />;
        })}
      </Svg>
      <span className="text-xs font-bold text-gray-500">{`Dấu phẩy nhảy sang ${steps > 0 ? "PHẢI" : "TRÁI"} ${Math.abs(steps)} chữ số${added.length ? " · ô cam là số 0 viết thêm" : ""}`}</span>
      <div className="font-black text-lg"><K tex={`${args[0].replace(",", "{,}")} \\;\\to\\; ${fmt(text).replace(",", "{,}").replace(/ /g, "\\,")}`} /></div>
    </div>
  );
}

/* ─── chips: chuỗi bước ─── [[chips Trong ngoặc | Nhân, chia | Cộng, trừ]] */
function Chips({ raw }: { raw: string }) {
  const items = raw.split("|").map((s) => s.trim());
  return (
    <div className="flex flex-col items-center gap-1">
      {items.map((s, i) => (
        <div key={i} className="flex flex-col items-center gap-1">
          <span className="card-comic-sm flex items-center rounded-xl px-3 py-1.5 font-black text-sm [&_p]:font-black!" style={{ background: CYCLE[i % CYCLE.length] + "44" }}>
            <span className="mr-1.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1a1a1a] text-[11px] text-white">{i + 1}</span>
            <MathText content={s} />
          </span>
          {i < items.length - 1 && <span className="text-xl font-black leading-none">↓</span>}
        </div>
      ))}
    </div>
  );
}

/* ─── shape: hình học ─── [[shape triangle a=10cm h=6cm]] */
const S = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" as const };
const dash = { stroke: C.red, strokeWidth: 2, strokeDasharray: "5 4" };
const corner = (x: number, y: number, dx = 10, dy = -10) => <path d={`M${x + dx},${y}V${y + dy}H${x}`} fill="none" stroke={C.red} strokeWidth={1.5} />;
function Shape({ args }: { args: string[] }) {
  const [kind, ...kv] = args;
  const L: Record<string, string> = {};
  for (const p of kv) { const [k, v] = p.split("="); L[k] = (v ?? k).replace(/_/g, " "); }
  const l = (k: string) => L[k] ?? k;
  switch (kind) {
    case "triangle":
      return <Svg w={260} h={175}><path d="M30,140L230,140L90,30Z" fill={C.cream} {...S} /><line x1={90} y1={30} x2={90} y2={140} {...dash} />{corner(90, 140)}
        <T x={130} y={160}>{l("a")}</T><T x={102} y={90} fill={C.red} anchor="start">{l("h")}</T></Svg>;
    case "triangle2":
      return <Svg w={260} h={175}><path d="M40,140L220,140L220,30Z" fill={C.sky} {...S} /><path d="M40,140L40,30L220,30Z" fill={C.cream} {...S} />
        <T x={130} y={160}>{l("a")}</T><T x={26} y={85} fill={C.red}>{l("h")}</T></Svg>;
    case "trapezoid":
      return <Svg w={260} h={175}><path d="M30,140L230,140L180,40L80,40Z" fill={C.cream} {...S} /><line x1={80} y1={40} x2={80} y2={140} {...dash} />{corner(80, 140)}
        <T x={130} y={160}>{l("a")}</T><T x={130} y={28}>{l("b")}</T><T x={92} y={95} fill={C.red} anchor="start">{l("h")}</T></Svg>;
    case "trapezoid2":
      return <Svg w={260} h={195}><path d="M20,140L140,140L110,50L50,50Z" fill={C.cream} {...S} /><path d="M140,140L200,140L230,50L110,50Z" fill={C.sky} {...S} />
        <line x1={80} y1={50} x2={80} y2={140} {...dash} /><T x={88} y={95} fill={C.red} anchor="start">{l("h")}</T>
        <T x={80} y={155} size={12}>{l("a")}</T><T x={170} y={155} size={12}>{l("b")}</T><T x={80} y={40} size={12}>{l("b")}</T><T x={170} y={40} size={12}>{l("a")}</T>
        <path d="M20,166V172H200V166" fill="none" stroke={C.blue} strokeWidth={2} /><T x={110} y={184} fill={C.blue}>{`${l("a")} + ${l("b")}`}</T></Svg>;
    case "circle":
      return <Svg w={240} h={190}><circle cx={120} cy={95} r={75} fill={C.cream} {...S} /><line x1={45} y1={95} x2={195} y2={95} {...dash} />
        <line x1={120} y1={95} x2={173} y2={42} stroke={C.blue} strokeWidth={3} /><circle cx={120} cy={95} r={4} fill={INK} />
        <T x={140} y={60} fill={C.blue} anchor="end">{l("r")}</T><T x={120} y={116} fill={C.red}>{l("d")}</T><T x={108} y={86} size={11}>O</T></Svg>;
    case "rect":
      return <Svg w={260} h={160}><rect x={40} y={30} width={180} height={90} fill={C.cream} {...S} /><T x={130} y={140}>{l("a")}</T><T x={234} y={75} anchor="start">{l("b")}</T></Svg>;
    case "box": case "cube": {
      const [fw, fh, ox, oy] = kind === "cube" ? [100, 100, 45, -40] : [140, 80, 55, -35];
      const x = 70, y = 75;
      return <Svg w={300} h={200}>
        <path d={`M${x},${y}L${x + ox},${y + oy}H${x + fw + ox}L${x + fw},${y}Z`} fill="#fde68a" {...S} />
        <path d={`M${x + fw},${y}L${x + fw + ox},${y + oy}V${y + oy + fh}L${x + fw},${y + fh}Z`} fill={C.orange} {...S} />
        <rect x={x} y={y} width={fw} height={fh} fill={C.yellow} {...S} />
        <path d={`M${x + ox},${y + oy}V${y + oy + fh}H${x + fw + ox}M${x + ox},${y + oy + fh}L${x},${y + fh}`} fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="4 4" />
        <T x={x + fw / 2} y={y + fh + 16}>{l("a")}</T>
        <T x={x + fw + ox / 2 + 10} y={y + fh + oy / 2 + 12} anchor="start">{kind === "cube" ? l("a") : l("b")}</T>
        <T x={x - 8} y={y + fh / 2} anchor="end">{kind === "cube" ? l("a") : l("h")}</T></Svg>;
    }
    case "boxnet": {
      const ws = [80, 50, 80, 50], names = ["a", "b", "a", "b"], cols = [C.yellow, C.orange, C.yellow, C.orange];
      let x = 30;
      return <Svg w={330} h={160}>
        <path d="M30,30V24H290V30" fill="none" stroke={C.blue} strokeWidth={2} /><T x={160} y={12} fill={C.blue} size={12}>chu vi đáy = (a + b) × 2</T>
        {ws.map((w, i) => { const cx = x; x += w; return <g key={i}><rect x={cx} y={40} width={w} height={80} fill={cols[i]} {...S} /><T x={cx + w / 2} y={135}>{l(names[i])}</T></g>; })}
        <T x={16} y={80} fill={C.red}>{l("h")}</T></Svg>;
    }
    case "composite":
      return <Svg w={260} h={170}><path d="M30,40H190A45,45 0 0 1 190,130H30Z" fill={C.cream} {...S} /><line x1={190} y1={40} x2={190} y2={130} {...dash} />
        <T x={110} y={150}>{l("a")}</T><T x={40} y={85} anchor="start">{l("b")}</T><T x={184} y={85} fill={C.red} anchor="end">{l("d")}</T></Svg>;
    case "cutout":
      return <Svg w={220} h={190}><rect x={30} y={15} width={160} height={160} fill={C.yellow} {...S} /><circle cx={110} cy={95} r={80} fill="#fff" {...S} />
        <T x={110} y={95} fill="#6b7280" size={12}>khoét đi</T><T x={46} y={31} size={11}>còn</T></Svg>;
    case "semicircle":
      return <Svg w={260} h={150}><path d="M40,120A90,90 0 0 1 220,120" fill={C.cream} stroke={C.blue} strokeWidth={4} /><line x1={40} y1={120} x2={220} y2={120} stroke={C.red} strokeWidth={4} />
        <T x={130} y={138} fill={C.red} size={12}>{l("d")}</T><T x={130} y={18} fill={C.blue} size={12}>{l("c")}</T></Svg>;
  }
  return null;
}

/* ─── grid100: lưới 100 ô ─── [[grid100 25]] */
function Grid100({ args }: { args: string[] }) {
  const p = +args[0], s = 17;
  return (
    <div className="flex flex-col items-center gap-1">
      <Svg w={10 * s + 4} h={10 * s + 4} max={190}>
        {Array.from({ length: 100 }, (_, i) => <rect key={i} x={2 + (i % 10) * s} y={2 + Math.floor(i / 10) * s} width={s} height={s} fill={i < p ? C.blue : "#fff"} stroke={INK} strokeWidth={1} />)}
      </Svg>
      {p < 100 && <span className="text-sm font-black">{p} ô trong 100 ô = {p}%</span>}
    </div>
  );
}

/* ─── parts: sơ đồ đoạn thẳng ─── [[parts Bé:2 Lớn:3 tổng=60]] / hiệu=15 */
function Parts({ args }: { args: string[] }) {
  const rows = args.filter((a) => a.includes(":")).map((a) => { const [n, k] = a.split(":"); return { n, k: +k }; });
  const extra = args.find((a) => a.includes("="))?.split("=") ?? [];
  const u = 40, x0 = 52, max = Math.max(...rows.map((r) => r.k)), min = Math.min(...rows.map((r) => r.k));
  const h = rows.length * 42 + (extra[0] === "hiệu" ? 34 : 10), w = x0 + max * u + (extra[0] === "tổng" ? 80 : 14);
  return (
    <Svg w={w} h={h} max={Math.min(w * 1.25, 400)}>
      {rows.map((r, j) => (
        <g key={j}>
          <T x={x0 - 8} y={22 + j * 42} anchor="end" size={13}>{r.n}</T>
          {Array.from({ length: r.k }, (_, i) => (
            <rect key={i} x={x0 + i * u} y={8 + j * 42} width={u} height={28} fill={extra[0] === "hiệu" && i >= min ? C.pink : CYCLE[j] + "66"} stroke={INK} strokeWidth={2} />
          ))}
        </g>
      ))}
      {extra[0] === "tổng" && <>
        <path d={`M${x0 + max * u + 8},8H${x0 + max * u + 16}V${rows.length * 42 - 6}H${x0 + max * u + 8}`} fill="none" stroke={C.red} strokeWidth={2} />
        <T x={x0 + max * u + 22} y={rows.length * 21} anchor="start" fill={C.red} size={13}>{`tổng ${extra[1]}`}</T>
      </>}
      {extra[0] === "hiệu" && <>
        <path d={`M${x0 + min * u},${rows.length * 42 + 2}v6H${x0 + max * u}v-6`} fill="none" stroke={C.red} strokeWidth={2} />
        <T x={x0 + ((min + max) * u) / 2} y={rows.length * 42 + 22} fill={C.red} size={13}>{`hiệu ${extra[1]}`}</T>
      </>}
    </Svg>
  );
}

/* ─── motion: chuyển động ─── [[motion meet 50 40 180]] · chase v1 v2 d · apart v1 v2 · single v t */
function Motion({ args }: { args: string[] }) {
  const [kind, a, b, d] = args;
  const car = (x: number, emoji: string, dir: 1 | -1, v: string) => (
    <g>
      <text x={x} y={66} fontSize={30} textAnchor="middle" transform={dir === 1 ? `translate(${2 * x},0) scale(-1,1)` : undefined}>{emoji}</text>
      <line x1={x} y1={30} x2={x + dir * 46} y2={30} stroke={C.blue} strokeWidth={3} markerEnd="url(#mf-car)" />
      <T x={x + dir * 23} y={16} size={12} fill={C.blue}>{`${v} km/giờ`}</T>
    </g>
  );
  const brace = (x1: number, x2: number, label: string) => (
    <g><path d={`M${x1},96v6H${x2}v-6`} fill="none" stroke={C.red} strokeWidth={2} /><T x={(x1 + x2) / 2} y={114} size={12} fill={C.red}>{label}</T></g>
  );
  return (
    <Svg w={340} h={124}>
      <defs><marker id="mf-car" markerWidth="8" markerHeight="8" refX="5" refY="4" orient="auto"><path d="M0,0L8,4L0,8Z" fill={C.blue} /></marker></defs>
      <rect x={10} y={74} width={320} height={14} rx={7} fill="#d1d5db" stroke={INK} strokeWidth={2} />
      <line x1={20} y1={81} x2={320} y2={81} stroke="#fff" strokeWidth={2} strokeDasharray="10 8" />
      {kind === "meet" && <>{car(40, "🚗", 1, a)}{car(300, "🚙", -1, b)}{brace(40, 300, `cách nhau ${d} km`)}</>}
      {kind === "chase" && <>{car(40, "🚗", 1, a)}{car(170, "🛵", 1, b)}{brace(40, 170, `cách ${d} km`)}</>}
      {kind === "apart" && <>{car(140, "🚗", -1, a)}{car(200, "🚙", 1, b)}</>}
      {kind === "single" && <>
        {car(30, "🚗", 1, a)}
        {Array.from({ length: +b }, (_, i) => { const w = 290 / +b, x = 30 + i * w; return <g key={i}><path d={`M${x},96v6H${x + w}v-6`} fill="none" stroke={C.red} strokeWidth={2} /><T x={x + w / 2} y={114} size={11} fill={C.red}>{`giờ ${i + 1}: ${a} km`}</T></g>; })}
      </>}
    </Svg>
  );
}

/* ─── cubes: khối lập phương nhỏ ─── [[cubes 4 3 2]] (dài rộng cao) */
function Cubes({ args }: { args: string[] }) {
  const [A, B, Cz] = args.map(Number), s = 22;
  const P = (x: number, y: number, z: number) => [(x - y) * s * 0.866, (x + y) * s * 0.5 - z * s];
  const pts = (...ps: number[][]) => ps.map((p) => P(p[0], p[1], p[2]).join(",")).join(" ");
  const minX = P(0, B, 0)[0], maxX = P(A, 0, 0)[0], minY = P(0, 0, Cz)[1], maxY = P(A, B, 0)[1];
  const faces: ReactNode[] = [];
  for (let z = 0; z < Cz; z++) for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) {
    faces.push(<g key={`${x}${y}${z}`} stroke={INK} strokeWidth={1.2} strokeLinejoin="round">
      <polygon points={pts([x, y, z + 1], [x + 1, y, z + 1], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])} fill="#fde68a" />
      <polygon points={pts([x + 1, y, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x + 1, y, z + 1])} fill={C.orange} />
      <polygon points={pts([x, y + 1, z], [x + 1, y + 1, z], [x + 1, y + 1, z + 1], [x, y + 1, z + 1])} fill={C.yellow} />
    </g>);
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <svg viewBox={`${minX - 4} ${minY - 4} ${maxX - minX + 8} ${maxY - minY + 8}`} width="100%" style={{ maxWidth: 230 }} className="block">{faces}</svg>
      <span className="text-sm font-black"><K tex={`${A}\\times${B}\\times${Cz}=${A * B * Cz}`} /> khối</span>
    </div>
  );
}

/* ─── piechart / bars / bag ─── */
const kv = (args: string[]) => args.map((a) => { const [n, v] = a.split(":"); return { n: n.replace(/_/g, " "), v: num(v) }; });
function PieChart({ args }: { args: string[] }) {
  const items = kv(args), tot = items.reduce((s, i) => s + i.v, 0), c = 80, r = 70;
  const starts = items.map((_, i) => items.slice(0, i).reduce((s, x) => s + x.v, 0));
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Svg w={160} h={160} max={160}>
        {items.map((it, i) => {
          const a0 = (starts[i] / tot) * 2 * Math.PI, a1 = ((starts[i] + it.v) / tot) * 2 * Math.PI, big = a1 - a0 > Math.PI ? 1 : 0;
          return <path key={i} d={`M${c},${c}L${c + r * Math.sin(a0)},${c - r * Math.cos(a0)}A${r},${r} 0 ${big} 1 ${c + r * Math.sin(a1)},${c - r * Math.cos(a1)}Z`} fill={CYCLE[i % CYCLE.length]} stroke={INK} strokeWidth={2} />;
        })}
      </Svg>
      <div className="flex flex-col gap-1 text-sm font-black">
        {items.map((it, i) => <span key={i} className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-sm border-2 border-[#1a1a1a]" style={{ background: CYCLE[i % CYCLE.length] }} />{it.n}: {it.v}%</span>)}
      </div>
    </div>
  );
}
function Bars({ args }: { args: string[] }) {
  const items = kv(args), max = Math.max(...items.map((i) => i.v)), w = items.length * 54 + 20;
  return (
    <Svg w={w} h={150} max={Math.min(w * 1.3, 360)}>
      <line x1={10} y1={120} x2={w - 6} y2={120} stroke={INK} strokeWidth={2} />
      {items.map((it, i) => { const h = (it.v / max) * 92; return <g key={i}><rect x={20 + i * 54} y={120 - h} width={36} height={h} fill={CYCLE[i % CYCLE.length]} stroke={INK} strokeWidth={2} /><T x={38 + i * 54} y={112 - h} size={12}>{it.v}</T><T x={38 + i * 54} y={136} size={11}>{it.n}</T></g>; })}
    </Svg>
  );
}
const BALL: Record<string, string> = { đỏ: C.red, xanh: C.blue, vàng: C.yellow, lục: C.green, hồng: C.pink, cam: C.orange };
function Bag({ args }: { args: string[] }) {
  const balls = kv(args).flatMap((it) => Array.from({ length: it.v }, () => BALL[it.n] ?? "#9ca3af"));
  const per = Math.min(5, balls.length), rows = Math.ceil(balls.length / per), w = per * 34 + 40;
  return (
    <Svg w={w} h={rows * 34 + 40} max={240}>
      <path d={`M10,20Q${w / 2},6 ${w - 10},20V${rows * 34 + 30}Q${w / 2},${rows * 34 + 40} 10,${rows * 34 + 30}Z`} fill={C.cream} {...S} />
      {balls.map((col, i) => <circle key={i} cx={37 + (i % per) * 34} cy={40 + Math.floor(i / per) * 34} r={13} fill={col} stroke={INK} strokeWidth={2} />)}
    </Svg>
  );
}

/* ─── column: đặt tính thẳng dấu phẩy ─── [[column 12,5 + 3,75 = 16,25]] */
const ColRow = ({ cells, sign }: { cells: string[]; sign: string }) => (
  <div className="flex">
    <span className="w-6 text-center text-blue-700">{sign}</span>
    {cells.map((c, i) => (
      <span key={i} className={`w-6 text-center ${c === "," ? "bg-yellow-200 text-red-600" : ""} ${c === "+0" ? "text-orange-500 underline decoration-dashed" : ""}`}>{c === "+0" ? "0" : c}</span>
    ))}
  </div>
);
function Column({ args }: { args: string[] }) {
  const nums = args.filter((_, i) => i % 2 === 0), op = args[1];
  const split = nums.map((n) => n.split(","));
  const mi = Math.max(...split.map(([i]) => i.length)), md = Math.max(...split.map(([, d = ""]) => d.length));
  const cells = (n: string[]) => {
    const [i, d = ""] = n;
    return [...Array(mi - i.length).fill(" "), ...i.split(""), md ? "," : "", ...d.split(""), ...Array(md - d.length).fill("+0")].filter((c) => c !== "");
  };
  return (
    <div className="mx-auto w-fit font-mono text-2xl font-black leading-snug">
      <ColRow cells={cells(split[0])} sign="" />
      <ColRow cells={cells(split[1])} sign={op} />
      <div className="my-1 border-t-[3px] border-[#1a1a1a]" />
      {split[2] && <ColRow cells={cells(split[2])} sign="" />}
    </div>
  );
}

/* ─── percentbar: giá gốc 100% giảm/tăng ─── [[percentbar -15]] */
function PercentBar({ args }: { args: string[] }) {
  const p = +args[0], total = 100 + Math.max(0, p);
  const seg = (w: number, bg: string, label: string) => (
    <div className="flex h-10 items-center justify-center border-2 border-[#1a1a1a] text-center text-xs font-black leading-tight" style={{ width: `${(w / total) * 100}%`, background: bg }}>{label}</div>
  );
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2">
      <div className="flex">{seg(100, C.sky, "Giá gốc = 100%")}</div>
      <div className="flex">
        {p < 0 ? <>{seg(100 + p, C.green, `còn ${100 + p}%`)}{seg(-p, "#fecaca", `giảm ${-p}%`)}</> : <>{seg(100, C.sky, "100%")}{seg(p, C.orange, `+${p}%`)}</>}
      </div>
    </div>
  );
}

export default function TheoryViz({ spec }: { spec: string }) {
  const [main, caption] = spec.split(" # ");
  const [type, ...args] = main.trim().split(/\s+/);
  const body = (() => {
    switch (type) {
      case "place": return <Place args={args} />;
      case "frac": return <Frac args={args} />;
      case "mixed": return <Mixed args={args} />;
      case "round": return <Round args={args} />;
      case "ladder": return <Ladder args={args} />;
      case "shift": return <Shift args={args} />;
      case "chips": return <Chips raw={main.trim().slice(6)} />;
      case "shape": return <Shape args={args} />;
      case "grid100": return <Grid100 args={args} />;
      case "parts": return <Parts args={args} />;
      case "motion": return <Motion args={args} />;
      case "cubes": return <Cubes args={args} />;
      case "piechart": return <PieChart args={args} />;
      case "bars": return <Bars args={args} />;
      case "bag": return <Bag args={args} />;
      case "column": return <Column args={args} />;
      case "percentbar": return <PercentBar args={args} />;
    }
    return null;
  })();
  if (!body) return null;
  return (
    <figure className="card-comic-sm my-3 rounded-2xl bg-white p-3">
      {body}
      {caption && <figcaption className="mt-2 text-center text-sm font-bold text-gray-600 [&_p]:font-bold!"><MathText content={caption} /></figcaption>}
    </figure>
  );
}
