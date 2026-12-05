import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { reconcileMissedDaysForChild } from "@/lib/reconcile";
import { resetAllChildrenPoints } from "@/lib/points";
import { addDaysToDateStr, todayDateStr, weekStartForDateStr } from "@/lib/date";

// Runs daily at 00:00 giờ VN (17:00 UTC, see vercel.json).
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Không có quyền." }, { status: 401 });
  }

  const children = await prisma.child.findMany({ select: { id: true } });
  for (const child of children) {
    await reconcileMissedDaysForChild(child.id);
  }

  // Monday 00:00: Sunday's missed penalties are settled above, now archive
  // last week's stars and start everyone from 0.
  const today = todayDateStr();
  let weeklyReset: Record<string, number> | null = null;
  if (weekStartForDateStr(today) === today) {
    const lastWeek = weekStartForDateStr(addDaysToDateStr(today, -1));
    const marker = `Tự động reset điểm tuần (tuần ${lastWeek})`;
    // A retried cron run later on Monday must not wipe stars earned that morning.
    const alreadyDone = await prisma.pointLedger.findFirst({ where: { reason: { startsWith: marker } } });
    if (!alreadyDone) {
      weeklyReset = await resetAllChildrenPoints((total) => `${marker} — đã lưu ${total} sao vào lịch sử`, null);
    }
  }

  return NextResponse.json({ ok: true, childrenReconciled: children.length, weeklyReset });
}
