// 색칠놀이 그림. 칠할 수 있는 칸(regions)과 칠하지 않는 선·눈(details)으로 나뉩니다.

type Shape =
  | { el: 'path'; d: string }
  | { el: 'circle'; cx: number; cy: number; r: number }
  | { el: 'ellipse'; cx: number; cy: number; rx: number; ry: number; rotate?: number }
  | { el: 'rect'; x: number; y: number; w: number; h: number; rx?: number }
  | { el: 'polygon'; points: string }

export type Region = Shape & { id: string }
export type Detail = Shape & { fill?: string; stroke?: string }

export interface Picture {
  id: string
  name: string
  emoji: string
  regions: Region[]
  details: Detail[]
}

export const VIEWBOX = '0 0 400 320'

export const PALETTE: { color: string; name: string }[] = [
  { color: '#ff5a5a', name: '빨간색' },
  { color: '#ff9f43', name: '주황색' },
  { color: '#ffd93d', name: '노란색' },
  { color: '#4cd07d', name: '초록색' },
  { color: '#4d9de0', name: '파란색' },
  { color: '#a26be0', name: '보라색' },
  { color: '#ff8cc6', name: '분홍색' },
  { color: '#a0704a', name: '갈색' },
  { color: '#444455', name: '검은색' },
  { color: '#ffffff', name: '하얀색' },
]

const petal = (deg: number): Region => {
  const r = (deg * Math.PI) / 180
  return { id: `petal${deg}`, el: 'circle', cx: Math.round(200 + 46 * Math.cos(r)), cy: Math.round(110 + 46 * Math.sin(r)), r: 32 }
}

