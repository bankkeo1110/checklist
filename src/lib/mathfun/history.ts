// A student's practice history, island by island: every "lượt" (one sitting on one lesson),
// every mock exam, and CSV exports of all of it. Pure functions — the API routes feed DB rows.
//
// Answers aren't linked to a session row (a session row is only written when a fight is won),
// so a lượt is rebuilt from the answer log: consecutive answers on the same lesson with no gap
// over LUOT_GAP_MS. A lượt counts as finished when a session row for that lesson lands within
// a couple of minutes of its last answer.
import { ISLANDS, islandOfLesson, EXAM_PASS_SCORE } from './islands';
import { lessonLabel, kindOf } from './analysis';
import { EXAMS } from './exams';
import { scoreOf10 } from './exams/types';
import { CHALLENGE_TOPIC } from './practice-logic';
import { resetTime, type Resets } from './resets';

export interface HAnswer {
  topic: string; kind: string | null; question: string; correctAnswer: string; studentAnswer: string;
  isCorrect: boolean; isRetry: boolean | null; answeredAt: string | Date | null;
}
export interface HSession { topic: string; correct: number | null; total: number | null; finishedAt: string | Date | null }
export interface HAttempt { examId: string; correct: number; total: number; answers: string; finishedAt: string | Date | null }

export interface WrongItem { kind: string; question: string; correctAnswer: string; studentAnswer: string }
export interface Luot {
  topic: string; lesson: string; island: string;
  start: string; end: string;
  answered: number; correct: number; wrong: number;
  finished: boolean;
  /** Most-missed dạng toán in this lượt, if any. */
  weakKind: string | null;
  wrongs: WrongItem[];
}
export interface LessonRow {
  topic: string; lesson: string;
  luot: number; finished: number; correct: number; wrong: number; acc: number;
  last: string | null; cleared: boolean;
}
export interface ExamRow {
  examId: string; title: string; group: string;
  score: number; passed: boolean; at: string;
  wrongQuestions: number[];
}
export interface IslandBlock {
  n: number; title: string; icon: string;
  lessons: LessonRow[];
  exams: { examId: string; title: string; tries: number; best: number | null; passed: boolean; last: string | null }[];
}
export interface History {
  totals: { luot: number; finished: number; answered: number; correct: number; acc: number; exams: number };
  islands: IslandBlock[];
  luot: Luot[];
  exams: ExamRow[];
}

export const LUOT_GAP_MS = 30 * 60 * 1000;
const FINISH_SLACK_MS = 3 * 60 * 1000;

const t = (d: string | Date | null) => (d ? new Date(d).getTime() : 0);
const iso = (ms: number) => new Date(ms).toISOString();
const pct = (c: number, n: number) => (n ? Math.round((c / n) * 100) : 0);

export function islandName(topic: string): string {
  if (topic === CHALLENGE_TOPIC) return 'Thử thách tổng hợp';
  const i = islandOfLesson(topic);
  return i ? `Đảo ${i.n} · ${i.title}` : 'Khác';
}

export function examTitle(id: string): string {
  return EXAMS.find((e) => e.id === id)?.title ?? id;
}

/** Group the answer log into lượt (oldest first in, newest first out). */
export function buildLuot(answers: HAnswer[], sessions: HSession[]): Luot[] {
  const rows = [...answers].filter((a) => a.answeredAt).sort((a, b) => t(a.answeredAt) - t(b.answeredAt));
  const groups: HAnswer[][] = [];
  const open = new Map<string, HAnswer[]>();
  for (const a of rows) {
    const g = open.get(a.topic);
    if (g && t(a.answeredAt) - t(g[g.length - 1].answeredAt) <= LUOT_GAP_MS) g.push(a);
    else { const ng = [a]; groups.push(ng); open.set(a.topic, ng); }
  }
  const finishes = sessions.filter((s) => s.finishedAt).map((s) => ({ topic: s.topic, at: t(s.finishedAt), used: false }));
  const out = groups.map<Luot>((g) => {
    const start = t(g[0].answeredAt), end = t(g[g.length - 1].answeredAt);
    const fin = finishes.find((f) => !f.used && f.topic === g[0].topic && f.at >= start - 1000 && f.at <= end + FINISH_SLACK_MS);
    if (fin) fin.used = true;
    const correct = g.filter((a) => a.isCorrect).length;
    const misses = new Map<string, number>();
    for (const a of g) if (!a.isCorrect) misses.set(kindOf(a), (misses.get(kindOf(a)) ?? 0) + 1);
    const weak = [...misses.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      topic: g[0].topic, lesson: lessonLabel(g[0].topic), island: islandName(g[0].topic),
      start: iso(start), end: iso(end),
      answered: g.length, correct, wrong: g.length - correct,
      finished: !!fin, weakKind: weak ? weak[0] : null,
      wrongs: g.filter((a) => !a.isCorrect).map((a) => ({ kind: kindOf(a), question: a.question, correctAnswer: a.correctAnswer, studentAnswer: a.studentAnswer })),
    };
  });
  return out.reverse();
}

