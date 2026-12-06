// 10 mock end-of-semester-1 tests for Toán 5 Kết nối tri thức (Chủ đề 1–6), laid out like the
// real paper: Phần I 6 trắc nghiệm × 0,5 điểm; Phần II đặt tính (2đ), điền số (2đ), a written
// word problem filled in line by line (2đ), tính thuận tiện + tìm x (1đ) — 10 điểm, 40 phút.
//
// Papers are generated from the practice generators with a fixed seed per paper, so every
// import (client and server) builds exactly the same paper and grading stays consistent.
import { LESSONS } from '../curriculum';
import type { Question } from '../questions';
import { dec, fmt, rand, pick, shuffle, isInt } from '../qutil';
import type { Exam, ExamQuestion } from './types';

/** Run fn with Math.random replaced by a seeded generator (mulberry32). */
function withSeed<T>(seed: number, fn: () => T): T {
  const real = Math.random;
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try { return fn(); } finally { Math.random = real; }
}

/** One question of a given dạng from a lesson (any level: basic, exam, tư duy). */
function ofKind(lessonId: string, kind: string): Question {
  const l = LESSONS.find((x) => x.id === lessonId);
  if (!l) throw new Error(`unknown lesson ${lessonId}`);
  for (let i = 0; i < 5000; i++) { const q = l.gen(); if (q.kind === kind) return q; }
  throw new Error(`${lessonId} never produced "${kind}"`);
}

type Pick = [lessonId: string, kind: string];
const label = (lessonId: string) => LESSONS.find((l) => l.id === lessonId)!.label;

function single([id, kind]: Pick, points: number, prefix = ''): ExamQuestion {
  const q = ofKind(id, kind);
  return { type: 'single', skill: label(id), content: prefix + q.question, choices: q.choices, correctChoices: [q.choices.indexOf(q.answer)], points, explanation: q.explanation };
}

/** "Đặt tính rồi tính: 658,3 + 96,28 = ?" → "658,3 + 96,28 = {}"; "… = ... ha" → "… = {} ha". */
const asBlank = (q: Question) => q.question
  .replace(/^(Đặt tính rồi tính|Điền số thích hợp|Tính nhẩm|Tính bằng cách thuận tiện|Tính giá trị biểu thức|Tính):\s*/, '')
  .replace(/= \?$/, '= {}').replace(/= \.\.\. /, '= {} ').replace(/^(Tìm x: .*)$/, '$1  →  x = {}');

function fill(title: string, skill: string, picks: Pick[], points: number): ExamQuestion {
  const qs = picks.map(([id, kind]) => ofKind(id, kind));
  const letters = 'abcdefgh';
  return {
    type: 'fill', skill, points,
    content: `${title}\n` + qs.map((q, i) => `${letters[i]}) ${asBlank(q)}`).join('\n'),
    blanks: qs.map((q) => q.answer),
    explanation: qs.map((q, i) => `${letters[i]}) ${q.explanation}`).join('\n'),
  };
}

// ── Câu 9: bài toán có lời văn, the kid fills in each line of the bài giải ──────────────────
type Written = () => { content: string; blanks: string[]; explanation: string };
const bg = (problem: string, lines: string[]) => `${problem}\n**Bài giải**\n${lines.join('\n')}`;

