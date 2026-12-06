export type WorldId = 'animal' | 'dino' | 'car'
export type Op = 'add' | 'sub' | 'ten' | 'split'
export type LeaveStyle = 'eat' | 'hatch' | 'drive' | 'poof'

/** add: a+b, sub: a−b, ten: a + ? = b(10), split: a = b + ?
 *  n(x)는 "3개"(화면용) 또는 "세 개"(음성용)처럼 숫자+단위를 만들어 줍니다. */
type TextFn = (a: number, b: number, n: (x: number) => string) => string

export interface Scenario {
  op: Op
  hero: string
  item: string
  unit: string
  leaveItem?: string
  leaveStyle?: LeaveStyle
  text: TextFn
}

export interface Sticker {
  id: string
  emoji: string
  name: string
}

export interface World {
  id: WorldId
  name: string
  emoji: string
  intro: string
  deco: string[]
  scenarios: Scenario[]
  stickers: Sticker[]
}

export interface Level {
  id: number
  icon: string
  label: string
  sub: string
  ops: Op[]
  min: number
  max: number
}

export const LEVELS: Level[] = [
  { id: 1, icon: '➕', label: '더하기', sub: '5까지', ops: ['add'], min: 2, max: 5 },
  { id: 2, icon: '➕', label: '더하기', sub: '10까지', ops: ['add'], min: 6, max: 10 },
  { id: 3, icon: '➖', label: '빼기', sub: '5까지', ops: ['sub'], min: 2, max: 5 },
  { id: 4, icon: '➖', label: '빼기', sub: '10까지', ops: ['sub'], min: 6, max: 10 },
  { id: 5, icon: '🔀', label: '섞어서', sub: '10까지', ops: ['add', 'sub'], min: 2, max: 10 },
  { id: 6, icon: '🔟', label: '10 만들기', sub: '모으기', ops: ['ten'], min: 10, max: 10 },
  { id: 7, icon: '✂️', label: '가르기', sub: '10까지', ops: ['split'], min: 3, max: 10 },
]

const st = (id: string, emoji: string, name: string): Sticker => ({ id, emoji, name })

