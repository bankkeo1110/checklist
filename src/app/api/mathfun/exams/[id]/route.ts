import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getExam, sanitizeExam } from "@/lib/mathfun/exams";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });

  const { id } = await params;
  const v = Number(new URL(req.url).searchParams.get("v") ?? 0);
  const exam = getExam(id, Number.isInteger(v) && v >= 0 && v < 1000 ? v : 0);
  if (!exam) return NextResponse.json({ error: "Không tìm thấy đề thi." }, { status: 404 });

  return NextResponse.json({ exam: sanitizeExam(exam) });
}