const WRITTEN: Written[] = [
  () => { // hình thang – thu hoạch – tiền bán
    let a = 0, b = 0, y = 0, S = 0;
    do { a = rand(20, 60); b = rand(10, a - 4); y = pick([12, 15, 6, 8, 5]); S = ((a + b) * ((a + b) / 2)) / 2; } while ((a + b) % 2 || !isInt(S) || (S * y) % 10);
    const h = (a + b) / 2, kg = (S * y) / 10, price = 1000 * rand(8, 15) + pick([0, 200, 500]);
    return {
      content: bg(`Một thửa ruộng hình thang có đáy lớn ${a} m, đáy bé ${b} m, chiều cao bằng trung bình cộng của hai đáy. Trung bình cứ 1 m² thu hoạch được ${dec(y, 1)} kg thóc.\na) Cả thửa ruộng thu hoạch được bao nhiêu tạ thóc?\nb) Bán hết số thóc với giá ${fmt(price)} đồng một ki-lô-gam thì được bao nhiêu tiền?`,
        ['Chiều cao thửa ruộng là: {} m', 'Diện tích thửa ruộng là: {} m²', 'Số thóc thu hoạch được là: {} kg = {} tạ', 'Số tiền bán thóc là: {} đồng']),
      blanks: [fmt(h), fmt(S), fmt(kg), dec(kg, 2), fmt(kg * price)],
      explanation: `Chiều cao = (${a} + ${b}) : 2 = ${fmt(h)} (m).\nDiện tích hình thang = (đáy lớn + đáy bé) × chiều cao : 2 = (${a} + ${b}) × ${fmt(h)} : 2 = ${fmt(S)} (m²).\nSố thóc = ${fmt(S)} × ${dec(y, 1)} = ${fmt(kg)} (kg); 1 tạ = 100 kg nên ${fmt(kg)} kg = ${dec(kg, 2)} tạ.\nSố tiền = ${fmt(kg)} × ${fmt(price)} = ${fmt(kg * price)} (đồng).`,
    };
  },
  () => { // mảnh đất hình chữ nhật, chiều rộng theo phân số → m², ha, chu vi
    const [p, q] = pick<[number, number]>([[2, 3], [3, 4], [3, 5], [4, 5], [1, 2], [2, 5]]), k = rand(2, 6), L = 50 * q * k, W = 50 * p * k;
    return {
      content: bg(`Một khu đất hình chữ nhật có chiều dài ${L} m, chiều rộng bằng ${p}/${q} chiều dài.\na) Tính diện tích khu đất bằng mét vuông, bằng héc-ta.\nb) Người ta rào xung quanh khu đất. Hỏi hàng rào dài bao nhiêu mét?`,
        ['Chiều rộng khu đất là: {} m', 'Diện tích khu đất là: {} m² = {} ha', 'Chu vi khu đất là: {} m']),
      blanks: [fmt(W), fmt(L * W), dec(L * W, 4), fmt(2 * (L + W))],
      explanation: `Chiều rộng = ${L} × ${p} : ${q} = ${fmt(W)} (m).\nDiện tích = ${L} × ${fmt(W)} = ${fmt(L * W)} (m²); 1 ha = 10 000 m² nên ${fmt(L * W)} m² = ${dec(L * W, 4)} ha.\nHàng rào dài bằng chu vi = (${L} + ${fmt(W)}) × 2 = ${fmt(2 * (L + W))} (m).`,
    };
  },
  () => { // ô tô – rút về đơn vị – thời gian
    const t1 = rand(2, 4), v = 5 * rand(9, 15), t2 = pick([15, 25, 35, 45, 55, 65]);
    return {
      content: bg(`Một ô tô trong ${t1} giờ đi được ${v * t1} km. Với vận tốc như vậy, ô tô đi quãng đường ${dec(v * t2, 1)} km thì hết bao nhiêu giờ?`,
        ['Mỗi giờ ô tô đi được là: {} km', 'Thời gian ô tô đi quãng đường đó là: {} giờ']),
      blanks: [fmt(v), dec(t2, 1)],
      explanation: `Rút về đơn vị: mỗi giờ ô tô đi ${v * t1} : ${t1} = ${fmt(v)} (km).\nThời gian = quãng đường : vận tốc = ${dec(v * t2, 1)} : ${fmt(v)} = ${dec(t2, 1)} (giờ).`,
    };
  },
  () => { // thành giếng – hình vành khăn
    const r = rand(5, 12), w = rand(2, 5), R = r + w;
    return {
      content: bg(`Miệng một cái giếng là hình tròn bán kính ${dec(r, 1)} m. Người ta xây thành giếng rộng ${dec(w, 1)} m bao quanh miệng giếng. Tính diện tích thành giếng (π = 3,14).`,
        ['Bán kính hình tròn lớn (cả thành giếng) là: {} m', 'Diện tích hình tròn lớn là: {} m²', 'Diện tích miệng giếng là: {} m²', 'Diện tích thành giếng là: {} m²']),
      blanks: [dec(R, 1), dec(314 * R * R, 4), dec(314 * r * r, 4), dec(314 * (R * R - r * r), 4)],
      explanation: `Thành giếng là phần giữa hai hình tròn. Bán kính hình tròn lớn = ${dec(r, 1)} + ${dec(w, 1)} = ${dec(R, 1)} (m).\nDiện tích hình tròn = bán kính × bán kính × 3,14.\nHình tròn lớn: ${dec(R, 1)} × ${dec(R, 1)} × 3,14 = ${dec(314 * R * R, 4)} (m²). Miệng giếng: ${dec(r, 1)} × ${dec(r, 1)} × 3,14 = ${dec(314 * r * r, 4)} (m²).\nThành giếng = ${dec(314 * R * R, 4)} − ${dec(314 * r * r, 4)} = ${dec(314 * (R * R - r * r), 4)} (m²).`,
    };
  },
  () => { // bánh xe – chu vi – quãng đường – số vòng
    const d = pick([50, 60, 65, 70, 75, 80]), n = pick([100, 200, 250, 500]), m = pick([2, 3, 4]);
    return {
      content: bg(`Bánh xe của một chiếc xe đạp có đường kính ${d} cm (π = 3,14).\na) Bánh xe lăn ${n} vòng thì xe đi được bao nhiêu mét?\nb) Muốn đi được quãng đường dài gấp ${m} lần như thế thì bánh xe phải lăn bao nhiêu vòng?`,
        ['Chu vi bánh xe là: {} cm', 'Lăn ' + n + ' vòng, xe đi được: {} m', 'Số vòng bánh xe phải lăn là: {} vòng']),
      blanks: [dec(314 * d, 2), dec(314 * d * n, 4), fmt(n * m)],
      explanation: `Chu vi bánh xe = đường kính × 3,14 = ${d} × 3,14 = ${dec(314 * d, 2)} (cm). Mỗi vòng lăn, xe đi đúng bằng chu vi bánh xe.\n${n} vòng: ${dec(314 * d, 2)} × ${n} = ${dec(314 * d * n, 2)} (cm) = ${dec(314 * d * n, 4)} m (1 m = 100 cm).\nQuãng đường gấp ${m} lần thì số vòng cũng gấp ${m} lần: ${n} × ${m} = ${fmt(n * m)} (vòng).`,
    };
  },
  () => { // mua hàng – số thập phân – tiền trả lại
    let a10 = 0, b10 = 0, x = 0, y = 0, ca = 0, cb = 0, paid = 0;
    do { a10 = pick([15, 25, 12, 35]); b10 = pick([5, 15, 25]); x = 1000 * rand(20, 60); y = 1000 * rand(40, 90); ca = (a10 * x) / 10; cb = (b10 * y) / 10; paid = pick([200000, 500000]); } while (ca + cb >= paid);
    return {
      content: bg(`Mẹ mua ${dec(a10, 1)} kg táo, giá ${fmt(x)} đồng một ki-lô-gam, và ${dec(b10, 1)} kg nho, giá ${fmt(y)} đồng một ki-lô-gam. Mẹ đưa cô bán hàng ${fmt(paid)} đồng. Hỏi cô bán hàng phải trả lại mẹ bao nhiêu tiền?`,
        ['Số tiền mua táo là: {} đồng', 'Số tiền mua nho là: {} đồng', 'Cô bán hàng phải trả lại mẹ: {} đồng']),
      blanks: [fmt(ca), fmt(cb), fmt(paid - ca - cb)],
      explanation: `Tiền táo = ${dec(a10, 1)} × ${fmt(x)} = ${fmt(ca)} (đồng).\nTiền nho = ${dec(b10, 1)} × ${fmt(y)} = ${fmt(cb)} (đồng).\nTiền trả lại = ${fmt(paid)} − ${fmt(ca)} − ${fmt(cb)} = ${fmt(paid - ca - cb)} (đồng).`,
    };
  },
  () => { // tấm bìa hình chữ nhật cắt tam giác
    let L = 0, W = 0;
    do { L = rand(12, 40); W = rand(8, L - 2); } while ((L * W) % 2);
    const h = rand(3, W - 2), S = L * W, T = (L * h) / 2;
    if (!isInt(T)) return WRITTEN[0]();
    return {
      content: bg(`Một tấm bìa hình chữ nhật dài ${L} cm, rộng ${W} cm. Bạn Lan cắt ra một hình tam giác có đáy là chiều dài tấm bìa và chiều cao ${h} cm. Tính diện tích phần bìa còn lại.`,
        ['Diện tích tấm bìa là: {} cm²', 'Diện tích hình tam giác là: {} cm²', 'Diện tích phần bìa còn lại là: {} cm²']),
      blanks: [fmt(S), fmt(T), fmt(S - T)],
      explanation: `Diện tích tấm bìa = ${L} × ${W} = ${fmt(S)} (cm²).\nDiện tích tam giác = đáy × chiều cao : 2 = ${L} × ${h} : 2 = ${fmt(T)} (cm²).\nPhần còn lại = ${fmt(S)} − ${fmt(T)} = ${fmt(S - T)} (cm²).`,
    };
  },
  () => { // chia vào chai – phép chia có dư
    const c = pick([50, 75, 125, 150]), n = rand(10, 30), r = 25 * rand(1, c / 25 - 1), A = c * n + r;
    return {
      content: bg(`Có ${dec(A, 2)} lít nước mắm, rót vào các chai, mỗi chai chứa ${dec(c, 2)} lít. Hỏi rót được nhiều nhất bao nhiêu chai đầy, còn thừa bao nhiêu lít, và cần ít nhất bao nhiêu chai để chứa hết số nước mắm?`,
        ['Số chai rót đầy được là: {} chai, còn thừa: {} lít', 'Số chai cần ít nhất là: {} chai']),
      blanks: [fmt(n), dec(r, 2), fmt(n + 1)],
      explanation: `Lấy ${dec(A, 2)} : ${dec(c, 2)} = ${fmt(n)} (dư ${dec(r, 2)}): rót đầy được ${fmt(n)} chai, còn thừa ${dec(r, 2)} lít (kiểm tra: ${dec(c, 2)} × ${fmt(n)} + ${dec(r, 2)} = ${dec(A, 2)}).\nPhần thừa vẫn cần thêm 1 chai nữa nên cần ít nhất ${fmt(n)} + 1 = ${fmt(n + 1)} (chai).`,
    };
  },
  () => { // vườn hình vuông có bồn hoa hình tròn
    const a = rand(8, 20), r = rand(2, Math.floor(a / 2) - 1), S = a * a, C = 314 * r * r;
    return {
      content: bg(`Một mảnh vườn hình vuông có cạnh ${a} m. Ở giữa vườn người ta xây một bồn hoa hình tròn bán kính ${r} m. Tính diện tích phần vườn còn lại (π = 3,14).`,
        ['Diện tích mảnh vườn là: {} m²', 'Diện tích bồn hoa là: {} m²', 'Diện tích phần vườn còn lại là: {} m²']),
      blanks: [fmt(S), dec(C, 2), dec(100 * S - C, 2)],
      explanation: `Diện tích hình vuông = cạnh × cạnh = ${a} × ${a} = ${fmt(S)} (m²).\nDiện tích bồn hoa = ${r} × ${r} × 3,14 = ${dec(C, 2)} (m²).\nPhần còn lại = ${fmt(S)} − ${dec(C, 2)} = ${dec(100 * S - C, 2)} (m²).`,
    };
  },
  () => { // tổng – hiệu với số thập phân
    const small = rand(150, 600), d = rand(15, 120), big = small + d, S = small + big;
    return {
      content: bg(`Hai bao gạo cân nặng tất cả ${dec(S, 1)} kg. Bao thứ nhất nặng hơn bao thứ hai ${dec(d, 1)} kg. Hỏi mỗi bao cân nặng bao nhiêu ki-lô-gam?`,
        ['Bao thứ nhất cân nặng là: {} kg', 'Bao thứ hai cân nặng là: {} kg']),
      blanks: [dec(big, 1), dec(small, 1)],
      explanation: `Bài toán tổng – hiệu: số lớn = (tổng + hiệu) : 2.\nBao thứ nhất = (${dec(S, 1)} + ${dec(d, 1)}) : 2 = ${dec(big, 1)} (kg).\nBao thứ hai = ${dec(big, 1)} − ${dec(d, 1)} = ${dec(small, 1)} (kg).`,
    };
  },
];

