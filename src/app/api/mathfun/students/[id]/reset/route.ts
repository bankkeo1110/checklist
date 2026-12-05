import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { db, ready } from "@/lib/mathfun/db";
import { students, studentBadges } from "@/lib/mathfun/db/schema";
import { LESSONS } from "@/lib/mathfun/curriculum";
import { EXAMS } from "@/lib/mathfun/exams";

/**
 * Parent only: restart some phần for a student — body { keys: lesson or exam ids }.
 * Lessons lose their badge (✓ XONG); exam papers' earlier attempts stop counting. History stays.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  if (session.kind !== "parent") return NextResponse.json({ error: "Chỉ bố mẹ mới làm được việc này." }, { status: 403 });

  const studentId = parseInt((await params).id);
  const body = await req.json().catch(() => null);
  const valid = new Set([...LESSONS.map((l) => l.id), ...EXAMS.map((e) => e.id)]);
  const keys: string[] = Array.isArray(body?.keys) ? body.keys.filter((k: unknown) => typeof k === "string" && valid.has(k)) : [];
  if (isNaN(studentId) || !keys.length) return NextResponse.json({ error: "Thiếu phần cần làm lại." }, { status: 400 });

  await ready;
  const [student] = await db.select({ resets: students.progressResets }).from(students).where(eq(students.id, studentId));
  if (!student) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const now = new Date().toISOString();
  let resets: Record<string, string> = {};
  try { resets = JSON.parse(student.resets ?? "{}") ?? {}; } catch { /* start fresh */ }
  for (const k of keys) resets[k] = now;

  await db.update(students).set({ progressResets: JSON.stringify(resets) }).where(eq(students.id, studentId));
  const lessonKeys = keys.filter((k) => !k.startsWith("toan"));
  if (lessonKeys.length)
    await db.delete(studentBadges).where(and(eq(studentBadges.studentId, studentId), inArray(studentBadges.topic, lessonKeys)));

  return NextResponse.json({ ok: true, keys, at: now });
}
