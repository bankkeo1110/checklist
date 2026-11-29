// "Vì sao sai?" — looks at what the kid actually answered next to the right answer and names the
// likely slip: a misplaced decimal comma, a forgotten ": 2", radius vs diameter, 1 giờ = 100 phút,
// an order written backwards… Falls back to "compare with the worked solution" when nothing fits.
// Runs on the server (it needs the correct answers), the result is stored with each attempt.
import { parseVN } from '../qutil';
import type { ExamQuestion } from './types';
import { blankRight } from './types';

type Given = number | number[] | string[] | undefined | null;

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const fmt = (n: number) => String(Math.round(n * 1e6) / 1e6).replace('.', ',');

/** "2 giờ 15 phút" / "1 phút 20 giây" → a number in the smallest unit; NaN otherwise. */
function parseDuration(s: string): number {
  const m = s.trim().match(/^(?:(\d+)\s*giờ)?\s*(?:(\d+)\s*phút)?\s*(?:(\d+)\s*giây)?$/i);
  if (!m || (!m[1] && !m[2] && !m[3])) return NaN;
  const [h, mi, se] = [m[1], m[2], m[3]].map((x) => Number(x ?? 0));
  return m[3] !== undefined ? (h * 60 + mi) * 60 + se : h * 60 + mi;
}

/** "a/b" or "w a/b" as a value. */
function parseFrac(s: string): number {
  const m = s.trim().match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  if (!m) return NaN;
  return Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]);
}

const unitHint = (skill: string) =>
  /diện tích|km²|ha|đổi đơn vị|Điền số/i.test(skill)
    ? ' Nhớ: đơn vị đo **độ dài, khối lượng** mỗi bậc ứng với 1 chữ số, **diện tích** ứng với 2 chữ số, **thể tích** 3 chữ số.'
    : /Nhân/i.test(skill)
      ? ' Nhớ đếm **tổng** số chữ số thập phân ở cả hai thừa số.'
      : /Chia/i.test(skill)
        ? ' Nhớ dời dấu phẩy ở số bị chia **bằng đúng** số chữ số đã dời ở số chia.'
        : '';

export interface Ctx { skill?: string; content?: string; explanation?: string }

/** Numbers written in a text ("263,2 lít", "1 000"), as values. */
function numbersIn(text: string): number[] {
  return (text.replace(/\$[^$]*\$/g, ' ').match(/\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) ?? [])
    .map((t) => Number(t.replace(/ /g, '').replace(',', '.')))
    .filter((n) => Number.isFinite(n));
}

/** Results of the worked solution's steps: the number after each "=". */
function stepResults(explanation: string): number[] {
  return (explanation.match(/=\s*(\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?)/g) ?? [])
    .map((m) => Number(m.replace(/^=\s*/, '').replace(/ /g, '').replace(',', '.')));
}

const PLACES = ['hàng trăm', 'hàng chục', 'hàng đơn vị', 'hàng phần mười', 'hàng phần trăm', 'hàng phần nghìn'];

/** A reason that only depends on the kind of question, when the numbers don't tell more. */
function skillHint(skill: string, content: string): string {
  const units = new Set((content.match(/\b(km|hm|dam|dm|cm|mm|m)(?=[²³\s,.)]|$)/g) ?? []).map((u) => u));
  const mixed = units.size > 1 && /diện tích|chu vi|dài|rộng|cao|đáy/i.test(content)
    ? ' Đề cho **hai đơn vị khác nhau** — phải đổi về cùng một đơn vị (theo đơn vị đề hỏi) trước khi tính.' : '';
  if (/làm tròn|So sánh/i.test(skill))
    return 'So sánh: phần nguyên trước, rồi phần mười, phần trăm… Làm tròn: chỉ nhìn **chữ số ngay bên phải** hàng cần làm tròn ($\ge5$ thì tăng $1$, $<5$ thì giữ nguyên), các chữ số sau bỏ đi.' + mixed;
  if (/Khái niệm số thập phân/i.test(skill))
    return 'Đếm từ dấu phẩy sang phải: chữ số thứ nhất ở **hàng phần mười**, thứ hai **phần trăm**, thứ ba **phần nghìn**; phần nguyên giữ nguyên khi viết hỗn số thành số thập phân.';
  if (/Đổi đơn vị|đơn vị đo|Điền số/i.test(skill))
    return 'Viết số đo hai đơn vị thành một đơn vị: đơn vị **nhỏ** thành phần thập phân của đơn vị lớn, đủ số chữ số theo bậc (độ dài, khối lượng 1 chữ số; diện tích 2 chữ số): $7$ tạ $9\,kg=7{,}09$ tạ vì $1$ tạ $=100\,kg$.';
  if (/phân số|hỗn số/i.test(skill))
    return 'Cộng, trừ phân số phải **quy đồng mẫu số** trước (không cộng tử với tử, mẫu với mẫu); hỗn số đổi ra phân số $w\dfrac{a}{b}=\dfrac{w\times b+a}{b}$. Bài "số còn lại": tính phần còn lại sau mỗi lần rồi mới lấy phân số của phần đó.' + mixed;
  if (/hình thang|tam giác|hình tròn|hình học/i.test(skill))
    return 'Kiểm tra lại công thức đã dùng (xem ô Công thức) và các số đã thay vào.' + mixed;
  if (/Nhân|Chia|Cộng|Đặt tính/i.test(skill))
    return 'Đặt tính lại cẩn thận: thẳng hàng, thẳng dấu phẩy, nhớ/mượn đúng, rồi đặt dấu phẩy ở kết quả theo quy tắc.' + mixed;
  return mixed.trim();
}