// ── Phần I pools (one pick per paper from each) ────────────────────────────────────────────
const TN: Pick[][] = [
  [['hk1-so-thap-phan', 'Viết số thập phân có hàng vắng (chữ số 0)'], ['hk1-so-thap-phan', 'Giá trị của chữ số trong số thập phân'], ['hk1-so-thap-phan', 'Hàng của chữ số trong số thập phân'], ['hk1-so-thap-phan', 'Dời dấu phẩy – tìm số ban đầu'], ['hk1-so-thap-phan', 'Hỗn số, phân số thập phân ra số thập phân (có chữ số 0)']],
  [['hk1-so-sanh-lam-tron-stp', 'So sánh số đo khối lượng viết ở hai dạng'], ['hk1-so-sanh-lam-tron-stp', 'Làm tròn đến hàng nào?'], ['hk1-so-sanh-lam-tron-stp', 'Sắp xếp số thập phân có số chữ số khác nhau'], ['hk1-so-sanh-lam-tron-stp', 'Làm tròn số thập phân (điền số)']],
  [['hk1-dien-tich-ha', 'Viết số đo hai đơn vị diện tích dưới dạng số thập phân'], ['hk1-dien-tich-ha', 'So sánh số đo diện tích viết ở hai dạng'], ['hk1-don-vi-do', 'Viết số đo hai đơn vị dưới dạng số thập phân (có chữ số 0)'], ['hk1-dien-tich-ha', 'Đổi đơn vị diện tích: đơn vị bé ra số thập phân']],
  [['hk1-nhan-stp', 'Nhân nhẩm với 10; 100; 1 000 hoặc 0,1; 0,01; 0,001'], ['hk1-chia-stp', 'Chia nhẩm cho 0,1; 0,01; 0,5; 0,25'], ['hk1-on-tap-phan-so', 'Tính với hỗn số'], ['kn-on-tap-so-tu-nhien', 'Giá trị biểu thức có ngoặc'], ['hk1-on-tap-phan-so', 'Viết phân số thành phân số thập phân']],
  [['hk2-hinh-tron', 'Chu vi hình tròn khi biết đường kính (mặt bàn, bánh xe)'], ['hk1-hinh-tam-giac', 'Diện tích tam giác: đáy và chiều cao khác đơn vị'], ['hk1-hinh-thang', 'Diện tích hình thang: hai đáy khác đơn vị'], ['hk2-hinh-tron', 'Diện tích hình tròn khi biết chu vi'], ['hk1-hinh-tam-giac', 'Diện tích tam giác vuông (số thập phân)'], ['hk1-hinh-thang', 'Tìm chiều cao hình thang khi biết diện tích']],
  [['hk1-bai-toan-tong-hop', 'Rút về đơn vị: chia đều rồi tìm số mới (số thập phân)'], ['hk1-on-tap-phan-so', 'Tư duy: phân số của phần còn lại'], ['hk1-hinh-tam-giac', 'Tư duy: phần còn lại sau khi làm luống hoa tam giác'], ['hk1-so-sanh-lam-tron-stp', 'Tư duy: tìm chữ số khi biết kết quả làm tròn'], ['hk1-cong-tru-stp', 'Tư duy: "ít hơn" – còn phải làm bao nhiêu'], ['hk1-hinh-thang', 'Tư duy: đáy bé và chiều cao tính từ đáy lớn']],
];
const MUL: Pick[] = [['hk1-nhan-stp', 'Đặt tính: nhân số thập phân với số có hai chữ số'], ['hk1-nhan-stp', 'Đặt tính: nhân hai số thập phân']];
const DIV: Pick[] = [['hk1-chia-stp', 'Đặt tính: chia số tự nhiên cho số thập phân'], ['hk1-chia-stp', 'Đặt tính: chia số thập phân cho số thập phân'], ['hk1-chia-stp', 'Đặt tính: chia số thập phân cho số tự nhiên (thương có chữ số 0)']];
const CONV: Pick[] = [
  ['hk1-dien-tich-ha', 'Đổi đơn vị diện tích: số thập phân ra đơn vị bé'], ['hk1-dien-tich-ha', 'Viết số đo hai đơn vị diện tích dưới dạng số thập phân'],
  ['hk1-don-vi-do', 'Viết số đo hai đơn vị dưới dạng số thập phân (có chữ số 0)'], ['hk1-dien-tich-ha', 'Đổi đơn vị diện tích: đơn vị bé ra số thập phân'], ['hk1-don-vi-do', 'Đổi số thập phân ra đơn vị bé hơn'],
];
const SMART: Pick[] = [['hk1-nhan-stp', 'Tính thuận tiện: a × c + b × c (số thập phân)'], ['hk1-cong-tru-stp', 'Tính thuận tiện: tổng, hiệu số thập phân'], ['hk1-nhan-stp', 'Tính thuận tiện: 0,25 × 4; 2,5 × 4; 0,125 × 8'], ['kn-on-tap-so-tu-nhien', 'Tính thuận tiện: a × b + c × a (số tự nhiên)']];
const FINDX: Pick[] = [['hk1-chia-stp', 'Tìm x: x × a = b; x : a = b (số thập phân)'], ['hk1-cong-tru-stp', 'Tìm x (cộng, trừ số thập phân – mức đề thi)']];

