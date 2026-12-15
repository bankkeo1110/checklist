"use client";

// Lý thuyết chia thành nhiều trang nhỏ: Bản chất → từng mục ①②… → Hay nhầm → Ví dụ (bấm để xem lời giải).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import MathText from "./MathText";
import TheoryViz from "./TheoryViz";
import { vizSpec } from "@/lib/mathfun/theoryViz";

type Example = { q: string; a: string };
type Page =
  | { kind: "lines"; title: string; icon: string; tone: string; lines: string[] }
  | { kind: "examples"; title: string; items: { ex: Example; n: number }[] };

const HEADING = /^\*\*[①-⑨]/;

export function theoryPages(rule: string, examples: Example[]): Page[] {
  const pages: Page[] = [];
  let cur: Page | null = null;
  for (const line of rule.split("\n")) {
    if (HEADING.test(line)) {
      cur = { kind: "lines", title: line, icon: "", tone: "bg-white", lines: [] };
      pages.push(cur);
    } else if (line.startsWith("⚠️")) {
      pages.push({ kind: "lines", title: "Cẩn thận bẫy!", icon: "⚠️", tone: "bg-red-50", lines: [line.replace(/^⚠️\s*(\*\*Hay nhầm:\*\*)?\s*/, "").replace(/^./, (c) => c.toUpperCase())] });
      cur = null;
    } else if (!cur) {
      cur = { kind: "lines", title: "Hiểu bản chất", icon: "💡", tone: "bg-yellow-50", lines: [line.replace(/^💡\s*\*\*Bản chất:\*\*\s*/, "").replace(/^./, (c) => c.toUpperCase())] };
      pages.push(cur);
    } else if (cur.kind === "lines") cur.lines.push(line);
  }
  for (let i = 0; i < examples.length; i += 2) {
    pages.push({ kind: "examples", title: "Thử cùng nhau", items: examples.slice(i, i + 2).map((ex, j) => ({ ex, n: i + j + 1 })) });
  }
  return pages;
}

function Line({ text }: { text: string }) {
  const spec = vizSpec(text);
  if (spec) return <TheoryViz spec={spec} />;
  if (text.startsWith("👉"))
    return (
      <div className="my-2 rounded-xl border-2 border-blue-300 bg-blue-50 px-3 py-2 [&_p]:font-normal!">
        <span className="mr-1 text-xs font-black uppercase tracking-wide text-blue-700">Ví dụ</span>
        <MathText content={text.replace(/^👉\s*/, "")} />
      </div>
    );
  return <div className="my-2 text-[17px] leading-relaxed [&_p]:font-normal!"><MathText content={text} /></div>;
}

function ExampleCard({ ex, n }: { ex: Example; n: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card-comic-sm rounded-2xl bg-white p-4">
      <div className="mb-2 font-bold text-[17px] [&_p]:font-bold!"><MathText content={`**Ví dụ ${n}:** ${ex.q}`} /></div>
      {open ? (
        <div className="animate-pop rounded-xl border-l-4 border-green-500 bg-green-50 px-3 py-2 [&_p]:font-normal!"><MathText content={`✅ ${ex.a}`} /></div>
      ) : (
        <button onClick={() => setOpen(true)} className="w-full rounded-xl border-2 border-dashed border-green-500 py-2 font-black text-green-700 hover:bg-green-50">
          🤔 Tự nghĩ trước, rồi bấm xem lời giải
        </button>
      )}
    </div>
  );
}

export default function TheoryPager({ rule, examples, finish }: { rule: string; examples: Example[]; finish: ReactNode }) {
  const pages = useMemo(() => theoryPages(rule, examples), [rule, examples]);
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const go = (d: number) => setI((x) => Math.min(pages.length - 1, Math.max(0, x + d)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [i]);

  const p = pages[i], last = i === pages.length - 1;
  return (
    <div
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="mb-3 flex items-center gap-1.5">
        {pages.map((_, k) => (
          <button key={k} onClick={() => setI(k)} aria-label={`Trang ${k + 1}`}
            className={`h-3 flex-1 rounded-full border-2 border-[#1a1a1a] transition ${k < i ? "bg-green-500" : k === i ? "bg-[#FFD015]" : "bg-white"}`} />
        ))}
        <span className="ml-1 shrink-0 text-xs font-black text-gray-500">{i + 1}/{pages.length}</span>
      </div>

      <div key={i} className={`card-comic animate-pop mb-4 min-h-[320px] rounded-2xl p-5 ${p.kind === "lines" ? p.tone : "bg-yellow-50"}`}>
        {p.kind === "lines" ? (
          <>
            <h2 className="mb-2 text-xl font-black [&_p]:font-black!">
              {p.icon ? `${p.icon} ${p.title}` : <MathText content={p.title} />}
            </h2>
            {p.lines.map((l, k) => <Line key={k} text={l} />)}
          </>
        ) : (
          <>
            <h2 className="mb-3 text-xl font-black">✏️ {p.title}</h2>
            <div className="flex flex-col gap-3">{p.items.map((it) => <ExampleCard key={it.n} {...it} />)}</div>
          </>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={() => go(-1)} disabled={i === 0}
          className="card-comic-sm rounded-2xl bg-white px-5 py-3 font-black disabled:opacity-40">← Trước</button>
        {last ? <div className="flex-1">{finish}</div> : (
          <button onClick={() => go(1)}
            className="card-comic flex-1 rounded-2xl bg-[#4A6CF7] py-3 text-lg font-black text-white hover:bg-blue-600">Tiếp →</button>
        )}
      </div>
    </div>
  );
}
