// The "vì sao sai" diagnosis: named slips are recognised, every wrong choice gets a reason.
import { whyDiffers, diagnose } from '../src/lib/mathfun/exams/diagnose';
import { EXAMS } from '../src/lib/mathfun/exams';
const fail = (m: string) => { console.error('FAIL', m); process.exit(1); };
const expect = (g: string, r: string, has: string, skill = '') => {
  const w = whyDiffers(g, r, skill);
  if (!w.includes(has)) fail(`${g} vs ${r}: "${w}" lacks "${has}"`);
};
expect('0,05309', '0,005309', 'Sai vị trí dấu phẩy', 'Các đơn vị đo diện tích (km², ha)');
expect('0,05309', '0,005309', 'diện tích', 'Các đơn vị đo diện tích (km², ha)');
expect('648', '324', 'quên chia 2');
expect('78,5', '314', '4 lần');
expect('2 giờ 10 phút', '1 giờ 30 phút', '1 giờ = 100 phút');
expect('8,2; 8,19; 8,148; 8,019', '8,019; 8,148; 8,19; 8,2', 'ngược thứ tự');
expect('', '5', 'bỏ trống');
expect('954,66', '954,65', 'Rất gần');
expect('1,57', '3,14', 'một nửa');
expect('>', '<', 'sai dấu');

// Every wrong option / a typo in every blank of the lớp 5 papers gets a reason, no crash.
let n = 0, generic = 0;
for (const e of EXAMS.filter((x) => x.id.startsWith('toan5'))) {
  e.questions.forEach((q) => {
    if (q.type === 'single') {
      q.choices!.forEach((_, k) => {
        if (k === q.correctChoices![0]) { if (diagnose(q, k).length) fail('right answer diagnosed'); return; }
        const w = diagnose(q, k); n++;
        if (w.length !== 1 || !w[0]) fail(`${e.id} ${q.content.slice(0, 40)}`);
        if (/đối chiếu|kiểm tra từng bước|So lại/.test(w[0])) generic++;
      });
    }
    if (q.type === 'fill') {
      if (diagnose(q, q.blanks!).length) fail('right fill diagnosed');
      const shifted = q.blanks!.map((b) => (/^\d+$/.test(b.replace(/\s/g, '')) ? String(Number(b.replace(/\s/g, '')) * 10) : b));
      const w = diagnose(q, shifted);
      if (w.some((x) => !x)) fail('empty reason');
      n += w.length;
    }
  });
}
console.log(`diagnose ok · ${n} wrong answers explained · ${generic} wrong choices got the generic hint`);
