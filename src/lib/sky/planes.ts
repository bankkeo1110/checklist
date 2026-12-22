// The hangar: ten planes the child can fly. Every one has the same total of stars, so the choice
// is about style and looks, never about which one is "best".
export interface PlaneDef {
  id: string; name: string; emoji: string; blurb: string;
  /** Colours; the jet and the spaceship it turns into wear them too. */
  main: string; accent: string; trim: string;
  /** 1–5: top speed, how sharply it turns, how fast missiles reload. */
  spd: number; turn: number; load: number;
}
export const STAT_TOTAL = 9;

export const PLANES: PlaneDef[] = [
  { id: 'gio-bien', name: 'Gió Biển', emoji: '🛩️', blurb: 'Máy bay cánh quạt cổ điển', main: '#1fb5a8', accent: '#ff8a3d', trim: '#fff1d0', spd: 3, turn: 3, load: 3 },
  { id: 'ong-vang', name: 'Ong Vàng', emoji: '🐝', blurb: 'Hai tầng cánh, có ngòi ở đuôi', main: '#ffc928', accent: '#2f2a3a', trim: '#e9f8ff', spd: 2, turn: 4, load: 3 },
  { id: 'ca-map', name: 'Cá Mập', emoji: '🦈', blurb: 'Vây lưng nhọn, hai động cơ', main: '#4f7ea8', accent: '#e4473f', trim: '#eef5fa', spd: 4, turn: 2, load: 3 },
  { id: 'canh-buom', name: 'Cánh Bướm', emoji: '🦋', blurb: 'Vỗ cánh lượn rất êm', main: '#ff6fae', accent: '#7a4fe0', trim: '#ffe27a', spd: 2, turn: 5, load: 2 },
  { id: 'rong-con', name: 'Rồng Con', emoji: '🐲', blurb: 'Cánh da, gai lưng, đuôi dài', main: '#58b947', accent: '#ff9b2f', trim: '#fff0b8', spd: 3, turn: 2, load: 4 },
  { id: 'chuon-chuon', name: 'Chuồn Chuồn', emoji: '🚁', blurb: 'Trực thăng chong chóng to', main: '#2f8fe8', accent: '#ffd23f', trim: '#dff6ff', spd: 1, turn: 5, load: 3 },
  { id: 'ca-voi', name: 'Cá Voi Bay', emoji: '🐳', blurb: 'Mập mạp, chở nhiều tên lửa', main: '#3f6fd0', accent: '#ff7f6b', trim: '#e8f1ff', spd: 2, turn: 2, load: 5 },
  { id: 'may-bay-giay', name: 'Máy Bay Giấy', emoji: '📄', blurb: 'Gấp từ trang vở ô ly', main: '#fbfaf5', accent: '#e85c5c', trim: '#8fb9e8', spd: 4, turn: 4, load: 1 },
  { id: 'phuong-hoang', name: 'Phượng Hoàng', emoji: '🔥', blurb: 'Lông lửa, bay nhanh nhất', main: '#ec4a2c', accent: '#ffc22e', trim: '#fff0c2', spd: 5, turn: 2, load: 2 },
  { id: 'can-dau-van', name: 'Cân Đẩu Vân', emoji: '☁️', blurb: 'Cưỡi mây vàng, không cần cánh', main: '#ffd24a', accent: '#d9443f', trim: '#fff6cf', spd: 3, turn: 4, load: 2 },
];
export const planeById = (id: string | null): PlaneDef => PLANES.find((p) => p.id === id) ?? PLANES[0];
