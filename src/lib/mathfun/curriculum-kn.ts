// Lessons the Kết nối tri thức book has that the older curriculum files don't:
// Chủ đề 1, Bài 1–2 — ôn tập số tự nhiên và các phép tính với số tự nhiên.
import { pickK } from './kinds';
import { fmt, dec, gcd, numQ, strQ, rand, pick, shuffle, steps, type Lesson } from './qutil';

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

// ─── Hỗn số ⇄ phân số ────────────────────────────────────────────────────────

/** A mixed number w a/b with 0 < a < b and a/b in lowest terms. */
export function mixed(): [w: number, a: number, b: number] {
  const b = rand(2, 12);
  let a = rand(1, b - 1);
  while (gcd(a, b) !== 1) a = rand(1, b - 1);
  return [rand(1, 9), a, b];
}

const honSo = () => pickK('honSo', [
  // Hỗn số → phân số
  () => {
    const [w, a, b] = mixed(), n = w * b + a;
    return strQ(`Viết hỗn số ${w} ${a}/${b} thành phân số:`, `${n}/${b}`,
      [`${w * a + b}/${b}`, `${w + a}/${b}`, `${w * b - a}/${b}`, `${n}/${b * w}`, `${n + b}/${b}`],
      `Tử số = phần nguyên × mẫu số + tử số = ${w} × ${b} + ${a} = ${n}; giữ nguyên mẫu số ${b}. Vậy ${w} ${a}/${b} = ${n}/${b}.`);
  },
  // Phân số → hỗn số
  () => {
    const [w, a, b] = mixed(), n = w * b + a;
    return strQ(`Viết phân số ${n}/${b} thành hỗn số:`, `${w} ${a}/${b}`,
      [`${w + 1} ${a}/${b}`, `${a} ${w}/${b}`, `${w} ${b - a}/${b}`, `${w - 1 || w + 2} ${a}/${b}`, `${w} ${a}/${b + 1}`, `${w + 2} ${a}/${b}`],
      `Lấy tử chia mẫu: ${n} : ${b} = ${w} (dư ${a}). Thương ${w} là phần nguyên, số dư ${a} là tử số, mẫu số giữ nguyên ${b}: ${n}/${b} = ${w} ${a}/${b}.`);
  },
  // Điền tử số còn thiếu
  () => {
    const [w, a, b] = mixed(), n = w * b + a;
    return numQ(`Điền tử số thích hợp: ${w} ${a}/${b} = ?/${b}`, n,
      `${w} × ${b} + ${a} = ${n}, nên ${w} ${a}/${b} = ${n}/${b}.`, [w * a + b, w + a, w * b, n + b]);
  },
  // Phần nguyên của phân số
  () => {
    const [w, a, b] = mixed(), n = w * b + a;
    return numQ(`Phân số ${n}/${b} viết thành hỗn số thì phần nguyên là:`, w,
      `${n} : ${b} = ${w} (dư ${a}), nên ${n}/${b} = ${w} ${a}/${b}: phần nguyên là ${w}.`, [w + 1, a, b, n - b]);
  },
  // So sánh hỗn số với phân số
  () => {
    const [w, a, b] = mixed(), n = w * b + a, m = n + pick([-2, -1, 0, 1, 2]);
    const sign = n > m ? '>' : n < m ? '<' : '=';
    return strQ(`Điền dấu thích hợp: ${w} ${a}/${b} ... ${m}/${b}`, sign, ['>', '<', '='],
      `Đổi hỗn số ra phân số: ${w} ${a}/${b} = ${n}/${b}. Hai phân số cùng mẫu ${b}, so sánh tử số: ${n} ${sign} ${m}.`);
  },
]);

export const LESSON_HON_SO: Lesson = {
  id: 'kn-hon-so-phan-so', semester: 1, label: 'Đổi hỗn số và phân số', emoji: '🔁', color: 'bg-fuchsia-100 border-fuchsia-400 text-fuchsia-800',
  description: 'Viết hỗn số thành phân số, phân số thành hỗn số, so sánh',
  rule: '**Hỗn số → phân số**: tử số $=$ phần nguyên $\\times$ mẫu số $+$ tử số, mẫu số giữ nguyên: $2\\dfrac{3}{5}=\\dfrac{2\\times5+3}{5}=\\dfrac{13}{5}$.\n**Phân số → hỗn số** (tử lớn hơn mẫu): lấy tử chia mẫu; **thương** là phần nguyên, **số dư** là tử số, mẫu số giữ nguyên: $\\dfrac{17}{4}=4\\dfrac{1}{4}$ vì $17:4=4$ dư $1$.\n**So sánh, tính toán** với hỗn số: đổi ra phân số trước rồi làm như với phân số.',
  examples: [
    { q: 'Viết $3\\dfrac{2}{7}$ thành phân số.', a: '$3\\times7+2=23$, vậy $3\\dfrac{2}{7}=\\dfrac{23}{7}$.' },
    { q: 'Viết $\\dfrac{29}{6}$ thành hỗn số.', a: '$29:6=4$ dư $5$, vậy $\\dfrac{29}{6}=4\\dfrac{5}{6}$.' },
    { q: 'So sánh $2\\dfrac{1}{3}$ và $\\dfrac{8}{3}$.', a: '$2\\dfrac{1}{3}=\\dfrac{7}{3}<\\dfrac{8}{3}$.' },
  ],
  gen: honSo,
};

