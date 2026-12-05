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

/** Fetch this student's attempts; mark passed papers cleared. Never throws. */
export async function loadExamScores(): Promise<Record<string, number>> {
  try {
    const d = await fetch('/api/mathfun/exams/attempts').then((r) => r.json());
    const best = bestScores(d.attempts ?? []);
    for (const [id, s] of Object.entries(best)) if (s >= EXAM_PASS_SCORE) markCleared(id);
    // A child's own list is the truth: papers no longer passed (exams restarted) stop counting here too.
    if (d.self) unmarkCleared(clearedTopics().filter((id) => id.startsWith('toan') && !(best[id] >= EXAM_PASS_SCORE)));
    return best;
  } catch { return {}; }
}
