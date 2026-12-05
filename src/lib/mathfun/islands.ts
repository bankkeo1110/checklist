/** Toán lớp 5 — bản đồ "Kho báu trong rừng sâu": 8 đảo theo sách Kết nối tri thức (4 đảo HK1, đảo thi HK1, 3 đảo HK2). */

export type Scenery = 'palm' | 'mountain' | 'chest';

export interface Island {
  n: number;
  title: string;
  /** Short symbol shown in the white bubble next to the island. */
  icon: string;
  /** Island centre on the 1280×720 map canvas. */
  x: number;
  y: number;
  scenery: Scenery;
  /** The monster guarding the island — the kid "fights" it by answering. */
  guard: string;
  guardName: string;
  lessonIds: string[];
  /** Short name for the stone label on the map (the full title is shown in the sheet). */
  label?: string;
  /** An exam island: mock tests instead of lessons. Passed = best score ≥ EXAM_PASS_SCORE. */
  examIds?: string[];
  /** How many of examIds must be passed to clear the island. */
  passNeeded?: number;
}

/** A mock test counts as passed from this score (out of 10). */
export const EXAM_PASS_SCORE = 8;
export const HK1_EXAM_IDS = Array.from({ length: 10 }, (_, i) => `toan5-ck1-de${i + 1}`);

export const MAP_W = 1280;
export const MAP_H = 720;
export const MAP_TITLE = 'TOÁN LỚP 5 · KHO BÁU TRONG RỪNG SÂU';

// Order follows Toán 5 Kết nối tri thức: islands 1–4 are học kì 1 (Chủ đề 1–6), island 5 is the
// end-of-HK1 test, 6–8 are học kì 2 (Chủ đề 7–12).
export const ISLANDS: Island[] = [
  { n: 1, title: 'Ôn tập và bổ sung', label: 'Ôn tập', icon: '½', x: 120, y: 590, scenery: 'palm', guard: '🦀', guardName: 'Cua Kẹp Phân Số',
    lessonIds: ['kn-on-tap-so-tu-nhien', 'hk1-on-tap-phan-so', 'kn-hon-so-phan-so'] },
  { n: 2, title: 'Số thập phân · Đo diện tích', label: 'Số thập phân', icon: '0,5', x: 315, y: 480, scenery: 'palm', guard: '🐙', guardName: 'Bạch Tuộc Dấu Phẩy',
    lessonIds: ['hk1-so-thap-phan', 'hk1-so-sanh-lam-tron-stp', 'hk1-don-vi-do', 'hk1-dien-tich-ha'] },
  { n: 3, title: 'Phép tính với số thập phân', label: 'Phép tính', icon: '×÷', x: 160, y: 300, scenery: 'palm', guard: '🐡', guardName: 'Cá Nóc Phép Tính',
    lessonIds: ['hk1-cong-tru-stp', 'hk1-nhan-stp', 'hk1-chia-stp', 'kn-nhan-chia-nham', 'kn-doi-don-vi-nham'] },
  { n: 4, title: 'Hình phẳng · Chu vi, diện tích', label: 'Hình phẳng', icon: '△', x: 415, y: 225, scenery: 'mountain', guard: '🦍', guardName: 'Khỉ Đột Thước Dây',
    lessonIds: ['hk1-hinh-tam-giac', 'hk1-hinh-thang', 'hk2-hinh-tron', 'hk1-bai-toan-tong-hop'] },
  { n: 5, title: 'Thi học kì 1', label: 'THI HỌC KÌ 1', icon: '📝', x: 640, y: 345, scenery: 'chest', guard: '🦉', guardName: 'Cú Mèo Giám Thị',
    lessonIds: [], examIds: HK1_EXAM_IDS, passNeeded: 3 },
  { n: 6, title: 'Tỉ số · Tỉ số phần trăm', label: 'Tỉ số %', icon: '%', x: 860, y: 475, scenery: 'palm', guard: '🦜', guardName: 'Vẹt Phần Trăm',
    lessonIds: ['hk1-ti-so-phan-tram', 'hk2-ti-le', 'hk2-phan-tram-ung-dung'] },
  { n: 7, title: 'Thể tích · Hình khối', label: 'Thể tích', icon: 'm³', x: 975, y: 235, scenery: 'mountain', guard: '🐊', guardName: 'Cá Sấu Khối Hộp',
    lessonIds: ['hk2-the-tich', 'hk2-hinh-hop-chu-nhat', 'hk2-hinh-lap-phuong'] },
  { n: 8, title: 'Chuyển động · Thống kê · Ôn tập cuối năm', label: 'Về đích', icon: '★', x: 1150, y: 450, scenery: 'chest', guard: '🐉', guardName: 'Rồng Giữ Kho Báu',
    lessonIds: ['hk2-so-do-thoi-gian', 'hk2-van-toc', 'hk2-chuyen-dong', 'hk2-thong-ke-xac-suat', 'hk2-on-tap-hinh-hoc', 'hk2-bai-toan-tong-hop'] },
];

