// Every lesson has rewritten theory, and every $…$ in it renders with KaTeX.
import katex from 'katex';
import { LESSONS } from '../src/lib/mathfun/curriculum';
import { THEORY } from '../src/lib/mathfun/theory';
import { VIZ_TYPES, vizSpec, shiftResult } from '../src/lib/mathfun/theoryViz';

let bad = 0;
const ids = LESSONS.map((l) => l.id);
for (const id of ids) if (!THEORY[id]) { bad++; console.log('FAIL no theory for', id); }
for (const k of Object.keys(THEORY)) if (!ids.includes(k)) { bad++; console.log('FAIL theory for unknown lesson', k); }
for (const l of LESSONS) {
  for (const t of [l.rule, ...l.examples.flatMap((e) => [e.q, e.a])]) {
    if ((t.match(/\$/g) ?? []).length % 2) { bad++; console.log('FAIL odd $ in', l.id, t.slice(0, 60)); }
    for (const m of t.match(/\$[^$]+\$/g) ?? []) {
      try { katex.renderToString(m.slice(1, -1), { throwOnError: true, strict: 'error' }); }
      catch (e) { bad++; console.log('FAIL', l.id, m, (e as Error).message.slice(0, 80)); }
    }
  }
}
// Every [[viz]] line names a known picture type.
for (const l of LESSONS) for (const line of l.rule.split('\n')) {
  const spec = vizSpec(line);
  if (spec && !(VIZ_TYPES as readonly string[]).includes(spec.split(/\s+/)[0])) { bad++; console.log('FAIL unknown viz', l.id, spec); }
}
// The comma-hop picture computes the same answers the theory text states.
for (const [n, k, want] of [['3,4', 2, '340'], ['4,5', -2, '0,045'], ['2500', -3, '2,5'], ['3', 4, '30000'], ['75', -3, '0,075'], ['3,475', 2, '347,5'], ['0,12', 2, '12']] as const) {
  const got = shiftResult(n, k).text;
  if (got !== want) { bad++; console.log('FAIL shift', n, k, got, '≠', want); }
}
console.log(bad ? `${bad} problem(s)` : `theory ok · ${LESSONS.length} lessons`);
process.exit(bad ? 1 : 0);
