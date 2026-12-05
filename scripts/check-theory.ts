// Every lesson has rewritten theory, and every $…$ in it renders with KaTeX.
import katex from 'katex';
import { LESSONS } from '../src/lib/mathfun/curriculum';
import { THEORY } from '../src/lib/mathfun/theory';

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
console.log(bad ? `${bad} problem(s)` : `theory ok · ${LESSONS.length} lessons`);
process.exit(bad ? 1 : 0);
