// "Công thức cần nhớ" for every Toán 5 skill: shown under each question when reviewing a paper
// and on the Học thêm (ôn kĩ năng yếu) page. Keyed by the skill label questions carry (a lesson's
// label, or one of the written-part skills). Text uses $…$ for math, like MathText.

export interface Formula { name: string; f: string }

const F = (name: string, f: string): Formula => ({ name, f });

const TRIANGLE = F('Diện tích tam giác', '$S=a\\times h:2$ (đáy × chiều cao : 2)');
const TRAPEZOID = F('Diện tích hình thang', '$S=(a+b)\\times h:2$ (tổng hai đáy × chiều cao : 2)');
const RECT = F('Hình chữ nhật', 'Chu vi $P=(a+b)\\times2$; diện tích $S=a\\times b$');
const SQUARE = F('Hình vuông', 'Chu vi $P=a\\times4$; diện tích $S=a\\times a$');
const CIRCLE_C = F('Chu vi hình tròn', '$C=d\\times3{,}14=r\\times2\\times3{,}14$');
const CIRCLE_S = F('Diện tích hình tròn', '$S=r\\times r\\times3{,}14$ (dùng **bán kính**, $r=d:2$)');
const AREA_UNITS = F('Đơn vị đo diện tích', '$1\\,km^2=100\\,ha$; $1\\,ha=10\\,000\\,m^2$; $1\\,m^2=100\\,dm^2$; $1\\,dm^2=100\\,cm^2$ — mỗi đơn vị ứng với **2 chữ số**');
const LEN_UNITS = F('Độ dài, khối lượng', 'Mỗi đơn vị gấp $10$ lần đơn vị liền sau (**1 chữ số**): $1\\,km=1\\,000\\,m$, $1\\,m=100\\,cm$; 1 tấn = 10 tạ = 1 000 kg, $1\\,kg=1\\,000\\,g$');
const X10 = F('Nhân, chia với 10; 100; 1 000', '$\\times10,100,1000$: dời dấu phẩy sang **phải** $1,2,3$ chữ số; $:10,100,1000$ (hay $\\times0{,}1;0{,}01$): dời sang **trái**');
const ORDER = F('Thứ tự thực hiện', 'Trong ngoặc trước → nhân, chia → cộng, trừ (từ trái sang phải)');
const SUM_DIFF = F('Tổng – hiệu', 'Số lớn = (tổng + hiệu) : 2; số bé = (tổng − hiệu) : 2');
const FIND_X = F('Tìm x', 'Số hạng $=$ tổng $-$ số hạng kia; số bị trừ $=$ hiệu $+$ số trừ; số trừ $=$ số bị trừ $-$ hiệu; thừa số $=$ tích $:$ thừa số kia; số bị chia $=$ thương $\\times$ số chia; số chia $=$ số bị chia $:$ thương');
const SMART = F('Tính thuận tiện', '$a\\times b+a\\times c=a\\times(b+c)$; $a\\times b-a\\times c=a\\times(b-c)$; $a-(b+c)=a-b-c$; nhóm số tròn: $0{,}25\\times4=1$, $1{,}25\\times8=10$');
const UNIT_RATE = F('Rút về đơn vị', 'Tìm giá trị của $1$ phần (chia), rồi nhân với số phần cần tìm');
const AVG = F('Trung bình cộng', 'TBC $=$ tổng các số $:$ số các số hạng');
const PCT = F('Tỉ số phần trăm', '$a$ so với $b$: $a:b\\times100\\%$; $p\\%$ của $x$: $x:100\\times p$; biết $p\\%$ là $v$: số đó $=v:p\\times100$');
const SPEED = F('Vận tốc – quãng đường – thời gian', '$v=s:t$; $s=v\\times t$; $t=s:v$ (cùng đơn vị)');
const TIME = F('Số đo thời gian', '$1$ giờ $=60$ phút; $1$ phút $=60$ giây (**không phải 100**); $15$ phút $=0{,}25$ giờ, $30$ phút $=0{,}5$ giờ');

