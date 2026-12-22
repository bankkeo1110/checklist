// The hangar: ten planes the child can fly. Every one has the same total of stars, so the choice
// is about style and looks, never about which one is "best".
export interface PlaneDef {
  id: string; name: string; emoji: string; blurb: string;
  /** Colours; the jet and the spaceship it turns into wear them too. */
  main: string; accent: string; trim: string;
  /** 1–5: top speed, how sharply it turns, how many missiles each crate gives. */
  spd: number; turn: number; load: number;
}
export const STAT_TOTAL = 9;

export const PLANES: PlaneDef[] = [
  { id: 'chim-ung', name: 'Chim Ưng', emoji: '🦅', blurb: 'Tiêm kích đa năng, cánh tam giác', main: '#23808c', accent: '#ff7a29', trim: '#dbe5ea', spd: 3, turn: 3, load: 3 },
  { id: 'ong-bap-cay', name: 'Ong Bắp Cày', emoji: '🐝', blurb: 'Bốn cánh so le, ngòi pháo laser', main: '#f2b01e', accent: '#1d1f2b', trim: '#4a4f63', spd: 2, turn: 4, load: 3 },
  { id: 'ca-map-thep', name: 'Cá Mập Thép', emoji: '🦈', blurb: 'Hàm răng thép, vây lưng khổng lồ', main: '#4b6480', accent: '#d6262b', trim: '#cfd8e2', spd: 4, turn: 2, load: 3 },
  { id: 'bong-ma', name: 'Bóng Ma', emoji: '👻', blurb: 'Cánh bay tàng hình, không có đuôi', main: '#23222f', accent: '#a35cff', trim: '#3b3a4f', spd: 2, turn: 5, load: 2 },
  { id: 'hac-long', name: 'Hắc Long', emoji: '🐲', blurb: 'Cánh rồng lởm chởm, gai dọc sống lưng', main: '#1f3b33', accent: '#3dff8b', trim: '#0f1f1c', spd: 3, turn: 2, load: 4 },
  { id: 'bo-cap', name: 'Bọ Cạp', emoji: '🦂', blurb: 'Trực thăng vũ trang, đuôi cong gắn pháo', main: '#5b6238', accent: '#ff5a1f', trim: '#2c2f22', spd: 1, turn: 5, load: 3 },
  { id: 'phao-dai', name: 'Pháo Đài', emoji: '🛡️', blurb: 'Bốn động cơ, giáp dày, đầy tên lửa', main: '#59657a', accent: '#ffb01f', trim: '#343c4d', spd: 2, turn: 2, load: 5 },
  { id: 'tia-chop', name: 'Tia Chớp', emoji: '⚡', blurb: 'Mũi kim siêu mảnh, xé gió', main: '#e9eef6', accent: '#1f8bff', trim: '#26324d', spd: 4, turn: 4, load: 1 },
  { id: 'phuong-hoang', name: 'Hỏa Phượng', emoji: '🔥', blurb: 'Cánh ngược, lông thép rực lửa', main: '#b3201c', accent: '#ffb21f', trim: '#3a1216', spd: 5, turn: 2, load: 2 },
  { id: 'than-sam', name: 'Thần Sấm', emoji: '🌩️', blurb: 'Vòng lò phản ứng, hai lưỡi kiếm điện', main: '#c9952a', accent: '#4fe3ff', trim: '#23263a', spd: 3, turn: 4, load: 2 },
];
export const planeById = (id: string | null): PlaneDef => PLANES.find((p) => p.id === id) ?? PLANES[0];