export function buildExams(attempts: HAttempt[]): ExamRow[] {
  return [...attempts].sort((a, b) => t(b.finishedAt) - t(a.finishedAt)).map((a) => {
    let wrongQuestions: number[] = [];
    try {
      const d = JSON.parse(a.answers) as Record<string, { isCorrect?: boolean; correct?: boolean }>;
      wrongQuestions = Object.entries(d).filter(([, v]) => !(v.isCorrect ?? v.correct)).map(([k]) => Number(k) + 1).sort((x, y) => x - y);
    } catch { /* old row */ }
    const score = Math.round(scoreOf10(a.correct, a.total) * 100) / 100;
    const exam = EXAMS.find((e) => e.id === a.examId);
    return {
      examId: a.examId, title: examTitle(a.examId), group: exam?.group ?? 'Đề luyện',
      score, passed: score >= EXAM_PASS_SCORE, at: a.finishedAt ? new Date(a.finishedAt).toISOString() : '', wrongQuestions,
    };
  });
}

export function buildHistory(answers: HAnswer[], sessions: HSession[], attempts: HAttempt[], badges: { topic: string }[], resets: Resets = {}): History {
  const luot = buildLuot(answers, sessions);
  const exams = buildExams(attempts);
  const cleared = new Set(badges.map((b) => b.topic));

  const islands = ISLANDS.map<IslandBlock>((isl) => ({
    n: isl.n, title: isl.title, icon: isl.icon,
    lessons: isl.lessonIds.map((id) => {
      const ls = luot.filter((l) => l.topic === id);
      const correct = ls.reduce((s, l) => s + l.correct, 0), wrong = ls.reduce((s, l) => s + l.wrong, 0);
      return {
        topic: id, lesson: lessonLabel(id), luot: ls.length, finished: ls.filter((l) => l.finished).length,
        correct, wrong, acc: pct(correct, correct + wrong), last: ls[0]?.end ?? null, cleared: cleared.has(id),
      };
    }),
    exams: (isl.examIds ?? []).map((id) => {
      // after a parent restarted the exams, only the new attempts count toward the island
      const es = exams.filter((e) => e.examId === id && t(e.at) > resetTime(resets, id));
      const best = es.length ? Math.max(...es.map((e) => e.score)) : null;
      return { examId: id, title: examTitle(id), tries: es.length, best, passed: best !== null && best >= EXAM_PASS_SCORE, last: es[0]?.at ?? null };
    }),
  }));

  const answered = luot.reduce((s, l) => s + l.answered, 0), correct = luot.reduce((s, l) => s + l.correct, 0);
  return {
    totals: { luot: luot.length, finished: luot.filter((l) => l.finished).length, answered, correct, acc: pct(correct, answered), exams: exams.length },
    islands, luot, exams,
  };
}

// ─── CSV ─────────────────────────────────────────────────────────────────────

/** Date + time in Vietnam, whatever the server's zone. */
export function vnTime(d: string | Date | null): string {
  if (!d) return '';
  return new Date(d).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });
}

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
/** UTF-8 BOM so Excel shows the accents. */
export function toCsv(header: string[], rows: unknown[][]): string {
  return '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

export type ExportType = 'cau' | 'luot' | 'de';

export function csvCau(name: string, answers: HAnswer[]): string {
  const rows = [...answers].sort((a, b) => t(b.answeredAt) - t(a.answeredAt)).map((a) => [
    name, vnTime(a.answeredAt), islandName(a.topic), lessonLabel(a.topic), kindOf(a), a.question,
    a.correctAnswer, a.studentAnswer, a.isCorrect ? 'Đúng' : 'Sai', a.isRetry ? 'Có' : '',
  ]);
  return toCsv(['Học sinh', 'Thời gian', 'Đảo', 'Bài', 'Dạng toán', 'Câu hỏi', 'Đáp án đúng', 'Bé trả lời', 'Kết quả', 'Câu làm lại'], rows);
}

export function csvLuot(name: string, luot: Luot[]): string {
  const rows = luot.map((l) => [
    name, vnTime(l.start), vnTime(l.end), l.island, l.lesson, l.answered, l.correct, l.wrong, `${pct(l.correct, l.answered)}%`,
    l.finished ? 'Hoàn thành' : 'Bỏ dở', l.weakKind ?? '',
    l.wrongs.map((w) => `${w.question} → bé: ${w.studentAnswer} (đúng: ${w.correctAnswer})`).join(' | '),
  ]);
  return toCsv(['Học sinh', 'Bắt đầu', 'Kết thúc', 'Đảo', 'Bài', 'Số câu', 'Đúng', 'Sai', 'Tỉ lệ đúng', 'Trạng thái', 'Dạng sai nhiều nhất', 'Các câu sai'], rows);
}

export function csvDe(name: string, exams: ExamRow[]): string {
  const rows = exams.map((e) => [
    name, vnTime(e.at), e.group, e.title, String(e.score).replace('.', ','), e.passed ? 'Đạt' : 'Chưa đạt',
    e.wrongQuestions.length ? e.wrongQuestions.map((q) => `Câu ${q}`).join(', ') : 'Không sai câu nào',
  ]);
  return toCsv(['Học sinh', 'Thời gian nộp', 'Nhóm đề', 'Đề', 'Điểm (/10)', `Kết quả (đạt từ ${EXAM_PASS_SCORE})`, 'Câu sai / chưa đủ điểm'], rows);
}
