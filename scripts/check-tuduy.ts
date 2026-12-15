// Every tư duy template draws valid questions: the answer is among the choices, choices are distinct,
// no NaN/undefined/dot-decimals leak into the text, and the worked solution has 2+ steps.
import { TU_DUY } from '../src/lib/mathfun/curriculum-tuduy';
import { LESSONS } from '../src/lib/mathfun/curriculum';

let bad = 0, n = 0;
for (const [lesson, tpls] of Object.entries(TU_DUY)) {
  if (!LESSONS.some((l) => l.id === lesson)) { bad++; console.log('FAIL unknown lesson', lesson); }
  for (const [kind, gen] of tpls) {
    for (let i = 0; i < 400; i++) {
      const q = gen(); n++;
      const text = [q.question, q.answer, q.explanation, ...q.choices].join(' | ');
      const why =
        !q.choices.includes(q.answer) ? 'answer not in choices' :
        new Set(q.choices).size !== q.choices.length ? 'duplicate choices' :
        q.choices.length < 3 ? 'fewer than 3 choices' :
        /NaN|undefined|Infinity|\d\.\d/.test(text) ? 'bad number in text' :
        (q.explanation.match(/\*\*Bước/g) ?? []).length < 2 ? 'fewer than 2 steps' : '';
      if (why) { bad++; console.log("FAIL", lesson, kind, why, "\n ", text.match(/.{0,60}(NaN|undefined|Infinity|\d\.\d).{0,40}/)?.[0] ?? text.slice(0, 300)); break; }
    }
  }
}
console.log(bad ? `${bad} problem(s)` : `tư duy ok · ${Object.values(TU_DUY).flat().length} dạng · ${n} câu thử`);
process.exit(bad ? 1 : 0);
