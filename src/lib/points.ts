import { prisma } from "./prisma";

export async function getChildPointTotal(childId: string): Promise<number> {
  const result = await prisma.pointLedger.aggregate({
    where: { childId },
    _sum: { delta: true },
  });
  return result._sum.delta ?? 0;
}

export async function getChildPointTotals(): Promise<Record<string, number>> {
  const rows = await prisma.pointLedger.groupBy({
    by: ["childId"],
    _sum: { delta: true },
  });
  const totals: Record<string, number> = {};
  for (const row of rows) {
    totals[row.childId] = row._sum.delta ?? 0;
  }
  return totals;
}

// Zeroes every child's point total with one compensating ledger entry each.
// Task/checklist history is untouched; the archived totals stay visible in
// Tổng kết điểm because those views are grouped sums over this same ledger.
export async function resetAllChildrenPoints(
  reason: (total: number) => string,
  approvedById: string | null,
): Promise<Record<string, number>> {
  const [children, totals] = await Promise.all([
    prisma.child.findMany({ select: { id: true } }),
    getChildPointTotals(),
  ]);
  const archived: Record<string, number> = {};
  for (const c of children) {
    if ((totals[c.id] ?? 0) !== 0) archived[c.id] = totals[c.id];
  }
  const ids = Object.keys(archived);
  if (ids.length > 0) {
    await prisma.pointLedger.createMany({
      data: ids.map((childId) => ({
        childId,
        delta: -archived[childId],
        reason: reason(archived[childId]),
        approvedById,
      })),
    });
  }
  return archived;
}
