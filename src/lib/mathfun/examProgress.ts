// Client helper: best score per mock exam from the attempts API, and every paper passed
// (≥ EXAM_PASS_SCORE) recorded as cleared, so the test island's progress shows on the map.
import { scoreOf10 } from './exams/types';
import { EXAM_PASS_SCORE } from './islands';
import { clearedTopics, markCleared, unmarkCleared } from './footballCredit';

export interface ExamAttemptLite { examId: string; correct: number; total: number }

/** Best score out of 10 per exam id. */
export function bestScores(attempts: ExamAttemptLite[]): Record<string, number> {
  const best: Record<string, number> = {};
  for (const a of attempts) {
    const s = Math.round(scoreOf10(a.correct, a.total) * 100) / 100;
    if (best[a.examId] === undefined || s > best[a.examId]) best[a.examId] = s;
  }
  return best;
}

const APPLIED_KEY = 'mathfun_resets_applied_v1';
const PRACTICE_SAVES = 'mathapp_session_progress_v3';

/** Phần a parent restarted since this device last looked: forget them as cleared and drop their saved fights. */
export async function syncResets(): Promise<void> {
  try {
    const { resets } = await fetch('/api/mathfun/resets').then((r) => r.json()) as { resets: Record<string, string> };
    const applied: Record<string, string> = JSON.parse(localStorage.getItem(APPLIED_KEY) ?? '{}');
    const fresh = Object.entries(resets ?? {}).filter(([k, at]) => applied[k] !== at);
    if (!fresh.length) return;
    unmarkCleared(fresh.map(([k]) => k).filter((k) => k !== 'toan*'));
    const saves = JSON.parse(localStorage.getItem(PRACTICE_SAVES) ?? '{}');
    for (const [k, at] of fresh) if (saves[k] && saves[k].savedAt < Date.parse(at)) delete saves[k];
    localStorage.setItem(PRACTICE_SAVES, JSON.stringify(saves));
    for (const [k, at] of fresh) applied[k] = at;
    localStorage.setItem(APPLIED_KEY, JSON.stringify(applied));
  } catch { /* offline or storage blocked: try again next time */ }
}

/** Sync restarted phần, then fetch this student's attempts; mark passed papers cleared. Never throws. */
export async function loadExamScores(): Promise<Record<string, number>> {
  await syncResets();
  try {
    const d = await fetch('/api/mathfun/exams/attempts').then((r) => r.json());
    const best = bestScores(d.attempts ?? []);
    for (const [id, s] of Object.entries(best)) if (s >= EXAM_PASS_SCORE) markCleared(id);
    // A child's own list is the truth: papers no longer passed (exams restarted) stop counting here too.
    if (d.self) unmarkCleared(clearedTopics().filter((id) => id.startsWith('toan') && !(best[id] >= EXAM_PASS_SCORE)));
    return best;
  } catch { return {}; }
}
