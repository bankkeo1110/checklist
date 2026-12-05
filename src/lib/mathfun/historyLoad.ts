// Server-only: picks whose history to load (a child: their own; a parent: the chosen student,
// default the first) and reads every row the history needs.
import { eq } from 'drizzle-orm';
import { getSession } from '@/lib/auth';
import { getMathfunUser } from '@/lib/mathfun/auth';
import { db, ready } from '@/lib/mathfun/db';
import { answers, examAttempts, sessions, studentBadges, students } from '@/lib/mathfun/db/schema';
import { parseResets, type Resets } from '@/lib/mathfun/resets';

export type HistoryLoad =
  | { error: string; status: number }
  | {
      isChild: boolean;
      students: { id: number; name: string }[];
      studentId: number | null;
      name: string;
      answers: (typeof answers.$inferSelect)[];
      sessions: (typeof sessions.$inferSelect)[];
      attempts: (typeof examAttempts.$inferSelect)[];
      badges: { topic: string }[];
      resets: Resets;
    };

export async function loadHistory(wantedId: string | null): Promise<HistoryLoad> {
  const session = await getSession();
  if (!session) return { error: 'Chưa đăng nhập.', status: 401 };
  await ready;

  const all = await db.select({ id: students.id, name: students.name }).from(students).orderBy(students.name);
  let studentId: number | null = null, name = '';
  if (session.kind === 'child') {
    const me = await getMathfunUser();
    if (!me) return { error: 'Chưa có hồ sơ học sinh.', status: 404 };
    studentId = me.studentId; name = me.name;
  } else {
    const s = all.find((x) => x.id === Number(wantedId)) ?? all[0];
    if (s) { studentId = s.id; name = s.name; }
  }
  const empty = { isChild: session.kind === 'child', students: session.kind === 'child' ? [] : all, studentId, name };
  if (studentId === null) return { ...empty, answers: [], sessions: [], attempts: [], badges: [], resets: {} };

  const [a, s, e, b] = await Promise.all([
    db.select().from(answers).where(eq(answers.studentId, studentId)),
    db.select().from(sessions).where(eq(sessions.studentId, studentId)),
    db.select().from(examAttempts).where(eq(examAttempts.studentId, studentId)),
    db.select({ topic: studentBadges.topic }).from(studentBadges).where(eq(studentBadges.studentId, studentId)),
  ]);
  const [st] = await db.select({ r: students.progressResets, e: students.examResetAt }).from(students).where(eq(students.id, studentId));
  return { ...empty, answers: a, sessions: s, attempts: e, badges: b, resets: parseResets(st?.r, st?.e) };
}
