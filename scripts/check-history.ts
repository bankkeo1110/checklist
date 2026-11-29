// Headless check of the history builder and CSV exports.
import { buildHistory, buildLuot, csvCau, csvDe, csvLuot, buildExams } from '../src/lib/mathfun/history';
const fail = (m: string) => { console.error('FAIL', m); process.exit(1); };
const T0 = Date.UTC(2026, 10, 20, 2, 0, 0);
const at = (min: number) => new Date(T0 + min * 60000);
const ans = (topic: string, min: number, ok: boolean, kind = 'Cộng STP') => ({
  topic, kind, question: `Q${min}, "x"`, correctAnswer: '1,5', studentAnswer: ok ? '1,5' : '2', isCorrect: ok, isRetry: false, answeredAt: at(min),
});
const answers = [
  ans('hk1-cong-tru-stp', 0, true), ans('hk1-cong-tru-stp', 1, false), ans('hk1-cong-tru-stp', 2, true),
  ans('hk1-nhan-stp', 3, true),                       // interleaved other lesson
  ans('hk1-cong-tru-stp', 4, true),
  ans('hk1-cong-tru-stp', 100, false), ans('hk1-cong-tru-stp', 101, false, 'Trừ STP'), // new lượt after 30-min gap, abandoned
];
const sessions = [{ topic: 'hk1-cong-tru-stp', correct: 3, total: 4, finishedAt: at(5) }];
const luot = buildLuot(answers, sessions);
if (luot.length !== 3) fail(`expected 3 lượt, got ${luot.length}`);
const [newest, , first] = luot;
if (newest.finished || newest.wrong !== 2) fail('abandoned lượt');
if (!first.finished || first.answered !== 4 || first.wrong !== 1 || first.weakKind !== 'Cộng STP') fail('finished lượt ' + JSON.stringify(first));
const exams = buildExams([{ examId: 'toan5-ck1-de1', correct: 850, total: 1000, answers: JSON.stringify({ 0: { isCorrect: true }, 6: { isCorrect: false } }), finishedAt: at(200) }]);
if (exams[0].score !== 8.5 || !exams[0].passed || exams[0].wrongQuestions.join() !== '7') fail('exam ' + JSON.stringify(exams[0]));
const h = buildHistory(answers, sessions, [{ examId: 'toan5-ck1-de1', correct: 850, total: 1000, answers: '{}', finishedAt: at(200) }], [{ topic: 'hk1-cong-tru-stp' }]);
if (h.islands.length !== 8) fail('islands');
const l = h.islands[2].lessons.find((x) => x.topic === 'hk1-cong-tru-stp')!;
if (l.luot !== 2 || l.finished !== 1 || !l.cleared || l.wrong !== 3) fail('lesson row ' + JSON.stringify(l));
const ex = h.islands[4].exams[0];
if (ex.tries !== 1 || ex.best !== 8.5 || !ex.passed) fail('exam island');
for (const csv of [csvCau('Bé A', answers), csvLuot('Bé A', luot), csvDe('Bé A', exams)]) {
  if (!csv.startsWith('﻿')) fail('BOM');
  const lines = csv.slice(1).split('\r\n');
  const cols = lines[0].split(',').length;
  // naive split is wrong on quoted cells, so just check header + row count
  if (cols < 6 || lines.length < 2) fail('csv shape');
}
if (!csvCau('Bé A', answers).includes('"Q0, ""x"""')) fail('csv quoting');
if (!csvLuot('Bé A', luot).includes('Bỏ dở') || !csvDe('Bé A', exams).includes('8,5')) fail('csv content');
console.log(`history ok · ${luot.length} lượt · ${h.totals.answered} câu`);
