import { prisma } from "./prisma";

export type GameId = "typing" | "units" | "mathrace" | "football" | "sky";

export type GameDef = {
  id: GameId;
  href: string;
  emoji: string;
  title: string;
  blurb: string;
  accent: string;
  /** Parent-side preview page (child routes need a child login). */
  parentHref?: string;
};

// Single source of truth for the reward-games menu — both the child-facing
// page and the parent show/hide manager read from this list, so a new game
// only has to be added here once.
export const GAMES: GameDef[] = [
  {
    id: "typing",
    href: "/child/games/typing",
    emoji: "⌨️",
    title: "Typing Race",
    blurb: "Type English words and sentences fast and correctly.",
    accent: "bg-blue-tint text-blue-text",
  },
  {
    id: "units",
    href: "/child/games/units",
    emoji: "🧪",
    title: "Unit Lab",
    blurb: "Brew the right potion by converting m, cm, km, m², ha, kg, g, l and ml — beat the clock, keep your lives!",
    accent: "bg-green-tint text-green-text",
  },
  {
    id: "mathrace",
    href: "/child/games/mathrace",
    emoji: "🏎️",
    title: "Đường đua toán học",
    blurb: "Mỗi chặng một bài toán lớp 5. Trả lời đúng để xe vượt đối thủ — đúng 5 câu liên tiếp được một bảo bối (cân đẩu vân, tên lửa, rồng thần…).",
    accent: "bg-purple-tint text-purple-text",
  },
  {
    id: "football",
    href: "/child/games/football",
    parentHref: "/phu-huynh/games/football",
    emoji: "⚽",
    title: "Dragon Ball Soccer",
    blurb: "Pick 3 warriors, tackle, pass and charge a special shot! Earn 5 minutes of play every time you reach 100 points in Math Fun.",
    accent: "bg-green-tint text-green-text",
  },
  {
    id: "sky",
    href: "/child/games/sky",
    parentHref: "/phu-huynh/games/sky",
    emoji: "🛩️",
    title: "Phi công bầu trời",
    blurb: "Bay 3D trên biển mây, gom sao, biến hình thành phản lực rồi tàu vũ trụ, bắn tên lửa hạ rồng và ghé thăm dải Ngân Hà. Dùng chung giờ chơi kiếm được trong Math Fun.",
    accent: "bg-blue-tint text-blue-text",
  },
];

// A game with no GameConfig row defaults to visible — a row only gets
// created the first time a parent flips it off, so a fresh deploy shows
// every game without needing a seed.
export async function getGameVisibility(): Promise<Record<GameId, boolean>> {
  const rows = await prisma.gameConfig.findMany();
  const byId = new Map(rows.map((r) => [r.id, r.active]));
  const visibility = {} as Record<GameId, boolean>;
  for (const game of GAMES) {
    visibility[game.id] = byId.get(game.id) ?? true;
  }
  return visibility;
}

export async function setGameActive(id: GameId, active: boolean): Promise<void> {
  await prisma.gameConfig.upsert({
    where: { id },
    update: { active },
    create: { id, active },
  });
}