export const PICTURES: Picture[] = [
  {
    id: 'dog',
    name: '강아지',
    emoji: '🐶',
    regions: [
      { id: 'earL', el: 'ellipse', cx: 115, cy: 125, rx: 42, ry: 80, rotate: 20 },
      { id: 'earR', el: 'ellipse', cx: 285, cy: 125, rx: 42, ry: 80, rotate: -20 },
      { id: 'head', el: 'circle', cx: 200, cy: 170, r: 110 },
      { id: 'spot', el: 'ellipse', cx: 245, cy: 140, rx: 40, ry: 32 },
      { id: 'muzzle', el: 'ellipse', cx: 200, cy: 222, rx: 62, ry: 44 },
      { id: 'tongue', el: 'path', d: 'M184 252 Q200 296 216 252 Z' },
      { id: 'nose', el: 'ellipse', cx: 200, cy: 200, rx: 21, ry: 15 },
    ],
    details: [
      { el: 'circle', cx: 160, cy: 150, r: 11, fill: '#333' },
      { el: 'circle', cx: 242, cy: 146, r: 11, fill: '#333' },
      { el: 'path', d: 'M200 215 L200 238 M178 240 Q200 256 222 240', fill: 'none' },
    ],
  },
  {
    id: 'dino',
    name: '공룡',
    emoji: '🦖',
    regions: [
      { id: 'tail', el: 'polygon', points: '40,255 150,200 160,262' },
      { id: 'legB', el: 'rect', x: 150, y: 255, w: 32, h: 50, rx: 10 },
      { id: 'legF', el: 'rect', x: 238, y: 255, w: 32, h: 50, rx: 10 },
      { id: 'spike1', el: 'polygon', points: '140,178 158,140 176,170' },
      { id: 'spike2', el: 'polygon', points: '180,165 198,124 216,162' },
      { id: 'spike3', el: 'polygon', points: '220,164 238,126 254,168' },
      { id: 'body', el: 'ellipse', cx: 210, cy: 222, rx: 98, ry: 62 },
      { id: 'belly', el: 'ellipse', cx: 222, cy: 244, rx: 56, ry: 30 },
      { id: 'neck', el: 'polygon', points: '252,200 276,140 318,150 300,214' },
      { id: 'head', el: 'ellipse', cx: 308, cy: 128, rx: 52, ry: 40 },
    ],
    details: [
      { el: 'circle', cx: 322, cy: 116, r: 8, fill: '#333' },
      { el: 'path', d: 'M300 146 Q326 160 348 140', fill: 'none' },
    ],
  },
  {
    id: 'car',
    name: '자동차',
    emoji: '🚗',
    regions: [
      { id: 'road', el: 'rect', x: 0, y: 284, w: 400, h: 36 },
      { id: 'cabin', el: 'path', d: 'M110 165 L150 96 L262 96 L302 165 Z' },
      { id: 'body', el: 'rect', x: 46, y: 160, w: 308, h: 84, rx: 26 },
      { id: 'winL', el: 'path', d: 'M132 158 L160 110 L200 110 L200 158 Z' },
      { id: 'winR', el: 'path', d: 'M212 158 L212 110 L252 110 L280 158 Z' },
      { id: 'light', el: 'ellipse', cx: 336, cy: 192, rx: 11, ry: 15 },
      { id: 'wheelL', el: 'circle', cx: 122, cy: 246, r: 38 },
      { id: 'wheelR', el: 'circle', cx: 280, cy: 246, r: 38 },
      { id: 'hubL', el: 'circle', cx: 122, cy: 246, r: 15 },
      { id: 'hubR', el: 'circle', cx: 280, cy: 246, r: 15 },
    ],
    details: [],
  },
  {
    id: 'house',
    name: '집',
    emoji: '🏠',
    regions: [
      { id: 'ground', el: 'rect', x: 0, y: 272, w: 400, h: 48 },
      { id: 'sun', el: 'circle', cx: 342, cy: 58, r: 32 },
      { id: 'chimney', el: 'rect', x: 248, y: 70, w: 30, h: 60 },
      { id: 'wall', el: 'rect', x: 100, y: 150, w: 200, h: 124 },
      { id: 'roof', el: 'polygon', points: '78,156 200,58 322,156' },
      { id: 'door', el: 'rect', x: 178, y: 204, w: 46, h: 70, rx: 8 },
      { id: 'winL', el: 'rect', x: 118, y: 176, w: 44, h: 40, rx: 4 },
      { id: 'winR', el: 'rect', x: 240, y: 176, w: 44, h: 40, rx: 4 },
    ],
    details: [{ el: 'circle', cx: 214, cy: 242, r: 4, fill: '#333' }],
  },
  {
    id: 'fish',
    name: '물고기',
    emoji: '🐟',
    regions: [
      { id: 'tail', el: 'polygon', points: '96,160 26,96 26,224' },
      { id: 'finTop', el: 'path', d: 'M168 94 Q200 34 246 96 Z' },
      { id: 'body', el: 'ellipse', cx: 200, cy: 160, rx: 118, ry: 76 },
      { id: 'stripe', el: 'path', d: 'M172 90 Q154 160 172 230 L200 234 Q182 160 200 86 Z' },
      { id: 'finSide', el: 'ellipse', cx: 196, cy: 184, rx: 32, ry: 16 },
      { id: 'bubble1', el: 'circle', cx: 336, cy: 82, r: 15 },
      { id: 'bubble2', el: 'circle', cx: 362, cy: 44, r: 10 },
    ],
    details: [
      { el: 'circle', cx: 268, cy: 140, r: 11, fill: '#333' },
      { el: 'path', d: 'M296 176 Q308 184 316 172', fill: 'none' },
    ],
  },
  {
    id: 'flower',
    name: '꽃',
    emoji: '🌷',
    regions: [
      { id: 'stem', el: 'rect', x: 194, y: 140, w: 12, h: 104, rx: 6 },
      { id: 'leafL', el: 'ellipse', cx: 168, cy: 206, rx: 32, ry: 14, rotate: -30 },
      { id: 'leafR', el: 'ellipse', cx: 232, cy: 190, rx: 32, ry: 14, rotate: 30 },
      { id: 'pot', el: 'polygon', points: '146,238 254,238 236,312 164,312' },
      ...[-90, -18, 54, 126, 198].map(petal),
      { id: 'center', el: 'circle', cx: 200, cy: 110, r: 26 },
    ],
    details: [],
  },
]

export const pictureById = (id: string) => PICTURES.find((p) => p.id === id)
