// Mock exams: `npx tsx scripts/check-exams.ts`
// Shape and scoring of every paper, independent re-solving of the arithmetic and conversion
// blanks, and that each paper is built identically on every import (server grading relies on it).
import { execSync } from 'node:child_process';
import { EXAMS, getExam, scoreQuestion, gradeQuestion, sanitizeExam, scoreLabel, SCORE_TOTAL } from '../src/lib/mathfun/exams';
import { HK1_EXAM_IDS } from '../src/lib/mathfun/islands';

let bad = 0;
const fail = (m: string) => { bad++; if (bad < 40) console.log('FAIL', m); };
const num = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.'));
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const UNIT: Record<string, number> = {
  mm: 1e-3, cm: 1e-2, dm: 1e-1, m: 1, km: 1e3, g: 1e-3, kg: 1, 'yến': 10, 'tạ': 100, 'tấn': 1e3,
  'mm²': 1e-6, 'cm²': 1e-4, 'dm²': 1e-2, 'm²': 1, ha: 1e4, 'km²': 1e6, 'cm³': 1e-6, 'dm³': 1e-3, 'm³': 1,
};
const UNIT_RE = /(\d[\d\s]*(?:,\d+)?)\s*(mm²|cm²|dm²|km²|m²|ha|cm³|dm³|m³|yến|tạ|tấn|mm|cm|dm|km|kg|m|g)(?![\p{L}²³])/gu;
const measure = (s: string) => { let t = 0, any = false; for (const x of s.matchAll(UNIT_RE)) { any = true; t += num(x[1]) * UNIT[x[2]]; } if (!any) throw new Error('no measure in ' + s); return t; };
const evalExpr = (e: string) => {
  const js = e.replace(/(\d)\s(?=\d{3}\b)/g, '$1').replace(/(\d),(\d)/g, '$1.$2').replace(/×/g, '*').replace(/:/g, '/').replace(/−/g, '-');
  if (!/^[\d.\s+\-*/()]+$/.test(js)) throw new Error('not arithmetic: ' + e);
  return Function(`return (${js});`)() as number;
};

