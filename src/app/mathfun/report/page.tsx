'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { History, Luot } from '@/lib/mathfun/history';
import { EXAM_PASS_SCORE } from '@/lib/mathfun/islands';

interface Resp {
  isChild: boolean;
  students: { id: number; name: string }[];
  studentId: number | null;
  name: string;
  history: History;
  resets?: Record<string, string>;
  error?: string;
}

const fmt = (d: string | null) =>
  d ? new Date(d).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '–';
const accBg = (acc: number) => (acc >= 85 ? 'bg-green-100 text-green-700' : acc >= 70 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-700');
const score = (s: number) => String(s).replace('.', ',');

function LuotRow({ l }: { l: Luot }) {
  const acc = l.answered ? Math.round((l.correct / l.answered) * 100) : 0;
  return (
    <details className="rounded-xl border-2 border-gray-200 bg-white">
      <summary className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 cursor-pointer text-sm font-bold">
        <span className="text-gray-400 w-36 shrink-0">{fmt(l.end)}</span>
        <span className="flex-1 min-w-[10rem]"><span className="block text-[11px] text-gray-400">{l.island}</span>{l.lesson}</span>
        <span className="text-green-600">✓ {l.correct}</span>
        <span className={l.wrong ? 'text-red-500' : 'text-gray-300'}>✗ {l.wrong}</span>
        <span className={`px-2 rounded-full ${accBg(acc)}`}>{acc}%</span>
        <span className={`px-2 rounded-full text-xs ${l.finished ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'}`}>{l.finished ? 'Hoàn thành' : 'Bỏ dở'}</span>
      </summary>
      <div className="px-3 pb-3 text-sm">
        {l.weakKind && <p className="font-bold text-amber-700 mb-2">Sai nhiều nhất: {l.weakKind}</p>}
        {l.wrongs.length === 0 ? <p className="font-bold text-green-600">Không sai câu nào 🎉</p> : (
          <ol className="flex flex-col gap-1.5">
            {l.wrongs.map((w, i) => (
              <li key={i} className="rounded-lg p-2 border border-red-200 bg-red-50">
                <div className="text-[11px] font-black text-gray-400">{w.kind}</div>
                <div className="font-semibold text-gray-800 whitespace-pre-line">{w.question}</div>
                <div className="font-black mt-0.5"><span className="text-red-500">Bé: {w.studentAnswer}</span> · <span className="text-green-600">Đúng: {w.correctAnswer}</span></div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  );
}

export default function HistoryPage() {
  const [studentId, setStudentId] = useState<number | null>(null);
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(true);
  const [showLuot, setShowLuot] = useState(20);

  const load = useCallback(async (sid: number | null) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/mathfun/history${sid ? `?studentId=${sid}` : ''}`);
      setData(await res.json());
    } catch {
      setData({ error: 'Không tải được dữ liệu.' } as Resp);
    }
    setLoading(false);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on filter change
  useEffect(() => { void load(studentId); }, [studentId, load]);

  const [resetting, setResetting] = useState(false);
  const isParent = !!data?.students?.length;
  /** Parent: restart phần (lesson ids / exam ids) for this kid. */
  async function reset(keys: string[], what: string) {
    if (!data?.studentId) return;
    if (!window.confirm(`Cho bé ${data.name} làm lại ${what} từ đầu?\nDấu ✓ XONG / điểm đề thi của phần này về 0 và bài đang làm dở bị bỏ. Lịch sử làm bài cũ vẫn được giữ.`)) return;
    setResetting(true);
    const res = await fetch(`/api/mathfun/students/${data.studentId}/reset`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys }),
    }).catch(() => null);
    setResetting(false);
    if (!res?.ok) { window.alert('Không làm được, thử lại sau.'); return; }
    void load(data.studentId);
  }
  const resetBtn = (keys: string[], what: string, label = '🔄') => isParent && (
    <button onClick={() => void reset(keys, what)} disabled={resetting} title={`Làm lại ${what} từ đầu`}
      className="ml-1 rounded-lg border border-red-200 bg-red-50 px-1.5 text-xs font-black text-red-600 hover:bg-red-100 disabled:opacity-50">
      {label}
    </button>
  );
  const lastReset = (key: string) => data?.resets?.[key] ?? (key.startsWith('toan') ? data?.resets?.['toan*'] : undefined);

  const exportUrl = (type: string) =>
    `/api/mathfun/history/export?type=${type}${data?.studentId ? `&studentId=${data.studentId}` : ''}`;
  const h = data?.history;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="font-black text-3xl tracking-wide">📒 LỊCH SỬ LÀM BÀI</h1>
          <p className="font-semibold text-gray-500">{data?.name ? `Bé ${data.name} · ` : ''}từng đảo, từng lượt làm, câu đúng câu sai</p>
        </div>
        {data?.students && data.students.length > 0 && (
          <select value={data.studentId ?? ''} onChange={(e) => setStudentId(Number(e.target.value))}
            className="card-comic-sm rounded-xl bg-white px-3 py-2 font-black text-sm">
            {data.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>

      {loading && <p className="text-center font-black text-gray-400 py-10">Đang tải… ⏳</p>}
      {!loading && data?.error && <p className="text-center font-black text-red-500 py-10">{data.error}</p>}

      {!loading && h && (
        <>
          {/* Export */}
          <div className="card-comic bg-green-600 text-white rounded-2xl p-5 mb-5">
            <h2 className="font-black text-xl mb-1">⬇️ Xuất báo cáo (mở bằng Excel)</h2>
            <p className="text-green-100 font-semibold text-sm mb-3">Mỗi file là một bảng CSV có đủ dấu tiếng Việt, mở thẳng bằng Excel hoặc Google Sheets.</p>
            <div className="flex flex-wrap gap-2">
              <a href={exportUrl('luot')} className="card-comic-sm bg-[#FFD015] text-[#1a1a1a] font-black px-4 py-2 rounded-xl">📋 Từng lượt làm</a>
              <a href={exportUrl('cau')} className="card-comic-sm bg-white text-green-700 font-black px-4 py-2 rounded-xl">✏️ Từng câu (đúng/sai)</a>
              <a href={exportUrl('de')} className="card-comic-sm bg-white text-green-700 font-black px-4 py-2 rounded-xl">📝 Đề thi</a>
              <Link href="/mathfun/phan-tich" className="card-comic-sm bg-white/15 text-white font-black px-4 py-2 rounded-xl">📈 Phân tích điểm mạnh/yếu</Link>
            </div>
          </div>

          {/* Totals */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-center">
            {[
              ['Lượt làm bài', String(h.totals.luot), 'bg-white'],
              ['Lượt hoàn thành', String(h.totals.finished), 'bg-white'],
              ['Câu đúng', h.totals.answered ? `${h.totals.correct}/${h.totals.answered} · ${h.totals.acc}%` : '–', h.totals.answered ? accBg(h.totals.acc) : 'bg-white'],
              ['Đề thi đã nộp', String(h.totals.exams), 'bg-purple-100'],
            ].map(([label, val, bg]) => (
              <div key={label} className={`card-comic-sm rounded-xl p-3 ${bg}`}>
                <div className="font-black text-xl">{val}</div>
                <div className="text-xs font-black text-gray-500">{label}</div>
              </div>
            ))}
          </div>

          {/* By island */}
          <div className="card-comic bg-white rounded-2xl p-4 mb-5">
            <h2 className="font-black text-lg mb-3">🗺️ Theo từng đảo</h2>
            <div className="flex flex-col gap-4">
              {h.islands.map((isl) => (
                <div key={isl.n}>
                  <h3 className="font-black text-sm mb-1.5 flex items-center gap-1">
                    {isl.icon} Đảo {isl.n} · {isl.title}
                    {resetBtn([...isl.lessons.map((l) => l.topic), ...isl.exams.map((e) => e.examId)], `cả Đảo ${isl.n}`, '🔄 Làm lại cả đảo')}
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm table-fixed min-w-[34rem]">
                      <thead>
                        <tr className="text-left text-[11px] text-gray-400 font-black">
                          <th className="pb-1 pr-2">{isl.exams.length ? 'Đề' : 'Bài'}</th>
                          <th className="pb-1 pr-2 text-right w-12">Lượt</th>
                          <th className="pb-1 pr-2 text-right w-32">{isl.exams.length ? 'Điểm cao nhất' : 'Đúng / Sai'}</th>
                          <th className="pb-1 pr-2 w-36">Gần nhất</th>
                          <th className={`pb-1 text-right ${isParent ? 'w-36' : 'w-16'}`}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {isl.lessons.map((l) => (
                          <tr key={l.topic} className="border-t font-bold">
                            <td className="py-1.5 pr-2">{l.lesson}</td>
                            <td className="py-1.5 pr-2 text-right">{l.luot || '–'}</td>
                            <td className="py-1.5 pr-2 text-right whitespace-nowrap">
                              {l.luot ? <><span className="text-green-600">{l.correct}</span> / <span className="text-red-500">{l.wrong}</span> <span className={`ml-1 px-1.5 rounded-full text-xs ${accBg(l.acc)}`}>{l.acc}%</span></> : '–'}
                            </td>
                            <td className="py-1.5 pr-2 text-gray-400 whitespace-nowrap">{fmt(l.last)}</td>
                            <td className="py-1.5 text-right whitespace-nowrap">
                              {l.cleared ? <span className="text-xs px-2 rounded-full bg-[#FFD015] font-black">✓ XONG</span> : lastReset(l.topic) ? <span className="text-[10px] text-gray-400">làm lại {fmt(lastReset(l.topic)!)}</span> : ''}
                              {resetBtn([l.topic], `phần "${l.lesson}"`)}
                            </td>
                          </tr>
                        ))}
                        {isl.exams.map((e) => (
                          <tr key={e.examId} className="border-t font-bold">
                            <td className="py-1.5 pr-2">{e.title.replace(/^Toán 5 – Cuối học kì 1 – /, '')}</td>
                            <td className="py-1.5 pr-2 text-right">{e.tries || '–'}</td>
                            <td className="py-1.5 pr-2 text-right">{e.best === null ? '–' : `${score(e.best)} điểm`}</td>
                            <td className="py-1.5 pr-2 text-gray-400 whitespace-nowrap">{fmt(e.last)}</td>
                            <td className="py-1.5 text-right whitespace-nowrap">
                              {e.passed ? <span className="text-xs px-2 rounded-full bg-[#FFD015] font-black">✓ ĐẠT</span> : lastReset(e.examId) && !e.tries ? <span className="text-[10px] text-gray-400">làm lại {fmt(lastReset(e.examId)!)}</span> : ''}
                              {resetBtn([e.examId], `"${e.title}"`)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Every lượt */}
          <div className="card-comic bg-white rounded-2xl p-4 mb-5">
            <h2 className="font-black text-lg mb-1">🕐 Các lượt làm bài</h2>
            <p className="text-xs font-semibold text-gray-400 mb-3">Bấm vào một lượt để xem các câu bé làm sai.</p>
            {h.luot.length === 0 ? <p className="font-bold text-gray-500">Chưa có lượt nào.</p> : (
              <div className="flex flex-col gap-1.5">
                {h.luot.slice(0, showLuot).map((l, i) => <LuotRow key={`${l.topic}-${l.start}-${i}`} l={l} />)}
              </div>
            )}
            {h.luot.length > showLuot && (
              <button onClick={() => setShowLuot((n) => n + 30)} className="mt-2 text-sm font-black text-blue-600 underline">
                Xem thêm ({h.luot.length - showLuot} lượt nữa)
              </button>
            )}
          </div>

          {/* Exams */}
          <div className="card-comic bg-white rounded-2xl p-4 mb-8">
            <h2 className="font-black text-lg mb-3">📝 Các lần làm đề thi</h2>
            {h.exams.length === 0 ? <p className="font-bold text-gray-500">Chưa làm đề nào.</p> : (
              <div className="flex flex-col gap-1.5">
                {h.exams.map((e, i) => (
                  <div key={i} className="rounded-xl border-2 border-gray-200 px-3 py-2 text-sm font-bold flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-gray-400 w-36 shrink-0">{fmt(e.at)}</span>
                    <span className="flex-1 min-w-[10rem]"><span className="block text-[11px] text-gray-400">{e.group}</span>{e.title}</span>
                    <span className={`px-2 rounded-full ${e.passed ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-800'}`}>{score(e.score)} điểm</span>
                    <span className="w-full text-xs text-gray-500">
                      {e.wrongQuestions.length ? `Sai / chưa đủ điểm: ${e.wrongQuestions.map((q) => `câu ${q}`).join(', ')}` : 'Không sai câu nào 🎉'}
                      {!e.passed && ` · cần từ ${EXAM_PASS_SCORE} điểm để đạt`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
