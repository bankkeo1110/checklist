import { NextRequest, NextResponse } from 'next/server';
import { loadHistory } from '@/lib/mathfun/historyLoad';
import { buildExams, buildLuot, csvCau, csvDe, csvLuot, type ExportType } from '@/lib/mathfun/history';

const FILE: Record<ExportType, string> = { cau: 'tung-cau', luot: 'tung-luot', de: 'de-thi' };

/** CSV (opens in Excel with accents): ?type=cau (every answer) | luot (every sitting) | de (mock exams). */
export async function GET(req: NextRequest) {
  const q = new URL(req.url).searchParams;
  const type = (['cau', 'luot', 'de'].includes(q.get('type') ?? '') ? q.get('type') : 'luot') as ExportType;
  const d = await loadHistory(q.get('studentId'));
  if ('error' in d) return NextResponse.json({ error: d.error }, { status: d.status });

  const csv = type === 'cau' ? csvCau(d.name, d.answers)
    : type === 'de' ? csvDe(d.name, buildExams(d.attempts))
    : csvLuot(d.name, buildLuot(d.answers, d.sessions));
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  const file = `mathfun-${FILE[type]}-${d.studentId ?? 'x'}-${day}.csv`;
  return new NextResponse(csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${file}"` },
  });
}
