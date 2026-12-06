// 평면 모양으로 꾸민 그림 (평면 모양 놀이): 그림과 몇 개를 썼는지 세기에 함께 씁니다
import type { ShapeId } from '../game/choice'

export type ArtPart =
  | { t: 'sq'; x: number; y: number; w: number; h: number; fill: string }
  | { t: 'tri'; pts: string; fill: string }
  | { t: 'cir'; cx: number; cy: number; r: number; fill: string }

const sq = (x: number, y: number, w: number, h: number, fill: string): ArtPart => ({ t: 'sq', x, y, w, h, fill })
const tri = (pts: string, fill: string): ArtPart => ({ t: 'tri', pts, fill })
const cir = (cx: number, cy: number, r: number, fill: string): ArtPart => ({ t: 'cir', cx, cy, r, fill })

/** viewBox 0 0 200 170 */
export const SHAPE_ART: Record<string, { name: string; parts: ArtPart[] }> = {
  house: {
    name: '집',
    parts: [
      tri('30,75 100,18 170,75', '#ff7a59'),
      sq(45, 75, 110, 80, '#ffd36b'),
      sq(88, 110, 26, 45, '#b07a52'),
      cir(67, 100, 12, '#7ec8ff'),
      cir(135, 100, 12, '#7ec8ff'),
    ],
  },
  car: {
    name: '자동차',
    parts: [
      sq(55, 45, 80, 38, '#7ec8ff'),
      sq(20, 80, 160, 45, '#4a8df0'),
      tri('20,80 20,56 46,80', '#ff7a59'),
      cir(55, 128, 20, '#555'),
      cir(145, 128, 20, '#555'),
    ],
  },
  rocket: {
    name: '로켓',
    parts: [
      tri('75,100 50,148 75,138', '#ff9f43'),
      tri('125,100 150,148 125,138', '#ff9f43'),
      sq(75, 45, 50, 95, '#eceaf6'),
      tri('75,45 100,6 125,45', '#ff5a5a'),
      cir(100, 78, 13, '#7ec8ff'),
    ],
  },
  snowman: {
    name: '눈사람',
    parts: [
      cir(100, 125, 38, '#ffffff'),
      cir(100, 64, 27, '#ffffff'),
      sq(80, 16, 40, 24, '#4a3b6b'),
      tri('100,61 126,67 100,73', '#ff9f43'),
      cir(100, 112, 5, '#4a3b6b'),
      cir(100, 135, 5, '#4a3b6b'),
    ],
  },
  tree: {
    name: '나무',
    parts: [
      sq(88, 138, 24, 28, '#b07a52'),
      tri('100,75 40,140 160,140', '#239c5a'),
      tri('100,40 52,100 148,100', '#2fb36a'),
      tri('100,8 62,62 138,62', '#3cc977'),
      cir(82, 120, 8, '#ff5a5a'),
      cir(122, 88, 8, '#ff5a5a'),
      cir(112, 126, 8, '#ff5a5a'),
    ],
  },
  robot: {
    name: '로봇',
    parts: [
      tri('90,26 110,26 100,6', '#ffd36b'),
      sq(70, 26, 60, 45, '#b8c4d6'),
      sq(60, 76, 80, 66, '#8fa3bf'),
      sq(34, 80, 22, 50, '#b8c4d6'),
      sq(144, 80, 22, 50, '#b8c4d6'),
      cir(87, 46, 7, '#ff5a5a'),
      cir(113, 46, 7, '#ff5a5a'),
    ],
  },
  boat: {
    name: '배',
    parts: [
      cir(168, 30, 16, '#ffb347'),
      tri('98,18 98,110 42,110', '#ffffff'),
      tri('106,34 106,110 152,110', '#ffd36b'),
      sq(36, 112, 128, 32, '#b07a52'),
    ],
  },
}

export const artCount = (id: string, s: ShapeId) => SHAPE_ART[id].parts.filter((p) => p.t === s).length
