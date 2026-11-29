"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { skillNote } from "@/lib/mathfun/exams/skills";
import { formulasFor } from "@/lib/mathfun/exams/formulas";
import { LESSONS } from "@/lib/mathfun/curriculum";
import MathText from "@/components/mathfun/MathText";

interface ExamSummary {
  id: string;
  title: string;
  grade: number;
  skills: { label: string; count: number }[];
}
interface Attempt {
  examId: string;
  bySkill: Record<string, { correct: number; total: number }>;
}

/** Lessons to practise for a skill: the lesson itself, or the ones a written part draws on. */
const PRACTICE: Record<string, string[]> = {
  "Đặt tính rồi tính (số thập phân)": ["hk1-cong-tru-stp", "hk1-nhan-stp", "hk1-chia-stp"],
  "Điền số thích hợp (đổi đơn vị)": ["hk1-don-vi-do", "hk1-dien-tich-ha"],
  "Giải bài toán có lời văn": ["hk1-bai-toan-tong-hop", "hk1-hinh-thang", "hk2-hinh-tron"],
  "Tính thuận tiện, tìm x": ["kn-on-tap-so-tu-nhien", "hk1-cong-tru-stp"],
};
const lessonsFor = (skill: string) => {
  const own = LESSONS.find((l) => l.label === skill);
  const ids = own ? [own.id] : PRACTICE[skill] ?? [];
  return ids.map((id) => LESSONS.find((l) => l.id === id)).filter((l): l is (typeof LESSONS)[number] => !!l);
};

type Stat = { label: string; correct: number; total: number; accuracy: number | null };

