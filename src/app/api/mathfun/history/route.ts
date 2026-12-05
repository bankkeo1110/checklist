import { NextRequest, NextResponse } from 'next/server';
import { loadHistory } from '@/lib/mathfun/historyLoad';
import { buildHistory } from '@/lib/mathfun/history';

/** Island-by-island history for one student: every lượt, every exam, wrong answers included. */
export async function GET(req: NextRequest) {
  const d = await loadHistory(new URL(req.url).searchParams.get('studentId'));
  if ('error' in d) return NextResponse.json({ error: d.error }, { status: d.status });
  return NextResponse.json({
    isChild: d.isChild, students: d.students, studentId: d.studentId, name: d.name,
    examResetAt: d.examResetAt,
    history: buildHistory(d.answers, d.sessions, d.attempts, d.badges, d.examResetAt),
  });
}