export const WORLDS: World[] = [
  {
    id: 'animal',
    name: '동물 숲',
    emoji: '🐶',
    intro: '동물 친구들에게 맛있는 먹이를 주자!',
    deco: ['🌳', '🌼', '🍄', '🌷', '🦋'],
    scenarios: [
      {
        op: 'add', hero: '🐰', item: '🥕', unit: '개',
        text: (a, b, n) => `토끼가 당근 ${n(a)}를 가지고 있어요. ${n(b)}를 더 받았어요. 당근은 모두 몇 개일까요?`,
      },
      {
        op: 'add', hero: '🐿️', item: '🌰', unit: '개',
        text: (a, b, n) => `다람쥐가 도토리 ${n(a)}를 모았어요. ${n(b)}를 더 주웠어요. 도토리는 모두 몇 개일까요?`,
      },
      {
        op: 'add', hero: '🐧', item: '🐟', unit: '마리',
        text: (a, b, n) => `펭귄이 물고기 ${n(a)}를 잡았어요. ${n(b)}를 더 잡았어요. 물고기는 모두 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: '🐵', item: '🍌', unit: '개', leaveStyle: 'eat',
        text: (a, b, n) => `원숭이에게 바나나가 ${n(a)} 있어요. ${n(b)}를 냠냠 먹었어요. 바나나는 몇 개 남았을까요?`,
      },
      {
        op: 'sub', hero: '🐰', item: '🥕', unit: '개', leaveStyle: 'eat',
        text: (a, b, n) => `토끼가 당근 ${n(a)} 중에서 ${n(b)}를 먹었어요. 남은 당근은 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🐧', item: '🐟', unit: '마리', leaveStyle: 'eat',
        text: (a, b, n) => `펭귄이 물고기 ${n(a)} 중에서 ${n(b)}를 먹었어요. 물고기는 몇 마리 남았을까요?`,
      },
      {
        op: 'ten', hero: '🐰', item: '🥕', unit: '개',
        text: (a, b, n) => `토끼가 당근 ${n(b)}를 모으려고 해요. 지금 ${n(a)}가 있어요. 몇 개가 더 있어야 할까요?`,
      },
      {
        op: 'ten', hero: '🐿️', item: '🌰', unit: '개',
        text: (a, b, n) => `도토리 상자에는 ${n(b)}가 들어가요. 지금 ${n(a)}가 있어요. 몇 개를 더 넣으면 꽉 찰까요?`,
      },
      {
        op: 'split', hero: '🐿️', item: '🌰', unit: '개',
        text: (a, b, n) => `다람쥐가 도토리 ${n(a)}를 두 바구니에 나눠 담았어요. 이쪽에 ${n(b)}가 있어요. 선물 상자 속에는 몇 개 있을까요?`,
      },
      {
        op: 'split', hero: '🐧', item: '🐟', unit: '마리',
        text: (a, b, n) => `펭귄이 물고기 ${n(a)}를 잡아서 둘로 나눴어요. 이쪽에 ${n(b)}가 있어요. 상자 속에는 몇 마리 있을까요?`,
      },
    ],
    stickers: [
      st('a-dog', '🐶', '강아지'), st('a-cat', '🐱', '고양이'), st('a-rabbit', '🐰', '토끼'),
      st('a-fox', '🦊', '여우'), st('a-bear', '🐻', '곰'), st('a-panda', '🐼', '판다'),
      st('a-koala', '🐨', '코알라'), st('a-tiger', '🐯', '호랑이'), st('a-lion', '🦁', '사자'),
      st('a-frog', '🐸', '개구리'), st('a-penguin', '🐧', '펭귄'), st('a-elephant', '🐘', '코끼리'),
    ],
  },
  {
    id: 'dino',
    name: '공룡 섬',
    emoji: '🦖',
    intro: '공룡 섬으로 탐험을 떠나 볼까?',
    deco: ['🌴', '🌋', '🪨', '🌿', '🦴'],
    scenarios: [
      {
        op: 'add', hero: '🦕', item: '🥚', unit: '개',
        text: (a, b, n) => `공룡 둥지에 알이 ${n(a)} 있어요. 엄마 공룡이 ${n(b)}를 더 낳았어요. 알은 모두 몇 개일까요?`,
      },
      {
        op: 'add', hero: '🦖', item: '🦴', unit: '개',
        text: (a, b, n) => `티라노가 뼈다귀 ${n(a)}를 찾았어요. ${n(b)}를 더 찾았어요. 뼈다귀는 모두 몇 개일까요?`,
      },
      {
        op: 'add', hero: '🌋', item: '🦖', unit: '마리',
        text: (a, b, n) => `공룡 ${n(a)}가 놀고 있어요. 친구 공룡 ${n(b)}가 더 왔어요. 공룡은 모두 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: '🦕', item: '🥚', unit: '개', leaveStyle: 'hatch', leaveItem: '🦕',
        text: (a, b, n) => `공룡 알 ${n(a)} 중에서 ${n(b)}가 톡톡 깨져서 아기 공룡이 나왔어요! 깨지지 않은 알은 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🦕', item: '🍃', unit: '장', leaveStyle: 'eat',
        text: (a, b, n) => `나뭇잎이 ${n(a)} 있어요. 목이 긴 공룡이 ${n(b)}을 먹었어요. 남은 나뭇잎은 몇 장일까요?`,
      },
      {
        op: 'sub', hero: '🦖', item: '🦴', unit: '개', leaveStyle: 'eat',
        text: (a, b, n) => `티라노에게 뼈다귀가 ${n(a)} 있어요. ${n(b)}를 와구와구 먹었어요. 몇 개 남았을까요?`,
      },
      {
        op: 'ten', hero: '🦕', item: '🥚', unit: '개',
        text: (a, b, n) => `공룡 둥지에는 알이 ${n(b)} 들어가요. 지금 ${n(a)}가 있어요. 몇 개가 더 있으면 꽉 찰까요?`,
      },
      {
        op: 'ten', hero: '🦖', item: '🦴', unit: '개',
        text: (a, b, n) => `티라노가 뼈다귀 ${n(b)}를 모으고 싶어요. 지금 ${n(a)}가 있어요. 몇 개를 더 찾아야 할까요?`,
      },
      {
        op: 'split', hero: '🦕', item: '🥚', unit: '개',
        text: (a, b, n) => `공룡 알 ${n(a)}가 두 둥지에 나뉘어 있어요. 이쪽 둥지에 ${n(b)}가 있어요. 상자 속 둥지에는 몇 개 있을까요?`,
      },
      {
        op: 'split', hero: '🌋', item: '🦖', unit: '마리',
        text: (a, b, n) => `공룡 ${n(a)}가 두 편으로 나눠서 놀아요. 이쪽 편에 ${n(b)}가 있어요. 상자 뒤에는 몇 마리가 숨어 있을까요?`,
      },
    ],
    stickers: [
      st('d-bronto', '🦕', '목이 긴 공룡'), st('d-trex', '🦖', '티라노사우루스'), st('d-egg', '🥚', '공룡 알'),
      st('d-croc', '🐊', '악어'), st('d-turtle', '🐢', '거북이'), st('d-lizard', '🦎', '도마뱀'),
      st('d-dragon', '🐉', '용'), st('d-babydragon', '🐲', '아기 용'), st('d-volcano', '🌋', '화산'),
      st('d-bone', '🦴', '뼈다귀'), st('d-palm', '🌴', '야자수'), st('d-comet', '☄️', '별똥별'),
    ],
  },
  {
    id: 'car',
    name: '자동차 마을',
    emoji: '🚗',
    intro: '부릉부릉! 자동차 마을로 출발!',
    deco: ['🏠', '🚦', '🏢', '🌳', '⛽'],
    scenarios: [
      {
        op: 'add', hero: '🅿️', item: '🚗', unit: '대',
        text: (a, b, n) => `주차장에 자동차가 ${n(a)} 있어요. ${n(b)}가 더 들어왔어요. 자동차는 모두 몇 대일까요?`,
      },
      {
        op: 'add', hero: '🚌', item: '🧒', unit: '명',
        text: (a, b, n) => `버스에 어린이 ${n(a)}이 타고 있어요. ${n(b)}이 더 탔어요. 어린이는 모두 몇 명일까요?`,
      },
      {
        op: 'add', hero: '🚛', item: '📦', unit: '개',
        text: (a, b, n) => `트럭에 상자 ${n(a)}를 실었어요. ${n(b)}를 더 실었어요. 상자는 모두 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🅿️', item: '🚗', unit: '대', leaveStyle: 'drive',
        text: (a, b, n) => `자동차 ${n(a)} 중에서 ${n(b)}가 부릉부릉 떠났어요. 남은 자동차는 몇 대일까요?`,
      },
      {
        op: 'sub', hero: '🚒', item: '🔥', unit: '개', leaveStyle: 'poof', leaveItem: '💨',
        text: (a, b, n) => `불이 ${n(a)} 났어요! 소방차가 ${n(b)}를 껐어요. 남은 불은 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🚌', item: '🧒', unit: '명', leaveStyle: 'drive',
        text: (a, b, n) => `버스에 어린이 ${n(a)}이 타고 있어요. ${n(b)}이 내렸어요. 버스에 남은 어린이는 몇 명일까요?`,
      },
      {
        op: 'ten', hero: '🅿️', item: '🚗', unit: '대',
        text: (a, b, n) => `주차장에는 자동차 ${n(b)}가 들어가요. 지금 ${n(a)}가 있어요. 몇 대가 더 들어올 수 있을까요?`,
      },
      {
        op: 'ten', hero: '🚌', item: '🧒', unit: '명',
        text: (a, b, n) => `버스에는 어린이 ${n(b)}이 탈 수 있어요. 지금 ${n(a)}이 탔어요. 몇 명이 더 탈 수 있을까요?`,
      },
      {
        op: 'split', hero: '🅿️', item: '🚗', unit: '대',
        text: (a, b, n) => `자동차 ${n(a)}가 두 주차장에 나눠 있어요. 이쪽에 ${n(b)}가 있어요. 상자 속 주차장에는 몇 대 있을까요?`,
      },
      {
        op: 'split', hero: '🚛', item: '📦', unit: '개',
        text: (a, b, n) => `상자 ${n(a)}를 트럭 두 대에 나눠 실었어요. 이쪽 트럭에 ${n(b)}가 있어요. 다른 트럭에는 몇 개 있을까요?`,
      },
    ],
    stickers: [
      st('c-car', '🚗', '자동차'), st('c-taxi', '🚕', '택시'), st('c-suv', '🚙', '지프'),
      st('c-bus', '🚌', '버스'), st('c-police', '🚓', '경찰차'), st('c-ambulance', '🚑', '구급차'),
      st('c-fire', '🚒', '소방차'), st('c-tractor', '🚜', '트랙터'), st('c-race', '🏎️', '경주용 자동차'),
      st('c-truck', '🚛', '트럭'), st('c-train', '🚂', '기차'), st('c-rocket', '🚀', '로켓'),
    ],
  },
]

export const ALL_STICKERS: Sticker[] = WORLDS.flatMap((w) => w.stickers)
