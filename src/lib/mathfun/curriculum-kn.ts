// Lessons the Kết nối tri thức book has that the older curriculum files don't:
// Chủ đề 1, Bài 1–2 — ôn tập số tự nhiên và các phép tính với số tự nhiên.
import { pickK } from './kinds';
import { fmt, numQ, strQ, rand, pick, shuffle, type Lesson } from './qutil';

const HANG = ['đơn vị', 'chục', 'trăm', 'nghìn', 'chục nghìn', 'trăm nghìn', 'triệu', 'chục triệu'];

const soTuNhien = () => pickK('soTuNhien', [
  // Giá trị của chữ số
  () => {
    let n = 0, k = 0, d = 0;
    do {
      n = rand(1_000_000, 99_999_999); k = rand(2, 6);
      d = Math.floor(n / 10 ** k) % 10;
    } while (d === 0 || String(n).split('').filter((c) => c === String(d)).length !== 1);
    const v = d * 10 ** k;
    return numQ(`Trong số ${fmt(n)}, chữ số ${d} có giá trị là:`, v,
      `Chữ số ${d} đứng ở hàng ${HANG[k]} nên có giá trị ${fmt(v)}.`, [v * 10, v / 10, d]);
  },
  // Làm tròn số tự nhiên
  () => {
    const n = rand(1_000_000, 9_999_999), [k, name] = pick<[number, string]>([[3, 'nghìn'], [4, 'chục nghìn'], [5, 'trăm nghìn']]);
    const r = Math.round(n / 10 ** k) * 10 ** k, down = Math.floor(n / 10 ** k) * 10 ** k;
    const next = Math.floor(n / 10 ** (k - 1)) % 10;
    return numQ(`Làm tròn số ${fmt(n)} đến hàng ${name} ta được:`, r,
      `Xét chữ số ngay bên phải hàng ${name}: ${next} ${next >= 5 ? '≥ 5 nên làm tròn lên' : '< 5 nên làm tròn xuống'}. Kết quả: ${fmt(r)}.`,
      [r === down ? down + 10 ** k : down, Math.round(n / 10 ** (k + 1)) * 10 ** (k + 1), Math.round(n / 10 ** (k - 1)) * 10 ** (k - 1)]);
  },
  // Thứ tự thực hiện phép tính
  () => {
    const a = 10 * rand(20, 300), b = rand(12, 95), c = rand(3, 9);
    if (Math.random() < 0.5) {
      const ans = a + b * c;
      return numQ(`Tính giá trị biểu thức: ${fmt(a)} + ${b} × ${c} = ?`, ans,
        `Nhân trước, cộng sau: ${b} × ${c} = ${b * c}; ${fmt(a)} + ${b * c} = ${fmt(ans)}.`, [(a + b) * c, a + b + c]);
    }
    const ans = (a + b) * c;
    return numQ(`Tính giá trị biểu thức: (${fmt(a)} + ${b}) × ${c} = ?`, ans,
      `Trong ngoặc trước: ${fmt(a)} + ${b} = ${fmt(a + b)}; rồi × ${c} = ${fmt(ans)}.`, [a + b * c, a * c + b]);
  },
  // Tìm thành phần chưa biết
  () => {
    const t = rand(0, 2);
    if (t === 0) {
      const a = rand(12, 48), x = rand(25, 400);
      return numQ(`Tìm số thích hợp: ? × ${a} = ${fmt(a * x)}`, x, `Thừa số chưa biết = tích : thừa số đã biết = ${fmt(a * x)} : ${a} = ${x}.`, [a * x - a, x + 10, x * 10]);
    }
    if (t === 1) {
      const a = rand(12, 48), x = a * rand(25, 400);
      return numQ(`Tìm số thích hợp: ? : ${a} = ${fmt(x / a)}`, x, `Số bị chia = thương × số chia = ${fmt(x / a)} × ${a} = ${fmt(x)}.`, [x / a + a, x / a - a, x + a]);
    }
    const x = rand(1200, 8000), a = x + rand(500, 5000);
    return numQ(`Tìm số thích hợp: ${fmt(a)} − ? = ${fmt(a - x)}`, x, `Số trừ = số bị trừ − hiệu = ${fmt(a)} − ${fmt(a - x)} = ${fmt(x)}.`, [a + (a - x), a - x]);
  },
  // So sánh số có nhiều chữ số
  () => {
    const base = rand(100_000, 999_999), d = String(base).split('');
    const vs = new Set<number>([base]);
    while (vs.size < 4) { const s = shuffle(d).join(''); if (s[0] !== '0') vs.add(Number(s)); if (vs.size < 4 && Math.random() < 0.3) vs.add(base + rand(1, 9) * 10 ** rand(0, 3)); }
    const arr = [...vs], big = Math.random() < 0.5, ans = big ? Math.max(...arr) : Math.min(...arr);
    return strQ(`Số ${big ? 'lớn' : 'bé'} nhất trong các số ${arr.map(fmt).join('; ')} là:`, fmt(ans), arr.filter((x) => x !== ans).map(fmt),
      `So sánh từ hàng cao nhất (bên trái); số nào có chữ số ${big ? 'lớn' : 'bé'} hơn ở hàng đầu tiên khác nhau thì ${big ? 'lớn' : 'bé'} hơn.`);
  },
]);

export const LESSON_SO_TU_NHIEN: Lesson = {
  id: 'kn-on-tap-so-tu-nhien', semester: 1, label: 'Ôn tập số tự nhiên, biểu thức', emoji: '🔢', color: 'bg-amber-100 border-amber-400 text-amber-800',
  description: 'Giá trị chữ số, làm tròn, thứ tự phép tính, tìm thành phần chưa biết, tính thuận tiện',
  rule: '**Giá trị chữ số** phụ thuộc vào hàng: trong $3\\,472\\,105$ chữ số $4$ ở hàng trăm nghìn, giá trị $400\\,000$.\n**Làm tròn** đến một hàng: xét chữ số ngay bên phải hàng đó; từ $5$ trở lên thì làm tròn lên.\n**Thứ tự thực hiện**: trong ngoặc trước; nhân, chia trước; cộng, trừ sau.\n**Tính thuận tiện**: $a\\times b+a\\times c=a\\times(b+c)$; nhóm $25\\times4=100$, $125\\times8=1000$.\n**Tìm thành phần chưa biết**: thừa số $=$ tích $:$ thừa số kia; số bị chia $=$ thương $\\times$ số chia.',
  examples: [
    { q: '$2\\,025\\times17+83\\times2\\,025$', a: '$=2\\,025\\times(17+83)=2\\,025\\times100=202\\,500$.' },
    { q: '$1\\,500+(750+250):2$', a: 'Trong ngoặc trước: $1\\,000:2=500$; $1\\,500+500=2\\,000$.' },
    { q: 'Làm tròn $4\\,386\\,512$ đến hàng nghìn.', a: 'Chữ số hàng trăm là $5\\ge5$ nên làm tròn lên: $4\\,387\\,000$.' },
  ],
  gen: soTuNhien,
};
