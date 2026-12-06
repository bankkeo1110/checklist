import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, type SQL } from "drizzle-orm";
import { parseResets, resetTime } from "@/lib/mathfun/resets";
import { getSession } from "@/lib/auth";
import { getMathfunUser } from "@/lib/mathfun/auth";
import { db, ready } from "@/lib/mathfun/db";
import { examAttempts, students } from "@/lib/mathfun/db/schema";
import { EXAMS, blanksRight, getExam } from "@/lib/mathfun/exams";
import { diagnose } from "@/lib/mathfun/exams/diagnose";

type Detail = { given: unknown; isCorrect: boolean; correctAnswer: string; points?: number; earned?: number; explanation?: string; why?: string[]; parts?: boolean[] };

/**
 * A child's own attempts (a parent: everyone's). `?examId=` narrows to one paper and adds each
 * attempt's per-question answers, so the exam page can replay any earlier lần làm.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  await ready;
  const user = await getMathfunUser();
  const examId = new URL(req.url).searchParams.get("examId");

  const where: SQL[] = [];
  if (user) where.push(eq(examAttempts.studentId, user.studentId));
  if (examId) where.push(eq(examAttempts.examId, examId));

  const all = await db
    .select({ attempt: examAttempts, studentName: students.name, resets: students.progressResets, examResetAt: students.examResetAt })
    .from(examAttempts)
    .innerJoin(students, eq(examAttempts.studentId, students.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(examAttempts.finishedAt));
  // Attempts before a parent restarted that paper stay in the history page but don't count here.
  const rows = all.filter((r) => (r.attempt.finishedAt?.getTime() ?? 0) > resetTime(parseResets(r.resets, r.examResetAt), r.attempt.examId));

  const examTitle = (id: string) => EXAMS.find((e) => e.id === id)?.title ?? id;

  let resetAt: string | null = null;
  if (user && examId) {
    const [s] = await db.select({ r: students.progressResets, e: students.examResetAt }).from(students).where(eq(students.id, user.studentId));
    const t = resetTime(parseResets(s?.r, s?.e), examId);
    resetAt = t ? new Date(t).toISOString() : null;
  }

  return NextResponse.json({
    self: !!user,
    resetAt,
    attempts: rows.map(({ attempt, studentName }) => {
      const base = {
        id: attempt.id,
        studentName,
        examId: attempt.examId,
        examTitle: examTitle(attempt.examId),
        correct: attempt.correct,
        total: attempt.total,
        bySkill: JSON.parse(attempt.bySkill),
        finishedAt: attempt.finishedAt,
        variant: attempt.variant,
      };
      if (!examId) return base;
      // Attempts saved before explanations existed get them from the paper (papers are fixed).
      const exam = getExam(attempt.examId, attempt.variant);
      let answers: Record<string, Detail> = {};
      try { answers = JSON.parse(attempt.answers); } catch { /* keep empty */ }
      for (const [k, d] of Object.entries(answers)) {
        d.isCorrect = d.isCorrect ?? (d as { correct?: boolean }).correct ?? false;
        const q = exam?.questions[Number(k)];
        if (!d.explanation && q?.explanation) d.explanation = q.explanation;
        if (!d.isCorrect && !d.why && q) d.why = diagnose(q, d.given as Parameters<typeof diagnose>[1]);
        if (!d.parts && q?.type === "fill" && (q.blanks?.length ?? 0) > 1) d.parts = blanksRight(q, d.given);
      }
      return { ...base, answers };
    }),
  });
}