/** Islands that hold lessons (every island but the test), in order — the race has one track per island here. */
export const LESSON_ISLANDS = ISLANDS.filter((i) => i.lessonIds.length > 0);
/** Race scenery number (1-based) for an island: its place among the lesson islands. */
export const sceneryOf = (island: Island | undefined) => (island ? LESSON_ISLANDS.indexOf(island) + 1 : 1);

/** Islands 1–5 belong to học kì 1 (5 is its test), 6–8 to học kì 2. */
export const semesterOfIsland = (n: number): 1 | 2 => (n <= 5 ? 1 : 2);

export interface BadgeLike { topic: string; badge: string; bestScore: number; attempts: number }

export interface IslandProgress { done: number; total: number; complete: boolean; started: boolean; need?: number }

export function islandProgress(island: Island, badges: { topic: string }[]): IslandProgress {
  const have = new Set(badges.map((b) => b.topic));
  if (island.examIds) {
    // An exam's id lands in the "cleared" list once its best score reaches EXAM_PASS_SCORE.
    const done = island.examIds.filter((id) => have.has(id)).length, need = island.passNeeded ?? island.examIds.length;
    return { done, total: island.examIds.length, complete: done >= need, started: done > 0, need };
  }
  const done = island.lessonIds.filter((id) => have.has(id)).length;
  const total = island.lessonIds.length;
  return { done, total, complete: done === total, started: done > 0 };
}

/** True once every lesson on every island is cleared — this unlocks the mixed challenge. */
export function allIslandsComplete(badges: { topic: string }[]): boolean {
  return ISLANDS.every((i) => islandProgress(i, badges).complete);
}

/**
 * Server badges plus topics cleared on this device (a kid playing without signing in has no
 * badges), so the map, the done marks and the challenge lock all agree with what was played.
 */
export function withLocalClears<T extends { topic: string; badge: string }>(badges: T[], cleared: string[]): { topic: string; badge: string }[] {
  const have = new Set(badges.map((b) => b.topic));
  return [...badges, ...cleared.filter((t) => !have.has(t)).map((topic) => ({ topic, badge: '' }))];
}

/** The island the kid should sail to next: the first one not yet completed (or the last if all done). */
export function currentIslandNumber(badges: { topic: string }[]): number {
  const next = ISLANDS.find((i) => !islandProgress(i, badges).complete);
  return (next ?? ISLANDS[ISLANDS.length - 1]).n;
}

export function islandOfLesson(lessonId: string): Island | undefined {
  return ISLANDS.find((i) => i.lessonIds.includes(lessonId));
}

/** Every lesson in journey order (island 1 → 8; the exam island has none). */
export const JOURNEY: string[] = ISLANDS.flatMap((i) => i.lessonIds);

/** The lesson that follows `lessonId` on the journey, or undefined at the very end. */
export function nextLessonId(lessonId: string): string | undefined {
  const i = JOURNEY.indexOf(lessonId);
  return i >= 0 ? JOURNEY[i + 1] : undefined;
}