const papers = EXAMS.filter((e) => e.grade === 5);
if (papers.length !== 10) fail(`expected 10 lớp 5 papers, got ${papers.length}`);
if (HK1_EXAM_IDS.join() !== papers.map((e) => e.id).join()) fail('exam island ids and papers differ');
let resolved = 0;
const seenQ = new Set<string>();
// Redo variants: same dạng, new numbers — checked like the papers themselves (re-solved below).
const variants = [1, 2, 37, 998].flatMap((v) => papers.map((e) => getExam(e.id, v)!));
for (const [i, v] of variants.entries()) {
  const o = papers[i % papers.length];
  if (v.questions.map((q) => q.skill).join() !== o.questions.map((q) => q.skill).join()) fail(`${v.id} variant: different dạng`);
  if (v.questions.filter((q, k) => q.content === o.questions[k].content).length > 3) fail(`${v.id} variant: too many questions unchanged`);
}
for (const e of [...papers, ...variants]) {
  const original = papers.includes(e);
  const pts = e.questions.reduce((s, q) => s + (q.points ?? 0), 0);
  if (!e.scored || Math.abs(pts - 10) > 1e-9) fail(`${e.id}: worth ${pts} points, must be 10`);
  if (e.questions.length !== 10) fail(`${e.id}: ${e.questions.length} questions`);
  if (e.skills.reduce((s, k) => s + k.count, 0) !== e.questions.length) fail(`${e.id}: skills don't cover the questions`);
  e.questions.forEach((q, i) => {
    const where = `${e.id} câu ${i + 1}`;
    if (original) { if (seenQ.has(q.content)) fail(`${where}: same question as another paper`); seenQ.add(q.content); }
    if (/NaN|undefined|Infinity/.test(JSON.stringify(q))) fail(`${where}: junk in question`);
    if (q.type === 'single') {
      if (q.correctChoices?.length !== 1 || q.correctChoices[0] < 0 || !q.choices?.[q.correctChoices[0]]) fail(`${where}: no correct choice`);
      if (new Set(q.choices).size !== q.choices!.length || q.choices!.length < 3) fail(`${where}: bad choices`);
      if (scoreQuestion(q, q.correctChoices![0]) !== q.points) fail(`${where}: right answer doesn't earn full points`);
      return;
    }
    const blanks = (q.content.match(/\{\}/g) ?? []).length;
    if (blanks !== q.blanks?.length) fail(`${where}: ${blanks} blanks but ${q.blanks?.length} answers`);
    if (Math.abs(scoreQuestion(q, q.blanks!) - (q.points ?? 0)) > 1e-9 || !gradeQuestion(q, q.blanks!)) fail(`${where}: right answers don't earn full points`);
    const half = q.blanks!.map((b, k) => (k === 0 ? 'sai' : b));
    if (Math.abs(scoreQuestion(q, half) - (q.points! * (q.blanks!.length - 1)) / q.blanks!.length) > 1e-9) fail(`${where}: partial marks wrong`);
    // numbers typed without the thousands space, or with a dot for the comma, still count
    if (!gradeQuestion(q, q.blanks!.map((b) => b.replace(/\s/g, '').replace(',', '.')))) fail(`${where}: "1200" / "4.5" style answers rejected`);
    // re-solve each "a) … = {}" line that is plain arithmetic or a unit conversion
    q.content.split('\n').forEach((line) => {
      const fx = line.match(/^[a-h]\)\s*Tìm x:\s*(.+?)\s*=\s*(.+?)\s*→\s*x = \{\}$/);
      if (fx) {
        const k = (q.content.slice(0, q.content.indexOf(line)).match(/\{\}/g) ?? []).length, x = q.blanks![k];
        const sub = (side: string) => evalExpr(side.replace(/x/g, `(${x})`));
        if (!close(sub(fx[1]), sub(fx[2]))) fail(`${where}: x = ${x} doesn't satisfy ${fx[1]} = ${fx[2]}`);
        resolved++;
        return;
      }
      const m = line.match(/^[a-h]\)\s*(.+?)\s*=\s*\{\}\s*(\S*)$/);
      if (!m) return;
      const k = (q.content.slice(0, q.content.indexOf(line)).match(/\{\}/g) ?? []).length, given = q.blanks![k];
      try {
        const want = m[2] ? measure(m[1]) / UNIT[m[2]] : evalExpr(m[1]);
        if (!close(want, num(given))) fail(`${where}: ${m[1]} = ${want}${m[2] ? ' ' + m[2] : ''}, paper says ${given}`);
        resolved++;
      } catch (err) { fail(`${where}: cannot re-solve "${line}" (${(err as Error).message})`); }
    });
  });
  // the client copy must not leak answers
  const safe = JSON.stringify(sanitizeExam(e));
  if (/correctChoices|"blanks"/.test(safe)) fail(`${e.id}: answers leak to the client`);
}
if (scoreLabel(850, SCORE_TOTAL) !== '8,5 điểm') fail(`score label: ${scoreLabel(850, SCORE_TOTAL)}`);

// identical on every import
const hash = () => execSync(`npx tsx -e "import { EXAMS } from './src/lib/mathfun/exams'; import { createHash } from 'node:crypto'; console.log(createHash('sha1').update(JSON.stringify(EXAMS)).digest('hex'))"`).toString().trim();
if (hash() !== hash()) fail('papers differ between two imports — server grading would not match');

console.log(`${papers.length} papers · ${resolved} blanks re-solved independently`);
console.log(bad ? `${bad} problem(s)` : 'all ok');

// Football minutes for a first pass of a paper.
import { examRewardMinutes } from '../src/lib/mathfun/practice-logic';
{
  const cases: [number, number][] = [[10, 5], [9.75, 4], [9, 4], [8.75, 3], [8, 3], [7.75, 0], [0, 0]];
  for (const [s, m] of cases) if (examRewardMinutes(s) !== m) { console.error(`examRewardMinutes(${s}) = ${examRewardMinutes(s)}, want ${m}`); process.exit(1); }
  for (const [s, m] of [[10, 2.5], [9, 2], [8, 1.5], [7.75, 0]] as [number, number][])
    if (examRewardMinutes(s, true) !== m) { console.error(`redo examRewardMinutes(${s}) = ${examRewardMinutes(s, true)}, want ${m}`); process.exit(1); }
  console.log('exam reward minutes ok');
}
