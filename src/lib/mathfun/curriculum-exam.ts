// Mức đề thi: question types and number sizes taken from real Toán 5 Kết nối tri thức tests
// (giữa kì / cuối kì) — uneven decimals to set out in columns, two-unit conversions
// ("5 ha 28 m² = … ha"), tính thuận tiện, time in phút–giây / ngày–giờ, minutes inside
// motion problems. A template marked `true` is answered by typing the number (điền số),
// as on paper, instead of picking one of four.
import type { Question } from './questions';
import { shift, convMixed, convDown, convUp } from './curriculum-kn';
import { fmt, dec, numQ, strQ, fracQ, decQ, rand, pick, shuffle, gcd, steps, dur, clock, isInt } from './qutil';

export type ETpl = [kind: string, gen: () => Question, typed?: boolean];
const TYPED = true;
const B = steps;

/** n with exactly p decimals shown, e.g. scaled 6580 at p=1 → "658" — use when the zero must show. */
const decFixed = (scaled: number, p: number) => {
  const [i, f] = (scaled / 10 ** p).toFixed(p).split('.');
  return fmt(Number(i)) + (p ? ',' + f : '');
};
/** A scaled decimal that doesn't end in 0 (so it really has p decimals). */
const decFixedP = (v: number) => decFixed(v, 3);
const randDec = (lo: number, hi: number) => { let x = 0; do { x = rand(lo, hi); } while (x % 10 === 0); return x; };
const CMP = ['>', '<', '='];
const cmpQ = (q: string, left: number, right: number, expl: string) =>
  strQ(q, left > right ? '>' : left < right ? '<' : '=', CMP, expl);

