// Tư duy nhiều bước: word problems that need careful reading and 2–3 steps, one set per lesson.
// Each one names its dạng ("Tư duy: …"), explains every step, and offers the typical wrong
// answers (the slip a kid makes when skipping a step or misreading "ít hơn", "còn lại", "không").
import type { Question } from './questions';
import { fmt, dec, numQ, strQ, fracQ, decQ, pctQ, rand, pick, shuffle, gcd, lcm, longFirst, steps, dur, clock, isInt, coprime } from './qutil';

type Tpl = [kind: string, gen: () => Question];

const B = steps;
const hm = clock;
/** Distinct wrong clock times, never equal to the answer. */
const wrongTimes = (ans: number, cands: number[]) => [...new Set(cands.filter((t) => t !== ans && t > 0))].map(hm);

export const TU_DUY: Record<string, Tpl[]> = {
  'kn-on-tap-so-tu-nhien': [
    ['Tư duy: ba khối lớp – "nhiều hơn", "ít hơn"', () => {
      const k3 = rand(80, 150), d1 = rand(5, 30), d2 = rand(3, 20), k4 = k3 + d1, k5 = k4 - d2, total = k3 + k4 + k5;
      return numQ(
        `Khối lớp Ba có ${k3} học sinh. Khối lớp Bốn nhiều hơn khối lớp Ba ${d1} học sinh. Khối lớp Năm ÍT HƠN khối lớp Bốn ${d2} học sinh. Hỏi cả ba khối có bao nhiêu học sinh?`,
        total,
        B(`Khối Bốn: ${k3} + ${d1} = ${k4} học sinh.`, `Khối Năm: ${k4} − ${d2} = ${k5} học sinh.`, `Cả ba khối: ${k3} + ${k4} + ${k5} = ${total} học sinh.`),
        [k3 + k4 + (k4 + d2), k3 + k4, 3 * k3 + d1 - d2 + 1],
      );
    }],
    ['Tư duy: tìm hai số khi biết tổng và hiệu', () => {
      const small = rand(40, 400), d = 2 * rand(5, 50), big = small + d, S = big + small;
      return numQ(
        `Hai thùng có tất cả ${S} lít dầu. Thùng thứ nhất nhiều hơn thùng thứ hai ${d} lít. Hỏi thùng thứ nhất có bao nhiêu lít dầu?`,
        big,
        B(`Số lớn = (tổng + hiệu) : 2.`, `Thùng thứ nhất: (${S} + ${d}) : 2 = ${big} lít (thử lại: thùng thứ hai ${S} − ${big} = ${small} lít, hơn kém ${d} lít).`),
        [small, S / 2, S - d],
      );
    }],
    ['Tư duy: đi chợ – còn lại bao nhiêu tiền', () => {
      const a = rand(2, 5), x = 1000 * rand(15, 30), b = rand(2, 4), y = 1000 * rand(20, 45), N = pick([200000, 300000, 500000]), spent = a * x + b * y;
      if (spent >= N) return TU_DUY['kn-on-tap-so-tu-nhien'][0][1]();
      return numQ(
        `Mẹ mang ${fmt(N)} đồng đi chợ. Mẹ mua ${a} kg gạo, mỗi ki-lô-gam giá ${fmt(x)} đồng, và ${b} chai dầu ăn, mỗi chai giá ${fmt(y)} đồng. Hỏi mẹ còn lại bao nhiêu tiền?`,
        N - spent,
        B(`Tiền gạo: ${a} × ${fmt(x)} = ${fmt(a * x)} đồng.`, `Tiền dầu ăn: ${b} × ${fmt(y)} = ${fmt(b * y)} đồng.`, `Còn lại: ${fmt(N)} − ${fmt(a * x)} − ${fmt(b * y)} = ${fmt(N - spent)} đồng.`),
        [N - a * x, N - b * y, spent],
      );
    }],
  ],
  'kn-hon-so-phan-so': [
    ['Tư duy: cộng hỗn số với phân số', () => {
      const b = pick([3, 4, 5, 6, 8]), w = rand(1, 5), a = coprime(b), c = rand(b + 1, 3 * b), n = w * b + a, t = n + c;
      const mix = (x: number) => { const g = gcd(x % b, b); return x % b === 0 ? `${x / b}` : `${Math.floor(x / b)} ${(x % b) / g}/${b / g}`; };
      return strQ(
        `Can thứ nhất có ${w} ${a}/${b} lít nước. Can thứ hai có ${c}/${b} lít nước. Hỏi cả hai can có bao nhiêu lít nước? (viết kết quả dạng hỗn số hoặc số tự nhiên)`,
        mix(t), [mix(t + b), mix(w + a + c), `${w} ${a + c}/${b}`, mix(t - b)].filter((x) => x !== mix(t)),
        B(`Đổi hỗn số ra phân số: ${w} ${a}/${b} = (${w} × ${b} + ${a})/${b} = ${n}/${b}.`, `Cộng hai phân số cùng mẫu: ${n}/${b} + ${c}/${b} = ${t}/${b}.`, `Đổi ra hỗn số (rút gọn nếu được): ${t} : ${b} = ${Math.floor(t / b)} dư ${t % b} → ${mix(t)} lít.`),
      );
    }],
    ['Tư duy: cắt dây — thương là phần nguyên, số dư là phần thừa', () => {
      const b = pick([4, 5, 6, 7, 8]), w = rand(3, 12), a = coprime(b), n = w * b + a;
      return strQ(
        `Một sợi dây dài ${n}/${b} m. Cắt thành các đoạn dài 1 m. Hỏi cắt được nhiều nhất bao nhiêu đoạn và còn thừa bao nhiêu mét?`,
        `${w} đoạn, thừa ${a}/${b} m`, [`${w + 1} đoạn, thừa ${a}/${b} m`, `${a} đoạn, thừa ${w}/${b} m`, `${w} đoạn, thừa ${b - a}/${b} m`, `${n} đoạn, thừa 0 m`],
        B(`Viết ${n}/${b} thành hỗn số: ${n} : ${b} = ${w} dư ${a}, nên ${n}/${b} m = ${w} ${a}/${b} m.`, `Phần nguyên ${w} là số đoạn 1 m cắt được; phần phân số ${a}/${b} m là đoạn còn thừa (ngắn hơn 1 m).`),
      );
    }],
    ['Tư duy: hỗn số – dùng bớt rồi còn lại', () => {
      const b = pick([3, 4, 5, 6, 8]), w = rand(3, 7), a = coprime(b), n = w * b + a, c = rand(b + 1, n - b), t = n - c;
      const mix = (v: number) => { const g = gcd(v % b, b); return v % b === 0 ? `${v / b}` : `${Math.floor(v / b) || ''} ${(v % b) / g}/${b / g}`.trim(); };
      return strQ(
        `Một bình có ${w} ${a}/${b} lít nước. Bạn Nam rót ra ${c}/${b} lít để tưới cây. Hỏi trong bình còn lại bao nhiêu lít nước? (viết dạng hỗn số hoặc phân số tối giản)`,
        mix(t), [mix(t + 2 * c), mix(Math.abs(w * b - c) + a + b), mix(t - b), mix(t + b)].filter((x) => x !== mix(t)),
        B(`Đổi hỗn số ra phân số: ${w} ${a}/${b} = (${w} × ${b} + ${a})/${b} = ${n}/${b} lít.`, `Còn lại: ${n}/${b} − ${c}/${b} = ${t}/${b} lít.`, `Đổi ra hỗn số (rút gọn nếu được): ${mix(t)} lít.`),
      );
    }],
  ],
  'kn-doi-don-vi-nham': [
    ['Tư duy: đổi ra đơn vị bé rồi chia 100', () => {
      const m = rand(2, 9), c = rand(1, 99), total = m * 100 + c; // cm
      return decQ(
        `Một cuộn dây dài ${m} m ${c} cm được cắt thành 100 đoạn dài bằng nhau. Hỏi mỗi đoạn dài bao nhiêu xăng-ti-mét?`,
        total, 2,
        B(`Đổi ra xăng-ti-mét: ${m} m ${c} cm = ${m} × 100 + ${c} = ${fmt(total)} cm.`, `Mỗi đoạn: ${fmt(total)} : 100 = ${dec(total, 2)} cm (dời dấu phẩy sang trái 2 chữ số).`),
        [total * 10, total * 100, (m * 10 + c) * 10, total + 100],
      );
    }],
    ['Tư duy: nhân 100 rồi đổi ra đơn vị lớn', () => {
      const g = rand(105, 995); // one pack in grams
      return decQ(
        `Mỗi gói đường nặng ${fmt(g)} g. Hỏi 100 gói như thế nặng bao nhiêu ki-lô-gam?`,
        g, 1,
        B(`100 gói nặng: ${fmt(g)} × 100 = ${fmt(g * 100)} g.`, `Đổi ra ki-lô-gam: 1 kg = 1 000 g nên ${fmt(g * 100)} g = ${fmt(g * 100)} : 1 000 = ${dec(g, 1)} kg.`),
        [g * 10, g * 100, g / 10 >= 1 ? Math.round(g / 10) : g + 1, g * 1000],
      );
    }],
    ['Tư duy: đổi tạ ra ki-lô-gam rồi chia túi', () => {
      const per = pick([2, 4, 5, 10, 25]), bags = rand(8, 60), total = per * bags, ta = Math.floor(total / 100), kg = total % 100;
      if (ta === 0 || kg === 0) return TU_DUY['kn-doi-don-vi-nham'][0][1]();
      return numQ(
        `Một bao gạo nặng ${ta} tạ ${kg} kg. Người ta chia đều số gạo đó vào các túi, mỗi túi ${per} kg. Hỏi được bao nhiêu túi gạo?`,
        bags,
        B(`Đổi ra ki-lô-gam: ${ta} tạ ${kg} kg = ${ta} × 100 + ${kg} = ${total} kg (1 tạ = 100 kg).`, `Số túi: ${total} : ${per} = ${bags} túi.`),
        [Math.round((ta * 10 + kg) / per), Math.round((ta + kg) / per) || bags + 2, bags * 10],
      );
    }],
  ],
  'kn-nhan-chia-nham': [
    ['Tư duy: × 1 000 rồi chia 10', () => {
      const g = pick([125, 25, 75, 35, 45, 65, 15, 175, 225]); // one bag = g/1000 kg
      return decQ(
        `Mỗi gói kẹo nặng ${dec(g, 3)} kg. Người ta xếp 1 000 gói kẹo đều vào 10 thùng. Hỏi mỗi thùng nặng bao nhiêu ki-lô-gam kẹo?`,
        g, 1,
        B(`1 000 gói nặng: ${dec(g, 3)} × 1 000 = ${fmt(g)} kg (dời phẩy sang phải 3 chữ số).`, `Mỗi thùng: ${fmt(g)} : 10 = ${dec(g, 1)} kg (dời phẩy sang trái 1 chữ số).`),
        [g * 10, g * 100, Math.round(g / 10) || g + 10],
      );
    }],
    ['Tư duy: × 100 rồi lấy 0,1 để giảm giá', () => {
      const price = 500 * rand(9, 39), total = price * 100, off = total / 10, ans = total - off;
      return numQ(
        `Một quyển vở giá ${fmt(price)} đồng. Cô giáo mua 100 quyển và được giảm 0,1 tổng số tiền. Hỏi cô giáo phải trả bao nhiêu tiền?`,
        ans,
        B(`Tiền 100 quyển: ${fmt(price)} × 100 = ${fmt(total)} đồng.`, `Số tiền được giảm: ${fmt(total)} × 0,1 = ${fmt(off)} đồng (dời phẩy sang trái 1 chữ số).`, `Phải trả: ${fmt(total)} − ${fmt(off)} = ${fmt(ans)} đồng.`),
        [off, total, total - price, total + off],
      );
    }],
    ['Tư duy: gói – hộp – thùng (nhân nhẩm 10, 100)', () => {
      const g = rand(12, 95);
      return numQ(
        `Mỗi gói kẹo nặng ${g} g. Mỗi hộp có 10 gói, mỗi thùng có 100 hộp. Hỏi một thùng kẹo nặng bao nhiêu ki-lô-gam? (không tính vỏ hộp, vỏ thùng)`,
        g,
        B(`Một hộp: ${g} × 10 = ${g * 10} g.`, `Một thùng: ${g * 10} × 100 = ${fmt(g * 1000)} g.`, `Đổi ra ki-lô-gam (chia 1 000): ${fmt(g * 1000)} g = ${g} kg.`),
        [g * 10, g * 100, g * 1000],
      );
    }],
  ],
  'hk1-on-tap-phan-so': [
    ['Tư duy: phân số của phần còn lại', () => {
      const b = pick([3, 4, 5]), a = coprime(b), d = pick([2, 3, 4]), c = coprime(d), k = rand(2, 6);
      const N = b * d * k, day1 = (N * a) / b, left1 = N - day1, day2 = (left1 * c) / d, left = left1 - day2;
      return numQ(
        `Một cửa hàng có ${N} kg gạo. Ngày đầu bán ${a}/${b} số gạo, ngày thứ hai bán ${c}/${d} số gạo còn lại. Hỏi cửa hàng còn lại bao nhiêu ki-lô-gam gạo?`,
        left,
        B(`Ngày đầu bán: ${N} × ${a}/${b} = ${day1} kg, còn ${N} − ${day1} = ${left1} kg.`,
          `Ngày thứ hai bán ${c}/${d} của số gạo CÒN LẠI: ${left1} × ${c}/${d} = ${day2} kg.`,
          `Còn lại: ${left1} − ${day2} = ${left} kg.`),
        [N - day1 - (N * c) / d, left1, day2],
      );
    }],
    ['Tư duy: hai ngày đọc sách – còn bao nhiêu trang', () => {
      let b = 0, d = 0, a = 0, c = 0;
      do { b = rand(3, 6); d = rand(3, 6); a = coprime(b); c = coprime(d); } while (b === d || a * d + c * b >= b * d);
      const N = lcm(b, d) * rand(2, 6), r1 = (N * a) / b, r2 = (N * c) / d, left = N - r1 - r2;
      return numQ(
        `Bạn An đọc một quyển truyện dày ${N} trang. Ngày thứ nhất An đọc ${a}/${b} quyển truyện, ngày thứ hai đọc ${c}/${d} quyển truyện. Hỏi An còn bao nhiêu trang chưa đọc?`,
        left,
        B(`Ngày thứ nhất đọc: ${N} × ${a}/${b} = ${r1} trang.`, `Ngày thứ hai đọc: ${N} × ${c}/${d} = ${r2} trang.`, `Chưa đọc: ${N} − ${r1} − ${r2} = ${left} trang.`),
        [r1 + r2, N - r1, N - r2],
      );
    }],
    ['Tư duy: còn lại mấy phần', () => {
      const [b, d] = pick([[3, 4], [3, 5], [4, 5], [2, 5], [3, 7], [4, 7], [5, 6]]), a = rand(1, b - 1), c = rand(1, d - 1), L = b * d, used = a * d + c * b;
      if (used >= L) return TU_DUY['hk1-on-tap-phan-so'][0][1]();
      return fracQ(
        `Một đội công nhân sửa đường. Tuần thứ nhất sửa được ${a}/${b} quãng đường, tuần thứ hai sửa được ${c}/${d} quãng đường. Hỏi còn lại mấy phần quãng đường chưa sửa?`,
        L - used, L,
        B(`Hai tuần sửa được: ${a}/${b} + ${c}/${d} = ${a * d}/${L} + ${c * b}/${L} = ${used}/${L} quãng đường.`, `Coi cả quãng đường là 1 = ${L}/${L}; còn lại: ${L}/${L} − ${used}/${L} = ${L - used}/${L} quãng đường.`),
        [[used, L], [L - a - c, L], [1, b + d - a - c]],
      );
    }],
  ],

  'hk1-so-thap-phan': [
    ['Tư duy: lập số thập phân từ điều kiện', () => {
      const [label, ip] = pick<[string, number]>([['số lớn nhất có một chữ số', 9], ['số bé nhất có hai chữ số', 10], ['số chẵn lớn nhất có một chữ số', 8], ['số lẻ bé nhất có hai chữ số', 11]]);
      const t = rand(1, 3), h = 2 * t, th = t + h, ans = `${ip},${t}${h}${th}`;
      return strQ(
        `Tìm số thập phân có: phần nguyên là ${label}; chữ số hàng phần mười là ${t}; chữ số hàng phần trăm gấp đôi chữ số hàng phần mười; chữ số hàng phần nghìn bằng tổng hai chữ số hàng phần mười và hàng phần trăm.`,
        ans,
        [`${ip},${h}${t}${th}`, `${ip},${t}${th}${h}`, `${ip === 9 ? 10 : ip === 10 ? 9 : ip === 8 ? 9 : 10},${t}${h}${th}`, `${ip},${t}${h}${h + 1}`],
        B(`Phần nguyên: ${label} là ${ip}.`, `Phần mười: ${t}; phần trăm: ${t} × 2 = ${h}; phần nghìn: ${t} + ${h} = ${th}.`, `Ghép lại: ${ans}.`),
      );
    }],
    ['Tư duy: số thập phân lớn nhất, bé nhất từ các chữ số', () => {
      const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), big = Math.random() < 0.5;
      const s = [...ds].sort((x, y) => (big ? y - x : x - y)), ans = `${s[0]},${s[1]}${s[2]}`;
      return strQ(
        `Dùng cả ba chữ số ${ds.join('; ')} (mỗi chữ số dùng đúng một lần), hãy viết số thập phân ${big ? 'LỚN' : 'BÉ'} nhất có phần nguyên gồm một chữ số.`,
        ans,
        [`${s[0]},${s[2]}${s[1]}`, `${s[1]},${s[0]}${s[2]}`, `${s[2]},${s[1]}${s[0]}`, `${s[1]},${s[2]}${s[0]}`],
        B(`Phần nguyên chỉ có một chữ số, muốn số ${big ? 'lớn' : 'bé'} nhất thì phần nguyên là chữ số ${big ? 'lớn' : 'bé'} nhất: ${s[0]}.`,
          `Hai chữ số còn lại xếp ${big ? 'giảm dần' : 'tăng dần'} ở phần thập phân: ${s[1]}${s[2]}.`, `Số cần tìm: ${ans}.`),
      );
    }],
    ['Tư duy: lập số thập phân lớn nhất', () => {
      const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort((x, y) => y - x), [a, b, c] = ds;
      return strQ(
        `Từ ba chữ số ${shuffle(ds).join('; ')}, hãy lập số thập phân LỚN NHẤT có đủ ba chữ số đó (mỗi chữ số dùng một lần) và phần thập phân có hai chữ số.`,
        `${a},${b}${c}`, [`${c},${b}${a}`, `${a}${b},${c}`, `${a},${c}${b}`, `${b},${a}${c}`],
        B(`Phần thập phân có hai chữ số nên phần nguyên chỉ có một chữ số. Muốn số lớn nhất thì phần nguyên lớn nhất: chọn ${a}.`, `Hai chữ số còn lại xếp từ lớn đến bé sau dấu phẩy: ${b}${c}. Số cần lập: ${a},${b}${c}.`),
      );
    }],
  ],

  'hk1-so-sanh-lam-tron-stp': [
    ['Tư duy: đếm số thập phân nằm giữa hai số', () => {
      const A = rand(1, 20), t = rand(0, 7), g = pick([1, 2]), count = 10 * g - 1;
      return numQ(
        `Có bao nhiêu số thập phân có đúng hai chữ số ở phần thập phân, lớn hơn ${A},${t} và bé hơn ${A},${t + g}?`,
        count,
        B(`Viết thêm chữ số 0 cho cùng hai chữ số thập phân: ${A},${t} = ${A},${t}0 và ${A},${t + g} = ${A},${t + g}0.`,
          `Các số cần tìm: ${A},${t}1; ${A},${t}2; …; ${A},${t + g - 1}9.`,
          `Phần thập phân chạy từ ${t * 10 + 1} đến ${(t + g) * 10 - 1}: có ${(t + g) * 10 - 1} − ${t * 10 + 1} + 1 = ${count} số.`),
        [count + 1, count - 1, g, 10 * g + 1],
      );
    }],
    ['Tư duy: tìm chữ số khi biết kết quả làm tròn', () => {
      const A = rand(1, 30), d = rand(0, 9), x = d >= 5 ? rand(0, 8) : rand(0, 9), t = d >= 5 ? x + 1 : x;
      return strQ(
        `Số ${A},□${d} khi làm tròn đến hàng phần mười thì được ${A},${t}. Chữ số trong ô vuông là:`,
        String(x),
        [...new Set([t, x + 1, x - 1, x + 2, x - 2, x + 3, x - 3])].filter((v) => v >= 0 && v <= 9 && v !== x).slice(0, 3).map(String),
        B(`Làm tròn đến hàng phần mười thì xét chữ số hàng phần trăm: ${d} ${d >= 5 ? '≥ 5 nên làm tròn LÊN (chữ số hàng phần mười tăng thêm 1)' : '< 5 nên GIỮ NGUYÊN chữ số hàng phần mười'}.`,
          d >= 5 ? `Kết quả có hàng phần mười là ${t} nên chữ số ban đầu là ${t} − 1 = ${x}.` : `Kết quả có hàng phần mười là ${t} nên chữ số ban đầu cũng là ${x}.`,
          `Thử lại: ${A},${x}${d} làm tròn được ${A},${t}.`),
      );
    }],
    ['Tư duy: ai nhảy xa thứ nhì', () => {
      const base = rand(2, 3), names = shuffle(['An', 'Bình', 'Chi', 'Dũng']);
      const vals = shuffle([...new Set([rand(1, 9) * 100, rand(10, 99) * 10, rand(100, 999), rand(1, 9) * 100 + rand(1, 9) * 10])]).slice(0, 4);
      if (vals.length < 4) return TU_DUY['hk1-so-sanh-lam-tron-stp'][0][1]();
      const show = (v: number) => dec(base * 1000 + v, 3), sorted = [...vals].sort((x, y) => y - x), second = names[vals.indexOf(sorted[1])];
      return strQ(
        `Kết quả nhảy xa của bốn bạn: ${names.map((n, i) => `${n} ${show(vals[i])} m`).join('; ')}. Bạn nào nhảy xa THỨ NHÌ (xa thứ hai)?`,
        second, names,
        B(`Phần nguyên đều là ${base}; viết thêm chữ số 0 cho đủ ba chữ số thập phân: ${vals.map((v) => `${base},${String(v).padStart(3, '0')}`).join('; ')}.`, `Xếp từ lớn đến bé: ${sorted.map(show).join(' > ')}. Xa thứ nhì là ${show(sorted[1])} m — bạn ${second}.`),
      );
    }],
  ],

  'hk1-cong-tru-stp': [
    ['Tư duy: ba thùng – tìm thùng thứ ba', () => {
      const a = rand(100, 300), dd = rand(11, 80), t2 = a + dd, t3 = rand(80, 300), S = a + t2 + t3;
      return decQ(
        `Ba thùng có tổng cộng ${dec(S, 1)} lít dầu. Thùng thứ nhất có ${dec(a, 1)} lít, thùng thứ hai nhiều hơn thùng thứ nhất ${dec(dd, 1)} lít. Hỏi thùng thứ ba có bao nhiêu lít dầu?`,
        t3, 1,
        B(`Thùng thứ hai: ${dec(a, 1)} + ${dec(dd, 1)} = ${dec(t2, 1)} lít.`, `Hai thùng đầu có: ${dec(a, 1)} + ${dec(t2, 1)} = ${dec(a + t2, 1)} lít.`, `Thùng thứ ba: ${dec(S, 1)} − ${dec(a + t2, 1)} = ${dec(t3, 1)} lít.`),
        [S - a - dd, S - 2 * a, t3 + dd],
      );
    }],
    ['Tư duy: "ít hơn" – còn phải làm bao nhiêu', () => {
      const S = rand(200, 400), d1 = rand(40, 90), dd = rand(5, 30), d2 = d1 - dd, left = S - d1 - d2;
      return decQ(
        `Một đội công nhân phải sửa ${dec(S, 1)} km đường. Ngày thứ nhất sửa được ${dec(d1, 1)} km, ngày thứ hai sửa được ÍT HƠN ngày thứ nhất ${dec(dd, 1)} km. Hỏi đội còn phải sửa bao nhiêu ki-lô-mét đường nữa?`,
        left, 1,
        B(`Ngày thứ hai sửa: ${dec(d1, 1)} − ${dec(dd, 1)} = ${dec(d2, 1)} km.`, `Hai ngày sửa được: ${dec(d1, 1)} + ${dec(d2, 1)} = ${dec(d1 + d2, 1)} km.`, `Còn phải sửa: ${dec(S, 1)} − ${dec(d1 + d2, 1)} = ${dec(left, 1)} km.`),
        [S - d1 - (d1 + dd), S - d1 - dd, S - d1],
      );
    }],
    ['Tư duy: ba thùng dầu – "ít hơn", "nhiều hơn"', () => {
      const a = rand(150, 400), d = rand(15, 99), e = rand(105, 250), t1 = a * 10, t2 = t1 - d, t3 = t2 + e;
      return decQ(
        `Thùng thứ nhất có ${dec(t1, 2)} lít dầu. Thùng thứ hai ít hơn thùng thứ nhất ${dec(d, 2)} lít. Thùng thứ ba nhiều hơn thùng thứ hai ${dec(e, 2)} lít. Hỏi cả ba thùng có bao nhiêu lít dầu?`,
        t1 + t2 + t3, 2,
        B(`Thùng thứ hai: ${dec(t1, 2)} − ${dec(d, 2)} = ${dec(t2, 2)} lít.`, `Thùng thứ ba: ${dec(t2, 2)} + ${dec(e, 2)} = ${dec(t3, 2)} lít.`, `Cả ba thùng: ${dec(t1, 2)} + ${dec(t2, 2)} + ${dec(t3, 2)} = ${dec(t1 + t2 + t3, 2)} lít.`),
        [t1 + (t1 + d) + (t1 + d + e), t1 + t2, 3 * t1 - d + e + 10],
      );
    }],
  ],

  'hk1-nhan-stp': [
    ['Tư duy: mua hàng và tiền trả lại', () => {
      let a10 = 0, b10 = 0, x = 0, y = 0, ca = 0, cb = 0, paid = 0;
      do {
        a10 = pick([5, 12, 15, 25, 35]); b10 = pick([5, 15, 25]); x = 1000 * rand(15, 60); y = 1000 * rand(40, 90);
        ca = (a10 * x) / 10; cb = (b10 * y) / 10; paid = pick([200000, 500000]);
      } while (ca + cb >= paid);
      const total = ca + cb;
      return numQ(
        `Mẹ mua ${dec(a10, 1)} kg táo, giá ${fmt(x)} đồng một ki-lô-gam, và ${dec(b10, 1)} kg nho, giá ${fmt(y)} đồng một ki-lô-gam. Mẹ đưa cô bán hàng ${fmt(paid)} đồng. Cô bán hàng phải trả lại mẹ bao nhiêu tiền?`,
        paid - total,
        B(`Tiền táo: ${fmt(x)} × ${dec(a10, 1)} = ${fmt(ca)} đồng.`, `Tiền nho: ${fmt(y)} × ${dec(b10, 1)} = ${fmt(cb)} đồng.`, `Trả lại: ${fmt(paid)} − (${fmt(ca)} + ${fmt(cb)}) = ${fmt(paid - total)} đồng.`),
        [total, paid - ca, paid - cb],
      );
    }],
    ['Tư duy: chiều dài gấp mấy lần chiều rộng', () => {
      const W = rand(12, 65), k = rand(2, 4), L = k * W, S = L * W;
      return decQ(
        `Một mảnh vườn hình chữ nhật có chiều rộng ${dec(W, 1)} m, chiều dài gấp ${k} lần chiều rộng. Diện tích mảnh vườn là bao nhiêu mét vuông?`,
        S, 2,
        B(`Chiều dài: ${dec(W, 1)} × ${k} = ${dec(L, 1)} m.`, `Diện tích: ${dec(L, 1)} × ${dec(W, 1)} = ${dec(S, 2)} m².`),
        [(L + W) * 2 * 10, L * 10, W * W],
      );
    }],
    ['Tư duy: mua hai loại quả (cân lẻ)', () => {
      const a = rand(12, 45), x = 1000 * rand(20, 60), c = rand(5, 25), y = 1000 * rand(30, 90), A = (a * x) / 10, C = (c * y) / 10;
      return numQ(
        `Mẹ mua ${dec(a, 1)} kg cam, giá ${fmt(x)} đồng một ki-lô-gam, và ${dec(c, 1)} kg táo, giá ${fmt(y)} đồng một ki-lô-gam. Hỏi mẹ phải trả tất cả bao nhiêu tiền?`,
        A + C,
        B(`Tiền cam: ${dec(a, 1)} × ${fmt(x)} = ${fmt(A)} đồng.`, `Tiền táo: ${dec(c, 1)} × ${fmt(y)} = ${fmt(C)} đồng.`, `Tất cả: ${fmt(A)} + ${fmt(C)} = ${fmt(A + C)} đồng.`),
        [A, C, (a + c) * (x + y) / 10, A * 10 + C],
      );
    }],
  ],

  'hk1-chia-stp': [
    ['Tư duy: cần ít nhất bao nhiêu chai (phép chia có dư)', () => {
      const c = pick([50, 75, 125, 150]), n = rand(6, 20), r = 25 * rand(1, c / 25 - 1), A = c * n + r;
      return numQ(
        `Có ${dec(A, 2)} lít nước mắm, rót vào các chai, mỗi chai chứa ${dec(c, 2)} lít. Hỏi cần ít nhất bao nhiêu chai để chứa hết số nước mắm đó?`,
        n + 1,
        B(`${dec(A, 2)} : ${dec(c, 2)} = ${n} (dư ${dec(r, 2)} lít).`, `Rót đầy ${n} chai vẫn còn thừa ${dec(r, 2)} lít, nên cần thêm 1 chai nữa.`, `Cần ít nhất: ${n} + 1 = ${n + 1} chai.`),
        [n, n + 2, n - 1],
      );
    }],
    ['Tư duy: rút về đơn vị với số thập phân', () => {
      const x = pick([6, 7, 8, 9, 12]), D = 10 * rand(5, 40), f = (x * D) / 10;
      return decQ(
        `Một ô tô cứ đi 100 km thì tiêu thụ hết ${x} lít xăng. Hỏi ô tô đi quãng đường ${D} km thì tiêu thụ bao nhiêu lít xăng?`,
        f, 1,
        B(`Đi 1 km tiêu thụ: ${x} : 100 = ${dec(x, 2)} lít.`, `Đi ${D} km tiêu thụ: ${dec(x, 2)} × ${D} = ${dec(f, 1)} lít.`),
        [x * D, f * 10, Math.round((D * 10) / x)],
      );
    }],
    ['Tư duy: tiêu thụ xăng – rút về 1 km', () => {
      const q = rand(5, 12), d1 = 25 * rand(2, 8), d2 = 25 * rand(2, 12), L1 = q * d1, L2 = q * d2; // scaled ×100
      if (d1 === d2) return TU_DUY['hk1-chia-stp'][0][1]();
      return decQ(
        `Một ô tô đi ${d1} km thì tiêu thụ hết ${dec(L1, 2)} lít xăng. Hỏi ô tô đó đi ${d2} km thì tiêu thụ hết bao nhiêu lít xăng?`,
        L2, 2,
        B(`Đi 1 km tiêu thụ: ${dec(L1, 2)} : ${d1} = ${dec(q, 2)} lít.`, `Đi ${d2} km: ${dec(q, 2)} × ${d2} = ${dec(L2, 2)} lít.`),
        [L1 + (d2 - d1), Math.round((L1 * d1) / d2), L2 * 10],
      );
    }],
  ],

  'hk1-don-vi-do': [
    ['Tư duy: cộng hai đơn vị rồi đổi ra tấn', () => {
      const A = rand(2, 15), Bk = 50 * rand(1, 19), total = 100 * A + Bk;
      return decQ(
        `Một xe tải chở ${A} tạ gạo và ${Bk} kg ngô. Hỏi xe chở tất cả bao nhiêu tấn?`,
        total, 3,
        B(`Đổi: ${A} tạ = ${A * 100} kg.`, `Tất cả: ${A * 100} + ${Bk} = ${fmt(total)} kg.`, `Đổi ra tấn: ${fmt(total)} kg = ${dec(total, 3)} tấn (1 tấn = 1 000 kg).`),
        [total * 10, 1000 * A + Bk, A * 10 + Bk],
      );
    }],
    ['Tư duy: đổi đơn vị rồi chia đều', () => {
      const s = 5 * rand(5, 30), n = rand(3, 9), total = s * n, a = Math.floor(total / 100), b = total % 100;
      const len = a === 0 ? `${b} cm` : b === 0 ? `${a} m` : `${a} m ${b} cm`;
      return decQ(
        `Một sợi dây dài ${len} được cắt thành ${n} đoạn bằng nhau. Mỗi đoạn dài bao nhiêu mét?`,
        s, 2,
        B(`Đổi: ${len} = ${total} cm.`, `Mỗi đoạn: ${total} : ${n} = ${s} cm.`, `Đổi ra mét: ${s} cm = ${dec(s, 2)} m.`),
        [s * 10, s * 100, total],
      );
    }],
    ['Tư duy: cắt dây – đổi cùng đơn vị', () => {
      const m = rand(4, 9), n = rand(2, 4), c = rand(45, 95), left = m * 100 - n * c;
      if (left <= 0) return TU_DUY['hk1-don-vi-do'][0][1]();
      return decQ(
        `Một cuộn dây dài ${m} m. Người ta cắt ra ${n} đoạn, mỗi đoạn dài ${c} cm. Hỏi cuộn dây còn lại bao nhiêu mét?`,
        left, 2,
        B(`Đổi ${m} m = ${m * 100} cm. Đã cắt: ${c} × ${n} = ${n * c} cm.`, `Còn lại: ${m * 100} − ${n * c} = ${left} cm = ${dec(left, 2)} m.`),
        [m * 100 - c, left * 10, m * 100 - n * c * 10 > 0 ? m * 100 - n * c * 10 : left + 100],
      );
    }],
  ],

  'hk1-dien-tich-ha': [
    ['Tư duy: chiều rộng theo phân số rồi đổi ra héc-ta', () => {
      const b = pick([2, 3, 4, 5]), a = coprime(b), k = rand(1, 3), L = b * 100 * k, W = a * 100 * k, S = L * W, ha = S / 10000;
      return numQ(
        `Một khu đất hình chữ nhật có chiều dài ${fmt(L)} m, chiều rộng bằng ${a}/${b} chiều dài. Diện tích khu đất là bao nhiêu héc-ta?`,
        ha,
        B(`Chiều rộng: ${fmt(L)} × ${a}/${b} = ${fmt(W)} m.`, `Diện tích: ${fmt(L)} × ${fmt(W)} = ${fmt(S)} m².`, `Đổi: ${fmt(S)} m² = ${ha} ha (1 ha = 10 000 m²).`),
        [ha * 10, ha * 100, (L * L) / 10000],
      );
    }],
    ['Tư duy: phần còn lại rồi đổi ra m²', () => {
      const n = pick([2, 3, 4, 5]), k = rand(1, 6), S = n * k, con = (n - 1) * k;
      return numQ(
        `Một trang trại có ${S} ha đất. Người ta dùng 1/${n} diện tích để trồng lúa, phần còn lại trồng cây ăn quả. Diện tích trồng cây ăn quả là bao nhiêu mét vuông?`,
        con * 10000,
        B(`Đất trồng lúa: ${S} : ${n} = ${k} ha.`, `Đất trồng cây ăn quả: ${S} − ${k} = ${con} ha.`, `Đổi: ${con} ha = ${fmt(con * 10000)} m².`),
        [k * 10000, con * 1000, con * 100000],
      );
    }],
    ['Tư duy: ruộng tính bằng héc-ta rồi tính thóc', () => {
      const a = 10 * rand(15, 50), b = 10 * rand(8, 30), y = rand(5, 8), S = a * b; // m²
      if (b > a) return TU_DUY['hk1-dien-tich-ha'][0][1]();
      return decQ(
        `Một thửa ruộng hình chữ nhật dài ${a} m, rộng ${b} m. Cứ mỗi héc-ta thu hoạch được ${y} tấn thóc. Hỏi cả thửa ruộng thu được bao nhiêu tấn thóc?`,
        (S / 100) * y, 2,
        B(`Diện tích: ${a} × ${b} = ${fmt(S)} m².`, `Đổi ra héc-ta (1 ha = 10 000 m²): ${fmt(S)} m² = ${dec(S / 100, 2)} ha.`, `Số thóc: ${dec(S / 100, 2)} × ${y} = ${dec((S / 100) * y, 2)} tấn.`),
        [(S / 10) * y, S * y, (S / 100) * y * 100],
      );
    }],
  ],

  'hk1-hinh-tam-giac': [
    ['Tư duy: chiều cao theo phân số của đáy', () => {
      let q = 0, p = 0;
      do { q = pick([2, 3, 4, 5]); p = rand(1, q + 1); } while (p === q || gcd(p, q) !== 1);
      const k = 2 * rand(1, 4), a = q * k, h = p * k, S = (a * h) / 2;
      return numQ(
        `Một hình tam giác có độ dài đáy ${a} cm, chiều cao bằng ${p}/${q} độ dài đáy. Diện tích hình tam giác là bao nhiêu xăng-ti-mét vuông?`,
        S,
        B(`Chiều cao: ${a} × ${p}/${q} = ${h} cm.`, `Diện tích: ${a} × ${h} : 2 = ${S} cm².`),
        [a * h, (a * a) / 2, S + a],
      );
    }],
    ['Tư duy: phần còn lại sau khi làm luống hoa tam giác', () => {
      let L = 0, W = 0;
      do { [L, W] = longFirst(rand(6, 30), rand(4, 20)); } while ((L * W) % 2 !== 0);
      return numQ(
        `Một mảnh vườn hình chữ nhật dài ${L} m, rộng ${W} m. Người ta làm một luống hoa hình tam giác có đáy là một cạnh chiều dài của vườn, đỉnh nằm trên cạnh chiều dài đối diện. Diện tích phần vườn còn lại là bao nhiêu mét vuông?`,
        (L * W) / 2,
        B(`Diện tích vườn: ${L} × ${W} = ${L * W} m².`, `Tam giác có đáy ${L} m, chiều cao bằng chiều rộng vườn ${W} m: ${L} × ${W} : 2 = ${(L * W) / 2} m².`,
          `Còn lại: ${L * W} − ${(L * W) / 2} = ${(L * W) / 2} m² (đúng bằng một nửa mảnh vườn).`),
        [L * W, (L * W) / 4, (L + W) * 2].filter(isInt),
      );
    }],
    ['Tư duy: tam giác có diện tích bằng hình vuông', () => {
      const c = rand(3, 12), S = c * c, divs = Array.from({ length: 40 }, (_, i) => i + 2).filter((d) => (2 * S) % d === 0 && d !== 2 * S);
      const d = pick(divs), h = (2 * S) / d;
      return numQ(
        `Một hình tam giác có diện tích bằng diện tích hình vuông cạnh ${c} cm. Đáy của tam giác dài ${d} cm. Chiều cao của tam giác là bao nhiêu xăng-ti-mét?`,
        h,
        B(`Diện tích hình vuông: ${c} × ${c} = ${S} cm² — đây cũng là diện tích tam giác.`, `Chiều cao = diện tích × 2 : đáy = ${S} × 2 : ${d} = ${h} cm.`),
        [S / d, h * 2, h / 2].filter(isInt),
      );
    }],
    ['Tư duy: chiều cao bằng một phần của đáy', () => {
      const q = pick([2, 3, 4, 5]), p = rand(1, q - 1), k = 2 * rand(2, 8), a = q * k, h = p * k, S = (a * h) / 2;
      return numQ(
        `Một hình tam giác có đáy ${a} cm, chiều cao bằng ${p}/${q} độ dài đáy. Tính diện tích hình tam giác (cm²).`,
        S,
        B(`Chiều cao: ${a} : ${q} × ${p} = ${h} cm.`, `Diện tích: ${a} × ${h} : 2 = ${S} cm².`),
        [a * h, (a * p) / q * a / 2 * 2, a * q * p / 2].filter(isInt),
      );
    }],
  ],

  'hk1-hinh-thang': [
    ['Tư duy: đáy bé và chiều cao tính từ đáy lớn', () => {
      const [p, q] = pick<[number, number]>([[2, 3], [3, 4], [3, 5], [1, 2]]), k = rand(1, 4);
      const a = 2 * q * k, b = 2 * p * k, h = (p + q) * k, S = ((a + b) * h) / 2;
      return numQ(
        `Một thửa ruộng hình thang có đáy lớn ${a} m, đáy bé bằng ${p}/${q} đáy lớn, chiều cao bằng trung bình cộng của hai đáy. Diện tích thửa ruộng là bao nhiêu mét vuông?`,
        S,
        B(`Đáy bé: ${a} × ${p}/${q} = ${b} m.`, `Chiều cao: (${a} + ${b}) : 2 = ${h} m.`, `Diện tích: (${a} + ${b}) × ${h} : 2 = ${S} m².`),
        [(a + b) * h, a * h, S + h],
      );
    }],
    ['Tư duy: diện tích hình thang – thu hoạch thóc', () => {
      const h = 20, sum = 10 * rand(4, 12), b = rand(10, sum / 2 - 1), a = sum - b, S = (sum * h) / 2, x = pick([50, 60, 64, 70, 75]), kg = (S / 100) * x;
      return decQ(
        `Một thửa ruộng hình thang có đáy lớn ${a} m, đáy bé ${b} m, chiều cao ${h} m. Trung bình cứ 100 m² thu hoạch được ${x} kg thóc. Hỏi cả thửa ruộng thu hoạch được bao nhiêu tạ thóc?`,
        kg, 2,
        B(`Diện tích: (${a} + ${b}) × ${h} : 2 = ${S} m².`, `Số thóc: ${S} : 100 × ${x} = ${fmt(kg)} kg.`, `Đổi: ${fmt(kg)} kg = ${dec(kg, 2)} tạ (1 tạ = 100 kg).`),
        [kg * 100, kg * 10, kg * 2],
      );
    }],
    ['Tư duy: hình thang – đáy bé, chiều cao theo đáy lớn', () => {
      const k = rand(1, 4), a = 10 * k, b = 6 * k, h = 8 * k, S = ((a + b) * h) / 2;
      return numQ(
        `Một thửa ruộng hình thang có đáy lớn ${a} m, đáy bé bằng 3/5 đáy lớn, chiều cao bằng trung bình cộng của hai đáy. Tính diện tích thửa ruộng (m²).`,
        S,
        B(`Đáy bé: ${a} : 5 × 3 = ${b} m.`, `Chiều cao: (${a} + ${b}) : 2 = ${h} m.`, `Diện tích: (${a} + ${b}) × ${h} : 2 = ${S} m².`),
        [(a + b) * h, a * h, ((a + b) * h) / 2 + a],
      );
    }],
  ],

  'hk1-ti-so-phan-tram': [
    ['Tư duy: nam nhiều hơn nữ bao nhiêu bạn', () => {
      let N = 0, p = 0;
      do { N = pick([20, 25, 30, 32, 35, 40, 45, 50]); p = 5 * rand(4, 9); } while ((N * p) % 100 !== 0);
      const nu = (N * p) / 100, nam = N - nu;
      return numQ(
        `Lớp 5A có ${N} học sinh, trong đó số học sinh nữ chiếm ${p}%. Hỏi số học sinh nam nhiều hơn số học sinh nữ bao nhiêu bạn?`,
        nam - nu,
        B(`Số học sinh nữ: ${N} × ${p} : 100 = ${nu} bạn.`, `Số học sinh nam: ${N} − ${nu} = ${nam} bạn.`, `Nam nhiều hơn nữ: ${nam} − ${nu} = ${nam - nu} bạn.`),
        [nam, nu, 100 - 2 * p],
      );
    }],
    ['Tư duy: biết tiền lãi và phần trăm – tìm giá bán', () => {
      const p = pick([10, 15, 20, 25]), von = 10000 * rand(5, 40), lai = (von * p) / 100, ban = von + lai;
      return numQ(
        `Bán một chiếc quạt, cửa hàng được lãi ${fmt(lai)} đồng, số tiền lãi bằng ${p}% tiền vốn. Hỏi cửa hàng đã bán chiếc quạt với giá bao nhiêu tiền?`,
        ban,
        B(`Tiền vốn: ${fmt(lai)} : ${p} × 100 = ${fmt(von)} đồng.`, `Giá bán = tiền vốn + tiền lãi = ${fmt(von)} + ${fmt(lai)} = ${fmt(ban)} đồng.`),
        [von, von - lai, lai * 2],
      );
    }],
    ['Tư duy: tỉ số phần trăm của phần còn lại', () => {
      const N = pick([20, 25, 50]), g = rand(3, N - 3), bo = N - g;
      return pctQ(
        `Lớp 5A có ${N} học sinh, trong đó có ${g} học sinh nữ. Hỏi số học sinh nam chiếm bao nhiêu phần trăm số học sinh cả lớp?`,
        (bo * 100) / N,
        B(`Số học sinh nam: ${N} − ${g} = ${bo} bạn.`, `Tỉ số phần trăm: ${bo} : ${N} = ${dec((bo * 10000) / N, 4)} = ${(bo * 100) / N}%.`),
        [(g * 100) / N, bo, Math.round((bo * 100) / g)],
      );
    }],
  ],

  'hk1-bai-toan-tong-hop': [
    ['Tư duy: bán theo phân số rồi bán thêm', () => {
      const A = 4 * rand(10, 40), sang = A / 4, rest = (A - sang) * 10, chieu = rand(20, rest - 10), left = rest - chieu;
      return decQ(
        `Một cửa hàng có ${A} kg đường. Buổi sáng bán 1/4 số đường, buổi chiều bán ${dec(chieu, 1)} kg. Hỏi cửa hàng còn lại bao nhiêu ki-lô-gam đường?`,
        left, 1,
        B(`Buổi sáng bán: ${A} : 4 = ${sang} kg.`, `Còn sau buổi sáng: ${A} − ${sang} = ${A - sang} kg.`, `Còn lại: ${A - sang} − ${dec(chieu, 1)} = ${dec(left, 1)} kg.`),
        [A * 10 - chieu, sang * 10, chieu],
      );
    }],
    ['Tư duy: trung bình cộng – tìm số thứ ba', () => {
      let m = 0, a = 0, d = 0, s3 = 0;
      do { m = rand(100, 300); a = rand(50, m); d = rand(5, 60); s3 = 3 * m - a - (a + d); } while (s3 <= 0);
      return decQ(
        `Trung bình cộng của ba số là ${dec(m, 1)}. Số thứ nhất là ${dec(a, 1)}, số thứ hai hơn số thứ nhất ${dec(d, 1)}. Tìm số thứ ba.`,
        s3, 1,
        B(`Tổng ba số: ${dec(m, 1)} × 3 = ${dec(3 * m, 1)}.`, `Số thứ hai: ${dec(a, 1)} + ${dec(d, 1)} = ${dec(a + d, 1)}.`, `Số thứ ba: ${dec(3 * m, 1)} − ${dec(a, 1)} − ${dec(a + d, 1)} = ${dec(s3, 1)}.`),
        [3 * m - a - d, Math.max(1, m * 2 - a), 3 * m - a],
      );
    }],
    ['Tư duy: trung bình cộng – tìm số còn thiếu', () => {
      const m = rand(20, 60), a = m + rand(-9, 9), b = m + rand(-9, 9), c = 3 * m - a - b;
      if (c <= 0 || a === b) return TU_DUY['hk1-bai-toan-tong-hop'][0][1]();
      return numQ(
        `Ba thùng nước có trung bình mỗi thùng ${m} lít. Thùng thứ nhất có ${a} lít, thùng thứ hai có ${b} lít. Hỏi thùng thứ ba có bao nhiêu lít?`,
        c,
        B(`Tổng số nước ba thùng: ${m} × 3 = ${3 * m} lít.`, `Thùng thứ ba: ${3 * m} − ${a} − ${b} = ${c} lít.`),
        [m, (a + b) / 2, 3 * m - a].filter(isInt),
      );
    }],
  ],

  'hk2-hinh-tron': [
    ['Tư duy: bánh xe lăn bao nhiêu vòng', () => {
      const r = pick([5, 15, 25, 35]), C10 = (628 * r) / 10, n = 10 * rand(5, 50);
      return numQ(
        `Một bánh xe có bán kính ${r} cm. Bánh xe lăn trên mặt đất được quãng đường ${dec(n * C10, 3)} m. Hỏi bánh xe đã lăn bao nhiêu vòng? (π = 3,14)`,
        n,
        B(`Chu vi bánh xe: ${r} × 2 × 3,14 = ${dec(C10, 1)} cm.`, `Đổi: ${dec(n * C10, 3)} m = ${dec(n * C10, 1)} cm.`, `Số vòng: ${dec(n * C10, 1)} : ${dec(C10, 1)} = ${n} vòng.`),
        [n * 2, n / 2, n * 10],
      );
    }],
    ['Tư duy: diện tích thành giếng (hình vành khăn)', () => {
      const r = rand(5, 12), w = rand(2, 5), R = r + w, S = 314 * (R * R - r * r);
      return decQ(
        `Miệng một cái giếng là hình tròn bán kính ${r} dm. Người ta xây thành giếng rộng ${w} dm bao quanh miệng giếng. Diện tích thành giếng là bao nhiêu đề-xi-mét vuông? (π = 3,14)`,
        S, 2,
        B(`Bán kính hình tròn lớn (gồm cả thành giếng): ${r} + ${w} = ${R} dm.`,
          `Diện tích hình tròn lớn: ${R} × ${R} × 3,14 = ${dec(314 * R * R, 2)} dm²; miệng giếng: ${r} × ${r} × 3,14 = ${dec(314 * r * r, 2)} dm².`,
          `Thành giếng: ${dec(314 * R * R, 2)} − ${dec(314 * r * r, 2)} = ${dec(S, 2)} dm².`),
        [314 * w * w, 314 * R * R, 628 * R * w],
      );
    }],
    ['Tư duy: bánh xe lăn bao nhiêu vòng', () => {
      const r = rand(3, 6), n = 10 * rand(5, 30), C = 2 * r * 314, D = C * n; // C in dm ×100
      return decQ(
        `Bánh xe đạp có bán kính ${r} dm. Bánh xe lăn trên mặt đất được ${n} vòng. Hỏi xe đạp đi được bao nhiêu mét?`,
        D, 3,
        B(`Chu vi bánh xe (đi được sau một vòng): ${r} × 2 × 3,14 = ${dec(C, 2)} dm.`, `${n} vòng: ${dec(C, 2)} × ${n} = ${dec(D, 2)} dm.`, `Đổi ra mét: ${dec(D, 2)} dm = ${dec(D, 3)} m.`),
        [D * 10, r * 314 * n, r * r * 314 * n],
      );
    }],
  ],

  'hk2-hinh-hop-chu-nhat': [
    ['Tư duy: quét vôi phòng học (trừ cửa)', () => {
      const [a, b] = longFirst(rand(6, 10), rand(4, 8)), h = rand(3, 4), c = rand(6, 12), xq = 2 * (a + b) * h, tran = a * b, S = xq + tran - c;
      return numQ(
        `Một phòng học dạng hình hộp chữ nhật dài ${a} m, rộng ${b} m, cao ${h} m. Người ta quét vôi bốn bức tường xung quanh và trần nhà. Diện tích các cửa là ${c} m². Hỏi diện tích cần quét vôi là bao nhiêu mét vuông?`,
        S,
        B(`Diện tích bốn bức tường: (${a} + ${b}) × 2 × ${h} = ${xq} m².`, `Diện tích trần nhà: ${a} × ${b} = ${tran} m².`, `Cần quét vôi: ${xq} + ${tran} − ${c} = ${S} m² (trừ phần cửa).`),
        [xq + tran, xq - c, xq + 2 * tran - c],
      );
    }],
    ['Tư duy: biết chu vi đáy và hiệu hai cạnh', () => {
      const b = rand(3, 10), d = rand(1, 6), a = b + d, h = rand(2, 9), P = 2 * (a + b), xq = P * h, tp = xq + 2 * a * b;
      return numQ(
        `Một hình hộp chữ nhật có chu vi mặt đáy ${P} cm, chiều dài hơn chiều rộng ${d} cm, chiều cao ${h} cm. Tính diện tích toàn phần của hình hộp chữ nhật (cm²).`,
        tp,
        B(`Nửa chu vi đáy: ${P} : 2 = ${a + b} cm; chiều dài: (${a + b} + ${d}) : 2 = ${a} cm; chiều rộng: ${a} − ${d} = ${b} cm.`,
          `Diện tích xung quanh: ${P} × ${h} = ${xq} cm².`, `Diện tích toàn phần: ${xq} + ${a} × ${b} × 2 = ${tp} cm².`),
        [xq, xq + a * b, tp + 2 * d * h],
      );
    }],
    ['Tư duy: diện tích tấm bìa khai triển', () => {
      const [a, b] = longFirst(rand(5, 15), rand(3, 10)), h = rand(2, 9), xq = 2 * (a + b) * h, tp = xq + 2 * a * b;
      return numQ(
        `Gấp một tấm bìa (hình khai triển) thành chiếc hộp hình hộp chữ nhật dài ${a} cm, rộng ${b} cm, cao ${h} cm, có đủ nắp. Diện tích tấm bìa đó là bao nhiêu xăng-ti-mét vuông? (không tính mép dán)`,
        tp,
        B(`Hình khai triển gồm 6 hình chữ nhật: 4 mặt xung quanh và 2 mặt đáy. Bốn mặt xung quanh: (${a} + ${b}) × 2 × ${h} = ${xq} cm².`, `Hai mặt đáy: ${a} × ${b} × 2 = ${2 * a * b} cm².`, `Tấm bìa: ${xq} + ${2 * a * b} = ${tp} cm².`),
        [xq, xq + a * b, a * b * h],
      );
    }],
  ],

  'hk2-hinh-lap-phuong': [
    ['Tư duy: ghép hai hình lập phương', () => {
      const a = rand(2, 12), ans = 10 * a * a;
      return numQ(
        `Ghép hai hình lập phương bằng nhau, mỗi hình có cạnh ${a} cm, thành một hình hộp chữ nhật. Diện tích toàn phần của hình hộp chữ nhật đó là bao nhiêu xăng-ti-mét vuông?`,
        ans,
        B(`Hai hình lập phương có tất cả 12 mặt; khi ghép, 2 mặt áp vào nhau bị che mất, còn 10 mặt.`, `Mỗi mặt: ${a} × ${a} = ${a * a} cm².`, `Diện tích toàn phần: ${a * a} × 10 = ${ans} cm².`),
        [12 * a * a, 6 * a * a, 8 * a * a],
      );
    }],
    ['Tư duy: hộp không có nắp', () => {
      const a = rand(3, 15), ans = 5 * a * a;
      return numQ(
        `Người ta làm một cái hộp KHÔNG CÓ NẮP bằng bìa cứng, dạng hình lập phương cạnh ${a} cm. Diện tích bìa cần dùng là bao nhiêu xăng-ti-mét vuông? (không tính mép dán)`,
        ans,
        B(`Hộp không có nắp nên chỉ có 5 mặt: 4 mặt xung quanh và 1 mặt đáy.`, `Mỗi mặt: ${a} × ${a} = ${a * a} cm².`, `Bìa cần dùng: ${a * a} × 5 = ${ans} cm².`),
        [6 * a * a, 4 * a * a, a * a],
      );
    }],
    ['Tư duy: cạnh gấp lên – diện tích hơn bao nhiêu', () => {
      const a = rand(2, 8), k = rand(2, 3), A = 6 * a * a, Bk = 6 * k * a * k * a, diff = Bk - A;
      return numQ(
        `Hình lập phương A có cạnh ${a} cm. Hình lập phương B có cạnh gấp ${k} lần cạnh hình A. Diện tích toàn phần của hình B hơn hình A bao nhiêu xăng-ti-mét vuông?`,
        diff,
        B(`Cạnh hình B: ${a} × ${k} = ${k * a} cm.`, `Diện tích toàn phần: A = ${a} × ${a} × 6 = ${A} cm²; B = ${k * a} × ${k * a} × 6 = ${Bk} cm².`, `Hơn: ${Bk} − ${A} = ${diff} cm².`),
        [Bk, A * (k - 1), A * k],
      );
    }],
    ['Tư duy: sơn mặt ngoài khối lập phương', () => {
      const a = rand(2, 10), x = pick([5, 10, 15, 20, 25]), S = 6 * a * a, g = S * x;
      return decQ(
        `Người ta sơn tất cả các mặt ngoài của một thùng hình lập phương cạnh ${a} dm. Mỗi đề-xi-mét vuông cần ${x} g sơn. Hỏi cần bao nhiêu ki-lô-gam sơn?`,
        g, 3,
        B(`Diện tích toàn phần (6 mặt): ${a} × ${a} × 6 = ${S} dm².`, `Lượng sơn: ${S} × ${x} = ${fmt(g)} g.`, `Đổi ra ki-lô-gam: ${fmt(g)} g = ${dec(g, 3)} kg.`),
        [4 * a * a * x, g * 10, a * a * x],
      );
    }],
  ],

  'hk2-the-tich': [
    ['Tư duy: đổ thêm bao nhiêu nước cho đầy bể', () => {
      const [a, b] = longFirst(rand(10, 20), rand(6, 15)), q = pick([2, 3, 4, 5]), p = coprime(q), c = q * rand(2, 4), hw = (c * p) / q, add = a * b * (c - hw);
      return numQ(
        `Một bể nước dạng hình hộp chữ nhật dài ${a} dm, rộng ${b} dm, cao ${c} dm. Mực nước trong bể đang cao bằng ${p}/${q} chiều cao của bể. Cần đổ thêm bao nhiêu lít nước để bể đầy? (1 dm³ = 1 lít)`,
        add,
        B(`Mực nước đang cao: ${c} × ${p}/${q} = ${hw} dm.`, `Phần còn trống cao: ${c} − ${hw} = ${c - hw} dm.`, `Cần đổ thêm: ${a} × ${b} × ${c - hw} = ${add} dm³ = ${add} lít.`),
        [a * b * c, a * b * hw, a * b * (c - hw + 1)],
      );
    }],
    ['Tư duy: nước dâng lên – thể tích hòn đá', () => {
      const [a, b] = longFirst(rand(20, 60), rand(15, 40)), h10 = rand(5, 40), V = a * b * h10;
      return decQ(
        `Một bể kính dạng hình hộp chữ nhật dài ${a} cm, rộng ${b} cm đang chứa nước. Thả một hòn đá chìm hẳn vào bể thì mực nước dâng lên thêm ${dec(h10, 1)} cm (nước không tràn ra ngoài). Thể tích hòn đá là bao nhiêu xăng-ti-mét khối?`,
        V, 1,
        B(`Phần nước dâng lên có dạng hình hộp chữ nhật dài ${a} cm, rộng ${b} cm, cao ${dec(h10, 1)} cm.`, `Thể tích hòn đá bằng thể tích phần nước dâng lên: ${a} × ${b} × ${dec(h10, 1)} = ${dec(V, 1)} cm³.`),
        [a * b * 10, (a + b) * 2 * h10, V * 10],
      );
    }],
    ['Tư duy: khối gỗ bị cắt bỏ một góc', () => {
      const a = rand(5, 12), b = rand(2, a - 2), V = a ** 3 - b ** 3;
      return numQ(
        `Một khối gỗ hình lập phương cạnh ${a} cm. Người ta cắt bỏ ở một góc một khối hình lập phương nhỏ cạnh ${b} cm. Thể tích phần gỗ còn lại là bao nhiêu xăng-ti-mét khối?`,
        V,
        B(`Thể tích khối gỗ ban đầu: ${a} × ${a} × ${a} = ${a ** 3} cm³.`, `Thể tích phần bị cắt: ${b} × ${b} × ${b} = ${b ** 3} cm³.`, `Còn lại: ${a ** 3} − ${b ** 3} = ${V} cm³.`),
        [(a - b) ** 3, a ** 3, a ** 3 - 6 * b * b],
      );
    }],
    ['Tư duy: bể đang chứa bao nhiêu phần trăm', () => {
      let a = 0, b = 0, c = 0, p = 0, L = 0;
      do { a = rand(10, 25); b = rand(8, 15); c = rand(6, 12); p = pick([50, 60, 75, 80]); L = (a * b * c * p) / 100; } while (!isInt(L));
      return numQ(
        `Một bể cá hình hộp chữ nhật dài ${a} dm, rộng ${b} dm, cao ${c} dm. Lượng nước trong bể chiếm ${p}% thể tích bể. Hỏi trong bể có bao nhiêu lít nước?`,
        L,
        B(`Thể tích bể: ${a} × ${b} × ${c} = ${fmt(a * b * c)} dm³ = ${fmt(a * b * c)} lít (1 dm³ = 1 lít).`, `Lượng nước: ${fmt(a * b * c)} × ${p} : 100 = ${fmt(L)} lít.`),
        [a * b * c, a * b * c - L, (a * b * p) / 100].filter(isInt),
      );
    }],
  ],

  'hk2-so-do-thoi-gian': [
    ['Tư duy: làm nhiều sản phẩm – xong lúc mấy giờ', () => {
      const per = pick([15, 20, 25, 30, 35, 40, 45, 50, 75, 80, 90]), n = rand(2, 5), start = 60 * rand(7, 9) + pick([0, 15, 30]), total = per * n, end = start + total;
      return strQ(
        `Một người thợ làm xong một sản phẩm hết ${dur(per)}. Người đó bắt đầu làm lúc ${hm(start)} và làm liền ${n} sản phẩm, không nghỉ. Hỏi người đó làm xong lúc mấy giờ?`,
        hm(end),
        wrongTimes(end, [start + per, end + per, end - per, end + 60, start + total - 60]),
        B(`Thời gian làm ${n} sản phẩm: ${dur(per)} × ${n} = ${dur(total)}.`, `Làm xong lúc: ${hm(start)} + ${dur(total)} = ${hm(end)}.`),
      );
    }],
    ['Tư duy: thời gian đi học cả tuần', () => {
      const leave = 6 * 60 + pick([30, 35, 40, 45, 50]), d = pick([15, 20, 25, 30]), arrive = leave + d, total = 2 * d * 5;
      return strQ(
        `Lan đi từ nhà lúc ${hm(leave)} và đến trường lúc ${hm(arrive)}. Đường về nhà Lan cũng đi hết chừng ấy thời gian. Mỗi tuần Lan đi học 5 ngày. Hỏi mỗi tuần Lan đi trên đường (cả đi và về) hết bao nhiêu thời gian?`,
        dur(total),
        [dur(d * 5), dur(d * 2), dur(total + 30), dur(d * 7 * 2)],
        B(`Mỗi lượt đi: ${hm(arrive)} − ${hm(leave)} = ${d} phút.`, `Mỗi ngày (đi và về): ${d} × 2 = ${2 * d} phút.`, `Cả tuần: ${2 * d} × 5 = ${total} phút = ${dur(total)}.`),
      );
    }],
    ['Tư duy: học nhiều tiết có giờ nghỉ', () => {
      const n = rand(3, 4), per = pick([35, 40, 45]), br = pick([5, 10, 15]), start = 7 * 60 + pick([0, 15, 30]), end = start + n * per + (n - 1) * br;
      return strQ(
        `Buổi sáng lớp 5A học ${n} tiết, mỗi tiết ${per} phút. Giữa hai tiết liền nhau được nghỉ ${br} phút. Buổi học bắt đầu lúc ${hm(start)}. Hỏi buổi học kết thúc lúc mấy giờ?`,
        hm(end),
        wrongTimes(end, [start + n * per, end + br, start + n * (per + br), end - br]),
        B(`Thời gian học: ${per} × ${n} = ${dur(n * per)}.`, `Có ${n - 1} lần nghỉ giữa các tiết: ${br} × ${n - 1} = ${(n - 1) * br} phút.`, `Kết thúc lúc: ${hm(start)} + ${dur(n * per)} + ${(n - 1) * br} phút = ${hm(end)}.`),
      );
    }],
  ],

  'hk2-van-toc': [
    ['Tư duy: trừ thời gian nghỉ rồi tính vận tốc', () => {
      const T = pick([90, 120, 150, 180]), rest = pick([15, 20, 30]), start = 60 * rand(6, 9) + pick([0, 15, 30]), end = start + T + rest, v = 2 * rand(15, 25), D = (v * T) / 60;
      const hours = dec((T * 10) / 60, 1);
      return numQ(
        `Một người đi xe máy từ A lúc ${hm(start)} và đến B lúc ${hm(end)}. Dọc đường người đó nghỉ ${rest} phút. Quãng đường AB dài ${D} km. Tính vận tốc của xe máy (km/giờ).`,
        v,
        B(`Từ lúc đi đến lúc đến: ${hm(end)} − ${hm(start)} = ${dur(T + rest)}.`, `Thời gian thực sự đi: ${dur(T + rest)} − ${rest} phút = ${dur(T)} = ${hours} giờ.`, `Vận tốc: ${D} : ${hours} = ${v} km/giờ.`),
        [Math.round((D * 60) / (T + rest)), D, v + 10],
      );
    }],
    ['Tư duy: ca nô đi xuôi dòng', () => {
      let v = 0, u = 0, t10 = 0, D = 0;
      do { v = rand(15, 30); u = rand(2, 5); t10 = pick([15, 20, 25, 30]); D = ((v + u) * t10) / 10; } while (!isInt(D));
      return decQ(
        `Một ca nô đi xuôi dòng từ bến A đến bến B. Vận tốc của ca nô khi nước lặng là ${v} km/giờ, vận tốc dòng nước là ${u} km/giờ. Quãng sông AB dài ${D} km. Hỏi ca nô đi hết bao nhiêu giờ?`,
        t10, 1,
        B(`Đi xuôi dòng thì dòng nước đẩy thêm: vận tốc xuôi dòng = ${v} + ${u} = ${v + u} km/giờ.`, `Thời gian: ${D} : ${v + u} = ${dec(t10, 1)} giờ.`),
        [Math.round((D * 10) / v), Math.round((D * 10) / (v - u)), t10 + 5],
      );
    }],
    ['Tư duy: cùng quãng đường – xe thứ hai đi nhanh hơn', () => {
      let v1 = 0, t1 = 0, t2 = 0, s = 0;
      do { v1 = 5 * rand(6, 12); t1 = rand(3, 6); t2 = rand(2, t1 - 1); s = v1 * t1; } while (s % t2 !== 0);
      return numQ(
        `Một xe máy đi từ A đến B với vận tốc ${v1} km/giờ thì hết ${t1} giờ. Một ô tô đi quãng đường AB đó chỉ hết ${t2} giờ. Hỏi vận tốc của ô tô là bao nhiêu km/giờ?`,
        s / t2,
        B(`Quãng đường AB: ${v1} × ${t1} = ${s} km.`, `Vận tốc ô tô: ${s} : ${t2} = ${s / t2} km/giờ.`),
        [s, v1 + (t1 - t2) * 10, Math.round((v1 * t2) / t1)],
      );
    }],
  ],

  'hk2-chuyen-dong': [
    ['Tư duy: đi sau rồi đuổi kịp lúc mấy giờ', () => {
      let v1 = 0, gap = 0, dv = 0, d = 0, tMin = 0;
      do { v1 = rand(30, 45); gap = pick([1, 2]); dv = pick([10, 15, 20]); d = v1 * gap; tMin = d * (60 / dv); } while (tMin % 30 !== 0 || tMin > 360);
      const v2 = v1 + dv;
      const start1 = 60 * rand(6, 8), start2 = start1 + 60 * gap, meet = start2 + tMin;
      return strQ(
        `Lúc ${hm(start1)}, một xe máy đi từ A với vận tốc ${v1} km/giờ. Đến ${hm(start2)}, một ô tô cũng đi từ A đuổi theo xe máy với vận tốc ${v2} km/giờ. Hỏi ô tô đuổi kịp xe máy lúc mấy giờ?`,
        hm(meet),
        wrongTimes(meet, [start1 + tMin, meet + 60, start2 + Math.round((d * 60) / v2), meet - 30]),
        B(`Khi ô tô xuất phát, xe máy đã đi được: ${v1} × ${gap} = ${d} km.`, `Mỗi giờ ô tô gần xe máy thêm: ${v2} − ${v1} = ${dv} km; thời gian đuổi kịp: ${d} : ${dv} = ${dec(tMin / 6, 1)} giờ = ${dur(tMin)}.`, `Đuổi kịp lúc: ${hm(start2)} + ${dur(tMin)} = ${hm(meet)}.`),
      );
    }],
    ['Tư duy: ngược chiều, xuất phát khác giờ', () => {
      const v1 = rand(30, 50), v2 = rand(30, 50), t = rand(1, 3), D = v1 + (v1 + v2) * t, start1 = 60 * rand(6, 8), start2 = start1 + 60, meet = start2 + 60 * t;
      return strQ(
        `Quãng đường AB dài ${D} km. Lúc ${hm(start1)}, một xe máy đi từ A về B với vận tốc ${v1} km/giờ. Lúc ${hm(start2)}, một ô tô đi từ B về A với vận tốc ${v2} km/giờ. Hỏi hai xe gặp nhau lúc mấy giờ?`,
        hm(meet),
        wrongTimes(meet, [start1 + 60 * t, start2 + Math.round((D * 60) / (v1 + v2)), meet + 60, meet + 30]),
        B(`Đến ${hm(start2)}, xe máy đã đi ${v1} × 1 = ${v1} km; quãng đường còn lại: ${D} − ${v1} = ${D - v1} km.`,
          `Mỗi giờ hai xe gần nhau: ${v1} + ${v2} = ${v1 + v2} km; thời gian để gặp nhau: ${D - v1} : ${v1 + v2} = ${t} giờ.`,
          `Gặp nhau lúc: ${hm(start2)} + ${t} giờ = ${hm(meet)}.`),
      );
    }],
    ['Tư duy: gặp nhau – chỗ gặp cách A bao xa', () => {
      let v1 = 0, v2 = 0, t = 0;
      do { v1 = rand(30, 55); v2 = rand(30, 55); t = rand(1, 4); } while (v1 === v2);
      const D = (v1 + v2) * t;
      return numQ(
        `Quãng đường AB dài ${D} km. Cùng một lúc, một ô tô đi từ A về B với vận tốc ${v1} km/giờ và một xe máy đi từ B về A với vận tốc ${v2} km/giờ. Hỏi chỗ hai xe gặp nhau cách A bao nhiêu ki-lô-mét?`,
        v1 * t,
        B(`Mỗi giờ hai xe gần nhau thêm: ${v1} + ${v2} = ${v1 + v2} km.`, `Thời gian để gặp nhau: ${D} : ${v1 + v2} = ${t} giờ.`, `Chỗ gặp cách A bằng quãng đường ô tô đã đi: ${v1} × ${t} = ${v1 * t} km.`),
        [v2 * t, D / 2, t].filter(isInt),
      );
    }],
  ],

  'hk2-phan-tram-ung-dung': [
    ['Tư duy: giảm giá hai lần liên tiếp', () => {
      const P = 100000 * rand(3, 20), a = pick([10, 20]), b = pick([10, 20, 25]), after1 = (P * (100 - a)) / 100, after2 = (after1 * (100 - b)) / 100, wrong = (P * (100 - a - b)) / 100;
      return numQ(
        `Một chiếc xe đạp giá ${fmt(P)} đồng. Lần thứ nhất cửa hàng giảm giá ${a}%, lần thứ hai giảm tiếp ${b}% theo giá mới. Hỏi sau hai lần giảm, giá chiếc xe đạp là bao nhiêu tiền?`,
        after2,
        B(`Sau lần 1: ${fmt(P)} × (100 − ${a}) : 100 = ${fmt(after1)} đồng.`, `Lần 2 giảm ${b}% của giá MỚI: ${fmt(after1)} × (100 − ${b}) : 100 = ${fmt(after2)} đồng.`,
          `Chú ý: giảm ${a}% rồi giảm tiếp ${b}% không phải là giảm ${a + b}% (sai lầm hay gặp: ${fmt(wrong)} đồng).`),
        [wrong, after1, P - after2],
      );
    }],
    ['Tư duy: tiền lãi tiết kiệm hai tháng', () => {
      const P = 1000000 * rand(1, 9), r = pick([1, 2]), l1 = (P * r) / 100, m1 = P + l1, l2 = (m1 * r) / 100, m2 = m1 + l2;
      return numQ(
        `Một người gửi tiết kiệm ${fmt(P)} đồng với lãi suất ${r}% một tháng. Hết tháng thứ nhất, tiền lãi được cộng vào tiền gửi. Hỏi sau 2 tháng người đó có tất cả bao nhiêu tiền?`,
        m2,
        B(`Lãi tháng thứ nhất: ${fmt(P)} × ${r} : 100 = ${fmt(l1)} đồng; tiền gửi sau tháng thứ nhất: ${fmt(m1)} đồng.`, `Lãi tháng thứ hai tính trên ${fmt(m1)}: ${fmt(m1)} × ${r} : 100 = ${fmt(l2)} đồng.`, `Sau 2 tháng: ${fmt(m1)} + ${fmt(l2)} = ${fmt(m2)} đồng.`),
        [P + 2 * l1, m1, m2 - P],
      );
    }],
    ['Tư duy: phần trăm của một phần trăm', () => {
      let N = 0, p = 0, q = 0, fb = 0, girls = 0;
      do { N = pick([40, 50, 60, 80, 100, 120]); p = pick([25, 40, 50, 60, 75]); q = pick([20, 25, 40, 50]); fb = (N * p) / 100; girls = (fb * q) / 100; } while (!isInt(fb) || !isInt(girls));
      return numQ(
        `Khối lớp 5 có ${N} học sinh, trong đó ${p}% số học sinh thích bóng đá. Trong số các bạn thích bóng đá, có ${q}% là học sinh nữ. Hỏi có bao nhiêu học sinh NAM thích bóng đá?`,
        fb - girls,
        B(`Số bạn thích bóng đá: ${N} × ${p} : 100 = ${fb} bạn.`, `Số bạn nữ thích bóng đá: ${fb} × ${q} : 100 = ${girls} bạn.`, `Số bạn nam thích bóng đá: ${fb} − ${girls} = ${fb - girls} bạn.`),
        [girls, fb, (N * (100 - q)) / 100].filter(isInt),
      );
    }],
    ['Tư duy: tăng thêm phần trăm', () => {
      let N = 0, p = 0;
      do { N = 1000 * rand(50, 400); p = pick([2, 4, 5, 8, 10, 12, 15]); } while ((N * p) % 100 !== 0);
      const inc = (N * p) / 100;
      return numQ(
        `Năm ngoái, một khu du lịch đón ${fmt(N)} lượt khách. Năm nay số lượt khách tăng thêm ${p}% so với năm ngoái. Hỏi năm nay khu du lịch đón bao nhiêu lượt khách?`,
        N + inc,
        B(`Số lượt khách tăng thêm: ${fmt(N)} × ${p} : 100 = ${fmt(inc)} lượt.`, `Năm nay: ${fmt(N)} + ${fmt(inc)} = ${fmt(N + inc)} lượt.`),
        [inc, N + p, N - inc],
      );
    }],
  ],

  'hk2-ti-le': [
    ['Tư duy: tổng – tỉ với chu vi hình chữ nhật', () => {
      const q = rand(3, 7), p = rand(1, q - 1), k = rand(2, 9), w = p * k, l = q * k, P = 2 * (w + l);
      return numQ(
        `Một mảnh vườn hình chữ nhật có chu vi ${P} m, chiều rộng bằng ${p}/${q} chiều dài. Tính diện tích mảnh vườn (m²).`,
        w * l,
        B(`Nửa chu vi (tổng chiều dài và chiều rộng): ${P} : 2 = ${w + l} m.`, `Tổng số phần: ${p} + ${q} = ${p + q}; một phần: ${w + l} : ${p + q} = ${k} m → chiều rộng ${k} × ${p} = ${w} m, chiều dài ${k} × ${q} = ${l} m.`, `Diện tích: ${l} × ${w} = ${w * l} m².`),
        [(P / (p + q)) * p * ((P / (p + q)) * q), w * l * 2, 2 * (w + l)].filter(isInt),
      );
    }],
    ['Tư duy: tuổi mẹ – tuổi con (hiệu không đổi)', () => {
      const k = pick([3, 4, 5]), unit = rand(6, 10), b = rand(2, 5), hieu = (k - 1) * unit, now = unit - b;
      return numQ(
        `Hiện nay mẹ hơn con ${hieu} tuổi. Sau ${b} năm nữa, tuổi con bằng 1/${k} tuổi mẹ. Tính tuổi con hiện nay.`,
        now,
        B(`Hiệu số tuổi không đổi theo thời gian: sau ${b} năm mẹ vẫn hơn con ${hieu} tuổi.`, `Sau ${b} năm, coi tuổi con là 1 phần thì tuổi mẹ là ${k} phần; hiệu ${k - 1} phần = ${hieu} tuổi nên tuổi con lúc đó: ${hieu} : ${k - 1} = ${unit} tuổi.`, `Tuổi con hiện nay: ${unit} − ${b} = ${now} tuổi.`),
        [unit, unit + b, k * unit - b],
      );
    }],
    ['Tư duy: diện tích thật từ bản đồ', () => {
      const ratio = pick([500, 1000, 2000]), x = rand(3, 9), y = rand(2, x), L = (x * ratio) / 100, W = (y * ratio) / 100;
      return numQ(
        `Trên bản đồ tỉ lệ 1 : ${fmt(ratio)}, một mảnh đất hình chữ nhật có chiều dài ${x} cm, chiều rộng ${y} cm. Tính diện tích thật của mảnh đất đó (m²).`,
        L * W,
        B(`Chiều dài thật: ${x} × ${fmt(ratio)} = ${fmt(x * ratio)} cm = ${L} m.`, `Chiều rộng thật: ${y} × ${fmt(ratio)} = ${fmt(y * ratio)} cm = ${W} m.`, `Diện tích thật: ${L} × ${W} = ${fmt(L * W)} m².`),
        [x * y, x * y * ratio, (L + W) * 2],
      );
    }],
  ],

  'hk2-thong-ke-xac-suat': [
    ['Tư duy: bài cuối cần bao nhiêu điểm', () => {
      const m = rand(6, 8), dl = pick([25, 50]), m2x100 = m * 100 + dl, need = m + (4 * dl) / 100;
      return numQ(
        `Trung bình cộng điểm ba bài kiểm tra Toán của An là ${m}. An muốn trung bình cộng điểm của bốn bài là ${dec(m2x100, 2)} thì bài kiểm tra thứ tư phải được bao nhiêu điểm?`,
        need,
        B(`Tổng điểm 3 bài: ${m} × 3 = ${3 * m}.`, `Tổng điểm 4 bài cần có: ${dec(m2x100, 2)} × 4 = ${(4 * m2x100) / 100}.`, `Bài thứ tư: ${(4 * m2x100) / 100} − ${3 * m} = ${need} điểm.`),
        [Math.round(m2x100 / 100), need + 1, 10],
      );
    }],
    ['Tư duy: số lần của sự kiện còn lại', () => {
      const n = pick([30, 40, 50, 60]), r = rand(5, n / 2), x = rand(3, n - r - 3), y = n - r - x;
      return fracQ(
        `Lấy một viên bi từ hộp, xem màu rồi trả lại. Làm như vậy ${n} lần thì có ${r} lần lấy được bi đỏ, ${x} lần lấy được bi xanh, các lần còn lại lấy được bi vàng. Tỉ số của số lần lấy được bi vàng so với tổng số lần lấy là:`,
        y, n,
        B(`Số lần lấy được bi vàng: ${n} − ${r} − ${x} = ${y} lần.`, `Tỉ số so với TỔNG số lần lấy: ${y}/${n}${gcd(y, n) > 1 ? ' (rút gọn)' : ''}.`),
        [[y, r + x], [r, n], [x, n]],
      );
    }],
    ['Tư duy: biểu đồ hình quạt – so sánh hai phần', () => {
      let N = 0, a = 0, b = 0, c = 0;
      do { N = pick([40, 60, 80, 100, 120]); a = pick([25, 30, 35, 40]); b = pick([15, 20, 25]); c = 100 - a - b; } while (c <= b || (N * (c - b)) % 100 !== 0 || (N * b) % 100 !== 0 || (N * c) % 100 !== 0);
      const ans = (N * (c - b)) / 100;
      return numQ(
        `Biểu đồ hình quạt cho biết khối 5 có ${N} học sinh: ${a}% thích môn Toán, ${b}% thích môn Tiếng Việt, số còn lại thích môn Khoa học. Số học sinh thích Khoa học nhiều hơn số học sinh thích Tiếng Việt bao nhiêu bạn?`,
        ans,
        B(`Phần trăm thích Khoa học: 100% − ${a}% − ${b}% = ${c}%.`, `Thích Khoa học nhiều hơn Tiếng Việt: ${c}% − ${b}% = ${c - b}%.`, `Số bạn: ${N} × ${c - b} : 100 = ${ans} bạn.`),
        [(N * c) / 100, (N * b) / 100, c - b],
      );
    }],
    ['Tư duy: tung đồng xu – tỉ số mặt còn lại', () => {
      const n = pick([20, 30, 40, 50]), s = rand(5, n - 5), ng = n - s;
      return fracQ(
        `Bạn Mai tung một đồng xu ${n} lần, trong đó có ${s} lần xuất hiện mặt sấp. Tỉ số của số lần xuất hiện mặt NGỬA so với tổng số lần tung là:`,
        ng, n,
        B(`Số lần xuất hiện mặt ngửa: ${n} − ${s} = ${ng} lần.`, `Tỉ số so với tổng số lần tung: ${ng}/${n}${gcd(ng, n) > 1 ? ' (rút gọn)' : ''}.`),
        [[s, n], [ng, s], [s, ng]],
      );
    }],
  ],

  'hk2-on-tap-hinh-hoc': [
    ['Tư duy: đào ao tròn trong mảnh đất', () => {
      const [a, b] = longFirst(rand(20, 50), rand(16, 40)), r = rand(3, Math.floor(b / 2) - 1), S = 100 * a * b - 314 * r * r;
      return decQ(
        `Một mảnh đất hình chữ nhật dài ${a} m, rộng ${b} m. Ở giữa mảnh đất người ta đào một cái ao hình tròn bán kính ${r} m. Diện tích phần đất còn lại là bao nhiêu mét vuông? (π = 3,14)`,
        S, 2,
        B(`Diện tích mảnh đất: ${a} × ${b} = ${a * b} m².`, `Diện tích ao: ${r} × ${r} × 3,14 = ${dec(314 * r * r, 2)} m².`, `Còn lại: ${a * b} − ${dec(314 * r * r, 2)} = ${dec(S, 2)} m².`),
        [100 * a * b - 628 * r, 100 * a * b - 314 * 4 * r * r, 314 * r * r],
      );
    }],
    ['Tư duy: hình vuông cùng chu vi với hình chữ nhật', () => {
      let a = 0, b = 0;
      do { [a, b] = longFirst(rand(8, 30), rand(4, 20)); } while ((a + b) % 2 !== 0 || a === b);
      const s = (a + b) / 2, diff = s * s - a * b;
      return numQ(
        `Một hình vuông có chu vi bằng chu vi hình chữ nhật dài ${a} cm, rộng ${b} cm. Diện tích hình vuông lớn hơn diện tích hình chữ nhật bao nhiêu xăng-ti-mét vuông?`,
        diff,
        B(`Chu vi hình chữ nhật: (${a} + ${b}) × 2 = ${2 * (a + b)} cm; cạnh hình vuông: ${2 * (a + b)} : 4 = ${s} cm.`, `Diện tích hình vuông: ${s} × ${s} = ${s * s} cm²; hình chữ nhật: ${a} × ${b} = ${a * b} cm².`, `Hơn: ${s * s} − ${a * b} = ${diff} cm².`),
        [s * s, a * b, diff * 2],
      );
    }],
    ['Tư duy: kính làm bể cá không nắp', () => {
      const [a, b] = longFirst(rand(6, 15), rand(4, 10)), c = rand(4, 9), xq = 2 * (a + b) * c, S = xq + a * b;
      return numQ(
        `Người ta làm một bể cá bằng kính, KHÔNG CÓ NẮP, dạng hình hộp chữ nhật dài ${a} dm, rộng ${b} dm, cao ${c} dm. Diện tích kính dùng làm bể là bao nhiêu đề-xi-mét vuông? (không tính mép dán)`,
        S,
        B(`Bốn mặt xung quanh: (${a} + ${b}) × 2 × ${c} = ${xq} dm².`, `Chỉ có một mặt đáy (không có nắp): ${a} × ${b} = ${a * b} dm².`, `Kính cần dùng: ${xq} + ${a * b} = ${S} dm².`),
        [xq + 2 * a * b, xq, a * b * c],
      );
    }],
    ['Tư duy: thửa ruộng hình thang trồng rau', () => {
      let a = 0, b = 0, h = 0, p = 0, S = 0, R = 0;
      do { a = rand(20, 60); b = rand(10, a - 5); h = rand(10, 30); p = pick([20, 25, 40, 60, 75]); S = ((a + b) * h) / 2; R = (S * p) / 100; } while (!isInt(S) || !isInt(R));
      return numQ(
        `Một thửa ruộng hình thang có đáy lớn ${a} m, đáy bé ${b} m, chiều cao ${h} m. Người ta dùng ${p}% diện tích để trồng rau. Hỏi diện tích trồng rau là bao nhiêu mét vuông?`,
        R,
        B(`Diện tích thửa ruộng: (${a} + ${b}) × ${h} : 2 = ${fmt(S)} m².`, `Diện tích trồng rau: ${fmt(S)} × ${p} : 100 = ${fmt(R)} m².`),
        [S, S - R, ((a + b) * h * p) / 100].filter(isInt),
      );
    }],
  ],

  'hk2-bai-toan-tong-hop': [
    ['Tư duy: giờ đến nơi khi có nghỉ dọc đường', () => {
      let v = 0, tMin = 0;
      do { v = pick([30, 40, 45, 50, 60]); tMin = pick([90, 120, 150, 180, 210]); } while ((v * tMin) % 60 !== 0);
      const D = (v * tMin) / 60, rest = pick([15, 20, 30]), start = 60 * rand(6, 8) + pick([0, 15, 30, 45]), arrive = start + tMin + rest;
      return strQ(
        `Quãng đường từ nhà bác Ba đến thành phố dài ${D} km. Bác đi ô tô với vận tốc ${v} km/giờ, khởi hành lúc ${hm(start)} và nghỉ dọc đường ${rest} phút. Hỏi bác đến thành phố lúc mấy giờ?`,
        hm(arrive),
        wrongTimes(arrive, [start + tMin, arrive + rest, arrive + 30, start + tMin - rest]),
        B(`Thời gian xe chạy: ${D} : ${v} = ${dur(tMin)}.`, `Cộng thời gian nghỉ: ${dur(tMin)} + ${rest} phút = ${dur(tMin + rest)}.`, `Đến nơi lúc: ${hm(start)} + ${dur(tMin + rest)} = ${hm(arrive)}.`),
      );
    }],
    ['Tư duy: hai vòi cùng chảy vào bể', () => {
      let V = 0, c = 0, a = 0, b = 0, need = 0;
      do { V = 100 * rand(5, 20); c = pick([20, 25, 40, 50]); a = rand(5, 20); b = rand(5, 20); need = (V * (100 - c)) / 100; } while (!isInt(need) || need % (a + b) !== 0 || need / (a + b) > 120);
      const t = need / (a + b), have = V - need;
      return numQ(
        `Một bể chứa được ${fmt(V)} lít nước, hiện đang có lượng nước bằng ${c}% sức chứa của bể. Người ta mở cùng lúc hai vòi: vòi thứ nhất mỗi phút chảy ${a} lít, vòi thứ hai mỗi phút chảy ${b} lít. Hỏi sau bao nhiêu phút thì bể đầy?`,
        t,
        B(`Lượng nước đang có: ${fmt(V)} × ${c} : 100 = ${fmt(have)} lít; còn thiếu: ${fmt(V)} − ${fmt(have)} = ${fmt(need)} lít.`, `Mỗi phút hai vòi chảy được: ${a} + ${b} = ${a + b} lít.`, `Thời gian: ${fmt(need)} : ${a + b} = ${t} phút.`),
        [V / (a + b), need / a, t * 2].filter(isInt),
      );
    }],
    ['Tư duy: mua hàng có giảm giá', () => {
      let n = 0, x = 0, m = 0, y = 0, disc = 0, total = 0, pay = 0, note = 0;
      do {
        n = rand(3, 10); x = 1000 * rand(5, 15); m = rand(2, 6); y = 1000 * rand(3, 12); disc = pick([10, 20]);
        total = n * x + m * y; pay = (total * (100 - disc)) / 100; note = pick([100000, 200000, 500000]);
      } while (pay > note || !isInt(pay));
      return numQ(
        `Bạn Minh mua ${n} quyển vở, giá ${fmt(x)} đồng một quyển, và ${m} cây bút, giá ${fmt(y)} đồng một cây. Cửa hàng giảm giá ${disc}% trên tổng số tiền. Minh đưa ${fmt(note)} đồng. Hỏi Minh được trả lại bao nhiêu tiền?`,
        note - pay,
        B(`Tổng tiền: ${n} × ${fmt(x)} + ${m} × ${fmt(y)} = ${fmt(total)} đồng.`, `Sau khi giảm ${disc}%: ${fmt(total)} × (100 − ${disc}) : 100 = ${fmt(pay)} đồng.`, `Trả lại: ${fmt(note)} − ${fmt(pay)} = ${fmt(note - pay)} đồng.`),
        [note - total, pay, (total * disc) / 100],
      );
    }],
    ['Tư duy: tiền xăng cho một chuyến đi', () => {
      const q = rand(6, 10), s = 50 * rand(2, 8), price = 1000 * rand(20, 25), L = (q * s) / 100;
      if (!isInt(L)) return TU_DUY['hk2-bai-toan-tong-hop'][0][1]();
      return numQ(
        `Một ô tô cứ đi 100 km thì tiêu thụ hết ${q} lít xăng. Ô tô đi quãng đường dài ${s} km. Giá một lít xăng là ${fmt(price)} đồng. Hỏi tiền xăng cho chuyến đi là bao nhiêu?`,
        L * price,
        B(`Số lần 100 km: ${s} : 100 = ${dec(s, 2)}.`, `Số xăng cần: ${q} × ${dec(s, 2)} = ${L} lít.`, `Tiền xăng: ${L} × ${fmt(price)} = ${fmt(L * price)} đồng.`),
        [q * price, s * price / 100, L * price * 10],
      );
    }],
  ],
};

/** Share of questions in a lesson that are tư duy (multi-step reading) problems. */
export const THINK_SHARE = 0.3;
