import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { MAX_GIFT_MINUTES } from "@/lib/giftLimits";
import { prisma } from "@/lib/prisma";

/** A parent gives a child extra play minutes; the child's device picks them up (see ./claim). */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.kind !== "parent") {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const childId = body?.childId;
  const minutes = body?.minutes;
  if (typeof childId !== "string" || !Number.isInteger(minutes) || minutes < 1 || minutes > MAX_GIFT_MINUTES) {
    return NextResponse.json({ error: `Số phút phải từ 1 đến ${MAX_GIFT_MINUTES}.` }, { status: 400 });
  }
  const child = await prisma.child.findUnique({ where: { id: childId } });
  if (!child) return NextResponse.json({ error: "Không tìm thấy con." }, { status: 404 });

  await prisma.playGift.create({ data: { childId, minutes } });
  return NextResponse.json({ ok: true });
}