export const FORMULAS: Record<string, Formula[]> = {
  'Ôn tập số tự nhiên, biểu thức': [ORDER, SMART, FIND_X, F('Làm tròn', 'Xét chữ số ngay bên phải hàng cần làm tròn: $\\ge5$ thì làm tròn lên, $<5$ thì làm tròn xuống')],
  'Ôn tập phân số, hỗn số': [
    F('Cộng, trừ phân số', 'Cùng mẫu: cộng (trừ) tử, giữ mẫu; khác mẫu: **quy đồng** rồi tính'),
    F('Nhân, chia phân số', '$\\dfrac{a}{b}\\times\\dfrac{c}{d}=\\dfrac{a\\times c}{b\\times d}$; $\\dfrac{a}{b}:\\dfrac{c}{d}=\\dfrac{a}{b}\\times\\dfrac{d}{c}$'),
    F('Hỗn số', '$w\\dfrac{a}{b}=\\dfrac{w\\times b+a}{b}$'),
    F('Phân số thập phân', 'Mẫu số $10;100;1000$: $\\dfrac{7}{25}=\\dfrac{7\\times4}{25\\times4}=\\dfrac{28}{100}=0{,}28$'),
  ],
  'Đổi hỗn số và phân số': [
    F('Hỗn số → phân số', '$w\\dfrac{a}{b}=\\dfrac{w\\times b+a}{b}$ (phần nguyên × mẫu + tử, giữ mẫu)'),
    F('Phân số → hỗn số', 'Tử chia mẫu: **thương** là phần nguyên, **số dư** là tử số, giữ mẫu: $\\dfrac{17}{4}=4\\dfrac{1}{4}$'),
  ],
  'Nhân, chia nhẩm với 10; 100; 0,1; 0,01…': [X10, F('Chia cho 0,5; 0,25', '$:0{,}5=\\times2$; $:0{,}25=\\times4$')],
  'Đổi đơn vị bằng nhân, chia nhẩm': [LEN_UNITS, AREA_UNITS, F('Thể tích', '$1\\,m^3=1\\,000\\,dm^3$; $1\\,dm^3=1\\,000\\,cm^3$ (**3 chữ số**)'), F('Lớn ↔ bé', 'Sang đơn vị **bé**: nhân, dời phẩy sang phải; sang đơn vị **lớn**: chia, dời phẩy sang trái')],
  'Khái niệm số thập phân': [
    F('Các hàng', 'Phần nguyên , phần mười – phần trăm – phần nghìn: $0{,}1=\\dfrac{1}{10}$; $0{,}01=\\dfrac{1}{100}$; $0{,}001=\\dfrac{1}{1000}$'),
    F('Giá trị chữ số', 'Chữ số ở hàng phần trăm có giá trị bằng chữ số đó $\\times0{,}01$ (ví dụ $5$ ở hàng phần trăm $=0{,}05$)'),
    F('Số 0 ở cuối', '$4{,}5=4{,}50=4{,}500$ (thêm hay bỏ $0$ ở cuối phần thập phân, giá trị không đổi)'),
  ],
  'So sánh, làm tròn số thập phân': [
    F('So sánh', 'So sánh phần nguyên trước; bằng nhau thì so phần mười, phần trăm… (viết thêm $0$ cho bằng số chữ số): $8{,}2=8{,}200>8{,}148$'),
    F('Làm tròn', 'Nhìn chữ số ngay bên phải hàng cần làm tròn: $\\ge5$ tăng $1$, $<5$ giữ nguyên'),
  ],
  'Cộng, trừ số thập phân': [F('Đặt tính', '**Dấu phẩy thẳng dấu phẩy**, thêm $0$ cho đủ chữ số rồi cộng (trừ) như số tự nhiên'), FIND_X],
  'Nhân số thập phân': [F('Nhân hai số thập phân', 'Nhân như số tự nhiên rồi đếm **tổng** số chữ số thập phân của hai thừa số để đặt dấu phẩy: $1{,}2\\times0{,}35=0{,}420$'), X10],
  'Chia số thập phân': [
    F('Chia cho số tự nhiên', 'Chia như số tự nhiên; hết phần nguyên thì **đặt dấu phẩy ở thương** rồi chia tiếp'),
    F('Chia cho số thập phân', 'Dời dấu phẩy ở **số chia** sang phải cho hết, số bị chia cũng dời **bấy nhiêu** chữ số: $3{,}6:0{,}12=360:12$'),
    X10,
  ],
  'Đổi đơn vị bằng số thập phân': [LEN_UNITS, F('Lớn → bé / bé → lớn', 'Đổi sang đơn vị **bé hơn**: nhân (dời phẩy sang phải); sang đơn vị **lớn hơn**: chia (dời phẩy sang trái)')],
  'Các đơn vị đo diện tích (km², ha)': [AREA_UNITS, F('Ví dụ', '$5\\,ha\\,28\\,m^2=5{,}0028\\,ha$; $3\\,m^2\\,25\\,dm^2=3{,}25\\,m^2$; $53\\,cm^2=0{,}0053\\,m^2$')],
  'Diện tích hình tam giác': [TRIANGLE, F('Tìm ngược', 'Chiều cao $h=S\\times2:a$; đáy $a=S\\times2:h$'), F('Tam giác vuông', 'Hai cạnh góc vuông là đáy và chiều cao')],
  'Diện tích hình thang': [TRAPEZOID, F('Tìm ngược', 'Chiều cao $h=S\\times2:(a+b)$; tổng hai đáy $=S\\times2:h$')],
  'Hình tròn, đường tròn': [CIRCLE_C, CIRCLE_S, F('Bán kính – đường kính', '$d=r\\times2$; $r=d:2$; tìm ngược $d=C:3{,}14$')],
  'Tỉ số phần trăm': [PCT],
  'Toán có lời văn số thập phân': [UNIT_RATE, SUM_DIFF, RECT, AVG],
  'Đặt tính rồi tính (số thập phân)': [
    F('Cộng, trừ', '**Dấu phẩy thẳng dấu phẩy**, thêm $0$ cho đủ chữ số'),
    F('Nhân', 'Đếm **tổng** số chữ số thập phân của hai thừa số để đặt dấu phẩy ở tích'),
    F('Chia', 'Số chia là số thập phân: dời phẩy ở cả hai số cùng số chữ số cho số chia thành số tự nhiên'),
  ],
  'Điền số thích hợp (đổi đơn vị)': [LEN_UNITS, AREA_UNITS, F('Thể tích', '$1\\,m^3=1\\,000\\,dm^3$; $1\\,dm^3=1\\,000\\,cm^3=1$ lít (**3 chữ số**)')],
  'Giải bài toán có lời văn': [RECT, SQUARE, TRIANGLE, TRAPEZOID, CIRCLE_S, UNIT_RATE, SUM_DIFF],
  'Tính thuận tiện, tìm x': [SMART, FIND_X],
  'Hình hộp chữ nhật': [F('Hình hộp chữ nhật', '$S_{xq}=(a+b)\\times2\\times h$; $S_{tp}=S_{xq}+2\\times a\\times b$')],
  'Hình lập phương': [F('Hình lập phương', '$S_{xq}=a\\times a\\times4$; $S_{tp}=a\\times a\\times6$')],
  'Thể tích': [F('Thể tích', 'Hình hộp $V=a\\times b\\times c$; lập phương $V=a\\times a\\times a$; $1\\,m^3=1\\,000\\,dm^3$; $1\\,dm^3=1$ lít')],
  'Số đo thời gian': [TIME],
  'Vận tốc, quãng đường, thời gian': [SPEED, TIME],
  'Toán chuyển động': [SPEED, F('Hai vật chuyển động', 'Ngược chiều gặp nhau: $t=s:(v_1+v_2)$; cùng chiều đuổi kịp: $t=s:(v_1-v_2)$')],
  'Giải toán về phần trăm': [PCT, F('Giảm giá, lãi', 'Giá mới $=$ giá cũ $\\times(100\\%-p\\%)$; giá bán có lãi $=$ giá mua $\\times(100\\%+p\\%)$')],
  'Tỉ lệ, tổng/hiệu – tỉ': [UNIT_RATE, F('Tổng – tỉ, hiệu – tỉ', '$1$ phần $=$ tổng $:$ tổng số phần; $1$ phần $=$ hiệu $:$ hiệu số phần'), F('Tỉ lệ bản đồ $1:n$', 'Độ dài thật $=$ độ dài trên bản đồ $\\times n$')],
  'Thống kê và xác suất': [AVG, F('Biểu đồ hình quạt', 'Số lượng một phần $=$ tổng $\\times$ tỉ số phần trăm')],
  'Ôn tập hình học': [TRIANGLE, TRAPEZOID, CIRCLE_S, F('Hình hộp, lập phương', '$V=a\\times b\\times c$; $V=a\\times a\\times a$')],
  'Toán có lời văn tổng hợp': [UNIT_RATE, SUM_DIFF, PCT, SPEED],
  // Lớp 4 skills that have a formula worth a card.
  'Tìm hai số biết tổng và hiệu của hai số đó': [SUM_DIFF],
  'Tính chất giao hoán và kết hợp của phép cộng': [F('Giao hoán, kết hợp', '$a+b=b+a$; $(a+b)+c=a+(b+c)$')],
  'Yến. Tạ. Tấn': [F('Khối lượng', '$1$ yến $=10\\,kg$; $1$ tạ $=100\\,kg$; $1$ tấn $=1\\,000\\,kg$')],
  'Đề-xi-mét vuông. Mét vuông. Mi-li-mét vuông': [AREA_UNITS, RECT],
  'Giây. Thế kỉ': [F('Thời gian', '$1$ phút $=60$ giây; $1$ thế kỉ $=100$ năm')],
};

export function formulasFor(skill: string): Formula[] {
  return FORMULAS[skill] ?? [];
}
