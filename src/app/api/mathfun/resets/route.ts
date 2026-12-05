import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getMathfunUser } from "@/lib/mathfun/auth";
import { db, ready } from "@/lib/mathfun/db";
import { students } from "@/lib/mathfun/db/schema";
import { parseResets } from "@/lib/mathfun/resets";

/** The logged-in child's restarted phần, so the device can drop its own saves for them. */
export async function GET() {
  const user = await getMathfunUser();
  if (!user) return NextResponse.json({ resets: {} });
  await ready;
  const [s] = await db.select({ r: students.progressResets, e: students.examResetAt }).from(students).where(eq(students.id, user.studentId));
  return NextResponse.json({ resets: parseResets(s?.r, s?.e) });
}
