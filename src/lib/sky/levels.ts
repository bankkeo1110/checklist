// The campaign: ten skies, each with its own foes, danger and boss. skyWorlds.ts paints them.
import type { FoeKind } from './sim';

export interface Level {
  name: string; emoji: string; blurb: string;
  /** Fights before the boss, in order. */
  waves: FoeKind[];
  boss: { kind: FoeKind; name: string; hp: number };
  /** Drifting bombs in the lane. */
  mine: 'balloon' | 'rock';
  /** Pillars of lightning or lava that strike between fights. */
  strike?: 'bolt' | 'lava';
  /** Flown among the stars: no clouds and no galaxy gate. */
  space?: boolean;
  /** Card colours, top to bottom. */
  card: [string, string];
}

export const LEVELS: Level[] = [
  { name: 'Biển Mây Hoàng Hôn', emoji: '🌅', blurb: 'Chuyến bay đầu tiên', waves: ['ptero', 'jets'], boss: { kind: 'dragon', name: 'Rồng Bão Lửa', hp: 26 }, mine: 'balloon', card: ['#3a4f9e', '#f08a5d'] },
  { name: 'Quần Đảo Trên Không', emoji: '🏝️', blurb: 'Đĩa bay do thám', waves: ['jets', 'alien', 'ptero'], boss: { kind: 'octopus', name: 'Bạch Tuộc Khổng Lồ', hp: 34 }, mine: 'balloon', card: ['#1c74d4', '#5fae7a'] },
  { name: 'Vực Bão Sét', emoji: '⛈️', blurb: 'Né những cột sét', waves: ['ptero', 'jets', 'alien'], boss: { kind: 'monster', name: 'Quái Vật Mây Đen', hp: 44 }, mine: 'balloon', strike: 'bolt', card: ['#16222f', '#3f6b7a'] },
  { name: 'Vương Quốc Băng', emoji: '❄️', blurb: 'Người máy ngủ trong băng', waves: ['alien', 'jets', 'octopus'], boss: { kind: 'robot', name: 'Người Máy Băng Giá', hp: 70 }, mine: 'rock', card: ['#2a5f9e', '#9fe3f0'] },
  { name: 'Núi Lửa Thức Giấc', emoji: '🌋', blurb: 'Dung nham phun thẳng lên trời', waves: ['ptero', 'jets', 'dragon'], boss: { kind: 'dragon', name: 'Hỏa Long Cổ Đại', hp: 80 }, mine: 'rock', strike: 'lava', card: ['#2a0c14', '#e0461f'] },
  { name: 'Thành Phố Đêm', emoji: '🌃', blurb: 'Đấu tay đôi với át chủ bài', waves: ['jets', 'alien', 'dragon', 'jets'], boss: { kind: 'ace', name: 'Át Chủ Bài Bóng Đêm', hp: 145 }, mine: 'balloon', card: ['#120b34', '#c03a9e'] },
  { name: 'Rừng Phát Quang', emoji: '🌌', blurb: 'Kraken rình trong sương', waves: ['ptero', 'octopus', 'alien', 'jets'], boss: { kind: 'octopus', name: 'Kraken Phát Quang', hp: 140 }, mine: 'balloon', card: ['#04202e', '#19b59a'] },
  { name: 'Vành Đai Thiên Thạch', emoji: '☄️', blurb: 'Luồn giữa bão đá', waves: ['alien', 'jets', 'octopus', 'jets', 'alien'], boss: { kind: 'robot', name: 'Người Máy Hủy Diệt', hp: 225 }, mine: 'rock', space: true, card: ['#0b0a22', '#8a6a4f'] },
  { name: 'Tinh Vân Tím', emoji: '🔮', blurb: 'Lãnh địa của quái vật vũ trụ', waves: ['jets', 'octopus', 'alien', 'monster', 'dragon'], boss: { kind: 'monster', name: 'Chúa Tể Tinh Vân', hp: 255 }, mine: 'rock', space: true, card: ['#1a0638', '#d24fc4'] },
  { name: 'Pháo Đài Hắc Ám', emoji: '🏴‍☠️', blurb: 'Trận chiến cuối cùng', waves: ['jets', 'dragon', 'alien', 'ace'], boss: { kind: 'mother', name: 'Tàu Mẹ Hắc Ám', hp: 300 }, mine: 'balloon', strike: 'bolt', card: ['#0d0508', '#a3141c'] },
];
