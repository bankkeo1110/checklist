import Link from 'next/link';

/** The two games earned minutes can be spent on; both draw from the same clock. */
export default function RewardGames() {
  return (
    <div className="grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
      <Link href="/child/games/football" className="card-comic-sm rounded-2xl bg-green-500 p-4 text-white transition-all hover:-translate-y-0.5">
        <span className="block text-4xl">⚽</span>
        <span className="block text-lg font-black">Đá bóng</span>
        <span className="block text-sm font-semibold text-green-50">Chọn 4 chiến binh, tung tuyệt chiêu, vô địch giải đấu.</span>
      </Link>
      <Link href="/child/games/sky" className="card-comic-sm rounded-2xl bg-gradient-to-br from-[#3d5fc4] via-[#8b6cc4] to-[#f08a5d] p-4 text-white transition-all hover:-translate-y-0.5">
        <span className="block text-4xl">🛩️</span>
        <span className="block text-lg font-black">Phi công bầu trời <span className="rounded-full bg-[#FFD015] px-2 py-0.5 text-xs text-[#1a1a1a]">MỚI · 3D</span></span>
        <span className="block text-sm font-semibold text-white/90">Máy bay biến hình 3 cấp, bắn tên lửa hạ rồng, thăm Ngân Hà.</span>
      </Link>
    </div>
  );
}