/** Why one answer (a number, a time, a list…) differs from the right one. */
export function whyDiffers(given: string, right: string, ctxOrSkill: Ctx | string = {}): string {
  const ctx: Ctx = typeof ctxOrSkill === 'string' ? { skill: ctxOrSkill } : ctxOrSkill;
  const skill = ctx.skill ?? '', content = ctx.content ?? '', explanation = ctx.explanation ?? '';
  const g0 = given.trim();
  if (!g0) return 'Bé bỏ trống — chưa có câu trả lời.';

  // Ordered lists "8,019; 8,148; 8,19; 8,2"
  if (right.includes(';') && given.includes(';')) {
    const gs = given.split(';').map((x) => x.trim()), rs = right.split(';').map((x) => x.trim());
    if (gs.length === rs.length && gs.slice().reverse().join(';') === rs.join(';'))
      return 'Bé xếp **ngược thứ tự** (từ lớn đến bé thay vì từ bé đến lớn, hoặc ngược lại). Đọc kĩ đề hỏi xếp theo chiều nào.';
    return 'Thứ tự chưa đúng: viết thêm chữ số $0$ cho các số có cùng số chữ số thập phân rồi so sánh từng hàng (phần nguyên → phần mười → phần trăm…).';
  }

  // Place names ("Hàng phần trăm")
  const gp = PLACES.indexOf(g0.toLowerCase()), rp = PLACES.indexOf(right.trim().toLowerCase());
  if (gp >= 0 && rp >= 0)
    return `Nhầm hàng: bé chọn ${PLACES[gp]}, đúng là ${PLACES[rp]}. Đếm từ dấu phẩy: sang **phải** là phần mười → phần trăm → phần nghìn; sang **trái** là đơn vị → chục → trăm.`;

  // Comparison signs
  if (/^[<>=]$/.test(g0) && /^[<>=]$/.test(right.trim()))
    return 'Chọn sai dấu: so sánh phần nguyên trước, bằng nhau mới so phần mười, rồi phần trăm… Nếu hai vế có phép tính hay đơn vị khác nhau thì tính ra/đổi về cùng đơn vị rồi mới so sánh.';

  // Durations
  const gd = parseDuration(given), rd = parseDuration(right);
  if (!Number.isNaN(gd) && !Number.isNaN(rd)) {
    const d = Math.abs(gd - rd);
    if (d > 0 && d % 40 === 0) return 'Bé đổi như thể **1 giờ = 100 phút** (hoặc 1 phút = 100 giây). Đúng là **1 giờ = 60 phút, 1 phút = 60 giây**: khi số phút từ $60$ trở lên thì đổi ra giờ, khi trừ không đủ thì mượn $1$ giờ $=60$ phút.';
    if (d === 60) return 'Lệch đúng $1$ giờ (hoặc $1$ phút): bé quên **nhớ** sang giờ khi cộng, hoặc quên **mượn** $1$ giờ $=60$ phút khi trừ.';
    return 'Số đo thời gian chưa đúng: tính riêng giờ, phút (giây) rồi đổi phần dư ($60$ phút $=1$ giờ).';
  }

  // Numbers (and fractions)
  let g = parseVN(given), r = parseVN(right);
  if (Number.isNaN(g)) g = parseFrac(given);
  if (Number.isNaN(r)) r = parseFrac(right);
  if (Number.isNaN(g) || Number.isNaN(r)) {
    // "7 tấn 40 kg" vs "7,405 tấn": pick the biggest/smallest after converting to one unit.
    if (/lớn nhất|bé nhất|nhỏ nhất/i.test(content))
      return 'Muốn tìm số lớn nhất/bé nhất, đổi tất cả về **cùng một đơn vị** và viết thêm $0$ cho cùng số chữ số thập phân, rồi so sánh từng hàng: $7$ tấn $40\,kg=7{,}040$ tấn.';
    return `Bé chọn "${g0}", đáp án là "${right}". ${skillHint(skill, content) || 'So lại với lời giải bên dưới.'}`;
  }
  if (near(g, r)) return 'Giá trị đúng nhưng cách viết chưa đúng yêu cầu của đề (ví dụ phải viết dạng phân số thập phân / hỗn số).';
  if (r !== 0 && g !== 0) {
    const ratio = g / r;
    for (let k = 1; k <= 6; k++) {
      const p = 10 ** k;
      if (near(ratio, p) || near(ratio, 1 / p)) {
        const P = String(p).replace(/\B(?=(\d{3})+$)/g, ' ');
        const dir = ratio > 1 ? `lớn gấp ${P} lần` : `nhỏ hơn ${P} lần`;
        return `**Sai vị trí dấu phẩy**: số của bé ${dir} đáp án — dấu phẩy bị lệch ${k} chữ số.${unitHint(skill)}`;
      }
    }
    const shape = /tam giác|hình thang/i.test(skill + content);
    const backwards = shape && /chiều cao|độ dài đáy|tổng hai đáy|đáy (?:là|dài) bao nhiêu/i.test(content) && /diện tích\s+(?:là\s+)?\d/i.test(content);
    if (backwards && near(ratio, 0.5)) return 'Kết quả chỉ bằng **một nửa** đáp án: khi tìm chiều cao (hay đáy) từ diện tích phải **nhân diện tích với 2** rồi mới chia: tam giác $h=S\\times2:a$, hình thang $h=S\\times2:(a+b)$. Bé quên nhân 2.';
    if (backwards && near(ratio, 2)) return 'Kết quả **gấp đôi** đáp án: khi tìm ngược từ diện tích chỉ nhân $2$ **một lần**: $h=S\\times2:(a+b)$ — bé nhân 2 thừa hoặc quên chia.';
    if (shape && near(ratio, 2)) return 'Kết quả **gấp đôi** đáp án: bé **quên chia 2** — diện tích tam giác $S=a\\times h:2$, hình thang $S=(a+b)\\times h:2$.';
    if (near(ratio, 2)) return 'Kết quả **gấp đôi** đáp án: có thể bé **quên chia 2** (diện tích tam giác, hình thang đều có "$:2$"), hoặc dùng **đường kính** thay cho bán kính.';
    if (near(ratio, 0.5)) return 'Kết quả chỉ bằng **một nửa** đáp án: có thể bé chia 2 thừa, hoặc dùng **bán kính** thay cho đường kính khi tính chu vi ($C=d\\times3{,}14$).';
    if (near(ratio, 4) || near(ratio, 0.25)) return 'Kết quả lệch **4 lần**: hay gặp khi tính diện tích hình tròn bằng **đường kính** thay vì bán kính ($S=r\\times r\\times3{,}14$, với $r=d:2$).';
    if (near(ratio, 3.14) || near(ratio, 1 / 3.14)) return 'Kết quả lệch đúng $3{,}14$ lần: bé **quên nhân** (hoặc nhân thừa) với $3{,}14$.';
    if (near(ratio, 100) || near(ratio, 0.01)) return 'Lệch $100$ lần: có thể bé quên **nhân/chia 100** khi tính tỉ số phần trăm.';
  }
  // Circle: area formula used for the circumference, radius vs diameter…
  if (/hình tròn|đường kính|bán kính/i.test(skill + content)) {
    for (const n of numbersIn(content)) {
      if (near(g, n * n * 3.14) && !near(r, n * n * 3.14)) return `Bé tính $${fmt(n)}\\times${fmt(n)}\\times3{,}14$ — đó là công thức **diện tích** (và chỉ dùng với **bán kính**). Chu vi hình tròn là $C=d\\times3{,}14$.`;
      if (near(g, n * 3.14) && !near(r, n * 3.14)) return `Bé tính $${fmt(n)}\\times3{,}14$ — đó là **chu vi** khi $${fmt(n)}$ là đường kính. Diện tích phải dùng **bán kính**: $S=r\\times r\\times3{,}14$.`;
    }
  }
  // Stopped half-way: the answer is one of the solution's earlier steps.
  const steps = stepResults(explanation);
  if (steps.some((v) => near(v, g)) && !near(steps[steps.length - 1] ?? NaN, g))
    return `$${fmt(g)}$ mới là kết quả của **một bước giữa chừng** — bé dừng quá sớm. Đọc lại câu hỏi: đề hỏi gì thì phải tính tiếp đến đó (xem các bước trong lời giải).`;
  // Copied a number from the question.
  if (numbersIn(content).some((v) => near(v, g)))
    return `$${fmt(g)}$ là một số **có sẵn trong đề**, chưa phải kết quả. Xác định đề hỏi gì rồi chọn phép tính phù hợp.`;

  const diff = Math.abs(g - r);
  if (diff > 0 && diff / Math.max(Math.abs(r), 1e-9) < 0.02)
    return 'Rất gần đáp án — chỉ sai ở vài chữ số cuối: kiểm tra lại phép tính (nhớ, mượn) hoặc cách làm tròn.';
  const hint = skillHint(skill, content);
  if (hint) return `Kết quả chưa đúng. ${hint}`;
  if (/[,.]/.test(right) || /[,.]/.test(given))
    return 'Kết quả khác đáp án: kiểm tra từng bước trong lời giải — đặt dấu phẩy đúng chỗ, đổi cùng đơn vị trước khi tính, và chọn đúng phép tính (cộng/trừ/nhân/chia).';
  return 'Kết quả khác đáp án: đọc lại đề xem đã cho gì, hỏi gì, rồi đối chiếu từng bước với lời giải bên dưới để tìm bước tính nhầm.';
}

