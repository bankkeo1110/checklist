import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// One-off play minutes from the parents, claimed when the child opens the sky game.
// To give more later: change the minutes AND the id (each id pays each child once).
const GIFT = { id: "gift-2026-12-22", minutes: { OTIS: 7, LIAM: 8 } as Record<string, number> };

export async function POST() {
  const session = await getSession();
  if (!session || session.kind !== "child") {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }
  const minutes = GIFT.minutes[session.name.toUpperCase()];
  if (!minutes) return NextResponse.json({ seconds: 0 });

  // The minutes themselves live on the child's device; a GameConfig row (unique id, matches no
  // game) is the receipt, so a second device or a refresh cannot claim again.
  const { count } = await prisma.gameConfig.createMany({
    data: [{ id: `${GIFT.id}-${session.name}`, active: true }],
    skipDuplicates: true,
  });
  return NextResponse.json({ seconds: count ? minutes * 60 : 0 });
}