// ─── Nhân, chia nhẩm với 10; 100; 1 000 và 0,1; 0,01; 0,001 ───────────────────

/** A decimal as [scaled, places] with a non-zero last digit, e.g. [4725, 2] = 47,25. */
export function someDec(): [number, number] {
  const p = rand(1, 3);
  let s = 0;
  do { s = rand(10 ** p / 10 + 1, 10 ** (p + 2)); } while (s % 10 === 0);
  return [s, p];
}
/** The decimal [s, p] times 10^k (k < 0 divides), still as [scaled, places]. */
export const shift = (s: number, p: number, k: number): [number, number] =>
  p - k >= 0 ? [s, p - k] : [s * 10 ** (k - p), 0];
const TEN = ['10', '100', '1 000'], TENTH = ['0,1', '0,01', '0,001'];
const show = ([s, p]: [number, number]) => dec(s, p);
/** Answer for "x × 10^k" and the slips: wrong number of places, wrong direction. */
const shiftQ = (question: string, x: [number, number], k: number, how: string) => {
  const ans = show(shift(...x, k));
  const wrong = [k + 1, k - 1, -k, k + (k > 0 ? 2 : -2), k - (k > 0 ? 2 : -2)].map((j) => show(shift(...x, j)));
  return strQ(question, ans, wrong, how);
};

const nhanChiaNham = () => pickK('nhanChiaNham', [
  // × 10; 100; 1000
  () => {
    const x = someDec(), k = rand(1, 3);
    return shiftQ(`Tính nhẩm: ${show(x)} × ${TEN[k - 1]} = ?`, x, k,
      `Nhân với ${TEN[k - 1]} (có ${k} chữ số 0): dời dấu phẩy sang **phải** ${k} chữ số (thiếu thì viết thêm 0): ${show(x)} × ${TEN[k - 1]} = ${show(shift(...x, k))}.`);
  },
  // × 0,1; 0,01; 0,001
  () => {
    const x = someDec(), k = rand(1, 3);
    return shiftQ(`Tính nhẩm: ${show(x)} × ${TENTH[k - 1]} = ?`, x, -k,
      `Nhân với ${TENTH[k - 1]} cũng là chia cho ${TEN[k - 1]}: dời dấu phẩy sang **trái** ${k} chữ số (thiếu thì viết thêm 0 ở trước): ${show(shift(...x, -k))}.`);
  },
  // : 10; 100; 1000
  () => {
    const x = someDec(), k = rand(1, 3);
    return shiftQ(`Tính nhẩm: ${show(x)} : ${TEN[k - 1]} = ?`, x, -k,
      `Chia cho ${TEN[k - 1]}: dời dấu phẩy sang **trái** ${k} chữ số: ${show(x)} : ${TEN[k - 1]} = ${show(shift(...x, -k))}.`);
  },
  // : 0,1; 0,01; 0,001
  () => {
    const x = someDec(), k = rand(1, 3);
    return shiftQ(`Tính nhẩm: ${show(x)} : ${TENTH[k - 1]} = ?`, x, k,
      `Chia cho ${TENTH[k - 1]} cũng là nhân với ${TEN[k - 1]}: dời dấu phẩy sang **phải** ${k} chữ số: ${show(x)} : ${TENTH[k - 1]} = ${show(shift(...x, k))}.`);
  },
  // Tìm số còn thiếu: x × ? = y
  () => {
    const x = someDec(), k = pick([1, 2, 3, -1, -2, -3]), y = show(shift(...x, k));
    const ans = k > 0 ? TEN[k - 1] : TENTH[-k - 1];
    return strQ(`Điền số thích hợp: ${show(x)} × ? = ${y}`, ans, [...TEN, ...TENTH],
      `Từ ${show(x)} đến ${y} dấu phẩy dời sang ${k > 0 ? 'phải' : 'trái'} ${Math.abs(k)} chữ số, tức là nhân với ${ans}.`);
  },
  // Chia nhẩm cho 0,5; 0,25
  () => {
    const x = someDec(), [d, m] = pick<[string, number]>([['0,5', 2], ['0,25', 4]]);
    const [s, p] = x, ans = dec(s * m, p);
    return strQ(`Tính nhẩm: ${show(x)} : ${d} = ?`, ans, [dec(s, p + 1), dec(s * m, p + 1), dec(s * 5, p + (m === 2 ? 1 : 2)), dec(s * m * 10, p), dec(s * m, p + 2), dec(s, Math.max(0, p - 1))],
      `Chia cho ${d} bằng nhân với ${m} (vì ${d} = 1/${m}): ${show(x)} × ${m} = ${ans}.`);
  },
]);

