import { GAMES, getGameVisibility } from "@/lib/games";
import { prisma } from "@/lib/prisma";
import GameVisibilityManager from "@/components/phu-huynh/GameVisibilityManager";
import PlayGiftForm from "@/components/phu-huynh/PlayGiftForm";

export const dynamic = "force-dynamic";

const when = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function ParentGamesPage() {
  const [visibility, children] = await Promise.all([
    getGameVisibility(),
    prisma.child.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, label: true, playGifts: { orderBy: { createdAt: "desc" }, take: 5 } },
    }),
  ]);
  const games = GAMES.map((game) => ({ ...game, active: visibility[game.id] }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold">Tặng phút chơi</h1>
        <p className="text-sm font-semibold text-muted">
          Cộng thêm phút cho game thưởng của Math Fun (đá bóng và phi công bầu trời). Con nhận khi đăng
          nhập rồi mở Math Fun hoặc một trong hai game đó.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        {children.map((c) => (
          <PlayGiftForm
            key={c.id}
            childId={c.id}
            label={c.label}
            gifts={c.playGifts.map((g) => ({ id: g.id, minutes: g.minutes, when: when.format(g.createdAt), claimed: !!g.claimedAt }))}
          />
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold">Trò chơi thưởng</h2>
        <p className="text-sm font-semibold text-muted">
          Ẩn/hiện tạm thời các game thưởng trong menu của con. Game &quot;Tạm ẩn&quot; sẽ biến mất khỏi
          /child/games — con không mở được link trực tiếp của game đó nữa.
        </p>
      </div>
      <GameVisibilityManager games={games} />
    </div>
  );
}
