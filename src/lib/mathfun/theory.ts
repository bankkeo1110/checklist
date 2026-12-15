// Lý thuyết for every lesson, written for a kid reading alone: what the rule *means* (bản chất),
// each case separately with its own example, and the slip kids make most. Overrides the short
// `rule` / `examples` in the curriculum files (see curriculum.ts). One line = one paragraph;
// **bold** and $math$ as in MathText.

type Theory = { rule: string; examples: { q: string; a: string }[] };
const r = String.raw;

export const THEORY: Record<string, Theory> = {
  // ─── Đảo 1 ─────────────────────────────────────────────────────────────────
  'kn-on-tap-so-tu-nhien': {
    rule: r`💡 **Bản chất:** mỗi chữ số có giá trị tùy theo **hàng** nó đứng; đi sang trái một hàng thì giá trị gấp $10$ lần.
**① Giá trị của chữ số**
Đếm hàng từ phải sang trái: đơn vị, chục, trăm, nghìn, chục nghìn, trăm nghìn, triệu…
👉 Trong $3\,472\,105$: chữ số $4$ ở hàng trăm nghìn nên có giá trị $400\,000$; chữ số $7$ ở hàng chục nghìn, giá trị $70\,000$.
[[place 3472105 @2,3 # Chữ số $4$ ở hàng trăm nghìn, chữ số $7$ ở hàng chục nghìn]]
**② Làm tròn số**
Chỉ nhìn **chữ số ngay bên phải** hàng cần làm tròn: từ $5$ trở lên thì hàng đó tăng thêm $1$; bé hơn $5$ thì giữ nguyên. Các chữ số phía sau đều thành $0$.
👉 $4\,386\,512$ làm tròn đến hàng nghìn: chữ số hàng trăm là $5$ nên tăng lên → $4\,387\,000$. Đến hàng trăm nghìn: chữ số hàng chục nghìn là $8$ → $4\,400\,000$.
[[round 4386512 4386000 4387000 # $4\,386\,512$ nằm gần $4\,387\,000$ hơn]]
**③ Thứ tự thực hiện phép tính**
Trong ngoặc trước → nhân, chia (từ trái sang phải) → cộng, trừ (từ trái sang phải).
[[chips Trong ngoặc ( ) | Nhân, chia (trái → phải) | Cộng, trừ (trái → phải)]]
👉 $200+30\times4=200+120=320$ (không phải $230\times4$). $(200+30)\times4=230\times4=920$.
**④ Tìm thành phần chưa biết**
Hỏi "số đó được tạo ra thế nào" rồi làm ngược lại: thừa số $=$ tích $:$ thừa số kia; số bị chia $=$ thương $\times$ số chia; số trừ $=$ số bị trừ $-$ hiệu.
👉 $? \times 25=1\,500$ → $1\,500:25=60$. $? : 12=45$ → $45\times12=540$.
**⑤ Tính thuận tiện**
Hai tích có **chung một thừa số** thì gom lại: $a\times b+a\times c=a\times(b+c)$. Ghép các cặp tròn: $25\times4=100$, $125\times8=1\,000$.
👉 $2\,025\times17+83\times2\,025=2\,025\times(17+83)=2\,025\times100=202\,500$.
⚠️ **Hay nhầm:** cộng trước rồi mới nhân khi không có ngoặc; làm tròn mà nhìn nhầm chữ số (phải nhìn chữ số ngay bên phải).`,
    examples: [
      { q: r`Trong số $58\,604\,317$, chữ số $6$ có giá trị bao nhiêu?`, a: r`Đếm từ phải: $7$ đơn vị, $1$ chục, $3$ trăm, $4$ nghìn, $0$ chục nghìn, $6$ trăm nghìn → giá trị $600\,000$.` },
      { q: r`Làm tròn $7\,249\,800$ đến hàng chục nghìn.`, a: r`Hàng chục nghìn là chữ số $4$; bên phải nó là $9\ge5$ → tăng $4$ thành $5$: $7\,250\,000$.` },
      { q: r`$1\,500+(750+250):2$`, a: r`Trong ngoặc trước: $1\,000$; chia trước cộng sau: $1\,000:2=500$; $1\,500+500=2\,000$.` },
      { q: r`$125\times36\times8$`, a: r`Đổi chỗ để ghép cặp tròn: $(125\times8)\times36=1\,000\times36=36\,000$.` },
    ],
  },

  'hk1-on-tap-phan-so': {
    rule: r`💡 **Bản chất:** phân số $\dfrac{a}{b}$ là chia một cái bánh thành $b$ phần **bằng nhau** rồi lấy $a$ phần. Chỉ cộng, trừ được khi các phần **cùng cỡ** (cùng mẫu số).
[[frac 3/5 # Chia thành $5$ phần bằng nhau, lấy $3$ phần: $\dfrac{3}{5}$]]
**① Cộng, trừ cùng mẫu số**
Cộng (trừ) tử số, **giữ nguyên** mẫu số.
👉 $\dfrac{2}{7}+\dfrac{3}{7}=\dfrac{5}{7}$ (2 phần cộng 3 phần cùng cỡ là 5 phần).
[[frac 2/7 + 3/7 = 5/7]]
**② Cộng, trừ khác mẫu số**
**Quy đồng** cho cùng mẫu số rồi làm như ①. Mẫu số chung thường là số nhỏ nhất chia hết cho cả hai mẫu.
👉 $\dfrac{1}{2}+\dfrac{1}{3}=\dfrac{3}{6}+\dfrac{2}{6}=\dfrac{5}{6}$. Không được làm $\dfrac{1+1}{2+3}$.
[[frac 1/2 + 1/3 = 3/6 + 2/6 = 5/6 # Quy đồng là cắt lại cho các phần **cùng cỡ** rồi mới cộng]]
**③ Nhân phân số**
Tử nhân tử, mẫu nhân mẫu. Nhân với số tự nhiên: chỉ nhân tử.
👉 $\dfrac{2}{3}\times\dfrac{4}{5}=\dfrac{8}{15}$; $\dfrac{2}{9}\times3=\dfrac{6}{9}=\dfrac{2}{3}$.
**④ Chia phân số**
Giữ phân số thứ nhất, **nhân với phân số thứ hai đảo ngược**.
👉 $\dfrac{3}{4}:\dfrac{2}{5}=\dfrac{3}{4}\times\dfrac{5}{2}=\dfrac{15}{8}$.
**⑤ Phân số thập phân → số thập phân**
Phân số có mẫu $10;100;1\,000$: mẫu có bao nhiêu chữ số $0$ thì sau dấu phẩy có bấy nhiêu chữ số.
👉 $\dfrac{7}{10}=0{,}7$; $\dfrac{35}{100}=0{,}35$; $\dfrac{8}{1000}=0{,}008$. Mẫu khác thì nhân cả tử và mẫu cho ra $10;100$: $\dfrac{3}{25}=\dfrac{12}{100}=0{,}12$.
⚠️ **Hay nhầm:** cộng cả tử với tử và mẫu với mẫu; quên rút gọn kết quả.`,
    examples: [
      { q: r`$\dfrac{5}{6}-\dfrac{1}{4}=?$`, a: r`Mẫu chung $12$: $\dfrac{10}{12}-\dfrac{3}{12}=\dfrac{7}{12}$.` },
      { q: r`$\dfrac{3}{8}\times\dfrac{4}{9}=?$`, a: r`$\dfrac{3\times4}{8\times9}=\dfrac{12}{72}=\dfrac{1}{6}$ (rút gọn chia cả tử và mẫu cho $12$).` },
      { q: r`$\dfrac{2}{5}:\dfrac{4}{15}=?$`, a: r`$\dfrac{2}{5}\times\dfrac{15}{4}=\dfrac{30}{20}=\dfrac{3}{2}$.` },
      { q: r`Viết $\dfrac{9}{20}$ thành số thập phân.`, a: r`$\dfrac{9\times5}{20\times5}=\dfrac{45}{100}=0{,}45$.` },
    ],
  },

  'kn-hon-so-phan-so': {
    rule: r`💡 **Bản chất:** hỗn số $2\dfrac{3}{5}$ nghĩa là **$2$ cái bánh nguyên và $\dfrac{3}{5}$ cái bánh**. Mỗi cái bánh nguyên cắt ra được $5$ phần $\dfrac{1}{5}$.
[[mixed 2 3/5 # $2\dfrac{3}{5}$: $2$ cái bánh nguyên và $\dfrac{3}{5}$ cái bánh]]
**① Hỗn số → phân số**
Đổi phần nguyên ra số phần: phần nguyên $\times$ mẫu số, rồi cộng thêm tử số; mẫu số giữ nguyên.
👉 $2\dfrac{3}{5}$: $2$ cái bánh $=2\times5=10$ phần, thêm $3$ phần là $13$ phần → $\dfrac{13}{5}$.
[[frac 5/5 + 5/5 + 3/5 = 13/5 # Mỗi bánh nguyên là $5$ phần: $5+5+3=13$ phần]]
**② Phân số → hỗn số** (khi tử lớn hơn mẫu)
Lấy tử **chia** mẫu: **thương** là số bánh nguyên (phần nguyên), **số dư** là số phần còn lẻ (tử số), mẫu số giữ nguyên.
👉 $\dfrac{17}{4}$: $17:4=4$ dư $1$ → $4\dfrac{1}{4}$. Nếu chia hết thì là số tự nhiên: $\dfrac{12}{4}=3$.
[[mixed 4 1/4 # $\dfrac{17}{4}$: $17:4=4$ dư $1$ → $4\dfrac{1}{4}$]]
**③ So sánh, cộng, trừ với hỗn số**
Đổi hết ra phân số **cùng mẫu** rồi so sánh tử số hoặc tính như phân số.
👉 $2\dfrac{1}{3}$ và $\dfrac{8}{3}$: $2\dfrac{1}{3}=\dfrac{7}{3}<\dfrac{8}{3}$.
⚠️ **Hay nhầm:** lấy phần nguyên **cộng** mẫu số ($2+5$) thay vì **nhân**; viết số dư làm phần nguyên.`,
    examples: [
      { q: r`Viết $3\dfrac{2}{7}$ thành phân số.`, a: r`$3\times7=21$ phần, thêm $2$ phần: $\dfrac{23}{7}$.` },
      { q: r`Viết $\dfrac{29}{6}$ thành hỗn số.`, a: r`$29:6=4$ dư $5$ → $4\dfrac{5}{6}$.` },
      { q: r`$1\dfrac{1}{4}+\dfrac{3}{4}=?$`, a: r`$1\dfrac{1}{4}=\dfrac{5}{4}$; $\dfrac{5}{4}+\dfrac{3}{4}=\dfrac{8}{4}=2$.` },
    ],
  },

  // ─── Đảo 2 ─────────────────────────────────────────────────────────────────
  'hk1-so-thap-phan': {
    rule: r`💡 **Bản chất:** số thập phân là cách viết **phân số thập phân** ($\dfrac{1}{10};\dfrac{1}{100};\dfrac{1}{1000}$) cho gọn. Chữ số sau dấu phẩy cho biết có bao nhiêu phần mười, phần trăm, phần nghìn.
**① Phần nguyên và phần thập phân**
Bên trái dấu phẩy là phần nguyên, bên phải là phần thập phân.
👉 $12{,}345$: phần nguyên $12$, phần thập phân $345$.
[[place 12,345 # Trái dấu phẩy là phần nguyên, phải dấu phẩy là phần thập phân]]
**② Các hàng sau dấu phẩy**
Chữ số thứ nhất sau dấu phẩy: **hàng phần mười** ($\dfrac{1}{10}$); thứ hai: **phần trăm** ($\dfrac{1}{100}$); thứ ba: **phần nghìn** ($\dfrac{1}{1000}$). Mỗi hàng bằng $\dfrac{1}{10}$ hàng bên trái nó.
👉 $54{,}376$: $3$ ở hàng phần mười (giá trị $0{,}3$), $7$ ở hàng phần trăm (giá trị $0{,}07$), $6$ ở hàng phần nghìn ($0{,}006$).
[[place 54,376 @3,4,5]]
**③ Phân số thập phân, hỗn số ↔ số thập phân**
Mẫu có bao nhiêu chữ số $0$ thì sau dấu phẩy có bấy nhiêu chữ số; thiếu thì thêm $0$ ngay sau dấu phẩy.
👉 $3\dfrac{7}{100}=3{,}07$ (mẫu $100$ có hai số $0$ nên cần $2$ chữ số: $07$); $0{,}35=\dfrac{35}{100}$.
**④ Số thập phân bằng nhau**
Thêm hay bỏ chữ số $0$ ở **cuối** phần thập phân, giá trị không đổi.
👉 $4{,}5=4{,}50=4{,}500$. Nhưng $4{,}05\ne4{,}5$ (số $0$ không ở cuối).
⚠️ **Hay nhầm:** $3\dfrac{7}{100}$ viết thành $3{,}7$ (thiếu số $0$); nhầm hàng phần mười với hàng chục.`,
    examples: [
      { q: r`Trong số $54{,}376$, chữ số $7$ ở hàng nào, giá trị bao nhiêu?`, a: r`Chữ số thứ hai sau dấu phẩy → hàng phần trăm, giá trị $0{,}07=\dfrac{7}{100}$.` },
      { q: r`Viết $5\dfrac{3}{1000}$ thành số thập phân.`, a: r`Mẫu $1\,000$ cần $3$ chữ số sau dấu phẩy: $003$ → $5{,}003$.` },
      { q: r`Số gồm $2$ chục, $4$ đơn vị, $6$ phần trăm.`, a: r`Không có phần mười nên viết $0$: $24{,}06$.` },
    ],
  },

  'hk1-so-sanh-lam-tron-stp': {
    rule: r`💡 **Bản chất:** so sánh từ hàng có giá trị **lớn nhất** (bên trái) sang hàng nhỏ dần; hàng nào khác nhau trước thì quyết định.
**① So sánh hai số thập phân**
So **phần nguyên** trước: số nào có phần nguyên lớn hơn thì lớn hơn (không cần xem sau dấu phẩy).
👉 $12{,}1>9{,}876$ vì $12>9$.
Phần nguyên bằng nhau: so lần lượt **phần mười → phần trăm → phần nghìn**. Thêm số $0$ cho cùng số chữ số sẽ dễ nhìn.
👉 $5{,}38$ và $5{,}4$: viết $5{,}4=5{,}40$; phần mười $3<4$ nên $5{,}38<5{,}4$ (số có nhiều chữ số hơn **chưa chắc** lớn hơn).
[[place 5,38 @2 # $5{,}38$: phần mười là $3$]]
[[place 5,40 @2 # $5{,}40$: phần mười là $4$ → lớn hơn]]
**② Sắp xếp**
So sánh từng cặp như ①, hoặc viết tất cả cùng số chữ số thập phân rồi xếp như số tự nhiên.
👉 $8{,}2;\ 8{,}148;\ 8{,}19;\ 8{,}019$ → $8{,}200;\ 8{,}148;\ 8{,}190;\ 8{,}019$ → từ bé đến lớn: $8{,}019<8{,}148<8{,}19<8{,}2$.
**③ Làm tròn số thập phân**
Nhìn **chữ số ngay bên phải** hàng cần làm tròn: $\ge5$ thì hàng đó tăng $1$; $<5$ thì giữ nguyên; bỏ hết các chữ số phía sau.
👉 $12{,}478$ đến hàng phần trăm: nhìn $8\ge5$ → $12{,}48$. Đến hàng phần mười: nhìn $7\ge5$ → $12{,}5$. Đến số tự nhiên: nhìn $4<5$ → $12$.
[[round 12,478 12,47 12,48 # Làm tròn đến hàng phần trăm: $12{,}478\approx12{,}48$]]
⚠️ **Hay nhầm:** nghĩ $5{,}38>5{,}4$ vì "$38>4$"; làm tròn mà nhìn chữ số cuối cùng thay vì chữ số ngay bên phải.`,
    examples: [
      { q: r`So sánh $7{,}09$ và $7{,}1$.`, a: r`$7{,}1=7{,}10$; phần mười $0<1$ nên $7{,}09<7{,}1$.` },
      { q: r`Làm tròn $3{,}9561$ đến hàng phần mười.`, a: r`Chữ số bên phải hàng phần mười là $5$ → tăng $9$ lên $10$, nhớ sang phần nguyên: $4{,}0$ hay $4$.` },
      { q: r`Tìm một số thập phân ở giữa $2{,}3$ và $2{,}4$.`, a: r`Viết $2{,}30$ và $2{,}40$; chọn $2{,}35$ (hoặc $2{,}31$…).` },
    ],
  },

  'hk1-don-vi-do': {
    rule: r`💡 **Bản chất:** đơn vị độ dài, khối lượng hơn kém nhau **$10$ lần mỗi bậc**, nên mỗi đơn vị ứng với **$1$ chữ số**. Đổi đơn vị chỉ là dời dấu phẩy.
Bảng độ dài: $km \to hm \to dam \to m \to dm \to cm \to mm$. Bảng khối lượng: tấn → tạ → yến → $kg \to hg \to dag \to g$.
[[ladder 10 km hm dam m dm cm mm]]
[[ladder 10 tấn tạ yến kg hg dag g]]
**① Số đo hai đơn vị → số thập phân của đơn vị lớn**
Đếm xem đơn vị lớn gấp đơn vị nhỏ bao nhiêu lần ($10$; $100$; $1\,000$ → $1$; $2$; $3$ chữ số), viết phần nhỏ thành ngần ấy chữ số sau dấu phẩy (thiếu thì thêm $0$ phía trước).
👉 $3\,m\ 45\,cm$: $1\,m=100\,cm$ → $2$ chữ số → $3{,}45\,m$. $7\,m\ 5\,cm=7{,}05\,m$. $2\,kg\ 50\,g$: $1\,kg=1\,000\,g$ → $3$ chữ số → $2{,}050\,kg=2{,}05\,kg$.
**② Đổi từ đơn vị lớn sang bé**
Số **to ra** → nhân → dời dấu phẩy sang **phải** (cách bao nhiêu bậc thì dời bấy nhiêu chữ số).
👉 $4{,}5\,m=450\,cm$ (từ $m$ đến $cm$ là $2$ bậc). $0{,}8\,km=800\,m$.
[[shift 4,5 2 # $4{,}5\,m=450\,cm$: từ $m$ đến $cm$ là $2$ bậc]]
**③ Đổi từ đơn vị bé sang lớn**
Số **nhỏ đi** → chia → dời dấu phẩy sang **trái**.
👉 $2\,500\,g=2{,}5\,kg$ ($3$ bậc). $35\,cm=0{,}35\,m$.
[[shift 2500 -3 # $2\,500\,g=2{,}5\,kg$: $3$ bậc]]
⚠️ **Hay nhầm:** $7\,m\ 5\,cm$ viết thành $7{,}5\,m$ (thiếu số $0$); đếm nhầm số bậc (tạ → $kg$ là $2$ bậc: $1$ tạ $=100\,kg$).`,
    examples: [
      { q: r`$9$ tấn $35\,kg=\dots$ tấn`, a: r`$1$ tấn $=1\,000\,kg$ → $3$ chữ số: $35\to035$ → $9{,}035$ tấn.` },
      { q: r`$6{,}2\,km=\dots m$`, a: r`Lớn sang bé, $3$ bậc → dời phẩy sang phải $3$ chữ số: $6\,200\,m$.` },
      { q: r`$470\,g=\dots kg$`, a: r`Bé sang lớn, $3$ bậc → dời sang trái: $0{,}47\,kg$.` },
    ],
  },

  'hk1-dien-tich-ha': {
    rule: r`💡 **Bản chất:** $1\,m^2$ là hình vuông cạnh $1\,m=10\,dm$, nên chứa $10\times10=100$ ô $1\,dm^2$. Vì vậy đơn vị diện tích hơn kém nhau **$100$ lần mỗi bậc**, mỗi đơn vị ứng với **$2$ chữ số**.
[[grid100 100 # $1\,m^2$ chứa $10\times10=100$ ô $1\,dm^2$]]
Bảng: $km^2 \to hm^2\,(ha) \to dam^2 \to m^2 \to dm^2 \to cm^2 \to mm^2$. Ghi nhớ: $1\,ha=10\,000\,m^2$; $1\,km^2=100\,ha$.
[[ladder 100 km^2 ha dam^2 m^2 dm^2 cm^2 mm^2]]
**① Đổi từ đơn vị lớn sang bé** (nhân, dời phẩy sang phải $2$ chữ số mỗi bậc)
👉 $3\,ha=30\,000\,m^2$ ($2$ bậc → $4$ chữ số). $2\,km^2=200\,ha$. $0{,}5\,m^2=50\,dm^2$.
[[shift 3 4 # $3\,ha=30\,000\,m^2$: $2$ bậc → dời $4$ chữ số]]
**② Đổi từ đơn vị bé sang lớn** (chia, dời phẩy sang trái $2$ chữ số mỗi bậc)
👉 $50\,000\,m^2=5\,ha$. $53\,cm^2=0{,}53\,dm^2=0{,}0053\,m^2$.
**③ Số đo hai đơn vị → số thập phân**
Phần đơn vị nhỏ viết thành **đủ** số chữ số ($2$ chữ số mỗi bậc), thiếu thì thêm $0$ ở trước.
👉 $3\,m^2\ 25\,dm^2=3{,}25\,m^2$ ($1$ bậc → $2$ chữ số). $3\,m^2\ 5\,dm^2=3{,}05\,m^2$. $5\,ha\ 28\,m^2=5{,}0028\,ha$ ($2$ bậc → $4$ chữ số: $0028$).
⚠️ **Hay nhầm:** dời phẩy $1$ chữ số như đơn vị độ dài; $5\,ha\ 28\,m^2$ viết thành $5{,}28\,ha$.`,
    examples: [
      { q: r`$7\,ha\ 450\,m^2=\dots ha$`, a: r`$ha$ đến $m^2$ là $2$ bậc → $4$ chữ số: $0450$ → $7{,}045\,ha$.` },
      { q: r`$0{,}25\,km^2=\dots ha$`, a: r`$1$ bậc → nhân $100$: $25\,ha$.` },
      { q: r`Một mảnh đất $120\,m\times75\,m$ rộng bao nhiêu héc-ta?`, a: r`$120\times75=9\,000\,m^2=0{,}9\,ha$.` },
    ],
  },

  // ─── Đảo 3 ─────────────────────────────────────────────────────────────────
  'hk1-cong-tru-stp': {
    rule: r`💡 **Bản chất:** chỉ cộng (trừ) các chữ số **cùng hàng**: phần mười với phần mười, phần trăm với phần trăm. Đặt **dấu phẩy thẳng dấu phẩy** là để các hàng thẳng cột.
**① Đặt tính cộng, trừ**
Viết số này dưới số kia sao cho dấu phẩy thẳng cột; số nào thiếu chữ số sau dấu phẩy thì thêm $0$; tính như số tự nhiên; đặt dấu phẩy ở kết quả thẳng cột.
👉 $12{,}5+3{,}75$: viết $12{,}50+3{,}75=16{,}25$. $8-2{,}35$: viết $8{,}00-2{,}35=5{,}65$.
[[column 12,5 + 3,75 = 16,25 # Dấu phẩy thẳng cột · số $0$ màu cam là viết thêm]]
[[column 8 - 2,35 = 5,65]]
**② Tìm x**
Số hạng $=$ tổng $-$ số hạng kia. Số bị trừ $=$ hiệu $+$ số trừ. Số trừ $=$ số bị trừ $-$ hiệu.
👉 $x+2{,}4=7$ → $x=7-2{,}4=4{,}6$. $x-1{,}25=3{,}5$ → $x=3{,}5+1{,}25=4{,}75$.
**③ Tính nhanh**
Đổi chỗ, ghép các số có tổng tròn (phần thập phân cộng lại bằng $1$ hoặc $0$).
👉 $4{,}6+3{,}7+5{,}4=(4{,}6+5{,}4)+3{,}7=10+3{,}7=13{,}7$. $9{,}8-2{,}3-1{,}7=9{,}8-(2{,}3+1{,}7)=9{,}8-4=5{,}8$.
⚠️ **Hay nhầm:** đặt các số thẳng lề phải như số tự nhiên ($12{,}5$ dưới $3{,}75$ lệch hàng); quên nhớ sang phần nguyên.`,
    examples: [
      { q: r`$27{,}08+5{,}9=?$`, a: r`Thêm $0$: $27{,}08+5{,}90=32{,}98$.` },
      { q: r`$15-7{,}26=?$`, a: r`$15{,}00-7{,}26=7{,}74$.` },
      { q: r`Tìm $x$: $10-x=3{,}45$`, a: r`Số trừ $=$ số bị trừ $-$ hiệu: $x=10-3{,}45=6{,}55$.` },
    ],
  },

  'hk1-nhan-stp': {
    rule: r`💡 **Bản chất:** nhân như số tự nhiên, rồi trả lại đúng **số chữ số thập phân**. Ví dụ $1{,}2\times0{,}3=\dfrac{12}{10}\times\dfrac{3}{10}=\dfrac{36}{100}=0{,}36$: mẫu $10\times10=100$ nên kết quả có $2$ chữ số sau dấu phẩy.
**① Số thập phân × số tự nhiên**
Nhân như số tự nhiên; tích có bao nhiêu chữ số sau dấu phẩy **bằng** thừa số thập phân.
👉 $2{,}5\times4$: $25\times4=100$; $2{,}5$ có $1$ chữ số → $10{,}0=10$. $1{,}36\times7$: $136\times7=952$ → $9{,}52$.
**② Số thập phân × số thập phân**
Nhân như số tự nhiên; đếm **tổng** số chữ số sau dấu phẩy của **cả hai** thừa số, tách ra ở tích bấy nhiêu chữ số (thiếu thì thêm $0$ ở trước).
👉 $1{,}2\times0{,}3$: $12\times3=36$; tổng $1+1=2$ chữ số → $0{,}36$. $0{,}25\times0{,}4$: $25\times4=100$; $2+1=3$ chữ số → $0{,}100=0{,}1$.
[[chips $12\times3=36$ | Đếm $1+1=2$ chữ số | Tách $2$ chữ số: $0{,}36$]]
**③ Nhân nhẩm với $10;100;1\,000$ và $0{,}1;0{,}01;0{,}001$**
$\times10;100;1\,000$: dời phẩy sang **phải** $1;2;3$ chữ số. $\times0{,}1;0{,}01;0{,}001$: dời sang **trái** $1;2;3$ chữ số (xem bài Nhân, chia nhẩm).
**④ Tính nhanh**
Ghép cặp tròn: $0{,}25\times4=1$; $2{,}5\times4=10$; $0{,}125\times8=1$; $a\times b+a\times c=a\times(b+c)$.
👉 $0{,}25\times7{,}9\times4=(0{,}25\times4)\times7{,}9=7{,}9$.
⚠️ **Hay nhầm:** chỉ đếm chữ số thập phân của một thừa số; đặt dấu phẩy thẳng cột như phép cộng.`,
    examples: [
      { q: r`$3{,}14\times6=?$`, a: r`$314\times6=1\,884$; $3{,}14$ có $2$ chữ số → $18{,}84$.` },
      { q: r`$0{,}07\times0{,}5=?$`, a: r`$7\times5=35$; tổng $2+1=3$ chữ số → thêm $0$ ở trước: $0{,}035$.` },
      { q: r`$4{,}6\times2{,}5+4{,}6\times7{,}5$`, a: r`Chung thừa số $4{,}6$: $4{,}6\times(2{,}5+7{,}5)=4{,}6\times10=46$.` },
    ],
  },

  'hk1-chia-stp': {
    rule: r`💡 **Bản chất:** thương **không đổi** khi nhân cả số bị chia và số chia với cùng một số. Nhờ vậy luôn đưa được về phép chia cho **số tự nhiên**.
**① Số thập phân : số tự nhiên**
Chia như số tự nhiên; khi chia xong **phần nguyên** (gặp dấu phẩy) thì viết dấu phẩy vào thương, rồi chia tiếp.
👉 $8{,}4:4$: $8:4=2$, viết dấu phẩy, $4:4=1$ → $2{,}1$.
**② Số tự nhiên : số tự nhiên, còn dư**
Chia hết phần nguyên mà còn dư: viết dấu phẩy vào thương, thêm $0$ vào bên phải số dư, chia tiếp.
👉 $7:2=3$ dư $1$; viết dấu phẩy, $10:2=5$ → $3{,}5$. $3:4$: $3<4$ nên thương $0$, phẩy, $30:4=7$ dư $2$, $20:4=5$ → $0{,}75$.
**③ Chia cho số thập phân**
Đếm số chữ số sau dấu phẩy của **số chia**, dời dấu phẩy của **cả hai số** sang phải bấy nhiêu chữ số (thiếu thì thêm $0$), rồi chia như ① hoặc ②.
👉 $4{,}5:0{,}9=45:9=5$. $3{,}6:0{,}12=360:12=30$ (dời $2$ chữ số, $3{,}6\to360$). $12:0{,}5=120:5=24$.
[[shift 3,6 2 # Số bị chia: $3{,}6\to360$]]
[[shift 0,12 2 # Số chia: $0{,}12\to12$ — dời **cả hai** cùng $2$ chữ số]]
**④ Chia nhẩm**
$:10;100;1\,000$: dời phẩy sang **trái** $1;2;3$ chữ số. $:0{,}1;0{,}01;0{,}001$: dời sang **phải**. $:0{,}5=\times2$; $:0{,}25=\times4$.
⚠️ **Hay nhầm:** chỉ dời dấu phẩy ở số chia mà quên số bị chia; quên viết dấu phẩy vào thương khi chia hết phần nguyên.`,
    examples: [
      { q: r`$19{,}5:6=?$`, a: r`$19:6=3$ dư $1$; viết phẩy; hạ $5$: $15:6=2$ dư $3$; thêm $0$: $30:6=5$ → $3{,}25$.` },
      { q: r`$2{,}88:0{,}24=?$`, a: r`Số chia có $2$ chữ số thập phân → dời phẩy cả hai $2$ chữ số: $288:24=12$.` },
      { q: r`$9:0{,}36=?$`, a: r`Dời $2$ chữ số: $900:36=25$.` },
    ],
  },

  'kn-nhan-chia-nham': {
    rule: r`💡 **Bản chất:** nhân với $100$ là **gấp $100$ lần**: mỗi chữ số lên cao $2$ hàng (phần trăm thành đơn vị, phần mười thành chục…). Vì vậy chỉ cần **dời dấu phẩy sang phải $2$ chữ số**. Chia cho $100$ thì ngược lại: số nhỏ đi $100$ lần, dời sang **trái**. Số chữ số dời $=$ số chữ số $0$ của $10;100;1\,000$.
**① Nhân với $10;100;1\,000$ — dời phẩy sang PHẢI $1;2;3$ chữ số**
Trường hợp a — **sau dấu phẩy có đủ chữ số** để dời: dời phẩy, hết.
👉 $3{,}475\times100=347{,}5$ (dời $2$ chữ số). $3{,}47\times100=347$.
[[shift 3,475 2 # $3{,}475\times100$]]
Trường hợp b — **sau dấu phẩy không đủ chữ số**: dời hết rồi **thêm chữ số $0$** cho đủ.
👉 $3{,}4\times100$: chỉ có $1$ chữ số sau phẩy, cần $2$ → $340$. $0{,}6\times1\,000=600$.
[[shift 3,4 2 # $3{,}4\times100$: không đủ chữ số → thêm $0$]]
Trường hợp c — **số tự nhiên**: viết thêm $1;2;3$ chữ số $0$ vào bên phải.
👉 $25\times100=2\,500$; $7\times1\,000=7\,000$.
**② Chia cho $10;100;1\,000$ — dời phẩy sang TRÁI $1;2;3$ chữ số**
Đủ chữ số ở phần nguyên thì dời: $235{,}6:100=2{,}356$. Không đủ thì **thêm $0$ ở trước**: $4{,}5:100=0{,}045$. Số tự nhiên coi như có dấu phẩy ở cuối: $36:1\,000=0{,}036$.
[[shift 4,5 -2 # $4{,}5:100$: thêm $0$ ở trước]]
**③ Nhân với $0{,}1;0{,}01;0{,}001$ — giống CHIA cho $10;100;1\,000$**
Vì $0{,}1=\dfrac{1}{10}$: nhân với $0{,}1$ là lấy một phần mười, tức là chia $10$.
👉 $25{,}6\times0{,}01=0{,}256$; $7\times0{,}001=0{,}007$.
**④ Chia cho $0{,}1;0{,}01;0{,}001$ — giống NHÂN với $10;100;1\,000$**
Vì trong $1$ có $10$ lần $0{,}1$, nên chia cho $0{,}1$ được gấp $10$ lần.
👉 $4{,}5:0{,}1=45$; $0{,}37:0{,}01=37$; $2{,}6:0{,}001=2\,600$.
[[shift 4,5 1 # Chia cho $0{,}1$ giống nhân $10$]]
**⑤ Chia cho $0{,}5$ và $0{,}25$**
$0{,}5=\dfrac{1}{2}$ nên $:0{,}5=\times2$; $0{,}25=\dfrac{1}{4}$ nên $:0{,}25=\times4$.
👉 $7{,}2:0{,}5=14{,}4$; $3:0{,}25=12$.
⚠️ **Hay nhầm:** dời ngược chiều (nhân mà kết quả lại nhỏ đi); quên thêm $0$ khi không đủ chữ số ($3{,}4\times100$ viết $34$).`,
    examples: [
      { q: r`$0{,}052\times1\,000=?$`, a: r`Đủ $3$ chữ số sau phẩy → dời phải $3$: $52$.` },
      { q: r`$1{,}8\times100=?$`, a: r`Chỉ $1$ chữ số sau phẩy, cần $2$ → dời rồi thêm một số $0$: $180$.` },
      { q: r`$6{,}3:100=?$`, a: r`Phần nguyên chỉ có $1$ chữ số, cần dời trái $2$ → thêm $0$ ở trước: $0{,}063$.` },
      { q: r`$12{,}5\times0{,}1=?$ và $12{,}5:0{,}1=?$`, a: r`$\times0{,}1$ là chia $10$: $1{,}25$. $:0{,}1$ là nhân $10$: $125$.` },
    ],
  },

  'kn-doi-don-vi-nham': {
    rule: r`💡 **Bản chất:** đổi đơn vị chính là **nhân hoặc chia nhẩm với $10;100;1\,000\dots$** Đơn vị lớn chứa bao nhiêu đơn vị bé thì nhân (chia) với bấy nhiêu, tức là dời dấu phẩy bấy nhiêu chữ số.
**① Đếm số chữ số cần dời**
**Độ dài, khối lượng:** mỗi đơn vị liền nhau hơn kém $10$ lần → **$1$ chữ số** mỗi bậc. $km\to hm\to dam\to m\to dm\to cm\to mm$; tấn → tạ → yến → $kg\to hg\to dag\to g$.
[[ladder 10 km hm dam m dm cm mm]]
**Diện tích:** hơn kém $100$ lần → **$2$ chữ số** mỗi bậc ($km^2\to ha\to dam^2\to m^2\to dm^2\to cm^2\to mm^2$).
[[ladder 100 km^2 ha dam^2 m^2 dm^2 cm^2 mm^2]]
👉 $m$ đến $mm$ cách $3$ bậc → $3$ chữ số ($1\,m=1\,000\,mm$). $m^2$ đến $cm^2$ cách $2$ bậc → $4$ chữ số ($1\,m^2=10\,000\,cm^2$).
**② Đơn vị lớn → đơn vị bé: NHÂN, dời phẩy sang PHẢI**
Số đo to ra. Thiếu chữ số thì thêm $0$.
👉 $4{,}5\,kg=4\,500\,g$ (nhân $1\,000$). $3{,}2\,m=320\,cm$ (nhân $100$).
[[shift 4,5 3 # $4{,}5\,kg=4\,500\,g$]]
**③ Đơn vị bé → đơn vị lớn: CHIA, dời phẩy sang TRÁI**
Số đo nhỏ đi. Thiếu chữ số thì thêm $0$ ở trước.
👉 $250\,cm=2{,}5\,m$ (chia $100$). $75\,g=0{,}075\,kg$ (chia $1\,000$). $9\,750\,ha=97{,}5\,km^2$.
[[shift 75 -3 # $75\,g=0{,}075\,kg$]]
**④ Số đo hai đơn vị → số thập phân của đơn vị lớn**
Đổi phần đơn vị bé ra đơn vị lớn như ③ rồi cộng với phần nguyên. Nhớ: phần bé phải chiếm **đủ** số chữ số ở ①.
👉 $3\,m\ 5\,mm$: $1\,m=1\,000\,mm$ → $5\,mm=0{,}005\,m$ → $3{,}005\,m$. $3\,m\ 45\,mm=3{,}045\,m$. $5\,m^2\ 7\,dm^2=5{,}07\,m^2$.
**⑤ Số thập phân → số đo hai đơn vị**
Phần nguyên giữ đơn vị lớn; phần sau dấu phẩy (đủ số chữ số ở ①) là số đơn vị bé.
👉 $3{,}05\,m=3\,m\ 5\,cm$ ($2$ chữ số $05$ ứng với $cm$). $2{,}025$ tấn $=2$ tấn $25\,kg$.
⚠️ **Hay nhầm:** $3\,m\ 5\,mm$ viết $3{,}5\,m$ (thiếu số $0$); dùng $1$ chữ số mỗi bậc cho diện tích; dời phẩy ngược chiều.`,
    examples: [
      { q: r`$7\,kg\ 50\,g=\dots kg$`, a: r`$1\,kg=1\,000\,g$ → $3$ chữ số: $50\,g=0{,}050\,kg$ → $7{,}05\,kg$.` },
      { q: r`$0{,}36\,ha=\dots m^2$`, a: r`$1\,ha=10\,000\,m^2$ → nhân $10\,000$, dời phải $4$ chữ số: $3\,600\,m^2$.` },
      { q: r`$4\,200\,g=\dots kg$`, a: r`$1\,kg=1\,000\,g$ → chia $1\,000$, dời trái $3$ chữ số: $4{,}2\,kg$.` },
      { q: r`$6{,}08$ tạ $=\dots$ tạ $\dots kg$`, a: r`$1$ tạ $=100\,kg$ → $2$ chữ số sau phẩy là $08$: $6$ tạ $8\,kg$.` },
    ],
  },

  // ─── Đảo 4 ─────────────────────────────────────────────────────────────────
  'hk1-hinh-tam-giac': {
    rule: r`💡 **Bản chất:** ghép hai tam giác giống hệt nhau thành một **hình chữ nhật** (hoặc hình bình hành) có cạnh là đáy $a$ và chiều cao $h$. Vì vậy diện tích tam giác bằng **một nửa** $a\times h$: $S=a\times h:2$.
[[shape triangle2 # Hai tam giác bằng nhau ghép thành hình chữ nhật $a\times h$]]
**① Chiều cao**
Là đoạn thẳng kẻ từ một đỉnh **vuông góc** xuống cạnh đối diện (đáy). Tam giác vuông: hai cạnh góc vuông là đáy và chiều cao của nhau. Tam giác góc tù: chiều cao có thể nằm **ngoài** tam giác.
[[shape triangle a=đáy_a h=cao_h # Chiều cao (nét đứt đỏ) vuông góc với đáy]]
**② Tính diện tích**
$S=a\times h:2$ — đáy và chiều cao phải **cùng đơn vị**.
👉 Đáy $10\,cm$, cao $6\,cm$: $S=10\times6:2=30\,cm^2$. Đáy $2\,dm$, cao $15\,cm$: đổi $2\,dm=20\,cm$ → $20\times15:2=150\,cm^2$.
[[shape triangle a=10cm h=6cm # $S=10\times6:2=30\,cm^2$]]
**③ Tìm chiều cao hoặc đáy khi biết diện tích**
Nhân diện tích với $2$ (để được $a\times h$) rồi chia cho cạnh đã biết: $h=S\times2:a$; $a=S\times2:h$.
👉 $S=24\,dm^2$, đáy $8\,dm$: $h=24\times2:8=6\,dm$.
⚠️ **Hay nhầm:** quên chia $2$; khi tìm ngược quên nhân $2$; đáy và chiều cao khác đơn vị.`,
    examples: [
      { q: r`Tam giác vuông có hai cạnh góc vuông $12\,cm$ và $9\,cm$. Diện tích?`, a: r`Hai cạnh góc vuông là đáy và cao: $12\times9:2=54\,cm^2$.` },
      { q: r`Tam giác đáy $4{,}5\,m$, cao $3{,}2\,m$. Diện tích?`, a: r`$4{,}5\times3{,}2:2=7{,}2\,m^2$.` },
      { q: r`Tam giác có $S=36\,cm^2$, chiều cao $9\,cm$. Đáy dài bao nhiêu?`, a: r`$a=36\times2:9=8\,cm$.` },
    ],
  },

  'hk1-hinh-thang': {
    rule: r`💡 **Bản chất:** ghép hai hình thang giống hệt nhau (một cái lật ngược) thành một hình bình hành có đáy là **$a+b$** và chiều cao $h$. Vậy diện tích hình thang là **một nửa** $(a+b)\times h$.
[[shape trapezoid2 # Hai hình thang bằng nhau ghép thành hình bình hành đáy $a+b$]]
**① Nhận biết**
Hình thang có **một cặp cạnh đối diện song song** gọi là hai đáy (đáy lớn $a$, đáy bé $b$). Chiều cao là khoảng cách vuông góc giữa hai đáy. Hình thang vuông: có một cạnh bên vuông góc với hai đáy, cạnh đó chính là chiều cao.
[[shape trapezoid a=đáy_lớn_a b=đáy_bé_b h=cao_h]]
**② Tính diện tích**
$S=(a+b)\times h:2$ (cùng đơn vị).
👉 Đáy $12\,cm$ và $8\,cm$, cao $5\,cm$: $(12+8)\times5:2=50\,cm^2$.
[[shape trapezoid a=12cm b=8cm h=5cm # $S=(12+8)\times5:2=50\,cm^2$]]
**③ Tìm chiều cao khi biết diện tích**
$h=S\times2:(a+b)$.
👉 $S=60\,m^2$, hai đáy $12\,m$ và $8\,m$: $h=60\times2:20=6\,m$.
**④ Tìm tổng hai đáy, một đáy**
Tổng hai đáy $=S\times2:h$; đáy kia $=$ tổng hai đáy $-$ đáy đã biết.
👉 $S=45\,cm^2$, $h=5\,cm$, đáy lớn $11\,cm$: tổng hai đáy $=45\times2:5=18\,cm$; đáy bé $=18-11=7\,cm$.
⚠️ **Hay nhầm:** chỉ lấy một đáy nhân chiều cao; quên chia $2$; hai đáy khác đơn vị.`,
    examples: [
      { q: r`Thửa ruộng hình thang đáy $26\,m$ và $18\,m$, cao $15\,m$. Diện tích?`, a: r`$(26+18)\times15:2=330\,m^2$.` },
      { q: r`Hình thang $S=84\,dm^2$, hai đáy $9\,dm$ và $5\,dm$. Chiều cao?`, a: r`$84\times2:(9+5)=168:14=12\,dm$.` },
    ],
  },

  'hk2-hinh-tron': {
    rule: r`💡 **Bản chất:** đường tròn dài gấp khoảng **$3{,}14$ lần** đường kính của nó (con số $\pi$). Diện tích hình tròn bằng diện tích một hình gần như chữ nhật có cạnh là **nửa chu vi** và **bán kính**: $r\times r\times3{,}14$.
**① Bán kính – đường kính**
Đường kính gấp đôi bán kính: $d=r\times2$; $r=d:2$.
[[shape circle r=bán_kính_r d=đường_kính_d # $d=r\times2$]]
**② Chu vi**
$C=d\times3{,}14$ hoặc $C=r\times2\times3{,}14$.
👉 $d=6\,cm$: $C=6\times3{,}14=18{,}84\,cm$. $r=5\,cm$: $C=5\times2\times3{,}14=31{,}4\,cm$.
**③ Diện tích** — luôn dùng **bán kính**
$S=r\times r\times3{,}14$. Đề cho đường kính thì **chia $2$ trước**.
👉 $r=4\,dm$: $S=4\times4\times3{,}14=50{,}24\,dm^2$. $d=10\,cm$ → $r=5\,cm$ → $S=5\times5\times3{,}14=78{,}5\,cm^2$.
[[shape circle r=4dm d=8dm # Diện tích dùng **bán kính**: $4\times4\times3{,}14=50{,}24\,dm^2$]]
**④ Tìm ngược từ chu vi**
$d=C:3{,}14$; $r=C:3{,}14:2$.
👉 $C=18{,}84\,cm$ → $d=6\,cm$, $r=3\,cm$.
⚠️ **Hay nhầm:** tính diện tích bằng đường kính (kết quả to gấp $4$); dùng công thức diện tích để tính chu vi; quên nhân $2$ khi tính chu vi từ bán kính.`,
    examples: [
      { q: r`Bánh xe đường kính $0{,}6\,m$ lăn $100$ vòng. Đi được bao xa?`, a: r`Mỗi vòng $=$ chu vi $0{,}6\times3{,}14=1{,}884\,m$; $100$ vòng: $188{,}4\,m$.` },
      { q: r`Hình tròn đường kính $8\,cm$. Diện tích?`, a: r`$r=8:2=4\,cm$; $S=4\times4\times3{,}14=50{,}24\,cm^2$.` },
      { q: r`Chu vi hình tròn $25{,}12\,m$. Bán kính?`, a: r`$d=25{,}12:3{,}14=8\,m$; $r=4\,m$.` },
    ],
  },

  'hk1-bai-toan-tong-hop': {
    rule: r`💡 **Bản chất:** bài toán có lời văn là nhiều phép tính nhỏ nối với nhau. Phải biết **đề hỏi gì**, rồi lùi lại tìm những gì cần biết trước.
**① Bốn bước giải**
(1) Đọc kĩ đề, gạch dưới cái **đã cho** và cái **phải tìm**. (2) Nghĩ xem cần tính gì trước, gì sau. (3) Tính từng bước, mỗi bước có **câu trả lời và đơn vị**. (4) Thử lại xem kết quả có hợp lí không.
[[chips Đọc kĩ, gạch chân | Tính gì trước? | Tính từng bước + đơn vị | Thử lại]]
**② Dạng rút về đơn vị**
Tìm giá trị của $1$ phần (phép chia), rồi nhân với số phần cần tìm.
👉 $4$ bao nặng $50\,kg$ → $1$ bao $12{,}5\,kg$ → $7$ bao $87{,}5\,kg$.
[[chips $4$ bao: $50\,kg$ | $1$ bao: $50:4=12{,}5\,kg$ | $7$ bao: $12{,}5\times7=87{,}5\,kg$]]
**③ Dạng tổng – hiệu**
Số lớn $=$ (tổng $+$ hiệu) $:2$; số bé $=$ (tổng $-$ hiệu) $:2$.
👉 Tổng $15{,}6$, hiệu $2{,}4$: số lớn $=(15{,}6+2{,}4):2=9$; số bé $=6{,}6$.
**④ Dạng hình chữ nhật, trung bình cộng, phần trăm**
Chu vi $=$ (dài $+$ rộng) $\times2$; diện tích $=$ dài $\times$ rộng; trung bình cộng $=$ tổng $:$ số các số; $p\%$ của $x$ $=x:100\times p$.
⚠️ **Hay nhầm:** dừng ở kết quả giữa chừng; các số đo khác đơn vị mà vẫn tính; đọc nhầm "ít hơn" thành "nhiều hơn".`,
    examples: [
      { q: r`Mảnh vườn chữ nhật dài $25{,}5\,m$, rộng kém chiều dài $7{,}5\,m$. Chu vi?`, a: r`Rộng $=25{,}5-7{,}5=18\,m$; chu vi $=(25{,}5+18)\times2=87\,m$.` },
      { q: r`Bể có $200$ lít, đã dùng $35\%$. Còn bao nhiêu lít?`, a: r`Đã dùng $200:100\times35=70$ lít; còn $200-70=130$ lít.` },
    ],
  },

  // ─── Đảo 6 ─────────────────────────────────────────────────────────────────
  'hk1-ti-so-phan-tram': {
    rule: r`💡 **Bản chất:** "phần trăm" là **phần của $100$**: $25\%$ nghĩa là cứ $100$ phần thì lấy $25$ phần, tức $\dfrac{25}{100}=0{,}25$.
[[grid100 25]]
**① Tìm tỉ số phần trăm của hai số $a$ và $b$**
Lấy $a:b$ (viết dạng số thập phân), nhân $100$ rồi viết thêm dấu $\%$.
👉 $15$ và $60$: $15:60=0{,}25=25\%$. $7$ và $8$: $7:8=0{,}875=87{,}5\%$.
**② Tìm $p\%$ của một số**
Lấy số đó chia $100$ (được $1\%$) rồi nhân $p$.
👉 $20\%$ của $150$: $150:100\times20=30$.
[[chips $150:100=1{,}5$ (là $1\%$) | $1{,}5\times20=30$ (là $20\%$)]]
**③ Tìm một số khi biết $p\%$ của nó là $v$**
Lấy $v$ chia $p$ (được $1\%$) rồi nhân $100$.
👉 $30\%$ của một số là $60$: $60:30\times100=200$.
[[chips $60:30=2$ (là $1\%$) | $2\times100=200$ (là $100\%$)]]
**④ Đổi qua lại**
$p\%=\dfrac{p}{100}$: $45\%=0{,}45$; $\dfrac{3}{4}=0{,}75=75\%$.
⚠️ **Hay nhầm:** lẫn dạng ② và ③ (đọc kĩ: biết **cả số** → dạng ②; biết **phần trăm của nó** → dạng ③); quên nhân $100$ ở dạng ①.`,
    examples: [
      { q: r`Lớp có $32$ bạn, $24$ bạn thích bơi. Bao nhiêu phần trăm số bạn thích bơi?`, a: r`$24:32=0{,}75=75\%$.` },
      { q: r`Lãi $8\%$ trên $5\,000\,000$ đồng là bao nhiêu?`, a: r`$5\,000\,000:100\times8=400\,000$ đồng.` },
      { q: r`$12\%$ số cây là $36$ cây. Có tất cả bao nhiêu cây?`, a: r`$36:12\times100=300$ cây.` },
    ],
  },

  'hk2-ti-le': {
    rule: r`💡 **Bản chất:** **tỉ số** của $a$ và $b$ là $a:b$, viết $\dfrac{a}{b}$: cho biết $a$ bằng mấy phần của $b$. Tỉ số $\dfrac{2}{3}$ nghĩa là chia ra các phần bằng nhau thì $a$ có $2$ phần, $b$ có $3$ phần — nên vẽ sơ đồ đoạn thẳng là giải được.
**① Tỉ lệ thuận — rút về đơn vị hoặc tìm tỉ số**
👉 $4$ hộp có $48$ bánh. $7$ hộp? Cách 1: $1$ hộp $48:4=12$; $7$ hộp $12\times7=84$. Cách 2 (khi chia hết): $8$ hộp gấp $4$ hộp $2$ lần → $48\times2=96$ bánh.
**② Tỉ số của hai số**
Tỉ số của $a$ và $b$ là $a:b$ hay $\dfrac{a}{b}$ (số được nhắc **trước** viết lên tử). Tỉ số của $b$ và $a$ là $\dfrac{b}{a}$ — đổi thứ tự là đổi tỉ số.
👉 Lớp có $12$ nam, $15$ nữ: tỉ số nam và nữ là $\dfrac{12}{15}=\dfrac{4}{5}$; tỉ số nữ và cả lớp là $\dfrac{15}{27}=\dfrac{5}{9}$.
**③ Tổng – tỉ**
Vẽ sơ đồ: tổng số phần; $1$ phần $=$ tổng $:$ tổng số phần.
👉 Tổng $60$, tỉ $\dfrac{2}{3}$: tổng số phần $2+3=5$; $1$ phần $=12$; số bé $24$, số lớn $36$.
[[parts Bé:2 Lớn:3 tổng=60 # $5$ phần $=60$ → $1$ phần $=12$]]
**④ Hiệu – tỉ**
$1$ phần $=$ hiệu $:$ hiệu số phần.
👉 Hiệu $15$, tỉ $\dfrac{2}{5}$: hiệu số phần $5-2=3$; $1$ phần $=5$; số bé $10$, số lớn $25$.
[[parts Bé:2 Lớn:5 hiệu=15 # Hơn nhau $3$ phần $=15$ → $1$ phần $=5$]]
**⑤ Tỉ lệ bản đồ $1:n$**
$1\,cm$ trên bản đồ ứng với $n\,cm$ thật. Độ dài thật $=$ độ dài bản đồ $\times n$ (rồi đổi đơn vị).
👉 Tỉ lệ $1:100\,000$, trên bản đồ $3\,cm$ → thật $300\,000\,cm=3\,km$.
⚠️ **Hay nhầm:** viết ngược tỉ số ($b:a$ thay vì $a:b$); ở bài tổng – tỉ chia tổng cho số phần của một số; quên đổi $cm$ ra $m$ hay $km$ ở bài bản đồ.`,
    examples: [
      { q: r`Mua $5\,m$ vải hết $150\,000$ đồng. Mua $8\,m$ hết bao nhiêu?`, a: r`$1\,m$: $150\,000:5=30\,000$; $8\,m$: $240\,000$ đồng.` },
      { q: r`$32$ con trâu và bò, số bò bằng $\dfrac{5}{3}$ số trâu. Có bao nhiêu con bò?`, a: r`Tổng số phần $5+3=8$; $1$ phần $=32:8=4$; bò $4\times5=20$ con.` },
      { q: r`Bản đồ tỉ lệ $1:10\,000\,000$, quãng đường đo được $6\,cm$. Dài thật bao nhiêu $km$?`, a: r`$6\times10\,000\,000=60\,000\,000\,cm=600\,km$.` },
      { q: r`Hai số có hiệu $36$, số bé bằng $\dfrac{3}{7}$ số lớn. Tìm số bé.`, a: r`Hiệu số phần $7-3=4$; $1$ phần $=9$; số bé $=27$.` },
    ],
  },

  'hk2-phan-tram-ung-dung': {
    rule: r`💡 **Bản chất:** giá gốc luôn là **$100\%$**. Giảm $p\%$ thì còn $(100-p)\%$; tăng (lãi) $p\%$ thì thành $(100+p)\%$.
**① Ba dạng cơ bản** (xem bài Tỉ số phần trăm)
Tỉ số: $a:b\times100\%$. $p\%$ của $x$: $x:100\times p$. Biết $p\%$ là $v$: $v:p\times100$.
**② Giảm giá**
Cách 1: tính số tiền giảm rồi trừ. Cách 2: giá mới $=$ giá cũ $\times(100-p):100$.
👉 Áo $200\,000$ đồng giảm $15\%$: giảm $30\,000$ → còn $170\,000$; hoặc $200\,000\times85:100=170\,000$.
[[percentbar -15 # Giảm $15\%$ → còn $85\%$ giá gốc]]
**③ Lãi, tăng**
Giá bán $=$ giá vốn $\times(100+p):100$.
👉 Vốn $80\,000$, lãi $25\%$: $80\,000\times125:100=100\,000$ đồng.
[[percentbar 25 # Lãi $25\%$ → giá bán bằng $125\%$ vốn]]
**④ Tìm giá gốc khi biết giá sau giảm**
Giá sau giảm ứng với $(100-p)\%$ → giá gốc $=$ giá sau $:(100-p)\times100$.
👉 Giảm $20\%$ còn $160\,000$: $160\,000:80\times100=200\,000$ đồng.
[[percentbar -20 # $160\,000$ đồng ứng với $80\%$ giá gốc]]
⚠️ **Hay nhầm:** chỉ tính số tiền giảm mà quên trừ; tìm giá gốc lại lấy giá sau giảm cộng thêm $p\%$ của chính nó.`,
    examples: [
      { q: r`Lớp $40$ học sinh, $30$ bạn đạt khá giỏi. Tỉ số phần trăm?`, a: r`$30:40=0{,}75=75\%$.` },
      { q: r`Năm nay sản lượng tăng $12\%$ so với năm ngoái ($250$ tấn). Năm nay?`, a: r`$250\times112:100=280$ tấn.` },
    ],
  },

  // ─── Đảo 7 ─────────────────────────────────────────────────────────────────
  'hk2-the-tich': {
    rule: r`💡 **Bản chất:** thể tích là **số hình lập phương nhỏ** xếp đầy được trong vật. $1\,dm^3$ là khối cạnh $1\,dm=10\,cm$, xếp được $10\times10\times10=1\,000$ khối $1\,cm^3$ — nên đơn vị thể tích hơn kém nhau **$1\,000$ lần**, mỗi đơn vị ứng với **$3$ chữ số**.
**① Đơn vị**
$1\,m^3=1\,000\,dm^3$; $1\,dm^3=1\,000\,cm^3$; **$1\,dm^3=1$ lít**.
[[ladder 1000 m^3 dm^3 cm^3]]
👉 $5\,dm^3=5\,000\,cm^3$; $2{,}5\,m^3=2\,500\,dm^3=2\,500$ lít; $3\,m^3\ 45\,dm^3=3{,}045\,m^3$ (đủ $3$ chữ số: $045$).
**② Thể tích hình hộp chữ nhật**
Một lớp đáy có $a\times b$ khối, xếp $c$ lớp: $V=a\times b\times c$ (cùng đơn vị).
👉 $6\,cm\times4\,cm\times3\,cm$: $V=72\,cm^3$.
[[cubes 6 4 3 # Mỗi lớp $6\times4=24$ khối, xếp $3$ lớp]]
**③ Thể tích hình lập phương**
$V=a\times a\times a$.
👉 Cạnh $1{,}5\,m$: $V=1{,}5\times1{,}5\times1{,}5=3{,}375\,m^3$.
[[cubes 3 3 3 # Lập phương cạnh $3$: $3\times3\times3=27$ khối]]
**④ Tìm một kích thước**
Chiều cao $=V:(a\times b)$ (thể tích chia diện tích đáy).
👉 Bể $V=1{,}2\,m^3$, đáy $1\,m\times0{,}8\,m$: cao $=1{,}2:0{,}8=1{,}5\,m$.
⚠️ **Hay nhầm:** đổi $m^3$ sang $dm^3$ mà chỉ nhân $100$; các kích thước khác đơn vị.`,
    examples: [
      { q: r`Bể dài $2\,m$, rộng $1{,}5\,m$, cao $1\,m$ chứa được bao nhiêu lít?`, a: r`$V=2\times1{,}5\times1=3\,m^3=3\,000\,dm^3=3\,000$ lít.` },
      { q: r`$4\,200\,cm^3=\dots dm^3$`, a: r`Bé sang lớn, $1$ bậc → dời trái $3$ chữ số: $4{,}2\,dm^3$.` },
    ],
  },

  'hk2-hinh-hop-chu-nhat': {
    rule: r`💡 **Bản chất:** "trải" $4$ mặt bên ra sẽ được một hình chữ nhật dài bằng **chu vi đáy**, rộng bằng **chiều cao**. Đó là diện tích xung quanh.
[[shape boxnet # Trải $4$ mặt bên ra: dài bằng chu vi đáy, rộng bằng chiều cao]]
**① Đặc điểm**
$6$ mặt là hình chữ nhật (các mặt đối diện bằng nhau), $8$ đỉnh, $12$ cạnh. Ba kích thước: dài $a$, rộng $b$, cao $h$.
[[shape box a=dài_a b=rộng_b h=cao_h]]
**Hình khai triển:** cắt dọc các cạnh rồi trải phẳng hộp ra được $6$ hình chữ nhật — diện tích tấm bìa đó chính là diện tích toàn phần. (Hình lập phương trải ra được $6$ hình vuông; hình trụ trải ra được $2$ hình tròn và $1$ hình chữ nhật.)
**② Diện tích xung quanh** ($4$ mặt bên)
$S_{xq}=(a+b)\times2\times h$ — chu vi đáy nhân chiều cao.
👉 $a=5$, $b=3$, $h=4\,(cm)$: $S_{xq}=(5+3)\times2\times4=64\,cm^2$.
**③ Diện tích toàn phần** ($6$ mặt)
$S_{tp}=S_{xq}+2\times a\times b$ (thêm $2$ mặt đáy).
👉 $64+2\times5\times3=94\,cm^2$.
**④ Thùng không nắp**
Chỉ thêm **$1$** mặt đáy: $S=S_{xq}+a\times b$.
**⑤ Tìm chiều cao**
$h=S_{xq}:\text{chu vi đáy}$.
⚠️ **Hay nhầm:** quên nhân $2$ ở chu vi đáy; thùng không nắp vẫn cộng $2$ đáy.`,
    examples: [
      { q: r`Thùng không nắp dài $1{,}2\,m$, rộng $0{,}8\,m$, cao $0{,}5\,m$. Diện tích quét sơn ngoài?`, a: r`$S_{xq}=(1{,}2+0{,}8)\times2\times0{,}5=2\,m^2$; thêm $1$ đáy $0{,}96\,m^2$ → $2{,}96\,m^2$.` },
      { q: r`Hình hộp có $S_{xq}=120\,cm^2$, đáy $7\,cm\times5\,cm$. Chiều cao?`, a: r`Chu vi đáy $=24\,cm$; $h=120:24=5\,cm$.` },
    ],
  },

  'hk2-hinh-lap-phuong': {
    rule: r`💡 **Bản chất:** hình lập phương là hình hộp chữ nhật có **dài $=$ rộng $=$ cao**; $6$ mặt là $6$ hình vuông **bằng nhau**, mỗi mặt có diện tích $a\times a$.
[[shape cube # $6$ mặt là $6$ hình vuông bằng nhau]]
**① Diện tích xung quanh** ($4$ mặt)
$S_{xq}=a\times a\times4$.
👉 Cạnh $5\,dm$: $5\times5\times4=100\,dm^2$.
**② Diện tích toàn phần** ($6$ mặt)
$S_{tp}=a\times a\times6$.
👉 Cạnh $3\,cm$: $3\times3\times6=54\,cm^2$.
**③ Tìm cạnh**
Diện tích một mặt $=S_{tp}:6$ (hoặc $S_{xq}:4$), rồi tìm số nhân với chính nó ra diện tích đó.
👉 $S_{tp}=150\,cm^2$: một mặt $25\,cm^2$, cạnh $5\,cm$ (vì $5\times5=25$).
**④ Cạnh gấp lên $k$ lần**
Diện tích gấp $k\times k$ lần (thể tích gấp $k\times k\times k$ lần).
👉 Cạnh gấp $2$ → diện tích gấp $4$, thể tích gấp $8$.
[[cubes 2 2 2 # Cạnh gấp $2$ → $2\times2\times2=8$ khối nhỏ]]
⚠️ **Hay nhầm:** nhân $4$ khi đề hỏi toàn phần; nghĩ cạnh gấp $2$ thì diện tích cũng gấp $2$.`,
    examples: [
      { q: r`Hộp lập phương cạnh $2{,}5\,dm$ dán giấy cả $6$ mặt. Cần bao nhiêu giấy?`, a: r`$2{,}5\times2{,}5\times6=37{,}5\,dm^2$.` },
      { q: r`Hình lập phương có $S_{xq}=64\,cm^2$. $S_{tp}=?$`, a: r`Một mặt $64:4=16\,cm^2$; $S_{tp}=16\times6=96\,cm^2$.` },
    ],
  },

  // ─── Đảo 8 ─────────────────────────────────────────────────────────────────
  'hk2-so-do-thoi-gian': {
    rule: r`💡 **Bản chất:** thời gian đếm theo **$60$** chứ không theo $10$: $1$ giờ $=60$ phút, $1$ phút $=60$ giây. Đủ $60$ phút mới "nhớ" sang $1$ giờ.
[[ladder 60 giờ phút giây]]
**① Cộng**
Cộng riêng giờ với giờ, phút với phút; phút từ $60$ trở lên thì đổi ra giờ.
👉 $2$ giờ $45$ phút $+1$ giờ $30$ phút $=3$ giờ $75$ phút $=4$ giờ $15$ phút.
[[chips $3$ giờ $75$ phút | $75$ phút $=1$ giờ $15$ phút | $4$ giờ $15$ phút]]
**② Trừ**
Phút không đủ trừ thì **mượn $1$ giờ $=60$ phút**.
👉 $5$ giờ $10$ phút $-2$ giờ $40$ phút $=4$ giờ $70$ phút $-2$ giờ $40$ phút $=2$ giờ $30$ phút.
[[chips Mượn $1$ giờ $=60$ phút | $4$ giờ $70$ phút $-$ $2$ giờ $40$ phút | $2$ giờ $30$ phút]]
**③ Nhân**
Nhân từng phần rồi đổi phút dư ra giờ.
👉 $1$ giờ $25$ phút $\times3=3$ giờ $75$ phút $=4$ giờ $15$ phút.
**④ Chia**
Chia giờ trước; giờ còn dư đổi ra phút ($\times60$), cộng vào phút rồi chia tiếp.
👉 $7$ giờ $30$ phút $:3$: $7:3=2$ giờ dư $1$ giờ $=60$ phút; $60+30=90$ phút $:3=30$ phút → $2$ giờ $30$ phút.
**⑤ Đổi giờ ↔ số thập phân**
$0{,}5$ giờ $=30$ phút; $0{,}25$ giờ $=15$ phút; $0{,}1$ giờ $=6$ phút. Phút ra giờ: chia $60$ ($45$ phút $=0{,}75$ giờ).
⚠️ **Hay nhầm:** coi $1$ giờ $=100$ phút ($1{,}5$ giờ không phải $1$ giờ $50$ phút mà là $1$ giờ $30$ phút).`,
    examples: [
      { q: r`$3$ phút $20$ giây $\times4=?$`, a: r`$12$ phút $80$ giây $=13$ phút $20$ giây.` },
      { q: r`$2{,}4$ giờ $=\dots$ phút`, a: r`$2{,}4\times60=144$ phút $=2$ giờ $24$ phút.` },
      { q: r`Đi từ $7$ giờ $45$ phút đến $9$ giờ $20$ phút mất bao lâu?`, a: r`$9$ giờ $20$ phút $=8$ giờ $80$ phút; $8$ giờ $80$ phút $-7$ giờ $45$ phút $=1$ giờ $35$ phút.` },
    ],
  },

  'hk2-van-toc': {
    rule: r`💡 **Bản chất:** vận tốc là **quãng đường đi được trong $1$ đơn vị thời gian** ($40$ km/giờ: mỗi giờ đi $40\,km$). Nên quãng đường $=$ vận tốc $\times$ số giờ.
[[motion single 40 3 # $40$ km/giờ: mỗi giờ đi $40\,km$ → $3$ giờ đi $40\times3=120\,km$]]
**① Tính vận tốc**
$v=s:t$.
👉 $150\,km$ trong $3$ giờ: $v=50$ km/giờ.
**② Tính quãng đường**
$s=v\times t$.
👉 $40$ km/giờ trong $2{,}5$ giờ: $s=100\,km$.
**③ Tính thời gian**
[[chips $v=s:t$ | $s=v\times t$ | $t=s:v$]]
$t=s:v$.
👉 $120\,km$ với $48$ km/giờ: $t=2{,}5$ giờ $=2$ giờ $30$ phút.
**④ Đơn vị phải khớp**
km/giờ thì thời gian tính bằng **giờ**: $45$ phút $=0{,}75$ giờ; $1$ giờ $30$ phút $=1{,}5$ giờ. Đổi m/giây ra km/giờ: nhân $3{,}6$ (vì $1$ m/giây $=3\,600$ m/giờ $=3{,}6$ km/giờ).
👉 Đi $15\,km$ trong $20$ phút: $20$ phút $=\dfrac{1}{3}$ giờ → $v=15\times3=45$ km/giờ.
**⑤ Giờ đến, giờ đi**
Giờ đến $=$ giờ đi $+$ thời gian đi (+ thời gian nghỉ nếu có).
⚠️ **Hay nhầm:** để thời gian là phút mà vận tốc là km/giờ; $1$ giờ $30$ phút viết $1{,}3$ giờ.`,
    examples: [
      { q: r`Xe đi $6$ giờ $15$ phút, đến nơi $8$ giờ $45$ phút, nghỉ $30$ phút, quãng đường $100\,km$. Vận tốc?`, a: r`Đi thật $8$ giờ $45$ phút $-6$ giờ $15$ phút $-30$ phút $=2$ giờ; $v=100:2=50$ km/giờ.` },
      { q: r`$12$ m/giây $=\dots$ km/giờ`, a: r`$12\times3{,}6=43{,}2$ km/giờ.` },
    ],
  },

  'hk2-chuyen-dong': {
    rule: r`💡 **Bản chất:** hai xe cùng chạy thì khoảng cách giữa chúng thay đổi **mỗi giờ** một lượng cố định. Tìm lượng đó, rồi lấy khoảng cách chia cho nó.
**① Ngược chiều, đi lại gần nhau (gặp nhau)**
Mỗi giờ gần nhau thêm $v_1+v_2$. Thời gian gặp $=$ khoảng cách $:(v_1+v_2)$.
👉 Cách $180\,km$, $50$ và $40$ km/giờ: $180:90=2$ giờ.
[[motion meet 50 40 180 # Mỗi giờ gần nhau thêm $50+40=90\,km$]]
**② Cùng chiều, xe sau đuổi xe trước**
Mỗi giờ xe sau đuổi gần thêm $v_1-v_2$. Thời gian đuổi kịp $=$ khoảng cách $:(v_1-v_2)$.
👉 Cách $30\,km$, $60$ và $45$ km/giờ: $30:15=2$ giờ.
[[motion chase 60 45 30 # Mỗi giờ đuổi gần thêm $60-45=15\,km$]]
**③ Ngược chiều, đi xa nhau**
Sau $t$ giờ cách nhau $(v_1+v_2)\times t$.
[[motion apart 50 40 # Mỗi giờ xa nhau thêm $50+40=90\,km$]]
**④ Xuất phát khác giờ**
Tính quãng đường xe đi trước đã đi trong thời gian đi trước, đó là khoảng cách lúc xe sau bắt đầu.
👉 Xe máy đi trước $1$ giờ với $40$ km/giờ, ô tô đuổi $60$ km/giờ: khoảng cách $40\,km$; đuổi kịp sau $40:20=2$ giờ.
⚠️ **Hay nhầm:** dùng tổng vận tốc cho bài cùng chiều (hoặc ngược lại); quên xe đi trước đã đi được một đoạn.`,
    examples: [
      { q: r`Hai người đi ngược chiều cách $27\,km$, vận tốc $4$ và $5$ km/giờ, xuất phát $7$ giờ. Mấy giờ gặp nhau?`, a: r`$27:(4+5)=3$ giờ → gặp lúc $10$ giờ.` },
      { q: r`Ô tô $54$ km/giờ đuổi xe máy $36$ km/giờ đang ở trước $45\,km$. Sau bao lâu đuổi kịp?`, a: r`$45:(54-36)=2{,}5$ giờ $=2$ giờ $30$ phút.` },
    ],
  },

  'hk2-thong-ke-xac-suat': {
    rule: r`💡 **Bản chất:** biểu đồ, bảng số liệu giúp so sánh nhanh; **trung bình cộng** là chia đều tổng cho mọi phần; **tỉ số số lần lặp lại** cho biết một sự kiện xảy ra thường hay hiếm.
**① Biểu đồ hình quạt**
Cả hình tròn là $100\%$. Số lượng một phần $=$ tổng $\times p:100$.
👉 Lớp $40$ bạn, phần "giỏi" $25\%$: $40\times25:100=10$ bạn.
[[piechart Giỏi:25 Khá:45 Trung_bình:30 # Cả hình tròn là $100\%$]]
**② Trung bình cộng**
Tổng các số $:$ số các số.
👉 Ba bạn cân $30$; $34$; $35\,kg$: $(30+34+35):3=33\,kg$.
[[bars An:30 Bình:34 Chi:35 # Trung bình: $(30+34+35):3=33\,kg$]]
**③ Tỉ số của số lần lặp lại một sự kiện so với tổng số lần thực hiện**
Làm thử nhiều lần (tung đồng xu, gieo xúc xắc, lấy bi rồi trả lại) và đếm số lần sự kiện xảy ra. Tỉ số $=$ **số lần sự kiện xảy ra** $:$ **tổng số lần thực hiện**, viết dạng phân số (rút gọn nếu được).
👉 Tung đồng xu $40$ lần, có $15$ lần mặt sấp: tỉ số là $\dfrac{15}{40}=\dfrac{3}{8}$. Mặt ngửa $40-15=25$ lần: tỉ số $\dfrac{25}{40}=\dfrac{5}{8}$.
[[bars Sấp:15 Ngửa:25 # $40$ lần tung: sấp $\dfrac{15}{40}$, ngửa $\dfrac{25}{40}$]]
**④ Đọc bảng, biểu đồ cột**
Đọc đúng đơn vị và tên cột trước khi tính.
⚠️ **Hay nhầm:** quên chia cho số các số; lấy số lần của sự kiện này chia cho số lần của sự kiện kia (phải chia cho **tổng số lần**).`,
    examples: [
      { q: r`Biểu đồ quạt: $35\%$ của $200$ cây là cây ăn quả. Bao nhiêu cây?`, a: r`$200\times35:100=70$ cây.` },
      { q: r`Gieo xúc xắc $30$ lần, mặt $6$ chấm xuất hiện $8$ lần. Tỉ số số lần xuất hiện mặt $6$ chấm so với tổng số lần gieo?`, a: r`$\dfrac{8}{30}=\dfrac{4}{15}$.` },
    ],
  },

  'hk2-on-tap-hinh-hoc': {
    rule: r`💡 **Bản chất:** hình phức tạp là **ghép** hoặc **khoét** từ các hình quen thuộc. Chia hình ra, tính từng phần, rồi cộng (ghép) hoặc trừ (khoét).
**① Công thức diện tích**
Chữ nhật $a\times b$; vuông $a\times a$; tam giác $a\times h:2$; hình thang $(a+b)\times h:2$; hình tròn $r\times r\times3{,}14$.
**② Hình ghép**
👉 Hình chữ nhật $10\times6\,(cm)$ ghép nửa hình tròn đường kính $6\,cm$: $60+3\times3\times3{,}14:2=60+14{,}13=74{,}13\,cm^2$.
[[shape composite a=10cm b=6cm d=6cm # Chữ nhật $+$ nửa hình tròn]]
**③ Hình khoét (phần còn lại)**
👉 Hình vuông cạnh $10\,cm$ khoét hình tròn đường kính $10\,cm$: $10\times10-5\times5\times3{,}14=100-78{,}5=21{,}5\,cm^2$.
[[shape cutout # Phần vàng $=$ hình vuông $-$ hình tròn]]
**④ Chu vi hình có phần cong**
Phần cong là một phần chu vi hình tròn; phần thẳng cộng thêm.
👉 Nửa hình tròn đường kính $10\,cm$ (tính cả đường kính): $10\times3{,}14:2+10=25{,}7\,cm$.
[[shape semicircle d=đường_kính_10cm c=nửa_chu_vi:_10×3,14:2 # Chu vi $=$ phần cong $+$ đường kính]]
**⑤ Hình khối**
Hình hộp $S_{xq}=(a+b)\times2\times h$, $V=a\times b\times c$; lập phương $S_{tp}=a\times a\times6$, $V=a\times a\times a$.
⚠️ **Hay nhầm:** cộng thay vì trừ ở hình khoét; dùng đường kính để tính diện tích hình tròn.`,
    examples: [
      { q: r`Sân hình chữ nhật $20\,m\times12\,m$, giữa có bồn hoa tròn bán kính $2\,m$. Phần còn lại?`, a: r`$240-2\times2\times3{,}14=240-12{,}56=227{,}44\,m^2$.` },
    ],
  },

  'hk2-bai-toan-tong-hop': {
    rule: r`💡 **Bản chất:** bài tổng hợp ghép nhiều dạng đã học. Nhận ra **dạng** của từng bước là giải được.
**① Bốn bước giải**
(1) Đọc kĩ, gạch dưới cái đã cho, cái phải tìm. (2) Nhận dạng: chuyển động, phần trăm, tỉ lệ, hình học… (3) Tính từng bước, có câu trả lời và đơn vị. (4) Thử lại.
[[chips Đọc kĩ, gạch chân | Nhận dạng bài | Tính từng bước + đơn vị | Thử lại]]
**② Đổi về cùng đơn vị trước khi tính**
👉 Bể $2\,m^3$ đầy $50\%$: $2\,m^3=2\,000$ lít → $2\,000\times50:100=1\,000$ lít.
**③ Bài có mốc thời gian**
Thời gian đi $=s:v$; giờ đến $=$ giờ đi $+$ thời gian.
👉 $120\,km$ với $40$ km/giờ, đi lúc $7$ giờ: mất $3$ giờ → đến $10$ giờ.
**④ Bài "phần còn lại"**
Phần còn lại sau lần $1$ mới là "cả" của lần $2$.
👉 Có $60\,kg$, bán $\dfrac{1}{3}$, rồi bán $25\%$ số còn lại: còn $40\,kg$ sau lần $1$; lần $2$ bán $10\,kg$; còn $30\,kg$.
[[chips Có $60\,kg$ | Bán $\dfrac{1}{3}$ → còn $40\,kg$ | Bán $25\%$ của $40\,kg$ → còn $30\,kg$]]
⚠️ **Hay nhầm:** lấy phần trăm của số ban đầu thay vì của số còn lại; khác đơn vị vẫn tính.`,
    examples: [
      { q: r`Ô tô đi $120\,km$ với vận tốc $40$ km/giờ, khởi hành lúc $7$ giờ. Đến lúc mấy giờ?`, a: r`Thời gian $120:40=3$ giờ; đến lúc $10$ giờ.` },
      { q: r`Bể $2\,m^3$ chứa nước đầy $50\%$. Có bao nhiêu lít nước?`, a: r`$2\,m^3=2\,000$ lít; $2\,000\times50:100=1\,000$ lít.` },
    ],
  },
};
