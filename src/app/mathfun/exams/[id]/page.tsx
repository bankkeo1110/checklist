"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import MathText from "@/components/mathfun/MathText";
import { scoreLabel, scoreOf10 } from "@/lib/mathfun/exams/types";
import { EXAM_PASS_SCORE, HK1_EXAM_IDS } from "@/lib/mathfun/islands";
import RewardGames from "@/components/mathfun/RewardGames";
import { addCredit, hasClearedBefore, markCleared } from "@/lib/mathfun/footballCredit";
import { examRewardMinutes } from "@/lib/mathfun/practice-logic";
import { loadExamScores } from "@/lib/mathfun/examProgress";
import { skillNote } from "@/lib/mathfun/exams/skills";
import { formulasFor } from "@/lib/mathfun/exams/formulas";

type QuestionType = "single" | "multi" | "fill" | "choose";

interface SafeQuestion {
  type: QuestionType;
  skill: string;
  content: string;
  choices?: string[];
  blankCount?: number;
  dropdowns?: { options: string[] }[];
}

interface SafeExam {
  id: string;
  title: string;
  durationMinutes: number;
  questions: SafeQuestion[];
}

interface SubmitResult {
  id?: number;
  correct: number;
  total: number;
  finishedAt?: string | null;
  variant?: number;
  bySkill: Record<string, { correct: number; total: number }>;
  answers: Record<number, { given: unknown; isCorrect: boolean; correctAnswer: string; points?: number; earned?: number; explanation?: string; why?: string[]; parts?: boolean[] }>;
}

type Answer = number | number[] | string[] | undefined;
type Answers = Record<number, Answer>;

// The paper being worked on is kept in this browser, so leaving and coming back resumes it.
const draftKey = (sid: number | null, examId: string) => `mathfun_exam_draft_v1:${sid ?? "x"}:${examId}`;
function readDraft(key: string): Answers | null {
  try { const d = JSON.parse(localStorage.getItem(key) ?? "null"); return d && Object.keys(d).length ? d : null; } catch { return null; }
}
const writeDraft = (key: string, a: Answers) => {
  try {
    localStorage.setItem(key, JSON.stringify(a));
    if (!localStorage.getItem(`${key}:at`)) localStorage.setItem(`${key}:at`, String(Date.now()));
  } catch { /* storage blocked */ }
};
const dropDraft = (key: string) => { try { localStorage.removeItem(key); localStorage.removeItem(`${key}:sec`); localStorage.removeItem(`${key}:at`); localStorage.removeItem(`${key}:v`); } catch { /* storage blocked */ } };
/** Seconds spent on the paper so far (only while the page is open and visible). */
const readSec = (key: string) => { try { return Math.max(0, Number(localStorage.getItem(`${key}:sec`)) || 0); } catch { return 0; } };
const writeSec = (key: string, sec: number) => { try { localStorage.setItem(`${key}:sec`, String(sec)); } catch { /* storage blocked */ } };
const clock = (sec: number) => {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s).padStart(2, "0")}`;
};

const draftVariant = (key: string) => { try { return Number(localStorage.getItem(`${key}:v`)) || 0; } catch { return 0; } };
/** A redo: the same dạng with fresh numbers. */
const newVariant = () => 1 + Math.floor(Math.random() * 998);

/** An attempt's saved answers back into the shape the inputs use. */
const givenOf = (r: SubmitResult): Answers =>
  Object.fromEntries(Object.entries(r.answers).filter(([, d]) => d.given !== null && d.given !== undefined).map(([k, d]) => [Number(k), d.given as Answer]));
const when = (d?: string | null) =>
  d ? new Date(d).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "";

type QResult = SubmitResult["answers"][number];

/** Under each graded question: why it's right/wrong, the formulas it uses, the worked solution. */
function ReviewBox({ skill, r }: { skill: string; r: QResult }) {
  const formulas = formulasFor(skill);
  const solution = r.explanation ?? skillNote(skill);
  const partial = !r.isCorrect && (r.earned ?? 0) > 0;
  return (
    <details open={!r.isCorrect} className={`mt-3 rounded-xl border-2 px-3 py-2 ${r.isCorrect ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
      <summary className={`cursor-pointer text-sm font-black ${r.isCorrect ? "text-green-700" : "text-red-600"}`}>
        🔍 {r.isCorrect ? "Vì sao đúng" : partial ? "Đúng một phần — vì sao còn sai" : "Vì sao sai"} · công thức · lời giải
      </summary>
      <div className="mt-2 flex flex-col gap-2.5 text-sm">
        {!r.isCorrect && (
          <div className="font-bold text-green-700"><MathText content={`✔ Đáp án đúng: ${r.correctAnswer}`} /></div>
        )}
        {!r.isCorrect && r.why && r.why.length > 0 && (
          <div>
            <div className="font-black text-red-600 mb-0.5">❌ Vì sao sai</div>
            <ul className="list-disc pl-5 flex flex-col gap-1 font-semibold text-gray-800">
              {r.why.map((w, k) => <li key={k}><MathText content={w} /></li>)}
            </ul>
          </div>
        )}
        {r.isCorrect && (
          <div className="font-semibold text-gray-800">
            <span className="font-black text-green-700">✅ Bé làm đúng</span>
            {formulas.length > 0 && <> vì đã áp dụng đúng: <b>{formulas.map((f) => f.name.toLowerCase()).slice(0, 2).join(", ")}</b></>}. Xem lại các bước bên dưới để nhớ lâu hơn.
          </div>
        )}
        {formulas.length > 0 && (
          <div className="rounded-lg bg-white border border-amber-200 px-2.5 py-2">
            <div className="font-black text-amber-700 mb-1">📐 Công thức cần nhớ</div>
            <ul className="flex flex-col gap-1">
              {formulas.map((f) => (
                <li key={f.name} className="font-semibold text-gray-800"><MathText content={`**${f.name}:** ${f.f}`} /></li>
              ))}
            </ul>
          </div>
        )}
        {solution && (
          <div className="rounded-lg bg-white border border-blue-200 px-2.5 py-2">
            <div className="font-black text-blue-700 mb-1">💡 {r.explanation ? "Lời giải từng bước" : "Cách làm"}</div>
            <div className="font-semibold text-gray-800"><MathText content={solution} /></div>
          </div>
        )}
      </div>
    </details>
  );
}

