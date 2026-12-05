import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt, isNull, or, type SQL } from "drizzle-orm";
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

  // Attempts before a student's exam restart stay in the history page but don't count here.
  const where: SQL[] = [or(isNull(students.examResetAt), gt(examAttempts.finishedAt, students.examResetAt))!];
  if (user) where.push(eq(examAttempts.studentId, user.studentId));
  if (examId) where.push(eq(examAttempts.examId, examId));

  const rows = await db
    .select({ attempt: examAttempts, studentName: students.name })
    .from(examAttempts)
    .innerJoin(students, eq(examAttempts.studentId, students.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(examAttempts.finishedAt));

  const examTitle = (id: string) => EXAMS.find((e) => e.id === id)?.title ?? id;

  const resetAt = user
    ? (await db.select({ at: students.examResetAt }).from(students).where(eq(students.id, user.studentId)))[0]?.at ?? null
    : null;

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
      };
      if (!examId) return base;
      // Attempts saved before explanations existed get them from the paper (papers are fixed).
      const exam = getExam(attempt.examId);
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
