import Link from "next/link";
import { redirect } from "next/navigation";
import SkyGame from "@/components/child/games/SkyGame";
import { getSession } from "@/lib/auth";
import { getGameVisibility } from "@/lib/games";

export const dynamic = "force-dynamic";

export default async function SkyGamePage() {
  const session = await getSession();
  if (!session) redirect("/");
  const visibility = await getGameVisibility();
  if (!visibility.sky) redirect("/child/games");

  return (
    <div className="flex flex-col gap-4">
      <Link href="/child/games" className="text-[13px] font-bold text-blue-text">
        ← Back to games
      </Link>
      <SkyGame pilot={session.label} />
    </div>
  );
}