/** The line of a multi-part question that holds blank i (so its numbers, not the others', count). */
function blankContext(content: string, i: number): string {
  let seen = 0;
  for (const line of content.split('\n')) {
    const n = (line.match(/\{\}/g) ?? []).length;
    if (i < seen + n) return line;
    seen += n;
  }
  return content;
}

/** One line per wrong part of a question ("b) …"), empty when everything is right. */
export function diagnose(q: ExamQuestion, given: Given): string[] {
  if (given === undefined || given === null || (Array.isArray(given) && given.length === 0))
    return ['Bé chưa trả lời câu này.'];
  const ctx: Ctx = { skill: q.skill, content: q.content, explanation: q.explanation };
  switch (q.type) {
    case 'single': {
      const right = q.choices?.[q.correctChoices?.[0] ?? -1] ?? '';
      if (typeof given !== 'number' || given === q.correctChoices?.[0]) return [];
      return [whyDiffers(q.choices?.[given] ?? '', right, ctx)];
    }
    case 'multi':
      return ['Chưa chọn đủ hoặc chọn thừa đáp án: câu này có thể có nhiều đáp án đúng, xét từng lựa chọn một.'];
    case 'fill': {
      const blanks = q.blanks ?? [], gs = (given as string[]) ?? [];
      const many = blanks.length > 1;
      return blanks.flatMap((b, i) => {
        if (blankRight(gs[i] ?? '', b)) return [];
        const why = whyDiffers(gs[i] ?? '', b, { ...ctx, content: blankContext(q.content, i) });
        return [many ? `Ô ${i + 1}: bé ghi "${(gs[i] ?? '').trim() || '…'}", đúng là "${b}". ${why}` : why];
      });
    }
    case 'choose': {
      const gs = (given as number[]) ?? [];
      return (q.dropdowns ?? []).flatMap((d, i) =>
        gs[i] === d.correct ? [] : [`Ô ${i + 1}: ${whyDiffers(d.options[gs[i]] ?? '', d.options[d.correct], ctx)}`]);
    }
    default:
      return [];
  }
}