export const SKILL_WRITTEN = 'Giải bài toán có lời văn';
export const SKILL_COLUMNS = 'Đặt tính rồi tính (số thập phân)';
export const SKILL_CONVERT = 'Điền số thích hợp (đổi đơn vị)';
export const SKILL_SMART = 'Tính thuận tiện, tìm x';

/** Paper n. Variant 0 is the original; each redo (variant 1, 2…) keeps every question's dạng but draws new numbers. */
export function paper(n: number, variant = 0): Exam {
  return withSeed(5100 + n * 7919 + variant * 104_729, () => {
    const questions: ExamQuestion[] = TN.map((pool, i) => single(pool[(n + i) % pool.length], 0.5, i === 0 ? '**PHẦN I. TRẮC NGHIỆM** — khoanh vào chữ đặt trước câu trả lời đúng.\n' : ''));
    questions.push(fill('**PHẦN II. TỰ LUẬN**\n**Đặt tính rồi tính:**', SKILL_COLUMNS, [
      ['hk1-cong-tru-stp', 'Đặt tính: cộng số thập phân (số chữ số thập phân khác nhau)'],
      ['hk1-cong-tru-stp', 'Đặt tính: trừ số thập phân (thêm chữ số 0)'],
      MUL[n % MUL.length], DIV[n % DIV.length],
    ], 2));
    questions.push(fill('**Điền số thích hợp vào chỗ chấm:**', SKILL_CONVERT, shuffle(CONV).slice(0, 4), 2));
    const w = WRITTEN[(n - 1) % WRITTEN.length]();
    questions.push({ type: 'fill', skill: SKILL_WRITTEN, content: w.content, blanks: w.blanks, points: 2, explanation: w.explanation });
    questions.push(fill('**a) Tính bằng cách thuận tiện. b) Tìm x.**', SKILL_SMART, [SMART[n % SMART.length], FINDX[n % FINDX.length]], 1));

    const skills: { label: string; count: number }[] = [];
    for (const q of questions) {
      const last = skills[skills.length - 1];
      if (last?.label === q.skill) last.count++; else skills.push({ label: q.skill, count: 1 });
    }
    return {
      id: `toan5-ck1-de${n}`, title: `Toán 5 – Cuối học kì 1 – Đề ${n}`, grade: 5, durationMinutes: 40,
      group: 'Thi học kì 1 · Kết nối tri thức', scored: true, skills, questions,
    };
  });
}

export const TOAN5_CK1: Exam[] = Array.from({ length: 10 }, (_, i) => paper(i + 1));
