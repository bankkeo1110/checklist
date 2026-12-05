import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { db, ready } from "@/lib/mathfun/db";
import { students } from "@/lib/mathfun/db/schema";

/** Parent only: the student's mock exams start over. Earlier attempts stay in the history. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  if (session.kind !== "parent") return NextResponse.json({ error: "Chỉ bố mẹ mới làm được việc này." }, { status: 403 });

  const studentId = parseInt((await params).id);
  if (isNaN(studentId)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  await ready;
  const [row] = await db.update(students).set({ examResetAt: sql`now()` }).where(eq(students.id, studentId))
    .returning({ id: students.id, examResetAt: students.examResetAt });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true, examResetAt: row.examResetAt });
}
