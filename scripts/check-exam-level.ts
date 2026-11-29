// Exam-level templates: `npx tsx scripts/check-exam-level.ts`
// Besides shape checks, re-solves every arithmetic and unit-conversion question independently
// (parsing the question text) and compares with the answer the template gives.
import { EXAM_LEVEL } from '../src/lib/mathfun/curriculum-exam';
import { LESSONS } from '../src/lib/mathfun/curriculum';
import { parseVN, sameAnswer } from '../src/lib/mathfun/qutil';

let bad = 0;
const fail = (m: string) => { bad++; if (bad < 40) console.log('FAIL', m); };

const num = (s: string) => Number(s.replace(/(\d)\s(?=\d{3})/g, '$1').replace(',', '.'));
/** Evaluate "12,5 × 3 + 4 : 0,5" with real arithmetic. */
function evalExpr(expr: string): number {
  const js = expr.replace(/(\d)\s(?=\d{3}\b)/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/×/g, '*').replace(/:/g, '/').replace(/−/g, '-');
  if (!/^[\d.\s+\-*/()]+$/.test(js)) throw new Error('not arithmetic: ' + expr);
  return Function(`return (${js});`)() as number;
}
const UNIT: Record<string, number> = {
  mm: 1e-3, cm: 1e-2, dm: 1e-1, m: 1, km: 1e3, g: 1e-3, kg: 1, 'yến': 10, 'tạ': 100, 'tấn': 1e3,
  'mm²': 1e-6, 'cm²': 1e-4, 'dm²': 1e-2, 'm²': 1, ha: 1e4, 'km²': 1e6, 'cm³': 1e-6, 'dm³': 1e-3, 'm³': 1,
  'giây': 1, 'phút': 60, 'giờ': 3600, 'ngày': 86400,
};
/** "5 ha 28 m²", "7,68 m²", "1/4 giờ", "3 ngày rưỡi" → value in base units. */
function measure(s: string): number {
  const m = s.trim().match(/^(\d+) ngày rưỡi$/);
  if (m) return (Number(m[1]) + 0.5) * 86400;
  let total = 0;
  const re = /(\d[\d\s]*(?:,\d+)?|\d+\/\d+)\s*(mm²|cm²|dm²|km²|m²|ha|cm³|dm³|m³|giây|phút|giờ|ngày|yến|tạ|tấn|mm|cm|dm|km|kg|m|g)/g;
  let any = false, x: RegExpExecArray | null;
  while ((x = re.exec(s))) {
    any = true;
    const v = x[1].includes('/') ? Number(x[1].split('/')[0]) / Number(x[1].split('/')[1]) : num(x[1].trim());
    total += v * UNIT[x[2]];
  }
  if (!any) throw new Error('no measure: ' + s);
  return total;
}
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

let solved = 0, templates = 0;
for (const [id, list] of Object.entries(EXAM_LEVEL)) {
  if (!LESSONS.some((l) => l.id === id)) fail(`unknown lesson ${id}`);
  for (const [kind, gen, typed] of list) {
    templates++;
    for (let i = 0; i < 1500; i++) {
      const q = gen(), all = [q.question, q.answer, ...q.choices, q.explanation].join(' ');
      const why = !q.choices.includes(q.answer) ? 'answer not in choices'
        : new Set(q.choices).size !== q.choices.length || q.choices.length < 3 ? 'too few / duplicate choices'
          : /NaN|undefined|Infinity|\[object|e[+-]\d/.test(all) ? 'junk in text'
            : /(^|\s)-\d/.test([q.answer, ...q.choices].join(' ')) ? 'negative choice'
              : typed && Number.isNaN(parseVN(q.answer)) ? 'typed answer is not a number'
                : q.choices.filter((c) => sameAnswer(c, q.answer)).length > 1 ? 'a distractor equals the answer' : '';
      if (why) { fail(`${kind}: ${why} — ${q.question} → ${q.answer} [${q.choices.join(' | ')}]`); break; }

      // independent re-solve
      const arith = q.question.match(/(?:Đặt tính rồi tính|Tính nhẩm|Tính bằng cách thuận tiện|Tính giá trị biểu thức|Tính):\s*(.+?)\s*=\s*\?$/);
      const conv = q.question.match(/^Điền số thích hợp:\s*(.+?)\s*=\s*\.\.\.\s*(\S+)$/);
      try {
        if (arith && !/giờ|phút|giây|ngày|\d\/\d/.test(arith[1])) {
          const want = evalExpr(arith[1]);
          if (!close(want, parseVN(q.answer))) { fail(`${kind}: ${arith[1]} = ${want}, template says ${q.answer}`); break; }
          solved++;
        } else if (conv && UNIT[conv[2]] !== undefined && !conv[1].includes('/' + '.')) {
          const want = measure(conv[1]) / UNIT[conv[2]];
          if (!close(want, parseVN(q.answer))) { fail(`${kind}: ${conv[1]} = ${want} ${conv[2]}, template says ${q.answer}`); break; }
          solved++;
        }
      } catch (e) { fail(`${kind}: could not re-solve "${q.question}" (${(e as Error).message})`); break; }
    }
  }
}
console.log(`${templates} exam-level templates · ${solved} questions re-solved independently`);
console.log(bad ? `${bad} problem(s)` : 'all ok');
