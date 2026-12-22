import Link from "next/link";
import SkyGame from "@/components/child/games/SkyGame";

export default function ParentSkyPreviewPage() {
  return (
    <div className="flex flex-col gap-4">
      <Link href="/phu-huynh/games" className="text-sm font-bold text-blue-text">
        ← Trò chơi thưởng
      </Link>
      <SkyGame pilot="Phụ huynh" preview />
    </div>
  );
}
