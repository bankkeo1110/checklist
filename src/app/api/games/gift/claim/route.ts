import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Gifts from before parents had their own form, still owed if a child has not opened a game since.
const LEGACY: Record<string, { receipt: string; minutes: number }> = {
  OTIS: { receipt: "gift-2026-12-22-OTIS", minutes: 7 },
  LIAM: { receipt: "gift-2026-12-22b-LIAM", minutes: 8 },
};

/** Hands the signed-in child every gift not picked up yet; the minutes then live on that device. */
export async function POST() {
  const session = await getSession();
  if (!session || session.kind !== "child") {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  // One UPDATE … RETURNING, so two devices opening at once can never both be paid.
  const gifts = await prisma.playGift.updateManyAndReturn({
    where: { childId: session.id, claimedAt: null },
    data: { claimedAt: new Date() },
    select: { minutes: true },
  });
  let minutes = gifts.reduce((sum, g) => sum + g.minutes, 0);

  const old = LEGACY[session.name];
  if (old) {
    const { count } = await prisma.gameConfig.createMany({ data: [{ id: old.receipt, active: true }], skipDuplicates: true });
    minutes += count * old.minutes;
  }
  return NextResponse.json({ seconds: minutes * 60 });
}