function SkillCard({ s, highlight }: { s: Stat; highlight?: boolean }) {
  const weak = s.accuracy !== null && s.accuracy < 0.7;
  const note = skillNote(s.label);
  const formulas = formulasFor(s.label);
  const lessons = lessonsFor(s.label);
  return (
    <div className={`rounded-2xl border-2 p-4 ${highlight ? "border-red-300 bg-red-50" : weak ? "border-amber-300 bg-amber-50" : "border-gray-100 bg-white"}`}>
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <h2 className="font-black text-gray-800">{s.label}</h2>
        {s.accuracy !== null ? (
          <span className={`text-sm font-black ${weak ? "text-amber-700" : "text-green-600"}`}>
            {s.correct}/{s.total} câu đúng ({Math.round(s.accuracy * 100)}%){weak && " — nên ôn lại"}
          </span>
        ) : (
          <span className="text-sm font-semibold text-gray-400">Chưa làm bài nào</span>
        )}
      </div>

      {formulas.length > 0 && (
        <div className="rounded-xl bg-white border border-amber-200 px-3 py-2 mb-2">
          <div className="font-black text-amber-700 text-sm mb-1">📐 Công thức cần nhớ</div>
          <ul className="flex flex-col gap-1 text-sm">
            {formulas.map((f) => (
              <li key={f.name} className="font-semibold text-gray-800"><MathText content={`**${f.name}:** ${f.f}`} /></li>
            ))}
          </ul>
        </div>
      )}

      {note && (
        <div className="rounded-xl bg-white border border-blue-200 px-3 py-2 text-sm text-gray-700 leading-relaxed">
          <div className="font-black text-blue-700 mb-1">💡 Quy tắc, cách làm</div>
          <MathText content={note} />
        </div>
      )}

      {lessons.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {lessons.map((l) => (
            <Link key={l.id} href={`/mathfun/practice?topic=${l.id}`}
              className="card-comic-sm bg-[#4A6CF7] text-white font-black text-sm px-3 py-1.5 rounded-xl hover:opacity-90 transition">
              ✏️ Luyện: {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function LearnInner() {
  const params = useSearchParams();
  const fromExam = params.get("exam");
  const missed = useMemo(() => (params.get("miss") ?? "").split("|").filter(Boolean), [params]);

  const [exams, setExams] = useState<ExamSummary[] | null>(null);
  const [attempts, setAttempts] = useState<Attempt[] | null>(null);

  useEffect(() => {
    fetch("/api/mathfun/exams").then((r) => r.json()).then((d) => setExams(d.exams ?? [])).catch(() => setExams([]));
    fetch("/api/mathfun/exams/attempts").then((r) => r.json()).then((d) => setAttempts(d.attempts ?? [])).catch(() => setAttempts([]));
  }, []);

  const { tried, untried } = useMemo(() => {
    const stats = new Map<string, { correct: number; total: number }>();
    for (const a of attempts ?? []) {
      for (const [label, s] of Object.entries(a.bySkill)) {
        const cur = stats.get(label) ?? { correct: 0, total: 0 };
        cur.correct += s.correct;
        cur.total += s.total;
        stats.set(label, cur);
      }
    }
    // Skills of the grades the kid has worked on (lớp 5 by default), tried or not.
    const grades = new Set((attempts ?? []).map((a) => exams?.find((e) => e.id === a.examId)?.grade).filter(Boolean));
    if (!grades.size) grades.add(5);
    const all = new Set<string>(stats.keys());
    for (const e of exams ?? []) if (grades.has(e.grade)) for (const s of e.skills) all.add(s.label);

    const list: Stat[] = [...all].map((label) => {
      const s = stats.get(label) ?? { correct: 0, total: 0 };
      return { label, ...s, accuracy: s.total ? s.correct / s.total : null };
    });
    return {
      tried: list.filter((s) => s.accuracy !== null && !missed.includes(s.label)).sort((a, b) => a.accuracy! - b.accuracy!),
      untried: list.filter((s) => s.accuracy === null && !missed.includes(s.label)).sort((a, b) => a.label.localeCompare(b.label)),
    };
  }, [exams, attempts, missed]);

  const missedStats: Stat[] = missed.map((label) => {
    const s = [...(attempts ?? [])].reduce((acc, a) => {
      const x = a.bySkill[label];
      return x ? { correct: acc.correct + x.correct, total: acc.total + x.total } : acc;
    }, { correct: 0, total: 0 });
    return { label, ...s, accuracy: s.total ? s.correct / s.total : null };
  });

  const loading = exams === null || attempts === null;
  const weak = tried.filter((s) => s.accuracy! < 0.7), ok = tried.filter((s) => s.accuracy! >= 0.7);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-black text-blue-700 mb-2">🌱 Ôn kĩ năng còn yếu</h1>
        <p className="text-gray-500 font-semibold">Mỗi kĩ năng có công thức cần nhớ, quy tắc làm bài và nút luyện thêm đúng dạng đó.</p>
        {fromExam && (
          <Link href={`/mathfun/exams/${fromExam}`} className="inline-block mt-3 card-comic-sm bg-white font-black text-sm px-3 py-1.5 rounded-lg">
            ← Quay lại bài thi
          </Link>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 text-2xl">Đang tải… ⏳</div>
      ) : (
        <div className="flex flex-col gap-6">
          {missedStats.length > 0 && (
            <section>
              <h2 className="font-black text-lg text-red-600 mb-2">🎯 Bé vừa làm sai trong đề này</h2>
              <div className="flex flex-col gap-3">{missedStats.map((s) => <SkillCard key={s.label} s={s} highlight />)}</div>
            </section>
          )}
          {weak.length > 0 && (
            <section>
              <h2 className="font-black text-lg text-amber-700 mb-2">⚠️ Cần ôn lại (đúng dưới 70%)</h2>
              <div className="flex flex-col gap-3">{weak.map((s) => <SkillCard key={s.label} s={s} />)}</div>
            </section>
          )}
          {ok.length > 0 && (
            <section>
              <h2 className="font-black text-lg text-green-700 mb-2">✅ Đã làm tốt</h2>
              <div className="flex flex-col gap-3">{ok.map((s) => <SkillCard key={s.label} s={s} />)}</div>
            </section>
          )}
          {untried.length > 0 && (
            <details className="rounded-2xl border-2 border-gray-100 bg-white p-4">
              <summary className="font-black text-gray-600 cursor-pointer">📚 Các kĩ năng chưa làm trong đề thi ({untried.length})</summary>
              <div className="flex flex-col gap-3 mt-3">{untried.map((s) => <SkillCard key={s.label} s={s} />)}</div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-2xl">Đang tải… ⏳</div>}>
      <LearnInner />
    </Suspense>
  );
}
