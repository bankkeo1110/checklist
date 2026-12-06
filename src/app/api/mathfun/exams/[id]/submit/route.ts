import { diagnose } from "@/lib/mathfun/exams/diagnose";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/mathfun/db";
import { examAttempts } from "@/lib/mathfun/db/schema";
import { getMathfunUser } from "@/lib/mathfun/auth";
import { blanksRight, getExam, gradeQuestion, scoreQuestion, correctAnswerSummary, skillPerQuestion, SCORE_TOTAL } from "@/lib/mathfun/exams";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getMathfunUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  // grade against the numbers the kid actually saw
  const variant = Number.isInteger(body?.variant) && body.variant >= 0 && body.variant < 1000 ? body.variant : 0;
  const exam = getExam(id, variant);
  if (!exam) return NextResponse.json({ error: "Không tìm thấy đề thi." }, { status: 404 });

  const given: Record<number, number | number[] | string[]> = body?.answers ?? {};
  const skills = skillPerQuestion(exam);

  const bySkill: Record<string, { correct: number; total: number }> = {};
  const answerDetails: Record<number, { given: unknown; isCorrect: boolean; correctAnswer: string; points?: number; earned?: number; explanation?: string; why?: string[]; parts?: boolean[] }> = {};
  let correct = 0, earned = 0;

  exam.questions.forEach((q, i) => {
    const isCorrect = gradeQuestion(q, given[i]);
    if (isCorrect) correct++;
    const skill = skills[i];
    // A multi-part question counts each ý on its own, so 3 of 4 right shows as 3/4, not 0/1.
    const parts = q.type === "fill" && (q.blanks?.length ?? 0) > 1 ? blanksRight(q, given[i]) : null;
    bySkill[skill] ??= { correct: 0, total: 0 };
    bySkill[skill].total += parts ? parts.length : 1;
    bySkill[skill].correct += parts ? parts.filter(Boolean).length : isCorrect ? 1 : 0;
    const got = scoreQuestion(q, given[i]);
    earned += got;
    answerDetails[i] = { given: given[i] ?? null, isCorrect, correctAnswer: correctAnswerSummary(q), ...(exam.scored ? { points: q.points ?? 1, earned: got } : {}), ...(q.explanation ? { explanation: q.explanation } : {}), ...(isCorrect ? {} : { why: diagnose(q, given[i]) }), ...(parts ? { parts } : {}) };
  });
  // Scored papers: points × 100 out of 1 000, so "8,5 điểm" survives the integer columns.
  const stored = exam.scored ? { correct: Math.round(earned * 100), total: SCORE_TOTAL } : { correct, total: exam.questions.length };

  const [row] = await db.insert(examAttempts).values({
    studentId: user.studentId,
    examId: exam.id,
    ...stored,
    answers: JSON.stringify(answerDetails),
    bySkill: JSON.stringify(bySkill),
    variant,
  }).returning({ id: examAttempts.id, finishedAt: examAttempts.finishedAt });

  return NextResponse.json({ ...stored, bySkill, answers: answerDetails, id: row?.id, finishedAt: row?.finishedAt, variant });
}