export const EXAM_LEVEL: Record<string, ETpl[]> = {
  'kn-hon-so-phan-so': [
    ['Viết hỗn số thành phân số (điền tử số)', () => {
      const b = pick([3, 4, 5, 6, 7, 8, 9, 11, 12]), w = rand(2, 15);
      let a = rand(1, b - 1); while (gcd(a, b) !== 1) a = rand(1, b - 1);
      const n = w * b + a;
      return numQ(`Điền số thích hợp: ${w} ${a}/${b} = ?/${b}`, n, `Tử số = ${w} × ${b} + ${a} = ${n}.`, [w * a + b, w + a, w * b, n - 1]);
    }, TYPED],
    ['Hỗn số nhân với mẫu số của nó', () => {
      const b = pick([3, 4, 5, 6, 7, 8, 9]), w = rand(2, 12);
      let a = rand(1, b - 1); while (gcd(a, b) !== 1) a = rand(1, b - 1);
      const n = w * b + a;
      return numQ(`Tính: ${w} ${a}/${b} × ${b} = ?`, n,
        B(`Đổi hỗn số ra phân số: ${w} ${a}/${b} = ${n}/${b}.`, `${n}/${b} × ${b} = ${n}.`), [w * b, w * a, n + b, w + a]);
    }, TYPED],
  ],
  'kn-doi-don-vi-nham': [
    ['Điền số: số đo hai đơn vị → số thập phân', () => { const [q, a, e, w] = convMixed(); return strQ(q, a, w, e); }, TYPED],
    ['Điền số: đơn vị lớn → bé', () => { const [q, a, e, w] = convDown(); return strQ(q, a, w, e); }, TYPED],
    ['Điền số: đơn vị bé → lớn', () => { const [q, a, e, w] = convUp(); return strQ(q, a, w, e); }, TYPED],
  ],
  'kn-nhan-chia-nham': [
    ['Tính nhẩm với 10; 100; 1 000; 0,1; 0,01; 0,001', () => {
      const p = rand(1, 3); let s0 = 0; do { s0 = rand(11, 99_999); } while (s0 % 10 === 0);
      const k = rand(1, 3), mul = Math.random() < 0.5, small = Math.random() < 0.5;
      const op = mul ? '×' : ':', by = small ? ['0,1', '0,01', '0,001'][k - 1] : ['10', '100', '1 000'][k - 1];
      const right = mul !== small; // × 10… and : 0,1… move the comma right
      const at = (j: number) => dec(...shift(s0, p, j));
      const q = at(right ? k : -k);
      // the slips: comma moved the wrong way or by one place too many / too few
      return strQ(`Tính nhẩm: ${dec(s0, p)} ${op} ${by} = ?`, q, [at(right ? -k : k), at(right ? k + 1 : -k - 1), at(right ? k - 1 : 1 - k), at(right ? k + 2 : -k - 2)],
        `${mul ? 'Nhân' : 'Chia'} ${mul ? 'với' : 'cho'} ${by}: dời dấu phẩy sang **${right ? 'phải' : 'trái'}** ${k} chữ số → ${q}.`);
    }, TYPED],
    ['Tính nhẩm hai bước (× 100 rồi : 0,1…)', () => {
      const p = 2; let s0 = 0; do { s0 = rand(101, 9_999); } while (s0 % 10 === 0);
      const [a, ka] = pick<[string, number]>([['10', 1], ['100', 2], ['1 000', 3]]), [b2, kb] = pick<[string, number]>([['0,1', 1], ['0,01', 2]]);
      const mid = ka - p >= 0 ? s0 * 10 ** (ka - p) : s0, midP = Math.max(0, p - ka);
      const ans = dec(mid * 10 ** kb, midP);
      return strQ(`Tính nhẩm: ${dec(s0, p)} × ${a} : ${b2} = ?`, ans, [dec(mid, midP), dec(mid, midP + kb), dec(s0, p + kb), dec(mid * 10 ** (kb + 1), midP)].filter((x) => x !== ans),
        B(`${dec(s0, p)} × ${a} = ${dec(mid, midP)} (dời phẩy sang phải ${ka} chữ số).`, `${dec(mid, midP)} : ${b2} = ${ans} (chia cho ${b2} là nhân với ${b2 === '0,1' ? '10' : '100'}).`));
    }, TYPED],
  ],
  'kn-on-tap-so-tu-nhien': [
    ['Tính thuận tiện: a × b + c × a (số tự nhiên)', () => {
      const a = rand(12, 2025), b = rand(11, 89), c = 100 - b, ans = a * 100;
      return numQ(`Tính bằng cách thuận tiện: ${fmt(a)} × ${b} + ${c} × ${fmt(a)} = ?`, ans,
        B(`Hai tích có chung thừa số ${fmt(a)}: ${fmt(a)} × ${b} + ${c} × ${fmt(a)} = ${fmt(a)} × (${b} + ${c}).`, `= ${fmt(a)} × 100 = ${fmt(ans)}.`), [a * b + c, a + 100, ans / 10]);
    }, TYPED],
    ['Tính thuận tiện: nhóm 25 × 4, 125 × 8', () => {
      const [p, q] = pick<[number, number]>([[25, 4], [125, 8], [50, 2], [20, 5], [250, 4]]), x = rand(13, 99), ans = p * q * x;
      return numQ(`Tính bằng cách thuận tiện: ${p} × ${x} × ${q} = ?`, ans, B(`Đổi chỗ để nhóm: ${p} × ${q} × ${x}.`, `${p} × ${q} = ${p * q}; ${p * q} × ${x} = ${fmt(ans)}.`), [p * x + q, ans + p * q]);
    }, TYPED],
    ['Đặt tính: nhân số tự nhiên với số có hai chữ số', () => {
      const a = rand(1203, 9876), b = rand(23, 89);
      return numQ(`Đặt tính rồi tính: ${fmt(a)} × ${b} = ?`, a * b, `${fmt(a)} × ${b} = ${fmt(a * b)} (nhân lần lượt với ${b % 10} rồi với ${Math.floor(b / 10)} chục, cộng hai tích riêng).`, [a * (b % 10) + a * Math.floor(b / 10), a * b + 10 * a]);
    }, TYPED],
    ['Đặt tính: chia cho số có hai chữ số', () => {
      const b = rand(12, 64), q = rand(105, 980), a = b * q;
      return numQ(`Đặt tính rồi tính: ${fmt(a)} : ${b} = ?`, q, `${fmt(a)} : ${b} = ${q} (thử lại: ${q} × ${b} = ${fmt(a)}).`, [q + 10, q - 1, Math.floor(q / 10)]);
    }, TYPED],
    ['Giá trị biểu thức có ngoặc', () => {
      let p = 0, q = 0, r = 0;
      do { p = 50 * rand(10, 40); q = 50 * rand(5, 20); r = pick([2, 4, 5]); } while ((p + q) % r !== 0);
      const base = 100 * rand(5, 30), ans = base + (p + q) / r;
      return numQ(`Tính giá trị biểu thức: ${fmt(base)} + (${fmt(p)} + ${q}) : ${r} = ?`, ans,
        B(`Trong ngoặc trước: ${fmt(p)} + ${q} = ${fmt(p + q)}.`, `Chia trước, cộng sau: ${fmt(p + q)} : ${r} = ${fmt((p + q) / r)}; ${fmt(base)} + ${fmt((p + q) / r)} = ${fmt(ans)}.`),
        [(base + p + q) / r, base + p + q / r].filter(isInt));
    }, TYPED],
  ],

  'hk1-on-tap-phan-so': [
    ['Viết phân số thành phân số thập phân', () => {
      const [den, T] = pick<[number, number]>([[2, 10], [5, 10], [4, 100], [20, 100], [25, 100], [50, 100], [8, 1000], [125, 1000], [40, 1000]]);
      let num = 0; do { num = rand(1, den * 3); } while (gcd(num, den) !== 1);
      const ans = (num * T) / den;
      return numQ(`Điền số thích hợp: ${num}/${den} = .../${fmt(T)}`, ans, `Nhân cả tử và mẫu với ${T / den}: ${num}/${den} = ${num} × ${T / den} / ${den} × ${T / den} = ${fmt(ans)}/${fmt(T)}.`, [num * (T / 10), num + T - den, ans * 10]);
    }, TYPED],
    ['Tính với hỗn số', () => {
      const b = pick([3, 4, 5, 6]), d = pick([2, 3, 4, 5, 6].filter((x) => x !== b)), w1 = rand(1, 3), w2 = rand(1, 3), a = rand(1, b - 1), c = rand(1, d - 1);
      const n = (w1 * b + a) * d + (w2 * d + c) * b, den = b * d;
      return fracQ(`Tính: ${w1} ${a}/${b} + ${w2} ${c}/${d} = ?`, n, den,
        B(`Đổi hỗn số ra phân số: ${w1} ${a}/${b} = ${w1 * b + a}/${b}; ${w2} ${c}/${d} = ${w2 * d + c}/${d}.`, `Quy đồng rồi cộng: ${(w1 * b + a) * d}/${den} + ${(w2 * d + c) * b}/${den} = ${n}/${den}.`),
        [[w1 + w2, 1], [a + c, b + d], [(w1 * b + a) + (w2 * d + c), b + d]]);
    }],
    ['Phân số của một số – hai bước', () => {
      const b = pick([3, 4, 5, 6, 8]), a = rand(1, b - 1), N = b * rand(6, 40), part = (N * a) / b;
      return numQ(`Một sợi dây dài ${N} m. Người ta cắt đi ${a}/${b} sợi dây. Đoạn dây còn lại dài bao nhiêu mét?`, N - part,
        B(`Cắt đi: ${N} × ${a}/${b} = ${part} m.`, `Còn lại: ${N} − ${part} = ${N - part} m.`), [part, N - a, N / b]);
    }, TYPED],
  ],

  'hk1-so-thap-phan': [
    ['Viết số thập phân có hàng vắng (chữ số 0)', () => {
      const w = rand(0, 99), p10 = rand(1, 9), p1000 = rand(1, 9), ans = `${w},${p10}0${p1000}`;
      return strQ(`Số thập phân gồm ${w} đơn vị, ${p10} phần mười và ${p1000} phần nghìn viết là:`, ans,
        [`${w},${p10}${p1000}`, `${w},${p10}00${p1000}`, `${w},0${p10}${p1000}`],
        `Hàng phần trăm không có đơn vị nào nên viết chữ số 0: ${ans}.`);
    }],
    ['Dời dấu phẩy – tìm số ban đầu', () => {
      const s = randDec(1001, 9999), k = pick([1, 2]), left = Math.random() < 0.5;
      const shown = left ? dec(s, 2 + k) : dec(s * 10 ** k, 2), ans = dec(s, 2);
      return strQ(`Tìm số thập phân, biết rằng nếu dời dấu phẩy của số đó sang bên ${left ? 'trái' : 'phải'} ${k} chữ số thì được số ${shown}.`, ans,
        [dec(s, 2 + 2 * k), left ? dec(s * 10 ** k, 2) : dec(s, 2 + k), dec(s, 3), dec(s, 4), dec(s, 5), dec(s, 1), dec(s * 10, 2), dec(s * 100, 2)].filter((x) => x !== shown),
        B(`Dời dấu phẩy sang ${left ? 'trái' : 'phải'} ${k} chữ số là ${left ? 'chia' : 'nhân'} cho ${10 ** k}.`, `Muốn tìm số ban đầu thì làm ngược lại: ${left ? 'nhân' : 'chia'} ${shown} với ${10 ** k} → ${ans}.`));
    }, TYPED],
    ['Hỗn số, phân số thập phân ra số thập phân (có chữ số 0)', () => {
      const w = rand(1, 30), [den, p] = pick<[number, number]>([[100, 2], [1000, 3]]), n = rand(1, p === 2 ? 9 : 99), ans = dec(w * den + n, p);
      return strQ(`Viết hỗn số ${w} ${n}/${fmt(den)} dưới dạng số thập phân.`, ans,
        [`${w},${n}`, dec(w * den * 10 + n, p + 1), dec(w * den + n * 10, p), `${w + 1},${String(n).padStart(p, '0')}`, `${w},${String(n).padStart(p + 1, '0')}`],
        `${n}/${fmt(den)} có ${p} chữ số ở phần thập phân, thêm chữ số 0 cho đủ: ${w} ${n}/${fmt(den)} = ${ans}.`);
    }, TYPED],
  ],

  'hk1-so-sanh-lam-tron-stp': [
    ['So sánh số đo khối lượng viết ở hai dạng', () => {
      const t = rand(2, 9), a = rand(1, 4);
      const items: [number, string][] = shuffle([
        [a * 10, `${t} tấn ${a * 10} kg`], [a * 100, `${dec(t * 1000 + a * 100, 3)} tấn`],
        [(a + 1) * 10, `${dec(t * 1000 + (a + 1) * 10, 3)} tấn`], [a * 100 + 5, `${dec(t * 1000 + a * 100 + 5, 3)} tấn`],
      ]);
      const small = Math.random() < 0.5, best = items.reduce((m, x) => (small ? x[0] < m[0] : x[0] > m[0]) ? x : m);
      return strQ(`Trong các số đo ${items.map((x) => x[1]).join('; ')}, số đo ${small ? 'bé' : 'lớn'} nhất là:`, best[1], items.filter((x) => x !== best).map((x) => x[1]),
        B('Đổi tất cả về cùng đơn vị ki-lô-gam: ' + items.map((x) => `${x[1]} = ${fmt(t * 1000 + x[0])} kg`).join('; ') + '.', `Số đo ${small ? 'bé' : 'lớn'} nhất: ${best[1]}.`));
    }],
    ['Làm tròn đến hàng nào?', () => {
      let s = 0, k = 0, r = 0;
      do { s = rand(100000, 999999); k = rand(1, 3); r = Math.round(s / 10 ** (4 - k)); } while (r % 10 === 0 || s % 10 === 0);
      const names = ['đơn vị', 'phần mười', 'phần trăm', 'phần nghìn'];
      return strQ(`Làm tròn số ${dec(s, 4)} thành ${dec(r, k)} là làm tròn đến hàng nào?`, `Hàng ${names[k]}`, names.filter((_, i) => i !== k).map((n) => `Hàng ${n}`),
        `${dec(r, k)} có ${k} chữ số ở phần thập phân, nên đã làm tròn đến hàng ${names[k]}.`);
    }],
    ['Làm tròn số thập phân (điền số)', () => {
      const s = randDec(10001, 99999), [k, name] = pick<[number, string]>([[0, 'đơn vị'], [1, 'phần mười'], [2, 'phần trăm']]);
      const r = Math.round(s / 10 ** (3 - k)), next = Math.floor(s / 10 ** (2 - k)) % 10;
      return decQ(`Làm tròn số ${dec(s, 3)} đến hàng ${name}.`, r, k,
        `Xét chữ số ngay sau hàng ${name}: ${next} ${next >= 5 ? '≥ 5 nên làm tròn lên' : '< 5 nên giữ nguyên'} → ${dec(r, k)}.`, [Math.floor(s / 10 ** (3 - k)), Math.floor(s / 10 ** (3 - k)) + 1]);
    }, TYPED],
    ['Sắp xếp số thập phân có số chữ số khác nhau', () => {
      const w = rand(0, 9), t = rand(1, 8);
      // w,t9 · w,t8x · w,0t9 · w,t(+1) — same digits, different lengths: the classic trap
      const vals = shuffle([w * 1000 + t * 100 + 90, w * 1000 + t * 100 + rand(1, 8) * 10 + rand(1, 9), w * 1000 + t * 10 + 9, w * 1000 + (t + 1) * 100]);
      const asc = Math.random() < 0.5, sorted = [...vals].sort((x, y) => (asc ? x - y : y - x)), f = (v: number) => dec(v, 3);
      const ans = sorted.map(f).join('; ');
      const byLength = [...vals].sort((x, y) => (asc ? 1 : -1) * (f(x).length - f(y).length || x - y));
      return strQ(`Các số ${vals.map(f).join('; ')} xếp theo thứ tự từ ${asc ? 'bé đến lớn' : 'lớn đến bé'} là:`, ans,
        [[...sorted].reverse().map(f).join('; '), byLength.map(f).join('; '), [sorted[1], sorted[0], sorted[2], sorted[3]].map(f).join('; ')],
        `Viết thêm chữ số 0 cho các số có cùng ba chữ số thập phân (${vals.map((v) => decFixedP(v)).join('; ')}) rồi so sánh: ${ans}.`);
    }],
  ],

  'hk1-don-vi-do': [
    ['Viết số đo hai đơn vị dưới dạng số thập phân (có chữ số 0)', () => {
      const [big, small, ratio] = pick<[string, string, number]>([['tấn', 'yến', 100], ['tấn', 'kg', 1000], ['kg', 'g', 1000], ['m', 'cm', 100], ['km', 'm', 1000], ['m', 'mm', 1000], ['tạ', 'kg', 100]]);
      const p = Math.log10(ratio), a = rand(1, 30), b = rand(1, ratio === 100 ? 9 : 99);
      return decQ(`Điền số thích hợp: ${a} ${big} ${b} ${small} = ... ${big}`, a * ratio + b, p,
        `1 ${small} = ${dec(1, p)} ${big} nên ${b} ${small} = ${dec(b, p)} ${big}; ${a} ${big} ${b} ${small} = ${dec(a * ratio + b, p)} ${big}.`, [a * ratio + b * 10, a * ratio * 10 + b, a * ratio + b * 100]);
    }, TYPED],
    ['Đổi số thập phân ra đơn vị bé hơn', () => {
      const [big, small, ratio] = pick<[string, string, number]>([['m', 'cm', 100], ['tấn', 'kg', 1000], ['km', 'm', 1000], ['kg', 'g', 1000], ['tạ', 'kg', 100], ['m', 'mm', 1000]]);
      const s = randDec(101, 2999);
      const ans = (s * ratio) / 100;
      return numQ(`Điền số thích hợp: ${dec(s, 2)} ${big} = ... ${small}`, ans, `1 ${big} = ${fmt(ratio)} ${small}, nên ${dec(s, 2)} ${big} = ${dec(s, 2)} × ${fmt(ratio)} = ${fmt(ans)} ${small}.`, [ans * 10, ans / 10, s].filter(isInt));
    }, TYPED],
    ['So sánh số đo độ dài, khối lượng', () => {
      const [big, small, ratio] = pick<[string, string, number]>([['kg', 'g', 1000], ['m', 'cm', 100], ['tấn', 'kg', 1000]]);
      const p = Math.log10(ratio), a = rand(2, 9), b = rand(1, 9) * (ratio === 1000 ? 10 : 1);
      const left = a * ratio + b, rightS = pick([a * ratio + b * 10, left, a * ratio + Math.max(1, Math.floor(b / 10))]);
      return cmpQ(`Điền dấu thích hợp: ${a} ${big} ${b} ${small} ... ${dec(rightS, p)} ${big}`, left, rightS,
        `Đổi ${a} ${big} ${b} ${small} = ${dec(left, p)} ${big}, rồi so sánh với ${dec(rightS, p)} ${big}.`);
    }],
  ],

  'hk1-dien-tich-ha': [
    ['Đổi đơn vị diện tích: số thập phân ra đơn vị bé', () => {
      const [big, small, f] = pick<[string, string, number]>([['m²', 'cm²', 10000], ['m²', 'dm²', 100], ['dm²', 'cm²', 100], ['km²', 'ha', 100], ['ha', 'm²', 10000], ['cm²', 'mm²', 100], ['km²', 'm²', 1000000]]);
      const s = randDec(101, 999), ans = (s * f) / 100;
      return numQ(`Điền số thích hợp: ${dec(s, 2)} ${big} = ... ${small}`, ans, `1 ${big} = ${fmt(f)} ${small}; ${dec(s, 2)} × ${fmt(f)} = ${fmt(ans)} ${small}.`, [(s * f) / 1000, s * f / 10, s * 100].filter(isInt));
    }, TYPED],
    ['Đổi đơn vị diện tích: đơn vị bé ra số thập phân', () => {
      const [small, big, f] = pick<[string, string, number]>([['ha', 'km²', 100], ['m²', 'ha', 10000], ['cm²', 'm²', 10000], ['dm²', 'm²', 100], ['mm²', 'cm²', 100]]);
      const v = randDec(11, 9999), p = Math.log10(f) + 2;
      return decQ(`Điền số thích hợp: ${dec(v, 2)} ${small} = ... ${big}`, v, p,
        `1 ${small} = ${dec(1, Math.log10(f))} ${big} (mỗi đơn vị đo diện tích gấp 100 lần đơn vị bé hơn liền sau); ${dec(v, 2)} : ${fmt(f)} = ${dec(v, p)} ${big}.`, [v * 10, v * 100, Math.round(v / 10)]);
    }, TYPED],
    ['Viết số đo hai đơn vị diện tích dưới dạng số thập phân', () => {
      const [big, small, f] = pick<[string, string, number]>([['ha', 'm²', 10000], ['cm²', 'mm²', 100], ['m²', 'dm²', 100], ['km²', 'ha', 100], ['m²', 'cm²', 10000]]);
      const p = Math.log10(f), a = rand(1, 40), b = rand(1, f === 100 ? 9 : 99);
      return decQ(`Điền số thích hợp: ${a} ${big} ${b} ${small} = ... ${big}`, a * f + b, p,
        `1 ${small} = ${dec(1, p)} ${big} → ${b} ${small} = ${dec(b, p)} ${big}; vậy ${a} ${big} ${b} ${small} = ${dec(a * f + b, p)} ${big}.`, [a * f * 10 + b, a * f + b * 10, a * f + b * 100]);
    }, TYPED],
    ['So sánh số đo diện tích viết ở hai dạng', () => {
      const [big, small, f] = pick<[string, string, number]>([['km²', 'ha', 100], ['m²', 'dm²', 100], ['ha', 'm²', 10000]]);
      const p = Math.log10(f), a = rand(1, 9), b = rand(1, 9), left = a * f + b, right = pick([a * f + b * 10, a * f + b, a * f + b * (f / 10)]);
      return cmpQ(`Điền dấu thích hợp: ${a} ${big} ${b} ${small} ... ${dec(right, p)} ${big}`, left, right,
        `Đổi ${a} ${big} ${b} ${small} = ${dec(left, p)} ${big} rồi so sánh với ${dec(right, p)} ${big} (chú ý ${b} ${small} = ${dec(b, p)} ${big}, không phải ${dec(b, 1)} ${big}).`);
    }],
  ],

  'hk1-cong-tru-stp': [
    ['Đặt tính: cộng số thập phân (số chữ số thập phân khác nhau)', () => {
      const a = randDec(1001, 9999) * 10, b = randDec(1001, 9999);
      return decQ(`Đặt tính rồi tính: ${dec(a, 2)} + ${dec(b, 2)} = ?`, a + b, 2,
        `Viết thêm chữ số 0: ${decFixed(a, 2)} + ${dec(b, 2)}; đặt thẳng cột dấu phẩy rồi cộng: ${dec(a + b, 2)}.`, [a / 10 + b, a + b / 10, a + b + 100]);
    }, TYPED],
    ['Đặt tính: trừ số thập phân (thêm chữ số 0)', () => {
      if (Math.random() < 0.35) {
        const a = rand(20, 99) * 1000, b = randDec(1001, a / 10 - 100) * 10;
        return decQ(`Đặt tính rồi tính: ${dec(a, 3)} − ${dec(b, 3)} = ?`, a - b, 3, `Viết ${dec(a, 3)} thành ${decFixed(a, 2)} rồi trừ thẳng cột: ${dec(a - b, 3)}.`, [a - b + 1000, a - b - 100, a - b + 10]);
      }
      const a = randDec(20001, 99999), b = randDec(1001, Math.floor(a / 10) - 100) * 10;
      return decQ(`Đặt tính rồi tính: ${dec(a, 3)} − ${dec(b, 3)} = ?`, a - b, 3, `Viết thêm chữ số 0: ${dec(a, 3)} − ${decFixed(b, 3)}; trừ thẳng cột dấu phẩy: ${dec(a - b, 3)}.`, [a - b / 10, a - b + 1000, a - b - 10]);
    }, TYPED],
    ['Tìm x (cộng, trừ số thập phân – mức đề thi)', () => {
      const x = randDec(1001, 9999), b = randDec(101, 4999), t = rand(0, 2);
      if (t === 0) return decQ(`Tìm x: x + ${dec(b, 2)} = ${dec(x + b, 2)}`, x, 2, `x = ${dec(x + b, 2)} − ${dec(b, 2)} = ${dec(x, 2)}.`, [x + 2 * b, x + b]);
      if (t === 1) return decQ(`Tìm x: x − ${dec(b, 2)} = ${dec(x, 2)}`, x + b, 2, `x = ${dec(x, 2)} + ${dec(b, 2)} = ${dec(x + b, 2)}.`, [x - b > 0 ? x - b : x, x]);
      return decQ(`Tìm x: ${dec(x + b, 2)} − x = ${dec(b, 2)}`, x, 2, `Số trừ = số bị trừ − hiệu = ${dec(x + b, 2)} − ${dec(b, 2)} = ${dec(x, 2)}.`, [x + 2 * b, x + b]);
    }, TYPED],
    ['Tính thuận tiện: tổng, hiệu số thập phân', () => {
      if (Math.random() < 0.5) {
        const a = randDec(1001, 4999), c = 100 * rand(Math.floor(a / 100) + 1, 60) - a, b = randDec(101, 999);
        return decQ(`Tính bằng cách thuận tiện: ${dec(a, 2)} + ${dec(b, 2)} + ${dec(c, 2)} = ?`, a + b + c, 2,
          B(`Nhóm hai số có tổng tròn: ${dec(a, 2)} + ${dec(c, 2)} = ${dec(a + c, 2)}.`, `${dec(a + c, 2)} + ${dec(b, 2)} = ${dec(a + b + c, 2)}.`), [a + b + c + 100, a + c]);
      }
      const a = 100 * rand(30, 90), b = randDec(101, 999), c = 100 * rand(Math.floor(b / 100) + 1, 15) - b;
      return decQ(`Tính bằng cách thuận tiện: ${dec(a, 2)} − ${dec(b, 2)} − ${dec(c, 2)} = ?`, a - b - c, 2,
        B(`Trừ một tổng: ${dec(a, 2)} − (${dec(b, 2)} + ${dec(c, 2)}).`, `${dec(b, 2)} + ${dec(c, 2)} = ${dec(b + c, 2)}; ${dec(a, 2)} − ${dec(b + c, 2)} = ${dec(a - b - c, 2)}.`), [a - b + c, a - (b + c) + 100]);
    }, TYPED],
  ],

  'hk1-nhan-stp': [
    ['Đặt tính: nhân số thập phân với số có hai chữ số', () => {
      const a = randDec(1001, 9999), b = rand(12, 98);
      return decQ(`Đặt tính rồi tính: ${dec(a, 2)} × ${b} = ?`, a * b, 2, `Nhân như số tự nhiên: ${a} × ${b} = ${fmt(a * b)}; thừa số có 2 chữ số thập phân nên tích có 2 chữ số thập phân: ${dec(a * b, 2)}.`, [a * b * 10, a * b / 10, a * (b % 10) * 10]);
    }, TYPED],
    ['Đặt tính: nhân hai số thập phân', () => {
      const a = randDec(101, 999), b = randDec(11, 99);
      return decQ(`Đặt tính rồi tính: ${dec(a, 2)} × ${dec(b, 1)} = ?`, a * b, 3, `${a} × ${b} = ${fmt(a * b)}; hai thừa số có tất cả 3 chữ số thập phân nên tích là ${dec(a * b, 3)}.`, [a * b * 10, a * b / 10, a * b * 100]);
    }, TYPED],
    ['Nhân nhẩm với 10; 100; 1 000 hoặc 0,1; 0,01; 0,001', () => {
      const s = randDec(1001, 99999), [label, shift] = pick<[string, number]>([['10', 1], ['100', 2], ['1 000', 3], ['0,1', -1], ['0,01', -2], ['0,001', -3]]);
      const p = 1, at = (q: number) => (q >= 0 ? dec(s, q) : fmt(s * 10 ** -q)), ans = at(p - shift);
      return strQ(`Tính nhẩm: ${dec(s, p)} × ${label} = ?`, ans,
        [at(p - shift + 1), at(p - shift - 1), at(p + shift)].filter((x) => x !== ans),
        `Nhân với ${label}: dời dấu phẩy sang ${shift > 0 ? 'phải' : 'trái'} ${Math.abs(shift)} chữ số → ${ans}.`);
    }, TYPED],
    ['Tính thuận tiện: a × c + b × c (số thập phân)', () => {
      const tot = pick([1000, 10000]), a = randDec(11, tot - 11), b = tot - a, c = randDec(11, 999);
      return decQ(`Tính bằng cách thuận tiện: ${dec(a, 2)} × ${dec(c, 2)} + ${dec(b, 2)} × ${dec(c, 2)} = ?`, tot * c, 4,
        B(`Chung thừa số ${dec(c, 2)}: (${dec(a, 2)} + ${dec(b, 2)}) × ${dec(c, 2)}.`, `${dec(a, 2)} + ${dec(b, 2)} = ${dec(tot, 2)}; ${dec(tot, 2)} × ${dec(c, 2)} = ${dec(tot * c, 4)}.`), [tot * c * 10, c * 100, a * c]);
    }, TYPED],
    ['Tính thuận tiện: 0,25 × 4; 2,5 × 4; 0,125 × 8', () => {
      const [p, pp, q, prod] = pick<[number, number, number, number]>([[25, 2, 4, 1], [25, 1, 4, 10], [5, 1, 2, 1], [125, 3, 8, 1], [125, 2, 8, 10]]);
      const x = randDec(101, 9999), ans = x * prod;
      return decQ(`Tính bằng cách thuận tiện: ${dec(p, pp)} × ${dec(x, 2)} × ${q} = ?`, ans, 2,
        B(`Đổi chỗ: ${dec(p, pp)} × ${q} × ${dec(x, 2)}.`, `${dec(p, pp)} × ${q} = ${prod}; ${prod} × ${dec(x, 2)} = ${dec(ans, 2)}.`), [ans * 10, ans / 10, x * q].filter(isInt));
    }, TYPED],
  ],

  'hk1-chia-stp': [
    ['Đặt tính: chia số tự nhiên cho số thập phân', () => {
      let d = 0, q = 0;
      do { d = randDec(12, 99); q = rand(12, 99); } while ((q * d) % 10 !== 0);
      const a = (q * d) / 10;
      return numQ(`Đặt tính rồi tính: ${fmt(a)} : ${dec(d, 1)} = ?`, q, B(`Chuyển dấu phẩy: ${fmt(a)} : ${dec(d, 1)} = ${fmt(a * 10)} : ${d}.`, `${fmt(a * 10)} : ${d} = ${q}.`), [q * 10, Math.round(q / 10), q + 1]);
    }, TYPED],
    ['Đặt tính: chia số thập phân cho số thập phân', () => {
      let d = 0, q = 0;
      do { d = randDec(12, 99); q = randDec(101, 499); } while ((d * q) % 10 !== 0);
      const a = (d * q) / 10;
      return decQ(`Đặt tính rồi tính: ${dec(a, 1)} : ${dec(d, 1)} = ?`, q, 1, B(`Dời dấu phẩy của cả hai số sang phải 1 chữ số: ${dec(a * 10, 1)} : ${d}.`, `${dec(a * 10, 1)} : ${d} = ${dec(q, 1)}.`), [q * 10, Math.round(q / 10), q + 10]);
    }, TYPED],
    ['Đặt tính: chia số thập phân cho số tự nhiên (thương có chữ số 0)', () => {
      const n = rand(3, 9), q = pick([rand(101, 109), rand(301, 309), rand(1001, 1009), randDec(11, 99)]), a = n * q;
      return decQ(`Đặt tính rồi tính: ${dec(a, 2)} : ${n} = ?`, q, 2, `${dec(a, 2)} : ${n} = ${dec(q, 2)} (chia như số tự nhiên, đặt dấu phẩy vào thương khi bắt đầu chia phần thập phân; chú ý viết chữ số 0 khi số bị chia nhỏ hơn số chia).`, [q * 10, q + 90, q % 100 + Math.floor(q / 100) * 10]);
    }, TYPED],
    ['Tìm x: x × a = b; x : a = b (số thập phân)', () => {
      const a = randDec(11, 99), x = randDec(11, 999);
      if (Math.random() < 0.5) return decQ(`Tìm x: x × ${dec(a, 1)} = ${dec(a * x, 2)}`, x, 1, `x = ${dec(a * x, 2)} : ${dec(a, 1)} = ${dec(x, 1)}.`, [x * 10, a * x, x + a]);
      return decQ(`Tìm x: x : ${dec(a, 1)} = ${dec(x, 1)}`, a * x, 2, `x = ${dec(x, 1)} × ${dec(a, 1)} = ${dec(a * x, 2)}.`, [a * x * 10, Math.round((x * 100) / a), a + x]);
    }, TYPED],
    ['Chia nhẩm cho 0,1; 0,01; 0,5; 0,25', () => {
      const x = randDec(101, 9999), [label, mult10] = pick<[string, number]>([['0,1', 100], ['0,01', 1000], ['0,5', 20], ['0,25', 40]]);
      const ansScaled = x * mult10;
      return decQ(`Tính nhẩm: ${dec(x, 2)} : ${label} = ?`, ansScaled, 3, `Chia cho ${label} cũng là nhân với ${mult10 / 10}: ${dec(x, 2)} × ${mult10 / 10} = ${dec(ansScaled, 3)}.`, [Math.round(x / mult10 * 100), ansScaled * 10, ansScaled / 10].filter(isInt));
    }, TYPED],
  ],

  'hk1-hinh-tam-giac': [
    ['Diện tích tam giác: đáy và chiều cao khác đơn vị', () => {
      let b = 0, h = 0;
      do { b = randDec(11, 99); h = rand(8, 60); } while ((b * h) % 2 !== 0);
      return numQ(`Hình tam giác có độ dài đáy ${dec(b, 1)} dm, chiều cao ${h} cm. Diện tích hình tam giác là bao nhiêu xăng-ti-mét vuông?`, (b * h) / 2,
        B(`Đổi cùng đơn vị: ${dec(b, 1)} dm = ${b} cm.`, `Diện tích: ${b} × ${h} : 2 = ${fmt((b * h) / 2)} cm².`), [b * h, (b * h) / 20, ((b + h) * 2)].filter(isInt));
    }, TYPED],
    ['Diện tích tam giác vuông (số thập phân)', () => {
      const a = randDec(11, 99), b = randDec(11, 99);
      return decQ(`Một tam giác vuông có hai cạnh góc vuông dài ${dec(a, 1)} m và ${dec(b, 1)} m. Diện tích tam giác đó là bao nhiêu mét vuông?`, a * b * 5, 3,
        `Tam giác vuông: hai cạnh góc vuông là đáy và chiều cao. ${dec(a, 1)} × ${dec(b, 1)} : 2 = ${dec(a * b * 5, 3)} m².`, [a * b * 10, (a + b) * 50, a * b * 10 / 4]);
    }, TYPED],
    ['Tìm chiều cao, độ dài đáy từ diện tích (số thập phân)', () => {
      const a = randDec(11, 99), h = rand(2, 30), S2 = a * h;
      return decQ(`Một hình tam giác có diện tích ${dec(S2 * 5, 2)} m² và độ dài đáy ${dec(a, 1)} m. Chiều cao của tam giác là bao nhiêu mét?`, h * 10, 1,
        `Chiều cao = diện tích × 2 : đáy = ${dec(S2 * 5, 2)} × 2 : ${dec(a, 1)} = ${h} m.`, [h * 5, h * 20, h * 10 + 10]);
    }, TYPED],
  ],

  'hk1-hinh-thang': [
    ['Diện tích hình thang: hai đáy khác đơn vị', () => {
      let a = 0, b = 0, h = 0;
      do { a = rand(3, 9); b = rand(a + 2, 20); h = rand(3, 15); } while (((a + b) * h) % 2 !== 0);
      return numQ(`Một tấm kính hình thang có độ dài hai đáy là ${a * 10} cm và ${b} dm, chiều cao ${h} dm. Diện tích tấm kính là bao nhiêu đề-xi-mét vuông?`, ((a + b) * h) / 2,
        B(`Đổi: ${a * 10} cm = ${a} dm.`, `Diện tích: (${a} + ${b}) × ${h} : 2 = ${((a + b) * h) / 2} dm².`), [((a * 10 + b) * h) / 2, (a + b) * h, ((a + b) * h) / 2 + h].filter(isInt));
    }, TYPED],
    ['Diện tích hình thang (số thập phân)', () => {
      const a = randDec(51, 199), b = randDec(11, a - 10), h = rand(3, 20);
      return decQ(`Hình thang có hai đáy dài ${dec(a, 1)} m và ${dec(b, 1)} m, chiều cao ${h} m. Diện tích hình thang là bao nhiêu mét vuông?`, (a + b) * h * 5, 2,
        `(${dec(a, 1)} + ${dec(b, 1)}) × ${h} : 2 = ${dec((a + b) * h * 5, 2)} m².`, [(a + b) * h * 10, a * h * 5 + b * 10, (a + b) * 5]);
    }, TYPED],
    ['Tìm chiều cao hình thang khi biết diện tích', () => {
      const a = rand(8, 40), b = rand(4, a - 2), h = rand(4, 30), S = ((a + b) * h) / 2;
      if (!isInt(S)) return numQ(`Hình thang có diện tích ${fmt((a + b) * h)} cm², hai đáy dài ${a} cm và ${b} cm. Chiều cao hình thang là bao nhiêu xăng-ti-mét?`, 2 * h, `Chiều cao = diện tích × 2 : (tổng hai đáy) = ${fmt((a + b) * h)} × 2 : ${a + b} = ${2 * h} cm.`, [h, 4 * h]);
      return numQ(`Hình thang có diện tích ${fmt(S)} cm², hai đáy dài ${a} cm và ${b} cm. Chiều cao hình thang là bao nhiêu xăng-ti-mét?`, h, `Chiều cao = diện tích × 2 : (tổng hai đáy) = ${fmt(S)} × 2 : ${a + b} = ${h} cm.`, [h * 2, S / (a + b)].filter(isInt));
    }, TYPED],
  ],

  'hk2-hinh-tron': [
    ['Chu vi hình tròn khi biết đường kính (mặt bàn, bánh xe)', () => {
      const d = rand(15, 99), C = 314 * d;
      return decQ(`Một mặt bàn hình tròn có đường kính ${d} cm. Chu vi mặt bàn là bao nhiêu xăng-ti-mét? (π = 3,14)`, C, 2,
        `Chu vi = đường kính × 3,14 = ${d} × 3,14 = ${dec(C, 2)} cm.`, [C * 2, 314 * d * d / 4, Math.round(C / 2)]);
    }, TYPED],
    ['Diện tích hình tròn khi biết chu vi', () => {
      const r = randDec(5, 60), C = 628 * r, S = 314 * r * r;
      return decQ(`Một hình tròn có chu vi ${dec(C, 3)} cm. Diện tích hình tròn đó là bao nhiêu xăng-ti-mét vuông? (π = 3,14)`, S, 4,
        B(`Bán kính = chu vi : 2 : 3,14 = ${dec(C, 3)} : 2 : 3,14 = ${dec(r, 1)} cm.`, `Diện tích = ${dec(r, 1)} × ${dec(r, 1)} × 3,14 = ${dec(S, 4)} cm².`), [S * 4, 314 * r * 100, S / 4].filter(isInt));
    }, TYPED],
    ['Bánh xe lăn n vòng được bao nhiêu mét', () => {
      const d = pick([40, 50, 60, 65, 70, 75, 80]), n = pick([10, 20, 50, 100, 150, 200, 250]), dist = 314 * d * n;
      return decQ(`Đường kính của một bánh xe đạp là ${d} cm. Bánh xe lăn ${n} vòng thì xe đạp đi được bao nhiêu mét? (π = 3,14)`, dist, 4,
        B(`Chu vi bánh xe: ${d} × 3,14 = ${dec(314 * d, 2)} cm.`, `Lăn ${n} vòng: ${dec(314 * d, 2)} × ${n} = ${dec(dist, 2)} cm = ${dec(dist, 4)} m.`), [dist * 100, dist * 2, dist / 2].filter(isInt));
    }, TYPED],
    ['Diện tích hình tròn khi biết đường kính (số thập phân)', () => {
      const d = 2 * randDec(3, 49), r = d / 2, S = 314 * r * r;
      return decQ(`Một hình tròn có đường kính ${dec(d, 1)} m. Diện tích hình tròn đó là bao nhiêu mét vuông? (π = 3,14)`, S, 4,
        B(`Bán kính: ${dec(d, 1)} : 2 = ${dec(r, 1)} m.`, `Diện tích: ${dec(r, 1)} × ${dec(r, 1)} × 3,14 = ${dec(S, 4)} m².`), [314 * d * d, 314 * d * 100, S * 2]);
    }, TYPED],
  ],

  'hk1-bai-toan-tong-hop': [
    ['Rút về đơn vị: chia đều rồi tìm số mới (số thập phân)', () => {
      const n1 = rand(12, 40), per = randDec(21, 99), n2 = rand(5, 30);
      return decQ(`Có ${dec(per * n1, 1)} lít dầu được chia đều vào ${n1} can. Hỏi ${n2} can như thế có bao nhiêu lít dầu?`, per * n2, 1,
        B(`Mỗi can có: ${dec(per * n1, 1)} : ${n1} = ${dec(per, 1)} lít.`, `${n2} can có: ${dec(per, 1)} × ${n2} = ${dec(per * n2, 1)} lít.`), [per * n1 - per * n2, per * (n1 + n2), per * n2 * 10]);
    }, TYPED],
    ['Rút về đơn vị: thời gian đi quãng đường mới', () => {
      const t1 = rand(2, 4), v = randDec(301, 799), t2 = randDec(15, 59);
      return decQ(`Một ô tô trong ${t1} giờ đi được ${dec(v * t1, 1)} km. Với vận tốc như vậy, ô tô đi quãng đường ${dec(v * t2, 2)} km thì hết bao nhiêu giờ?`, t2, 1,
        B(`Mỗi giờ ô tô đi được: ${dec(v * t1, 1)} : ${t1} = ${dec(v, 1)} km.`, `Thời gian: ${dec(v * t2, 2)} : ${dec(v, 1)} = ${dec(t2, 1)} giờ.`), [t2 * 10, Math.round(t2 / t1), t2 + 10]);
    }, TYPED],
    ['Tổng khối lượng nhiều loại (số thập phân)', () => {
      const a = randDec(3, 19), b = randDec(3, 19), m = rand(2, 9), n = rand(2, 9);
      return decQ(`Một cái bánh chưng cân nặng ${dec(a, 1)} kg, một cái bánh tét cân nặng ${dec(b, 1)} kg. Mẹ gói ${m} cái bánh chưng và ${n} cái bánh tét. Hỏi tất cả cân nặng bao nhiêu ki-lô-gam?`, a * m + b * n, 1,
        B(`Bánh chưng: ${dec(a, 1)} × ${m} = ${dec(a * m, 1)} kg.`, `Bánh tét: ${dec(b, 1)} × ${n} = ${dec(b * n, 1)} kg.`, `Tất cả: ${dec(a * m + b * n, 1)} kg.`), [(a + b) * (m + n), a * m + b, (a + b) * m]);
    }, TYPED],
  ],

  'hk1-ti-so-phan-tram': [
    ['Viết số thập phân, phân số thành tỉ số phần trăm', () => {
      if (Math.random() < 0.5) {
        const s = randDec(5, 3999);
        return strQ(`Viết ${dec(s, 3)} dưới dạng tỉ số phần trăm.`, `${dec(s, 1)}%`, [`${dec(s, 3)}%`, `${dec(s, 2)}%`, `${dec(s * 100, 1)}%`], `Nhân với 100 rồi viết thêm kí hiệu %: ${dec(s, 3)} = ${dec(s, 1)}%.`);
      }
      const [n, d] = pick<[number, number]>([[3, 8], [5, 8], [7, 8], [1, 8], [3, 40], [7, 20], [9, 25], [13, 50], [5, 4], [7, 16]]);
      const pct = (n * 10000) / d;
      return strQ(`Viết phân số ${n}/${d} dưới dạng tỉ số phần trăm.`, `${dec(pct, 2)}%`, [`${dec(pct, 3)}%`, `${dec(pct * 10, 2)}%`, `${n * d}%`], `${n} : ${d} = ${dec(pct, 4)} = ${dec(pct, 2)}%.`);
    }, TYPED],
    ['Tỉ số phần trăm của hai số (thương thập phân)', () => {
      const [a, b] = pick<[number, number]>([[19, 25], [7, 8], [3, 8], [27, 40], [9, 16], [33, 40], [17, 20], [21, 24], [45, 36], [7, 40]]);
      const pct = (a * 10000) / b;
      return strQ(`Tìm tỉ số phần trăm của ${a} và ${b}.`, `${dec(pct, 2)}%`, [`${dec(pct, 4)}%`, `${dec(pct * 10, 2)}%`, `${Math.round((b * 100) / a)}%`],
        `${a} : ${b} = ${dec(pct, 4)} = ${dec(pct, 2)}%.`);
    }, TYPED],
    ['Giảm, tăng theo phần trăm (vải co, sản lượng tăng)', () => {
      const p = pick([2, 4, 5, 8, 10, 12, 15]), L = 50 * rand(1, 8), loss = L * p;
      return decQ(`Một tấm vải sau khi giặt bị co mất ${p}% so với chiều dài ban đầu. Giặt xong, tấm vải dài ${dec(L * 100 - loss, 2)} m. Hỏi trước khi giặt tấm vải dài bao nhiêu mét?`, L * 100, 2,
        B(`Sau khi giặt, tấm vải còn: 100% − ${p}% = ${100 - p}% chiều dài ban đầu.`, `Chiều dài ban đầu: ${dec(L * 100 - loss, 2)} : ${100 - p} × 100 = ${L} m.`), [L * 100 - loss, L * 100 + loss, (L * 100 - loss) * (100 + p) / 100].filter(isInt));
    }, TYPED],
  ],

  'hk2-phan-tram-ung-dung': [
    ['Tiền lãi theo lãi suất (số thập phân %)', () => {
      const P = 1_000_000 * rand(5, 90), r10 = pick([5, 6, 8, 45, 48, 55, 65, 72]), lai = (P * r10) / 1000, year = r10 >= 40;
      return numQ(`Bác Hà gửi tiết kiệm ${fmt(P)} đồng với lãi suất ${dec(r10, 1)}% một ${year ? 'năm' : 'tháng'}. Hỏi sau một ${year ? 'năm' : 'tháng'} bác nhận được bao nhiêu tiền lãi?`, lai,
        `Tiền lãi: ${fmt(P)} × ${dec(r10, 1)} : 100 = ${fmt(lai)} đồng.`, [lai * 10, P + lai, lai / 10].filter(isInt));
    }, TYPED],
    ['Thực hiện kế hoạch: đạt và vượt bao nhiêu phần trăm', () => {
      const plan = 5 * rand(2, 20), pct = pick([104, 105, 108, 110, 112, 115, 120, 125, 130, 150]), done = (plan * pct) / 100;
      if (!isInt(done * 10)) return numQ(`Theo kế hoạch, một xưởng phải làm ${plan * 4} sản phẩm. Xưởng đã làm được ${plan * 5} sản phẩm. Hỏi xưởng đã vượt mức kế hoạch bao nhiêu phần trăm?`, 25, B(`Tỉ số: ${plan * 5} : ${plan * 4} = 1,25 = 125%.`, `Vượt: 125% − 100% = 25%.`), [125, 20]);
      return numQ(`Một cửa hàng đặt kế hoạch bán ${plan} tấn gạo trong tháng; cuối tháng bán được ${dec(done * 10, 1)} tấn. Hỏi cửa hàng đã vượt mức kế hoạch bao nhiêu phần trăm?`, pct - 100,
        B(`Tỉ số phần trăm đạt được: ${dec(done * 10, 1)} : ${plan} = ${pct}%.`, `Vượt mức: ${pct}% − 100% = ${pct - 100}%.`), [pct, 100 - (pct - 100) > 0 ? 100 - (pct - 100) : pct + 5]);
    }, TYPED],
    ['Tìm một số khi biết giá trị phần trăm (số thập phân)', () => {
      const p = pick([4, 5, 8, 12, 15, 24, 35, 45]), N = 10 * rand(2, 60), part = N * p;
      return numQ(`${p}% của một số là ${dec(part, 2)}. Tìm số đó.`, N, `Số đó = ${dec(part, 2)} : ${p} × 100 = ${N}.`, [part / 100 * p, N * 10, N / 10].filter(isInt));
    }, TYPED],
  ],

  'hk2-ti-le': [
    ['Tìm tỉ lệ bản đồ từ khoảng cách', () => {
      const cm = pick([2, 3, 4, 5, 6, 8]), km = pick([1, 2, 3, 4, 5, 6, 9, 12]), scale = (km * 100000) / cm;
      if (!isInt(scale)) return strQ(`Khoảng cách từ A đến B trên bản đồ là 5 cm, ngoài thực tế là 3 km. Bản đồ được vẽ theo tỉ lệ nào?`, '1 : 60 000', ['1 : 600', '1 : 6 000', '1 : 15 000'], `3 km = 300 000 cm; 300 000 : 5 = 60 000 → tỉ lệ 1 : 60 000.`);
      return strQ(`Khoảng cách từ A đến B trên bản đồ là ${cm} cm, ngoài thực tế là ${km} km. Bản đồ được vẽ theo tỉ lệ nào?`, `1 : ${fmt(scale)}`,
        [`1 : ${fmt(scale / 10)}`, `1 : ${fmt(scale * 10)}`, `1 : ${fmt((km * 1000) / cm)}`].filter((x) => !x.includes('.')),
        B(`Đổi ${km} km = ${fmt(km * 100000)} cm.`, `${fmt(km * 100000)} : ${cm} = ${fmt(scale)} → tỉ lệ 1 : ${fmt(scale)}.`));
    }],
    ['Tỉ lệ bản đồ: khoảng cách thật (số thập phân, đổi ra km)', () => {
      const scale = pick([100000, 200000, 250000, 500000, 1000000, 2500000]), cm = randDec(11, 99), km = (scale * cm) / 100000;
      return decQ(`Trên bản đồ tỉ lệ 1 : ${fmt(scale)}, quãng đường từ trường đến công viên dài ${dec(cm, 1)} cm. Quãng đường thật dài bao nhiêu ki-lô-mét?`, km * 10, 2,
        B(`Độ dài thật: ${dec(cm, 1)} × ${fmt(scale)} = ${fmt((scale * cm) / 10)} cm.`, `Đổi ra ki-lô-mét: ${fmt((scale * cm) / 10)} cm = ${dec(km * 10, 2)} km.`), [km, km * 100, km * 1000].filter(isInt));
    }, TYPED],
    ['Tổng – tỉ rồi tính diện tích', () => {
      const [p, q] = pick<[number, number]>([[2, 3], [3, 5], [3, 4], [4, 5], [2, 5]]), k = rand(2, 9), W = p * k * 2, L = q * k * 2, half = W + L;
      return numQ(`Một mảnh vườn hình chữ nhật có chu vi ${2 * half} m, chiều rộng bằng ${p}/${q} chiều dài. Diện tích mảnh vườn là bao nhiêu mét vuông?`, W * L,
        B(`Nửa chu vi (tổng chiều dài và chiều rộng): ${2 * half} : 2 = ${half} m.`, `Tổng số phần: ${p} + ${q} = ${p + q}; chiều rộng: ${half} : ${p + q} × ${p} = ${W} m; chiều dài: ${half} − ${W} = ${L} m.`, `Diện tích: ${L} × ${W} = ${fmt(W * L)} m².`),
        [(2 * half / (p + q)) * p * ((2 * half / (p + q)) * q), W * L * 2, half * W].filter(isInt));
    }, TYPED],
  ],

  'hk2-the-tich': [
    ['Đổi đơn vị đo thể tích (số thập phân, hai đơn vị)', () => {
      const t = rand(0, 2);
      if (t === 0) { const s = randDec(11, 999); const [b, sm] = pick<[string, string]>([['m³', 'dm³'], ['dm³', 'cm³']]); return numQ(`Điền số thích hợp: ${dec(s, 2)} ${b} = ... ${sm}`, s * 10, `1 ${b} = 1 000 ${sm}; ${dec(s, 2)} × 1 000 = ${fmt(s * 10)} ${sm}.`, [s, s * 100, s / 10].filter(isInt)); }
      if (t === 1) { const a = rand(1, 30), b = rand(1, 99); const [big, sm] = pick<[string, string]>([['dm³', 'cm³'], ['m³', 'dm³']]); return decQ(`Điền số thích hợp: ${a} ${big} ${b} ${sm} = ... ${big}`, a * 1000 + b, 3, `1 ${sm} = 0,001 ${big}, nên ${b} ${sm} = ${dec(b, 3)} ${big}; ${a} ${big} ${b} ${sm} = ${dec(a * 1000 + b, 3)} ${big}.`, [a * 1000 + b * 10, a * 1000 + b * 100, a * 100 + b]); }
      const v = rand(11, 9999); const [sm, big] = pick<[string, string]>([['cm³', 'dm³'], ['dm³', 'm³']]);
      return decQ(`Điền số thích hợp: ${fmt(v)} ${sm} = ... ${big}`, v, 3, `${fmt(v)} : 1 000 = ${dec(v, 3)} ${big}.`, [v * 10, v * 100, Math.round(v / 10)]);
    }, TYPED],
    ['So sánh số đo thể tích', () => {
      const [big, sm] = pick<[string, string]>([['m³', 'dm³'], ['dm³', 'cm³']]), a = rand(1, 9), b = rand(1, 9), left = a * 1000 + b * pick([1, 10, 100]);
      const right = pick([a * 1000 + b * 100, left, a * 1000 + b * 10]);
      return cmpQ(`Điền dấu thích hợp: ${a} ${big} ${left - a * 1000} ${sm} ... ${dec(right, 3)} ${big}`, left, right, `Đổi ${a} ${big} ${left - a * 1000} ${sm} = ${dec(left, 3)} ${big} (1 ${sm} = 0,001 ${big}), rồi so sánh với ${dec(right, 3)} ${big}.`);
    }],
    ['Bể bơi: thể tích nước khi đầy một phần (ra lít)', () => {
      let a = 0, b = 0, c = 0, p = 0;
      do { a = rand(10, 25); b = rand(5, a - 2); c = randDec(11, 19); p = pick([60, 75, 80, 90]); } while ((a * b * c * p) % 100 !== 0);
      const V = a * b * c, W = (V * p) / 100;
      return decQ(`Một hồ bơi dạng hình hộp chữ nhật có lòng hồ dài ${a} m, rộng ${b} m, sâu ${dec(c, 1)} m. Lượng nước trong hồ chiếm ${p}% thể tích hồ. Hỏi trong hồ có bao nhiêu mét khối nước?`, W, 1,
        B(`Thể tích hồ: ${a} × ${b} × ${dec(c, 1)} = ${dec(V, 1)} m³.`, `Lượng nước: ${dec(V, 1)} × ${p} : 100 = ${dec(W, 1)} m³.`), [V, V - W, W * 10].filter(isInt));
    }, TYPED],
    ['Thể tích hộp có kích thước khác đơn vị', () => {
      const a = rand(2, 9) * 10, b = rand(2, 9), c = randDec(2, 9);
      return numQ(`Một chiếc hộp dạng hình hộp chữ nhật có chiều dài ${a} cm, chiều rộng ${b} dm, chiều cao ${dec(c, 1)} m. Thể tích chiếc hộp là bao nhiêu đề-xi-mét khối?`, (a / 10) * b * c,
        B(`Đổi về đề-xi-mét: ${a} cm = ${a / 10} dm; ${dec(c, 1)} m = ${c} dm.`, `Thể tích: ${a / 10} × ${b} × ${c} = ${(a / 10) * b * c} dm³.`), [a * b * c, (a / 10) * b * c / 10, (a / 10) * b * c * 10].filter(isInt));
    }, TYPED],
  ],

  'hk2-hinh-hop-chu-nhat': [
    ['Diện tích xung quanh, toàn phần (số thập phân)', () => {
      const a = rand(3, 9), b = randDec(11, a * 10 - 1), c = rand(2, 6), xq = (a * 10 + b) * 2 * c, tp = xq + 2 * a * b;
      const ask = Math.random() < 0.5;
      return decQ(`Một chiếc hộp dạng hình hộp chữ nhật có chiều dài ${a} dm, chiều rộng ${dec(b, 1)} dm, chiều cao ${c} dm. Tính diện tích ${ask ? 'xung quanh' : 'toàn phần'} của chiếc hộp (dm²).`, ask ? xq : tp, 1,
        B(`Diện tích xung quanh: (${a} + ${dec(b, 1)}) × 2 × ${c} = ${dec(xq, 1)} dm².`, ask ? 'Đó là kết quả cần tìm.' : `Diện tích toàn phần: ${dec(xq, 1)} + ${a} × ${dec(b, 1)} × 2 = ${dec(tp, 1)} dm².`), [ask ? tp : xq, (a * 10 + b) * c, a * b * c].filter(isInt));
    }, TYPED],
    ['Hình khai triển của hình hộp chữ nhật, hình lập phương, hình trụ', () => {
      const t = rand(0, 2);
      if (t === 0) return strQ('Hình khai triển của hình trụ gồm:', 'Hai hình tròn và một hình chữ nhật', ['Hai hình chữ nhật và một hình tròn', 'Sáu hình chữ nhật', 'Một hình tròn và một hình tam giác'], 'Hình trụ có hai mặt đáy là hai hình tròn bằng nhau; mặt xung quanh trải ra là một hình chữ nhật.');
      if (t === 1) return strQ('Hình khai triển của hình hộp chữ nhật gồm:', 'Sáu hình chữ nhật', ['Sáu hình vuông bằng nhau', 'Bốn hình chữ nhật', 'Hai hình tròn và một hình chữ nhật'], 'Hình hộp chữ nhật có 6 mặt đều là hình chữ nhật (các mặt đối diện bằng nhau).');
      const a = rand(2, 9);
      return numQ(`Hình khai triển của một hình lập phương gồm các hình vuông, mỗi hình có diện tích ${a * a} cm². Diện tích toàn phần của hình lập phương là bao nhiêu xăng-ti-mét vuông?`, 6 * a * a, `Hình khai triển của hình lập phương gồm 6 hình vuông bằng nhau: ${a * a} × 6 = ${6 * a * a} cm².`, [4 * a * a, 5 * a * a, a * a * a]);
    }],
  ],

  'hk2-hinh-lap-phuong': [
    ['Biết chu vi một mặt – tính diện tích toàn phần', () => {
      const a = rand(3, 15), ask = Math.random() < 0.5;
      return numQ(`Một cái hộp dạng hình lập phương có chu vi mặt đáy là ${4 * a} dm. Diện tích ${ask ? 'xung quanh' : 'toàn phần'} của cái hộp là bao nhiêu đề-xi-mét vuông?`, (ask ? 4 : 6) * a * a,
        B(`Cạnh hình lập phương: ${4 * a} : 4 = ${a} dm.`, `Diện tích ${ask ? 'xung quanh' : 'toàn phần'}: ${a} × ${a} × ${ask ? 4 : 6} = ${fmt((ask ? 4 : 6) * a * a)} dm².`), [(ask ? 6 : 4) * a * a, 4 * a * 4 * a, a * a * a]);
    }, TYPED],
    ['Diện tích lập phương có cạnh là số thập phân', () => {
      const a = randDec(11, 49), ask = Math.random() < 0.5;
      return decQ(`Một hình lập phương có cạnh ${dec(a, 1)} m. Tính diện tích ${ask ? 'xung quanh' : 'toàn phần'} của hình lập phương (m²).`, (ask ? 4 : 6) * a * a, 2,
        `Diện tích một mặt: ${dec(a, 1)} × ${dec(a, 1)} = ${dec(a * a, 2)} m²; ${ask ? 'xung quanh' : 'toàn phần'}: × ${ask ? 4 : 6} = ${dec((ask ? 4 : 6) * a * a, 2)} m².`, [(ask ? 6 : 4) * a * a, a * a * 10, (ask ? 4 : 6) * a * 10]);
    }, TYPED],
    ['Thể tích và diện tích hình lập phương cùng lúc', () => {
      const a = rand(2, 12);
      return numQ(`Một hình lập phương có diện tích toàn phần ${6 * a * a} cm². Thể tích hình lập phương đó là bao nhiêu xăng-ti-mét khối?`, a ** 3,
        B(`Diện tích một mặt: ${6 * a * a} : 6 = ${a * a} cm², nên cạnh dài ${a} cm.`, `Thể tích: ${a} × ${a} × ${a} = ${fmt(a ** 3)} cm³.`), [a * a * 6, a * a, a ** 3 * 2]);
    }, TYPED],
  ],

  'hk2-so-do-thoi-gian': [
    ['Cộng, trừ số đo thời gian (ngày – giờ, phút – giây)', () => {
      const [u1, u2, R] = pick<[string, string, number]>([['ngày', 'giờ', 24], ['phút', 'giây', 60], ['giờ', 'phút', 60]]);
      const a = rand(2, 15), b = rand(1, R - 1), c = rand(1, 12), d = rand(1, R - 1), plus = Math.random() < 0.5;
      const A = a * R + b, Cc = c * R + d;
      const f = (x: number) => (x % R === 0 ? `${x / R} ${u1}` : x < R ? `${x} ${u2}` : `${Math.floor(x / R)} ${u1} ${x % R} ${u2}`);
      if (plus) {
        const s = A + Cc;
        return strQ(`Tính: ${f(A)} + ${f(Cc)} = ?`, f(s), [`${a + c} ${u1} ${b + d} ${u2}`, f(s + R), f(s - R), f(s + 10), f(s - 1)].filter((x) => x !== f(s)),
          `Cộng riêng từng đơn vị: ${a + c} ${u1} ${b + d} ${u2}${b + d >= R ? `; vì ${b + d} ${u2} = 1 ${u1} ${b + d - R} ${u2} nên kết quả là ${f(s)}` : ''}.`);
      }
      const [hi, lo] = A > Cc ? [A, Cc] : [Cc, A], s = hi - lo;
      return strQ(`Tính: ${f(hi)} − ${f(lo)} = ?`, f(s), [f(s + R), f(s + 2 * R), f(s + 1), `${Math.floor(hi / R) - Math.floor(lo / R)} ${u1} ${Math.abs((hi % R) - (lo % R))} ${u2}`].filter((x) => x !== f(s)),
        `Trừ riêng từng đơn vị; nếu số ${u2} bị trừ nhỏ hơn thì đổi 1 ${u1} = ${R} ${u2}: kết quả ${f(s)}.`);
    }],
    ['Nhân, chia số đo thời gian (phút – giây)', () => {
      const m = rand(1, 9), s = 10 * rand(1, 5), k = rand(3, 9), tot = (m * 60 + s) * k;
      const f = (x: number) => (x % 60 === 0 ? `${x / 60} phút` : x < 60 ? `${x} giây` : `${Math.floor(x / 60)} phút ${x % 60} giây`);
      if (Math.random() < 0.5) return strQ(`Mẹ gói ${k} cái bánh, mỗi cái hết ${f(m * 60 + s)}. Hỏi mẹ gói xong ${k} cái bánh hết bao nhiêu thời gian?`, f(tot), [`${m * k} phút ${s * k} giây`, f(tot - 60), f(tot + 60), f(tot + 30)].filter((x) => x !== f(tot)),
        `${f(m * 60 + s)} × ${k} = ${m * k} phút ${s * k} giây${s * k >= 60 ? ` = ${f(tot)} (đổi ${s * k} giây ra phút)` : ''}.`);
      return strQ(`Tính: ${f(tot)} : ${k} = ?`, f(m * 60 + s), [f(m * 60 + s + 60), f(m * 60 + s + 10), f(m * 60 + s + 20), f(m * 60 + s + 120)].filter((x) => x !== f(m * 60 + s)),
        `Chia lần lượt từ đơn vị lớn; số phút dư thì đổi ra giây rồi chia tiếp: ${f(m * 60 + s)}.`);
    }],
    ['Đổi đơn vị thời gian (số thập phân, phân số)', () => {
      const t = rand(0, 3);
      if (t === 0) { const h = randDec(11, 95); return numQ(`Điền số thích hợp: ${dec(h, 1)} giờ = ... phút`, h * 6, `1 giờ = 60 phút; ${dec(h, 1)} × 60 = ${h * 6} phút.`, [h * 10, h * 6 + 10, Math.round(h * 100 / 6)]); }
      if (t === 1) { const [n, d] = pick<[number, number]>([[1, 4], [3, 4], [1, 5], [2, 3], [1, 3], [5, 6], [3, 10], [7, 12]]); return numQ(`Điền số thích hợp: ${n}/${d} giờ = ... phút`, (60 * n) / d, `${n}/${d} × 60 = ${(60 * n) / d} phút.`, [(100 * n) / d, n * d, (60 * d) / n].filter(isInt)); }
      if (t === 2) { const m = randDec(11, 59); return numQ(`Điền số thích hợp: ${dec(m, 1)} phút = ... giây`, m * 6, `1 phút = 60 giây; ${dec(m, 1)} × 60 = ${m * 6} giây.`, [m * 10, m * 6 + 6]); }
      const d = rand(2, 6);
      return numQ(`Điền số thích hợp: ${d} ngày rưỡi = ... giờ`, d * 24 + 12, `${d} ngày rưỡi = ${d} × 24 + 12 = ${d * 24 + 12} giờ.`, [d * 24 + 30, d * 24, d * 12 + 12]);
    }, TYPED],
    ['Đồng hồ chạy nhanh, chạy chậm', () => {
      const shown = 60 * rand(6, 10) + 5 * rand(0, 11), off = pick([10, 15, 20, 25, 40, 45, 80, 90]), slow = Math.random() < 0.5, real = slow ? shown + off : shown - off;
      return strQ(`Một chiếc đồng hồ chạy ${slow ? 'chậm' : 'nhanh'} ${dur(off)} so với giờ đúng. Đồng hồ đang chỉ ${clock(shown)}. Hỏi giờ đúng lúc đó là mấy giờ?`, clock(real),
        [clock(slow ? shown - off : shown + off), clock(real + 60), clock(shown)], `Đồng hồ chạy ${slow ? 'chậm' : 'nhanh'} nên giờ đúng ${slow ? 'muộn hơn' : 'sớm hơn'}: ${clock(shown)} ${slow ? '+' : '−'} ${dur(off)} = ${clock(real)}.`);
    }],
  ],

  'hk2-van-toc': [
    ['Quãng đường khi thời gian tính bằng phút', () => {
      const t = pick([6, 12, 15, 18, 24, 30, 36, 45, 48]), v = pick([4, 5, 6, 10, 12, 15, 18, 30, 36, 40, 45, 50]), D = v * t; // km × 60
      return decQ(`Một người đi ${v <= 6 ? 'bộ' : v <= 18 ? 'xe đạp' : 'xe máy'} trong ${t} phút với vận tốc ${v} km/giờ. Hỏi người đó đi được bao nhiêu ki-lô-mét?`, (D * 100) / 60, 2,
        B(`Đổi: ${t} phút = ${t} : 60 = ${dec((t * 100) / 60, 2)} giờ.`, `Quãng đường: ${v} × ${dec((t * 100) / 60, 2)} = ${dec((D * 100) / 60, 2)} km.`), [D * 100, (v * 100) / t, (D * 10) / 60].filter(isInt));
    }, TYPED],
    ['Vận tốc khi thời gian là giờ và phút', () => {
      const tm = pick([75, 90, 105, 135, 150, 165, 45]), v = pick([20, 24, 36, 40, 48, 52, 60, 64]), D = (v * tm) / 60;
      if (!isInt(D)) return numQ(`Một ô tô đi quãng đường 135 km hết 2 giờ 15 phút. Tính vận tốc của ô tô (km/giờ).`, 60, B('Đổi: 2 giờ 15 phút = 2,25 giờ.', 'Vận tốc: 135 : 2,25 = 60 km/giờ.'), [67, 62, 54]);
      return numQ(`Một ô tô đi quãng đường ${D} km hết ${dur(tm)}. Tính vận tốc của ô tô (km/giờ).`, v,
        B(`Đổi: ${dur(tm)} = ${dec((tm * 100) / 60, 2)} giờ.`, `Vận tốc: ${D} : ${dec((tm * 100) / 60, 2)} = ${v} km/giờ.`), [Math.round((D * 100) / (Math.floor(tm / 60) * 100 + (tm % 60))), D, v + 12]);
    }, TYPED],
    ['Đổi vận tốc: km/giờ, m/phút, m/giây', () => {
      const t = rand(0, 1);
      if (t === 0) { const ms = pick([5, 10, 15, 20, 25]); return numQ(`Điền số thích hợp: ${(ms * 36) / 10} km/giờ = ... m/giây`, ms, `${(ms * 36) / 10} km/giờ = ${fmt(ms * 3600)} m trong 3 600 giây → ${fmt(ms * 3600)} : 3 600 = ${ms} m/giây.`, [ms * 10, Math.round(ms * 3.6), ms * 60]); }
      const kmh = pick([12, 18, 24, 30, 36, 42, 48, 54, 60]);
      return numQ(`Điền số thích hợp: ${kmh} km/giờ = ... m/phút`, (kmh * 1000) / 60, `${kmh} km/giờ = ${fmt(kmh * 1000)} m trong 60 phút → ${fmt(kmh * 1000)} : 60 = ${fmt((kmh * 1000) / 60)} m/phút.`, [kmh * 1000, kmh * 60, (kmh * 1000) / 3600].filter(isInt));
    }, TYPED],
    ['Thời gian đi (ra giờ và phút)', () => {
      const v = pick([30, 36, 40, 45, 48, 50, 60]), tm = pick([75, 90, 105, 135, 150]), D = (v * tm) / 60;
      if (!isInt(D)) return strQ(`Một xe máy đi với vận tốc 36 km/giờ trên quãng đường 63 km. Hỏi xe đi hết bao nhiêu thời gian?`, '1 giờ 45 phút', ['1 giờ 75 phút', '1 giờ 30 phút', '2 giờ 15 phút'], `63 : 36 = 1,75 giờ = 1 giờ 45 phút.`);
      return strQ(`Một xe máy đi với vận tốc ${v} km/giờ trên quãng đường ${D} km. Hỏi xe đi hết bao nhiêu thời gian?`, dur(tm),
        [`${Math.floor(tm / 60)} giờ ${Math.round(((tm % 60) / 60) * 100)} phút`, dur(tm + 15), dur(tm - 15)].filter((x) => x !== dur(tm)),
        B(`Thời gian: ${D} : ${v} = ${dec((tm * 100) / 60, 2)} giờ.`, `Đổi: ${dec((tm * 100) / 60, 2)} giờ = ${dur(tm)} (phần thập phân × 60 phút, không phải đọc thẳng thành phút).`));
    }],
  ],

  'hk2-chuyen-dong': [
    ['Chỗ gặp nhau cách A bao nhiêu ki-lô-mét', () => {
      const v1 = rand(30, 50), v2 = rand(30, 60), t = pick([1, 2, 3]), D = (v1 + v2) * t;
      return numQ(`Quãng đường AB dài ${D} km. Cùng một lúc, một xe máy đi từ A với vận tốc ${v1} km/giờ và một ô tô đi từ B với vận tốc ${v2} km/giờ, đi ngược chiều nhau. Hỏi chỗ hai xe gặp nhau cách A bao nhiêu ki-lô-mét?`, v1 * t,
        B(`Mỗi giờ hai xe gần nhau: ${v1} + ${v2} = ${v1 + v2} km; thời gian để gặp nhau: ${D} : ${v1 + v2} = ${t} giờ.`, `Chỗ gặp cách A (quãng đường xe máy đi): ${v1} × ${t} = ${v1 * t} km.`), [v2 * t, D / 2, v1].filter(isInt));
    }, TYPED],
    ['Ca nô ngược dòng, xuôi dòng', () => {
      const v = rand(15, 30), u = rand(2, 5), t = pick([2, 3, 4]), up = Math.random() < 0.5, D = (up ? v - u : v + u) * t;
      return numQ(`Vận tốc của một ca nô khi nước lặng là ${v} km/giờ, vận tốc dòng nước là ${u} km/giờ. Ca nô đi ${up ? 'ngược' : 'xuôi'} dòng trong ${t} giờ. Hỏi ca nô đi được bao nhiêu ki-lô-mét?`, D,
        B(`Vận tốc ${up ? 'ngược' : 'xuôi'} dòng: ${v} ${up ? '−' : '+'} ${u} = ${up ? v - u : v + u} km/giờ.`, `Quãng đường: ${up ? v - u : v + u} × ${t} = ${D} km.`), [(up ? v + u : v - u) * t, v * t, D + u]);
    }, TYPED],
  ],

  'hk2-thong-ke-xac-suat': [
    ['Biểu đồ hình quạt: số học sinh theo phần trăm', () => {
      let N = 0, p = 0;
      do { N = pick([120, 160, 200, 240, 250, 300, 400]); p = pick([12, 15, 18, 20, 25, 30, 35, 45]); } while ((N * p) % 100 !== 0);
      const fruit = pick(['nho', 'cam', 'xoài', 'dưa hấu', 'táo']);
      return numQ(`Biểu đồ hình quạt cho biết tỉ số phần trăm các loại quả yêu thích của ${N} học sinh, trong đó ${p}% học sinh thích quả ${fruit}. Hỏi có bao nhiêu học sinh thích quả ${fruit}?`, (N * p) / 100, `${N} × ${p} : 100 = ${(N * p) / 100} học sinh.`, [p, N - (N * p) / 100, (N * p) / 10].filter(isInt));
    }, TYPED],
    ['Tỉ số số lần xuất hiện của một sự kiện', () => {
      const counts = Array.from({ length: 6 }, () => rand(2, 9)), T = counts.reduce((a, b) => a + b, 0), face = rand(1, 6);
      return fracQ(`Gieo một con xúc xắc ${T} lần, số lần xuất hiện các mặt 1, 2, 3, 4, 5, 6 chấm lần lượt là ${counts.join('; ')}. Tỉ số của số lần xuất hiện mặt ${face} chấm và tổng số lần gieo là:`, counts[face - 1], T,
        `Mặt ${face} chấm xuất hiện ${counts[face - 1]} lần trong ${T} lần gieo: tỉ số ${counts[face - 1]}/${T}.`, [[counts[face - 1], 6], [face, T], [T - counts[face - 1], T]]);
    }],
    ['Trung bình cộng từ bảng số liệu (số thập phân)', () => {
      const n = pick([4, 5]), avg = randDec(61, 95);
      let vals: number[] = [];
      do { vals = Array.from({ length: n - 1 }, () => randDec(45, 120)); vals.push(n * avg - vals.reduce((a, b) => a + b, 0)); } while (vals[n - 1] < 40 || vals[n - 1] > 130);
      const sum = n * avg, show = vals.map((v) => dec(v, 2));
      return decQ(`Chiều cao (m) của ${n} cây non lần lượt là ${show.join('; ')}. Tính chiều cao trung bình của mỗi cây.`, avg, 2,
        B(`Tổng: ${show.join(' + ')} = ${dec(sum, 2)} m.`, `Trung bình: ${dec(sum, 2)} : ${n} = ${dec(avg, 2)} m.`), [sum, Math.round(sum / (n - 1)), avg + 10]);
    }, TYPED],
  ],

  'hk2-on-tap-hinh-hoc': [
    ['Diện tích hình ghép: chữ nhật và nửa hình tròn', () => {
      const d = pick([4, 6, 8, 10, 12, 14]), L = rand(d + 2, 30), S = 100 * L * d + (314 * d * d) / 8;
      return decQ(`Một mảnh vườn gồm một hình chữ nhật dài ${L} m, rộng ${d} m và một nửa hình tròn có đường kính bằng chiều rộng hình chữ nhật, ghép ở một đầu. Tính diện tích mảnh vườn (m²). (π = 3,14)`, S, 2,
        B(`Diện tích hình chữ nhật: ${L} × ${d} = ${L * d} m².`, `Nửa hình tròn bán kính ${d / 2} m: ${d / 2} × ${d / 2} × 3,14 : 2 = ${dec((314 * d * d) / 8, 2)} m².`, `Cả mảnh vườn: ${L * d} + ${dec((314 * d * d) / 8, 2)} = ${dec(S, 2)} m².`), [100 * L * d + (314 * d * d) / 4, 100 * L * d + (314 * d * d) / 2, 100 * L * d]);
    }, TYPED],
    ['Chu vi hình ghép: hình vuông và nửa hình tròn', () => {
      const a = pick([2, 4, 6, 8, 10, 12, 20]), P = 300 * a + 157 * a;
      return decQ(`Một hình gồm một hình vuông cạnh ${a} cm và một nửa hình tròn có đường kính là một cạnh của hình vuông, ghép ra phía ngoài. Tính chu vi của hình đó (cm). (π = 3,14)`, P, 2,
        B(`Phần hình vuông còn lộ ra 3 cạnh: ${a} × 3 = ${3 * a} cm.`, `Nửa đường tròn: ${a} × 3,14 : 2 = ${dec(157 * a, 2)} cm.`, `Chu vi: ${3 * a} + ${dec(157 * a, 2)} = ${dec(P, 2)} cm.`), [400 * a + 157 * a, 300 * a + 314 * a, 400 * a]);
    }, TYPED],
  ],

  'hk2-bai-toan-tong-hop': [
    ['Đi bộ rồi đi xe buýt – quãng đường', () => {
      const t1 = pick([6, 12, 15]), v1 = pick([4, 5]), t2 = pick([10, 15, 20, 30]), v2 = pick([30, 36, 42, 45]);
      const d = v1 * t1 + v2 * t2; // km × 60
      return decQ(`Từ nhà đến trường, Nam đi bộ ${t1} phút với vận tốc ${v1} km/giờ rồi đi xe buýt ${t2} phút với vận tốc ${v2} km/giờ. Hỏi quãng đường từ nhà Nam đến trường dài bao nhiêu ki-lô-mét?`, (d * 100) / 60, 2,
        B(`Đi bộ: ${v1} × ${t1}/60 = ${dec((v1 * t1 * 100) / 60, 2)} km.`, `Đi xe buýt: ${v2} × ${t2}/60 = ${dec((v2 * t2 * 100) / 60, 2)} km.`, `Cả quãng đường: ${dec((d * 100) / 60, 2)} km.`), [(v1 + v2) * (t1 + t2) * 100 / 60, (v2 * t2 * 100) / 60, d * 100].filter(isInt));
    }, TYPED],
    ['Năng suất trên diện tích (km², ha, tấn)', () => {
      const L = randDec(5, 25), W = randDec(3, L - 1), y = pick([5, 6, 7, 8]), ha = L * W; // L,W in 0,1 km → ha = L*W
      return numQ(`Một vùng trồng lúa dạng hình chữ nhật có chiều dài ${dec(L, 1)} km, chiều rộng ${dec(W, 1)} km. Trung bình mỗi héc-ta thu hoạch được ${y} tấn thóc. Hỏi cả vùng thu hoạch được bao nhiêu tấn thóc?`, ha * y,
        B(`Diện tích: ${dec(L, 1)} × ${dec(W, 1)} = ${dec(ha, 2)} km² = ${ha} ha.`, `Số thóc: ${ha} × ${y} = ${fmt(ha * y)} tấn.`), [ha * y / 100, ha * y * 10, ha + y].filter(isInt));
    }, TYPED],
  ],
};

/** Share of each lesson's questions at exam level (the rest: basic drill and tư duy). */
export const EXAM_SHARE = 0.35;
