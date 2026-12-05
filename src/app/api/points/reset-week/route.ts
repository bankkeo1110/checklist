import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { resetAllChildrenPoints } from "@/lib/points";
import { currentWeekStart } from "@/lib/date";

// Manual "Reset điểm tuần (cả nhà)" — the cron does the same every Monday 00:00.
export async function POST() {
  const session = await getSession();
  if (!session || session.kind !== "parent") {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const week = currentWeekStart();
  const archived = await resetAllChildrenPoints(
    (total) => `Reset điểm tuần (tuần ${week}) — đã lưu ${total} sao vào lịch sử`,
    session.id,
  );
  return NextResponse.json({ ok: true, archived });
}
