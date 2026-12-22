import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// One-off play minutes from the parents, claimed when the child opens the sky game.
// To give a child more later: change their minutes AND their receipt (each receipt pays once).
const GIFTS: Record<string, { receipt: string; minutes: number }> = {
  OTIS: { receipt: "gift-2026-12-22-OTIS", minutes: 7 },
  LIAM: { receipt: "gift-2026-12-22b-LIAM", minutes: 8 },
};

export async function POST() {
  const session = await getSession();
  if (!session || session.kind !== "child") {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const gift = GIFTS[session.name];
  if (!gift) return NextResponse.json({ seconds: 0 });

  // The minutes themselves live on the child's device; a GameConfig row (unique id, matches no
  // game) is the receipt, so a second device or a refresh cannot claim again.
  const { count } = await prisma.gameConfig.createMany({
    data: [{ id: gift.receipt, active: true }],
    skipDuplicates: true,
  });
  return NextResponse.json({ seconds: count ? gift.minutes * 60 : 0 });
}
