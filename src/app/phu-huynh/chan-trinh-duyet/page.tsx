import BrowserBlockScripts from "@/components/phu-huynh/BrowserBlockScripts";

export default function BrowserBlockPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">Chặn trình duyệt</h1>
        <p className="text-sm font-semibold text-muted">
          Chặn Edge, Firefox, Cốc Cốc, Opera, Brave, Vivaldi và khóa Chrome theo tài khoản được phép (máy Windows).
        </p>
      </div>
      <ol className="list-decimal rounded-[20px] bg-white p-4 pl-9 text-[13.5px] font-semibold shadow-md">
        <li>Đổi tài khoản Windows của con thành Standard User, đặt mật khẩu cho tài khoản admin.</li>
        <li>Trên máy của con, bấm Start, gõ PowerShell, chuột phải chọn Run as administrator.</li>
        <li>Copy script bên dưới, dán vào cửa sổ đó rồi bấm Enter.</li>
        <li>Khởi động lại máy. Chỉ cần chạy một lần, không phải chạy lại mỗi khi mở máy.</li>
      </ol>
      <BrowserBlockScripts />
    </div>
  );
}