export default function TakeExamPage() {
  const { id } = useParams<{ id: string }>();
  const [exam, setExam] = useState<SafeExam | null>(null);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [rewardMin, setRewardMin] = useState(0);
  const [rewardRedo, setRewardRedo] = useState(false);
  const [error, setError] = useState("");
  const [key, setKey] = useState<string | null>(null);
  const [history, setHistory] = useState<SubmitResult[]>([]); // newest first
  /** Which lần is on screen: null = the paper being worked on / just submitted. */
  const [viewing, setViewing] = useState<number | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  /** Which numbers the paper on screen has (0 = original; a redo gets new numbers). */
  const [variant, setVariant] = useState(0);
  const papers = useRef(new Map<number, SafeExam>());
  const submitRef = useRef<(auto: boolean) => void>(() => {});
  const autoSubmitted = useRef(false);

  // Papers already passed (on any device) are marked cleared before submitting, so a redo pays nothing.
  useEffect(() => { void loadExamScores(); }, []);

  async function paperFor(v: number): Promise<SafeExam | null> {
    if (!papers.current.has(v)) {
      const d = await fetch(`/api/mathfun/exams/${id}?v=${v}`).then((r) => r.json()).catch(() => ({}));
      if (!d?.exam) return null;
      papers.current.set(v, d.exam);
    }
    return papers.current.get(v) ?? null;
  }
  async function showPaper(v: number) {
    setVariant(v);
    setExam(await paperFor(v));
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      const [me, h] = await Promise.all([
        fetch("/api/mathfun/me").then((r) => r.json()).catch(() => ({})),
        fetch(`/api/mathfun/exams/attempts?examId=${encodeURIComponent(id)}`).then((r) => r.json()).catch(() => ({})),
      ]);
      if (!alive) return;
      const k = draftKey(me?.user?.studentId ?? null, id);
      const past: SubmitResult[] = h?.attempts ?? [];
      setKey(k);
      setHistory(past);
      // Coming back: carry on with an unfinished paper; otherwise show the last result.
      // A paper started before a parent restarted the exams is thrown away.
      if (h?.resetAt) {
        let at = 0;
        try { at = Number(localStorage.getItem(`${k}:at`)) || 0; } catch { /* storage blocked */ }
        if (at < Date.parse(h.resetAt)) dropDraft(k);
      }
      const draft = readDraft(k);
      let v = 0;
      if (draft) { setAnswers(draft); setResumed(true); setElapsed(readSec(k)); v = draftVariant(k); }
      else if (past.length) { setResult(past[0]); setAnswers(givenOf(past[0])); setViewing(past.length); v = past[0].variant ?? 0; }
      else { setElapsed(readSec(k)); v = h?.resetAt ? newVariant() : 0; }
      if (!alive) return;
      await showPaper(v);
    })();
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per paper id
  }, [id]);

  // Stopwatch for the paper being worked on: ticks while the tab is visible, survives leaving.
  useEffect(() => {
    if (!key || !exam || result) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setElapsed((s) => { const n = Math.min(s + 1, exam.durationMinutes * 60); writeSec(key, n); return n; });
    }, 1000);
    return () => clearInterval(t);
  }, [key, exam, result]);

  // Time's up (the paper's full minutes, e.g. 40): hand the paper in automatically, once.
  useEffect(() => {
    if (!exam || result || submitting || autoSubmitted.current) return;
    if (elapsed >= exam.durationMinutes * 60) {
      autoSubmitted.current = true;
      submitRef.current(true);
    }
  }, [elapsed, exam, result, submitting]);

  // Save every change to the paper being worked on, with which numbers it has.
  useEffect(() => {
    if (!key || result || !Object.keys(answers).length) return;
    writeDraft(key, answers);
    try { localStorage.setItem(`${key}:v`, String(variant)); } catch { /* storage blocked */ }
  }, [key, result, answers, variant]);

  function startOver() {
    if (key) dropDraft(key);
    void showPaper(newVariant()); // same dạng, new numbers: the kid has to work it out again
    setResult(null); setAnswers({}); setViewing(null); setJustSubmitted(false); setResumed(false); setRewardMin(0); setElapsed(0);
    setTimedOut(false); autoSubmitted.current = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showAttempt(n: number) {
    const r = history[history.length - n];
    if (!r) return;
    setResult(r); setAnswers(givenOf(r)); setViewing(n); setJustSubmitted(false);
    void showPaper(r.variant ?? 0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function continueDraft() {
    const d = key ? readDraft(key) : null;
    void showPaper(d && key ? draftVariant(key) : newVariant());
    setResult(null); setAnswers(d ?? {}); setViewing(null); setJustSubmitted(false); setResumed(!!d); setElapsed(d && key ? readSec(key) : 0);
  }

  function setBlank(qIndex: number, blankIndex: number, value: string) {
    setAnswers((a) => {
      const current = (a[qIndex] as string[] | undefined) ?? [];
      const next = [...current];
      next[blankIndex] = value;
      return { ...a, [qIndex]: next };
    });
  }

  function toggleMulti(qIndex: number, choiceIndex: number) {
    setAnswers((a) => {
      const current = (a[qIndex] as number[] | undefined) ?? [];
      const next = current.includes(choiceIndex) ? current.filter((i) => i !== choiceIndex) : [...current, choiceIndex];
      return { ...a, [qIndex]: next };
    });
  }

  submitRef.current = (auto) => { void submit(auto); };
  async function submit(auto = false) {
    if (!exam) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/mathfun/exams/${id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, variant }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Không nộp được bài.");
        return;
      }
      if (key) dropDraft(key);
      setResult(data);
      setHistory((h) => [data, ...h]);
      setViewing(history.length + 1);
      setJustSubmitted(true);
      setTimedOut(auto);
      setResumed(false);
      // A passed paper counts toward the test island on the map and, the first time only,
      // pays football minutes (a redo of an already-passed paper earns nothing).
      const score10 = scoreOf10(data.correct, data.total);
      const minutes = examRewardMinutes(score10, history.length > 0 || hasClearedBefore(exam.id));
      setRewardRedo(history.length > 0 || hasClearedBefore(exam.id));
      if (minutes > 0) addCredit(minutes * 60);
      setRewardMin(minutes);
      if (score10 >= EXAM_PASS_SCORE) markCleared(exam.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Lỗi kết nối. Thử lại nhé.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!exam) return <div className="text-center py-20 text-2xl">Đang tải… ⏳</div>;

  const hasDraft = !!result && !!key && !!readDraft(key);
  const answeredCount = exam.questions.filter((_, i) => {
    const a = answers[i];
    return a !== undefined && (!Array.isArray(a) || a.every((x) => x !== undefined && x !== ""));
  }).length;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <Link href={HK1_EXAM_IDS.includes(id) ? "/mathfun" : "/mathfun/exams"} className="card-comic-sm bg-white font-black text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50 transition">
          {HK1_EXAM_IDS.includes(id) ? "← Bản đồ" : "← Danh sách đề"}
        </Link>
        <h1 className="font-black text-xl text-center">{exam.title}</h1>
        <span className="text-sm font-bold text-gray-400">{exam.durationMinutes} phút</span>
      </div>

      {!result && (
        <div className={`fixed right-3 top-24 z-40 card-comic-sm rounded-2xl px-3 py-2 text-center select-none ${
          elapsed >= (exam.durationMinutes - 1) * 60 ? "bg-red-100 text-red-700 animate-pulse" : elapsed >= (exam.durationMinutes - 5) * 60 ? "bg-amber-100 text-amber-800" : "bg-white"}`}>
          <div className="text-[10px] font-black text-gray-500">⏱ CÒN LẠI</div>
          <div className="font-black text-xl tabular-nums leading-tight">{clock(Math.max(0, exam.durationMinutes * 60 - elapsed))}</div>
          <div className="text-[10px] font-bold text-gray-400">đã làm {clock(elapsed)}</div>
        </div>
      )}

      {history.length > 0 && (
        <div className="card-comic-sm bg-white rounded-2xl px-3 py-2.5 mb-4">
          <div className="text-xs font-black text-gray-500 mb-1.5">📜 Lịch sử làm đề này — bấm để xem lại bài và lời giải</div>
          <div className="flex flex-wrap gap-1.5">
            {[...history].reverse().map((h, i) => {
              const n = i + 1, s10 = scoreOf10(h.correct, h.total);
              return (
                <button key={h.id ?? n} onClick={() => showAttempt(n)}
                  className={`rounded-xl border-2 px-2.5 py-1 text-xs font-black transition ${viewing === n ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-blue-300"}`}>
                  Lần {n} · <span className={s10 >= EXAM_PASS_SCORE ? "text-green-600" : "text-amber-600"}>{scoreLabel(h.correct, h.total)}</span>
                  {h.finishedAt && <span className="block text-[10px] font-bold text-gray-400">{when(h.finishedAt)}</span>}
                </button>
              );
            })}
            {!result ? (
              <span className="rounded-xl border-2 border-dashed border-blue-400 bg-blue-50 px-2.5 py-1 text-xs font-black text-blue-700 self-center">Lần {history.length + 1} · đang làm</span>
            ) : hasDraft ? (
              <button onClick={continueDraft} className="rounded-xl border-2 border-dashed border-blue-400 px-2.5 py-1 text-xs font-black text-blue-700">▶️ Làm tiếp bài đang dở</button>
            ) : null}
          </div>
        </div>
      )}

      {resumed && !result && (
        <div className="rounded-xl bg-blue-50 border-2 border-blue-300 px-3 py-2 mb-4 text-sm font-bold text-blue-800 flex items-center gap-2">
          <span className="flex-1">▶️ Bé đang làm dở đề này — đã khôi phục các câu đã làm. Làm tiếp rồi nộp bài nhé!</span>
          <button onClick={startOver} className="text-xs underline shrink-0">Làm lại từ đầu</button>
        </div>
      )}

      {result && (
        <div className="card-comic bg-white rounded-2xl p-6 mb-5 text-center">
          <div className="text-6xl mb-2">{result.correct === result.total ? "🏆" : scoreOf10(result.correct, result.total) >= EXAM_PASS_SCORE ? "🎉" : "💪"}</div>
          {viewing !== null && <p className="text-sm font-black text-gray-400">Lần {viewing}{result.finishedAt ? ` · ${when(result.finishedAt)}` : ""}</p>}
          <p className="font-black text-2xl">Kết quả: {scoreLabel(result.correct, result.total)}</p>
          {(() => {
            const rs = Object.values(result.answers);
            const full = rs.filter((r) => r.isCorrect).length, part = rs.filter((r) => !r.isCorrect && (r.earned ?? 0) > 0).length;
            return (
              <p className="text-sm font-bold text-gray-500">
                ✅ Đúng hết {full}/{exam.questions.length} câu{part > 0 && <> · 🟡 đúng một phần {part} câu (ý đúng vẫn được tính điểm)</>}
              </p>
            );
          })()}
          {justSubmitted && timedOut && (
            <p className="text-sm font-black text-red-600">⏰ Hết {exam.durationMinutes} phút — bài đã được tự động nộp.</p>
          )}
          {justSubmitted && !timedOut && elapsed > 0 && (
            <p className="text-sm font-bold text-gray-500">⏱ Thời gian làm bài: {clock(elapsed)} (đề cho {exam.durationMinutes} phút)</p>
          )}
          {HK1_EXAM_IDS.includes(exam.id) && (
            <p className={`mt-1 font-black ${scoreOf10(result.correct, result.total) >= EXAM_PASS_SCORE ? "text-green-600" : "text-amber-600"}`}>
              {scoreOf10(result.correct, result.total) >= EXAM_PASS_SCORE
                ? `✅ Đạt! Đề này được tính vào đảo Thi học kì 1.`
                : `Cần từ ${EXAM_PASS_SCORE} điểm để đề được tính vào đảo Thi học kì 1 — xem lại câu sai rồi làm lại nhé!`}
            </p>
          )}
          {!justSubmitted ? null : rewardMin > 0 ? (
            <div className="mt-3">
              <p className="mb-2 font-black text-green-700">
                🎁 +{rewardMin.toLocaleString("vi-VN")} phút chơi game!{rewardRedo && " (làm lại nên được 1/2)"} Chọn 1 trong 2:
              </p>
              <RewardGames />
            </div>
          ) : (
            <p className="mt-2 text-sm font-bold text-gray-500">Đạt từ {EXAM_PASS_SCORE} điểm để nhận phút chơi game (10 điểm: 5 phút · 9 điểm: 4 phút · 8 điểm: 3 phút; làm lại được 1/2).</p>
          )}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2 text-left">
            {Object.entries(result.bySkill).map(([skill, s]) => (
              <div key={skill} className={`rounded-xl border-2 px-2.5 py-1.5 text-xs font-bold ${s.correct === s.total ? "border-green-300 bg-green-50 text-green-700" : "border-amber-300 bg-amber-50 text-amber-800"}`}>
                {skill}: {s.correct}/{s.total}
              </div>
            ))}
          </div>
          <Link
            href={`/mathfun/learn?exam=${encodeURIComponent(id)}&miss=${encodeURIComponent(
              [...new Set(exam.questions.filter((_, qi) => result.answers[qi] && !result.answers[qi].isCorrect).map((q) => q.skill))].join("|"),
            )}`}
            className="mt-4 inline-block card-comic-sm bg-[#4A6CF7] text-white font-black py-2.5 px-5 rounded-xl hover:opacity-90 transition"
          >
            🌱 Ôn lại kĩ năng còn yếu
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {exam.questions.map((q, i) => {
          const qResult = result?.answers[i];
          const partial = !!qResult && !qResult.isCorrect && (qResult.earned ?? 0) > 0;
          const borderClass = qResult ? (qResult.isCorrect ? "border-green-400" : partial ? "border-amber-400" : "border-red-400") : "border-transparent";
          const parts = qResult?.parts;
          const blankOk = (k: number) => (parts ? parts[k] : qResult?.isCorrect);
          return (
            <div key={i} className={`card-comic bg-white rounded-2xl p-5 border-4 ${borderClass}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-black text-blue-600">Câu {i + 1}</span>
                <span className="text-xs text-gray-400">{q.skill}</span>
                {qResult?.points !== undefined && (
                  <span className={`ml-auto text-xs font-black ${qResult.isCorrect ? "text-green-600" : partial ? "text-amber-600" : "text-red-500"}`}>
                    {(qResult.earned ?? 0).toLocaleString("vi-VN")}/{qResult.points.toLocaleString("vi-VN")} điểm
                  </span>
                )}
                {qResult && <span className={qResult.points !== undefined ? "text-xl" : "ml-auto text-xl"}>{qResult.isCorrect ? "✅" : partial ? "🟡" : "❌"}</span>}
              </div>
              {parts && qResult?.points !== undefined && !qResult.isCorrect && (
                <p className={`-mt-1 mb-2 text-xs font-bold ${partial ? "text-amber-700" : "text-red-500"}`}>
                  Đúng {parts.filter(Boolean).length}/{parts.length} ý → được {(qResult.earned ?? 0).toLocaleString("vi-VN")} điểm
                  {" "}(mỗi ý {(qResult.points / parts.length).toLocaleString("vi-VN")} điểm — ý nào đúng tính điểm ý đó)
                </p>
              )}

              <MathText
                content={q.content}
                renderBlank={
                  q.type === "fill"
                    ? (blankIndex) => (
                        <input
                          type="text"
                          disabled={!!result}
                          value={(answers[i] as string[] | undefined)?.[blankIndex] ?? ""}
                          onChange={(e) => setBlank(i, blankIndex, e.target.value)}
                          inputMode="decimal"
                          className={`w-28 rounded-lg border-2 px-2 py-1 text-center font-bold focus:border-blue-400 focus:outline-none ${
                            !qResult ? "border-gray-300" : blankOk(blankIndex) ? "border-green-500 bg-green-50 text-green-800" : "border-red-400 bg-red-50 text-red-700"}`}
                        />
                      )
                    : q.type === "choose"
                      ? (blankIndex) => (
                          <select
                            disabled={!!result}
                            value={(answers[i] as string[] | undefined)?.[blankIndex] ?? ""}
                            onChange={(e) => setBlank(i, blankIndex, e.target.value)}
                            className="rounded-lg border-2 border-gray-300 px-2 py-1 font-bold focus:border-blue-400 focus:outline-none disabled:opacity-60"
                          >
                            <option value="" disabled>
                              Chọn…
                            </option>
                            {q.dropdowns?.[blankIndex]?.options.map((opt, oi) => (
                              <option key={oi} value={oi}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )
                      : undefined
                }
              />

              {q.type === "single" && (
                <div className="mt-3 flex flex-col gap-1.5">
                  {q.choices?.map((c, ci) => (
                    <label
                      key={ci}
                      className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 cursor-pointer ${
                        answers[i] === ci ? "border-blue-400 bg-blue-50" : "border-gray-200"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q${i}`}
                        disabled={!!result}
                        checked={answers[i] === ci}
                        onChange={() => setAnswers((a) => ({ ...a, [i]: ci }))}
                      />
                      <MathText content={c} />
                    </label>
                  ))}
                </div>
              )}

              {q.type === "multi" && (
                <div className="mt-3 flex flex-col gap-1.5">
                  {q.choices?.map((c, ci) => (
                    <label
                      key={ci}
                      className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 cursor-pointer ${
                        (answers[i] as number[] | undefined)?.includes(ci) ? "border-blue-400 bg-blue-50" : "border-gray-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={!!result}
                        checked={(answers[i] as number[] | undefined)?.includes(ci) ?? false}
                        onChange={() => toggleMulti(i, ci)}
                      />
                      <MathText content={c} />
                    </label>
                  ))}
                </div>
              )}

              {qResult && <ReviewBox key={`${viewing}-${i}`} skill={q.skill} r={qResult} />}
            </div>
          );
        })}
      </div>

      {error && <p className="mt-4 text-center font-bold text-red-500">{error}</p>}

      {!result && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={() => submit()}
            disabled={submitting}
            className="card-comic bg-[#FFD015] text-[#1a1a1a] font-black px-8 py-3.5 rounded-xl text-lg hover:bg-yellow-300 transition disabled:opacity-60"
          >
            {submitting ? "Đang nộp…" : `✅ Nộp bài (${answeredCount}/${exam.questions.length} câu đã làm)`}
          </button>
        </div>
      )}

      {result && (
        <div className="mt-6 flex justify-center">
          {hasDraft && (
            <button onClick={continueDraft} className="card-comic-sm bg-blue-100 text-blue-800 font-black py-2.5 px-5 rounded-xl mr-2">
              ▶️ Làm tiếp bài đang dở
            </button>
          )}
          <button
            onClick={startOver}
            className="card-comic-sm bg-white text-[#1a1a1a] font-black py-2.5 px-5 rounded-xl hover:bg-gray-50 transition"
          >
            🔄 Làm lại đề này
          </button>
        </div>
      )}
    </div>
  );
}