export const LESSON_NHAN_CHIA_NHAM: Lesson = {
  id: 'kn-nhan-chia-nham', semester: 1, label: 'Nhân, chia nhẩm với 10; 100; 0,1; 0,01…', emoji: '🎯', color: 'bg-teal-100 border-teal-400 text-teal-800',
  description: 'Dời dấu phẩy khi nhân, chia với 10; 100; 1 000; 0,1; 0,01; 0,001; chia cho 0,5; 0,25',
  rule: '**Nhân với $10; 100; 1\\,000$** hoặc **chia cho $0{,}1; 0{,}01; 0{,}001$**: dời dấu phẩy sang **phải** $1; 2; 3$ chữ số (thiếu thì viết thêm $0$).\n**Chia cho $10; 100; 1\\,000$** hoặc **nhân với $0{,}1; 0{,}01; 0{,}001$**: dời dấu phẩy sang **trái** $1; 2; 3$ chữ số (thiếu thì viết thêm $0$ ở trước).\nSố chữ số dời $=$ số chữ số $0$ của $10; 100; 1\\,000$ $=$ số chữ số sau dấu phẩy của $0{,}1; 0{,}01; 0{,}001$.\n**Chia cho $0{,}5$** $=$ nhân với $2$; **chia cho $0{,}25$** $=$ nhân với $4$.',
  examples: [
    { q: '$3{,}47\\times100$', a: 'Dời phẩy sang phải $2$ chữ số: $347$.' },
    { q: '$25{,}6\\times0{,}01$', a: 'Dời phẩy sang trái $2$ chữ số: $0{,}256$.' },
    { q: '$4{,}5:0{,}1$', a: 'Chia cho $0{,}1$ là nhân với $10$: $45$.' },
    { q: '$7{,}2:0{,}5$', a: 'Chia cho $0{,}5$ là nhân với $2$: $14{,}4$.' },
  ],
  gen: nhanChiaNham,
};

// ─── Đổi đơn vị bằng nhân, chia nhẩm ─────────────────────────────────────────

/** Units as powers of 10 of a base unit; the gap between two units = digits to shift the comma. */
const TABLES: { name: string; units: [string, number][] }[] = [
  { name: 'độ dài', units: [['km', 3], ['m', 0], ['dm', -1], ['cm', -2], ['mm', -3]] },
  { name: 'khối lượng', units: [['tấn', 6], ['tạ', 5], ['yến', 4], ['kg', 3], ['g', 0]] },
  { name: 'diện tích', units: [['km²', 6], ['ha', 4], ['m²', 0], ['dm²', -2], ['cm²', -4], ['mm²', -6]] },
  { name: 'thể tích', units: [['m³', 3], ['dm³', 0], ['cm³', -3]] },
];

/** A big and a small unit of one table, k = how many times 10 one big unit holds of the small. */
export function unitPair(): { table: string; big: string; small: string; k: number } {
  const t = pick(TABLES);
  let i = 0, j = 0;
  do { i = rand(0, t.units.length - 2); j = rand(i + 1, t.units.length - 1); } while (t.units[i][1] - t.units[j][1] > 6);
  return { table: t.name, big: t.units[i][0], small: t.units[j][0], k: t.units[i][1] - t.units[j][1] };
}
const per = (u: { table: string; k: number }) =>
  u.table === 'diện tích' ? ' (diện tích: mỗi đơn vị 2 chữ số)' : u.table === 'thể tích' ? ' (thể tích: mỗi đơn vị 3 chữ số)' : '';
/** "1 m = 1 000 mm" */
const oneIs = (u: { big: string; small: string; k: number }) => `1 ${u.big} = ${fmt(10 ** u.k)} ${u.small}`;
/** Wrong shifts: one place off either way, and the length rule (1 digit per unit) used on area/volume. */
const slips = (k: number) => [...new Set([k - 1, k + 1, k > 2 ? k - 2 : k + 2, Math.ceil(k / 2), Math.ceil(k / 3)])].filter((j) => j !== k && j >= 0);

