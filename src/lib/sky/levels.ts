// The campaign: ten skies, each with its own foes, danger and two bosses. skyWorlds.ts paints them.
import type { FoeKind } from './sim';

export type Terrain = 'water' | 'land';
export interface Boss { kind: FoeKind; name: string; hp: number }
export interface Level {
  name: string; emoji: string; blurb: string;
  /** The first boss waits half way, the last one at the end. */
  mid: Boss; boss: Boss;
  /** Every fight in order, bosses included. */
  fights: { kind: FoeKind; boss?: Boss }[];
  /** Drifting bombs in the lane. */
  mine: 'balloon' | 'rock';
  /** Pillars of lightning or lava that strike between fights. */
  strike?: 'bolt' | 'lava';
  /** What lies below: the sea carries a gunboat, land a supercar and a robot; a mix changes after every fight. */
  ground: Terrain | 'mix';
  /** Flown among the stars: no clouds and no galaxy gate. */
  space?: boolean;
  /** Card colours, top to bottom. */
  card: [string, string];
}

const SKIES: (Omit<Level, 'fights'> & { waves: [FoeKind[], FoeKind[]] })[] = [
  { name: 'Biển Mây Hoàng Hôn', ground: 'mix', emoji: '🌅', blurb: 'Chuyến bay đầu tiên', waves: [['ptero', 'jets'], ['alien', 'ptero']], mid: { kind: 'octopus', name: 'Bạch Tuộc Mây', hp: 24 }, boss: { kind: 'dragon', name: 'Rồng Bão Lửa', hp: 38 }, mine: 'balloon', card: ['#3a4f9e', '#f08a5d'] },
  { name: 'Quần Đảo Trên Không', ground: 'water', emoji: '🏝️', blurb: 'Đĩa bay do thám', waves: [['jets', 'alien'], ['ptero', 'jets']], mid: { kind: 'dragon', name: 'Rồng Canh Đảo', hp: 32 }, boss: { kind: 'octopus', name: 'Bạch Tuộc Khổng Lồ', hp: 48 }, mine: 'balloon', card: ['#1c74d4', '#5fae7a'] },
  { name: 'Vực Bão Sét', ground: 'land', emoji: '⛈️', blurb: 'Né những cột sét', waves: [['ptero', 'jets'], ['alien', 'jets']], mid: { kind: 'ace', name: 'Kẻ Săn Bão', hp: 38 }, boss: { kind: 'monster', name: 'Quái Vật Mây Đen', hp: 58 }, mine: 'balloon', strike: 'bolt', card: ['#16222f', '#3f6b7a'] },
  { name: 'Vương Quốc Băng', ground: 'mix', emoji: '❄️', blurb: 'Người máy ngủ trong băng', waves: [['alien', 'jets'], ['octopus', 'alien']], mid: { kind: 'monster', name: 'Quái Vật Bão Tuyết', hp: 48 }, boss: { kind: 'robot', name: 'Người Máy Băng Giá', hp: 78 }, mine: 'rock', card: ['#2a5f9e', '#9fe3f0'] },
  { name: 'Núi Lửa Thức Giấc', ground: 'mix', emoji: '🌋', blurb: 'Dung nham phun thẳng lên trời', waves: [['ptero', 'jets'], ['dragon', 'jets']], mid: { kind: 'robot', name: 'Người Máy Dung Nham', hp: 56 }, boss: { kind: 'dragon', name: 'Hỏa Long Cổ Đại', hp: 86 }, mine: 'rock', strike: 'lava', card: ['#2a0c14', '#e0461f'] },
  { name: 'Thành Phố Đêm', ground: 'mix', emoji: '🌃', blurb: 'Đấu tay đôi với át chủ bài', waves: [['jets', 'alien'], ['dragon', 'jets', 'alien']], mid: { kind: 'monster', name: 'Quái Vật Khói Đêm', hp: 70 }, boss: { kind: 'ace', name: 'Át Chủ Bài Bóng Đêm', hp: 118 }, mine: 'balloon', card: ['#120b34', '#c03a9e'] },
  { name: 'Rừng Phát Quang', ground: 'mix', emoji: '🌌', blurb: 'Kraken rình trong sương', waves: [['ptero', 'octopus'], ['alien', 'jets', 'ptero']], mid: { kind: 'dragon', name: 'Rồng Lân Tinh', hp: 76 }, boss: { kind: 'octopus', name: 'Kraken Phát Quang', hp: 122 }, mine: 'balloon', card: ['#04202e', '#19b59a'] },
  { name: 'Vành Đai Thiên Thạch', ground: 'mix', emoji: '☄️', blurb: 'Luồn giữa bão đá', waves: [['alien', 'jets', 'octopus'], ['jets', 'alien', 'dragon']], mid: { kind: 'ace', name: 'Thợ Săn Thiên Thạch', hp: 92 }, boss: { kind: 'robot', name: 'Người Máy Hủy Diệt', hp: 170 }, mine: 'rock', space: true, card: ['#0b0a22', '#8a6a4f'] },
  { name: 'Tinh Vân Tím', ground: 'mix', emoji: '🔮', blurb: 'Lãnh địa của quái vật vũ trụ', waves: [['jets', 'octopus', 'alien'], ['monster', 'dragon', 'jets']], mid: { kind: 'octopus', name: 'Bạch Tuộc Hố Đen', hp: 78 }, boss: { kind: 'monster', name: 'Chúa Tể Tinh Vân', hp: 190 }, mine: 'rock', space: true, card: ['#1a0638', '#d24fc4'] },
  { name: 'Pháo Đài Hắc Ám', ground: 'mix', emoji: '🏴‍☠️', blurb: 'Trận chiến cuối cùng', waves: [['jets', 'dragon', 'alien'], ['ace', 'monster', 'jets']], mid: { kind: 'robot', name: 'Vệ Binh Hắc Ám', hp: 130 }, boss: { kind: 'mother', name: 'Tàu Mẹ Hắc Ám', hp: 245 }, mine: 'balloon', strike: 'bolt', card: ['#0d0508', '#a3141c'] },
];

export const LEVELS: Level[] = SKIES.map(({ waves: [before, after], ...sky }) => ({
  ...sky,
  fights: [...before.map((kind) => ({ kind })), { kind: sky.mid.kind, boss: sky.mid }, ...after.map((kind) => ({ kind })), { kind: sky.boss.kind, boss: sky.boss }],
}));