/** "3 m 5 mm = ... m": the small part goes k digits after the comma. Returns [question, answer, explanation, wrong]. */
export function convMixed(): [string, string, string, string[]] {
  const u = unitPair(), w = rand(1, 25), digits = rand(1, u.k), p = rand(10 ** (digits - 1), 10 ** digits - 1) || 1;
  const ans = dec(w * 10 ** u.k + p, u.k);
  return [
    `Điền số thích hợp: ${w} ${u.big} ${fmt(p)} ${u.small} = ... ${u.big}`, ans,
    steps(`${oneIs(u)} nên ${fmt(p)} ${u.small} = ${fmt(p)} : ${fmt(10 ** u.k)} = ${dec(p, u.k)} ${u.big} (dời dấu phẩy sang trái ${u.k} chữ số, thiếu thì thêm 0)${per(u)}.`,
      `${w} ${u.big} ${fmt(p)} ${u.small} = ${w} + ${dec(p, u.k)} = ${ans} ${u.big}.`),
    // the slip: the small part written with too few / too many zeros after the comma
    [digits, digits + 1, u.k - 1, u.k + 1, u.k + 2, u.k + 3].filter((j) => j >= digits && j !== u.k).map((j) => dec(w * 10 ** j + p, j)),
  ];
}
/** "4,5 kg = ... g": big → small, × 10^k, comma right. */
export function convDown(): [string, string, string, string[]] {
  const u = unitPair(), [s, p] = someDec(), ans = dec(...shift(s, p, u.k));
  return [
    `Điền số thích hợp: ${dec(s, p)} ${u.big} = ... ${u.small}`, ans,
    `${oneIs(u)}: đổi sang đơn vị bé thì số to ra → nhân ${fmt(10 ** u.k)}, dời dấu phẩy sang **phải** ${u.k} chữ số (thiếu thì thêm 0)${per(u)}: ${dec(s, p)} × ${fmt(10 ** u.k)} = ${ans}.`,
    [...slips(u.k).map((j) => dec(...shift(s, p, j))), dec(...shift(s, p, -u.k))],
  ];
}
/** "250 cm = ... m": small → big, : 10^k, comma left. */
export function convUp(): [string, string, string, string[]] {
  const u = unitPair(), n = rand(1, 10 ** Math.min(u.k + 1, 5)) * pick([1, 1, 5, 25]), ans = dec(n, u.k);
  return [
    `Điền số thích hợp: ${fmt(n)} ${u.small} = ... ${u.big}`, ans,
    `${oneIs(u)}: đổi sang đơn vị lớn thì số nhỏ đi → chia ${fmt(10 ** u.k)}, dời dấu phẩy sang **trái** ${u.k} chữ số (thiếu thì thêm 0 ở trước)${per(u)}: ${fmt(n)} : ${fmt(10 ** u.k)} = ${ans}.`,
    [...slips(u.k).map((j) => dec(n, j)), fmt(n * 10 ** u.k)],
  ];
}

const doiDonViNham = () => pickK('doiDonViNham', [
  () => { const [q, a, e, w] = convMixed(); return strQ(q, a, w, e); },
  () => { const [q, a, e, w] = convDown(); return strQ(q, a, w, e); },
  () => { const [q, a, e, w] = convUp(); return strQ(q, a, w, e); },
  // 3,05 m = ... m ... cm
  () => {
    const u = unitPair(), w = rand(1, 25), p = rand(1, 10 ** u.k - 1), x = dec(w * 10 ** u.k + p, u.k);
    const ans = `${w} ${u.big} ${fmt(p)} ${u.small}`;
    return strQ(`${x} ${u.big} = ... ${u.big} ... ${u.small}. Chọn cách viết đúng:`, ans,
      [`${w} ${u.big} ${fmt(p * 10)} ${u.small}`, `${w} ${u.big} ${fmt(Math.floor(p / 10) || p + 1)} ${u.small}`, `${fmt(p)} ${u.big} ${w} ${u.small}`, `${w + 1} ${u.big} ${fmt(p)} ${u.small}`],
      `Phần nguyên ${w} là ${w} ${u.big}. Phần sau dấu phẩy ${dec(p, u.k).slice(dec(p, u.k).indexOf(',') + 1)} gồm ${u.k} chữ số ứng với ${u.small} (vì ${oneIs(u)}): ${dec(p, u.k)} ${u.big} = ${fmt(p)} ${u.small}${per(u)}.`);
  },
]);

export const LESSON_DOI_DON_VI_NHAM: Lesson = {
  id: 'kn-doi-don-vi-nham', semester: 1, label: 'Đổi đơn vị bằng nhân, chia nhẩm', emoji: '📐', color: 'bg-cyan-100 border-cyan-400 text-cyan-800',
  description: 'Đổi độ dài, khối lượng, diện tích, thể tích bằng cách dời dấu phẩy: 3 m 5 mm = 3,005 m',
  rule: 'Đổi đơn vị là nhân hoặc chia nhẩm với 10; 100; 1 000…',
  examples: [],
  gen: doiDonViNham,
};
