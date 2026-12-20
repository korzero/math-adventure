import { iGa } from './korean'

export type WorldId = 'animal' | 'dino' | 'car' | 'body'
export type Op =
  | 'add' | 'sub' | 'ten' | 'split' | 'compare' | 'sequence' | 'match' | 'carry'
  | 'fewer' // 더 적은 쪽 고르기
  | 'countdown' // 거꾸로 세는 징검다리
  | 'part' // 빈칸 채우기: a + ? = b
  | 'borrow' // 10에서 빼기: 13 − 5 (받아내림 준비)
  | 'three' // 세 수 더하기: 2 + 3 + 4
  | 'add2' // 두 자리 수 더하기 (받아올림 없이): 23 + 4, 30 + 20
  | 'sub2' // 두 자리 수 빼기 (받아내림 없이): 28 − 5, 47 − 23
  | 'add2c' // 받아올림 있는 두 자리 덧셈: 27 + 5, 38 + 24
  | 'skip' // 뛰어 세기: 2씩, 5씩, 10씩
export type LeaveStyle = 'eat' | 'hatch' | 'drive' | 'poof' | 'faint'

/** add: a+b, sub: a−b, ten: a + ? = b(10), split: a = b + ?, three: a+b+c, skip: c씩 뛰어 세기
 *  n(x)는 "3개"(화면용) 또는 "세 개"(음성용)처럼 숫자+단위를 만들어 줍니다. */
type TextFn = (a: number, b: number, n: (x: number) => string, c: number) => string

export interface Scenario {
  op: Op
  hero: string
  item: string
  /** 크기 비교에서 오른쪽에 세울 다른 것 (백혈구와 세균) */
  itemB?: string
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
  /** 수 감각 기초 문제(크기 비교, 수 순서, 같은 수)에 쓰는 물건 */
  basics: Basic[]
  stickers: Sticker[]
}

export interface Basic {
  hero: string
  item: string
  name: string
  unit: string
}

export interface Level {
  id: number
  icon: string
  label: string
  sub: string
  ops: Op[]
  min: number
  max: number
  /** 숫자만 모드에서 그림을 숨길 수 있는 단계 */
  numbersOk: boolean
}

export const LEVELS: Level[] = [
  { id: 1, icon: '➕', label: '더하기', sub: '5까지', ops: ['add'], min: 2, max: 5, numbersOk: true },
  { id: 2, icon: '➕', label: '더하기', sub: '10까지', ops: ['add'], min: 6, max: 10, numbersOk: true },
  { id: 3, icon: '➖', label: '빼기', sub: '5까지', ops: ['sub'], min: 2, max: 5, numbersOk: true },
  { id: 4, icon: '➖', label: '빼기', sub: '10까지', ops: ['sub'], min: 6, max: 10, numbersOk: true },
  { id: 5, icon: '🔀', label: '섞어서', sub: '10까지', ops: ['add', 'sub', 'part'], min: 2, max: 10, numbersOk: true },
  { id: 6, icon: '🔟', label: '10 만들기', sub: '모으기', ops: ['ten'], min: 10, max: 10, numbersOk: true },
  { id: 7, icon: '✂️', label: '가르기', sub: '10까지', ops: ['split'], min: 3, max: 10, numbersOk: true },
  { id: 8, icon: '⚖️', label: '많고 적고', sub: '크기 비교', ops: ['compare', 'fewer'], min: 1, max: 10, numbersOk: false },
  { id: 9, icon: '🪨', label: '수 순서', sub: '앞으로·거꾸로', ops: ['sequence', 'countdown'], min: 1, max: 6, numbersOk: false },
  { id: 10, icon: '🔢', label: '같은 수', sub: '그림 고르기', ops: ['match'], min: 1, max: 10, numbersOk: false },
  { id: 11, icon: '🚀', label: '10 넘기', sub: '20까지', ops: ['carry'], min: 11, max: 18, numbersOk: true },
  { id: 12, icon: '🔲', label: '빈칸 채우기', sub: '3 + □ = 7', ops: ['part'], min: 3, max: 10, numbersOk: true },
  { id: 13, icon: '🛝', label: '10에서 빼기', sub: '20까지 빼기', ops: ['borrow'], min: 11, max: 18, numbersOk: true },
  { id: 14, icon: '🍡', label: '세 수 더하기', sub: '2 + 3 + 4', ops: ['three'], min: 3, max: 15, numbersOk: true },
  { id: 15, icon: '🦘', label: '뛰어 세기', sub: '2씩·5씩·10씩', ops: ['skip'], min: 2, max: 50, numbersOk: false },
  { id: 16, icon: '🧱', label: '두 자리 더하기', sub: '23 + 4', ops: ['add2'], min: 11, max: 99, numbersOk: true },
  { id: 17, icon: '🪜', label: '두 자리 빼기', sub: '28 − 5', ops: ['sub2'], min: 11, max: 99, numbersOk: true },
  { id: 18, icon: '🎒', label: '받아올림 더하기', sub: '27 + 5', ops: ['add2c'], min: 11, max: 99, numbersOk: true },
]

export const levelById = (id: number) => LEVELS.find((l) => l.id === id)

/** 단계 화면의 묶음(보여 주는 순서) */
export const SECTIONS: { title: string; levels: number[] }[] = [
  { title: '수 감각', levels: [10, 8, 9] },
  { title: '더하기 · 빼기', levels: [1, 2, 3, 4, 12, 5] },
  { title: '10 친구', levels: [6, 7, 14, 11, 13] },
  { title: '더 큰 수', levels: [15, 16, 17, 18] },
]

/** 추천 순서: 앞 단계를 익히면 다음 단계를 추천 */
export const LEARNING_PATH = [10, 8, 9, 1, 3, 2, 4, 12, 5, 6, 7, 14, 11, 13, 15, 16, 17, 18]

/** 틀린 문제 다시 하기: 여러 단계의 문제를 섞어 내므로 단계 하나에 매이지 않아요 */
export const REVIEW_LEVEL: Level = {
  id: 0, icon: '🔁', label: '다시 해 보기', sub: '틀린 문제', ops: [], min: 1, max: 10, numbersOk: false,
}

/** 놀이터 미니게임 기록용 단계 번호 */
export const MINI_LEVELS = { balloon: 20, stones: 21 } as const

function basicScenarios(list: Basic[]): Scenario[] {
  return list.flatMap((b) => [
    {
      op: 'compare' as const, hero: b.hero, item: b.item, unit: b.unit,
      text: () => `어느 쪽에 ${b.name}${iGa(b.name)} 더 많을까요? 더 많은 쪽의 숫자를 눌러요.`,
    },
    {
      op: 'sequence' as const, hero: b.hero, item: b.item, unit: b.unit,
      text: () => '숫자 징검다리예요. 빈 돌에 들어갈 숫자는 무엇일까요?',
    },
    {
      op: 'fewer' as const, hero: b.hero, item: b.item, unit: b.unit,
      text: () => `어느 쪽에 ${b.name}${iGa(b.name)} 더 적을까요? 더 적은 쪽의 숫자를 눌러요.`,
    },
    {
      op: 'countdown' as const, hero: b.hero, item: b.item, unit: b.unit,
      text: () => '거꾸로 세는 징검다리예요. 큰 수부터 하나씩 작아져요. 빈 돌에 들어갈 숫자는 무엇일까요?',
    },
    {
      op: 'skip' as const, hero: b.hero, item: b.item, unit: b.unit,
      text: (_a: number, _b: number, _n: (x: number) => string, c: number) =>
        `${c}씩 뛰어 세는 징검다리예요. 빈 돌에 들어갈 숫자는 무엇일까요?`,
    },
    {
      op: 'match' as const, hero: b.hero, item: b.item, unit: b.unit,
      text: (a: number) => `숫자 ${a}만큼 ${b.name}${iGa(b.name)} 있는 그림을 골라요.`,
    },
  ])
}

const st = (id: string, emoji: string, name: string): Sticker => ({ id, emoji, name })

export const WORLDS: World[] = [
  {
    id: 'animal',
    name: '동물 숲',
    emoji: '🐶',
    intro: '동물 친구들에게 맛있는 먹이를 주자!',
    deco: ['🌳', '🌼', '🍄', '🌷', '🦋'],
    basics: [
      { hero: '🐰', item: '🥕', name: '당근', unit: '개' },
      { hero: '🐧', item: '🐟', name: '물고기', unit: '마리' },
      { hero: '🐵', item: '🍌', name: '바나나', unit: '개' },
      { hero: '🐿️', item: '🌰', name: '도토리', unit: '개' },
      { hero: '🐔', item: '🥚', name: '달걀', unit: '개' },
    ],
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
      {
        op: 'add', hero: '🐻', item: '🍯', unit: '개',
        text: (a, b, n) => `곰이 꿀단지 ${n(a)}를 찾았어요. 나무 위에서 ${n(b)}를 더 찾았어요. 꿀단지는 모두 몇 개일까요?`,
      },
      {
        op: 'add', hero: '🐔', item: '🥚', unit: '개',
        text: (a, b, n) => `암탉이 달걀 ${n(a)}를 낳았어요. 다음 날 ${n(b)}를 더 낳았어요. 달걀은 모두 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🌸', item: '🦋', unit: '마리', leaveStyle: 'drive',
        text: (a, b, n) => `꽃밭에 나비가 ${n(a)} 있어요. ${n(b)}가 훨훨 날아갔어요. 남은 나비는 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: '🐻', item: '🍯', unit: '개', leaveStyle: 'eat',
        text: (a, b, n) => `곰에게 꿀단지가 ${n(a)} 있어요. ${n(b)}를 싹싹 먹었어요. 꿀단지는 몇 개 남았을까요?`,
      },
      {
        op: 'ten', hero: '🐔', item: '🥚', unit: '개',
        text: (a, b, n) => `달걀판에는 달걀 ${n(b)}가 들어가요. 지금 ${n(a)}가 있어요. 몇 개가 더 있어야 꽉 찰까요?`,
      },
      {
        op: 'split', hero: '🐻', item: '🍯', unit: '개',
        text: (a, b, n) => `곰이 꿀단지 ${n(a)}를 두 동굴에 숨겼어요. 이쪽 동굴에 ${n(b)}가 있어요. 상자 속 동굴에는 몇 개 있을까요?`,
      },
      {
        op: 'three', hero: '🐿️', item: '🌰', unit: '개',
        text: (a, b, n, c) => `다람쥐가 아침에 도토리 ${n(a)}, 점심에 ${n(b)}, 저녁에 ${n(c)}를 주웠어요. 도토리는 모두 몇 개일까요?`,
      },
      {
        op: 'three', hero: '🐔', item: '🥚', unit: '개',
        text: (a, b, n, c) => `암탉이 월요일에 달걀 ${n(a)}, 화요일에 ${n(b)}, 수요일에 ${n(c)}를 낳았어요. 달걀은 모두 몇 개일까요?`,
      },
      {
        op: 'three', hero: '🐧', item: '🐟', unit: '마리',
        text: (a, b, n, c) => `펭귄 가족이 물고기를 잡았어요. 아빠가 ${n(a)}, 엄마가 ${n(b)}, 아기가 ${n(c)}를 잡았어요. 물고기는 모두 몇 마리일까요?`,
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
    basics: [
      { hero: '🦕', item: '🥚', name: '공룡 알', unit: '개' },
      { hero: '🦖', item: '🦴', name: '뼈다귀', unit: '개' },
      { hero: '🦕', item: '🍃', name: '나뭇잎', unit: '장' },
      { hero: '🦖', item: '👣', name: '발자국', unit: '개' },
      { hero: '🌋', item: '🪨', name: '돌멩이', unit: '개' },
    ],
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
      {
        op: 'add', hero: '🌳', item: '🍃', unit: '장',
        text: (a, b, n) => `나무에 나뭇잎이 ${n(a)} 있어요. 새 잎이 ${n(b)} 더 났어요. 나뭇잎은 모두 몇 장일까요?`,
      },
      {
        op: 'add', hero: '🦖', item: '👣', unit: '개',
        text: (a, b, n) => `모래밭에 공룡 발자국이 ${n(a)} 있어요. 쿵쿵 걸어서 ${n(b)}가 더 생겼어요. 발자국은 모두 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🌋', item: '🪨', unit: '개', leaveStyle: 'poof', leaveItem: '💨',
        text: (a, b, n) => `화산 앞에 돌멩이가 ${n(a)} 있어요. 공룡이 꼬리로 ${n(b)}를 툭 쳐서 날렸어요. 남은 돌멩이는 몇 개일까요?`,
      },
      {
        op: 'sub', hero: '🌋', item: '🦖', unit: '마리', leaveStyle: 'drive',
        text: (a, b, n) => `공룡 ${n(a)}가 놀고 있어요. ${n(b)}가 집으로 돌아갔어요. 남은 공룡은 몇 마리일까요?`,
      },
      {
        op: 'ten', hero: '🦕', item: '🍃', unit: '장',
        text: (a, b, n) => `목이 긴 공룡은 나뭇잎 ${n(b)}을 먹고 싶어요. 지금 ${n(a)}을 먹었어요. 몇 장을 더 먹어야 할까요?`,
      },
      {
        op: 'split', hero: '🦖', item: '🦴', unit: '개',
        text: (a, b, n) => `티라노가 뼈다귀 ${n(a)}를 두 구멍에 묻었어요. 이쪽 구멍에 ${n(b)}가 있어요. 상자 속 구멍에는 몇 개 있을까요?`,
      },
      {
        op: 'three', hero: '🦕', item: '🥚', unit: '개',
        text: (a, b, n, c) => `공룡 둥지 세 곳에 알이 있어요. 첫째 둥지에 ${n(a)}, 둘째 둥지에 ${n(b)}, 셋째 둥지에 ${n(c)}가 있어요. 알은 모두 몇 개일까요?`,
      },
      {
        op: 'three', hero: '🦖', item: '🦴', unit: '개',
        text: (a, b, n, c) => `티라노가 산에서 뼈다귀 ${n(a)}, 강에서 ${n(b)}, 숲에서 ${n(c)}를 찾았어요. 뼈다귀는 모두 몇 개일까요?`,
      },
      {
        op: 'three', hero: '🦕', item: '🍃', unit: '장',
        text: (a, b, n, c) => `목이 긴 공룡이 나뭇잎을 아침에 ${n(a)}, 점심에 ${n(b)}, 저녁에 ${n(c)}을 먹었어요. 나뭇잎은 모두 몇 장일까요?`,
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
    basics: [
      { hero: '🅿️', item: '🚗', name: '자동차', unit: '대' },
      { hero: '🚌', item: '🧒', name: '어린이', unit: '명' },
      { hero: '🚛', item: '📦', name: '상자', unit: '개' },
      { hero: '🚂', item: '🚃', name: '기차 칸', unit: '칸' },
      { hero: '🚓', item: '🚨', name: '경광등', unit: '개' },
    ],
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
      {
        op: 'add', hero: '🚂', item: '🚃', unit: '칸',
        text: (a, b, n) => `기차에 ${n(a)}이 있어요. ${n(b)}을 더 붙였어요. 기차는 모두 몇 칸일까요?`,
      },
      {
        op: 'add', hero: '⛽', item: '🚕', unit: '대',
        text: (a, b, n) => `주유소에 택시가 ${n(a)} 있어요. ${n(b)}가 더 왔어요. 택시는 모두 몇 대일까요?`,
      },
      {
        op: 'sub', hero: '🚦', item: '🚙', unit: '대', leaveStyle: 'drive',
        text: (a, b, n) => `신호등 앞에 차가 ${n(a)} 서 있어요. 초록불이 켜져서 ${n(b)}가 출발했어요. 남은 차는 몇 대일까요?`,
      },
      {
        op: 'sub', hero: '🚛', item: '📦', unit: '개', leaveStyle: 'drive',
        text: (a, b, n) => `트럭에 상자가 ${n(a)} 있어요. ${n(b)}를 내려놓았어요. 트럭에 남은 상자는 몇 개일까요?`,
      },
      {
        op: 'ten', hero: '🚂', item: '🚃', unit: '칸',
        text: (a, b, n) => `기차는 ${n(b)}을 이어야 출발해요. 지금 ${n(a)}이 있어요. 몇 칸을 더 붙여야 할까요?`,
      },
      {
        op: 'split', hero: '🚂', item: '🧒', unit: '명',
        text: (a, b, n) => `어린이 ${n(a)}이 기차 두 칸에 나눠 탔어요. 이쪽 칸에 ${n(b)}이 있어요. 다른 칸에는 몇 명 있을까요?`,
      },
      {
        op: 'three', hero: '🚌', item: '🧒', unit: '명',
        text: (a, b, n, c) => `버스에 첫째 정류장에서 어린이 ${n(a)}, 둘째 정류장에서 ${n(b)}, 셋째 정류장에서 ${n(c)}이 탔어요. 어린이는 모두 몇 명일까요?`,
      },
      {
        op: 'three', hero: '🚂', item: '🚃', unit: '칸',
        text: (a, b, n, c) => `빨간 기차 ${n(a)}, 파란 기차 ${n(b)}, 노란 기차 ${n(c)}을 이어 붙였어요. 기차는 모두 몇 칸일까요?`,
      },
      {
        op: 'three', hero: '🅿️', item: '🚗', unit: '대',
        text: (a, b, n, c) => `주차장에 아침에 자동차 ${n(a)}, 점심에 ${n(b)}, 저녁에 ${n(c)}가 들어왔어요. 자동차는 모두 몇 대일까요?`,
      },
    ],
    stickers: [
      st('c-car', '🚗', '자동차'), st('c-taxi', '🚕', '택시'), st('c-suv', '🚙', '지프'),
      st('c-bus', '🚌', '버스'), st('c-police', '🚓', '경찰차'), st('c-ambulance', '🚑', '구급차'),
      st('c-fire', '🚒', '소방차'), st('c-tractor', '🚜', '트랙터'), st('c-race', '🏎️', '경주용 자동차'),
      st('c-truck', '🚛', '트럭'), st('c-train', '🚂', '기차'), st('c-rocket', '🚀', '로켓'),
    ],
  },
  {
    id: 'body',
    name: '백혈구 대작전',
    emoji: '🦠',
    intro: '백혈구 친구들과 함께 세균과 바이러스를 물리치자!',
    deco: ['🛡️', '🫧', '🩹', '🧼', '❤️'],
    basics: [
      { hero: '🛡️', item: ':wbc', name: '백혈구', unit: '마리' },
      { hero: ':wbc', item: '🦠', name: '세균', unit: '마리' },
      { hero: '🛡️', item: ':virus', name: '바이러스', unit: '마리' },
      { hero: '🧒', item: '🧼', name: '비누', unit: '개' },
      { hero: '🩺', item: '🩹', name: '반창고', unit: '개' },
    ],
    scenarios: [
      {
        op: 'sub', hero: '🦠', item: ':wbc', unit: '마리', leaveStyle: 'faint', leaveItem: ':wbc-down',
        text: (a, b, n) => `백혈구 ${n(a)}가 세균과 싸웠어요. 그러다 ${n(b)}가 힘이 빠져 쓰러졌어요. 남은 백혈구는 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: ':wbc', item: '🦠', unit: '마리', leaveStyle: 'eat',
        text: (a, b, n) => `세균 ${n(a)}가 몰려왔어요! 백혈구가 ${n(b)}를 꿀꺽 잡아먹었어요. 남은 세균은 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: '🧼', item: '🦠', unit: '마리', leaveStyle: 'poof', leaveItem: '🫧',
        text: (a, b, n) => `손에 세균 ${n(a)}가 붙어 있어요. 비누로 씻었더니 ${n(b)}가 사라졌어요. 남은 세균은 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: '🛡️', item: ':wbc', unit: '마리', leaveStyle: 'drive',
        text: (a, b, n) => `백혈구 ${n(a)}가 코를 지키고 있어요. ${n(b)}가 배를 지키러 떠났어요. 코에 남은 백혈구는 몇 마리일까요?`,
      },
      {
        op: 'sub', hero: ':wbc', item: ':virus', unit: '마리', leaveStyle: 'poof', leaveItem: '💥',
        text: (a, b, n) => `감기 바이러스 ${n(a)}가 쳐들어왔어요! 백혈구가 ${n(b)}를 물리쳤어요. 남은 바이러스는 몇 마리일까요?`,
      },
      {
        op: 'add', hero: '🤧', item: ':virus', unit: '마리',
        text: (a, b, n) => `바이러스 ${n(a)}가 콧속에 숨어 있어요. 재채기를 타고 ${n(b)}가 더 날아왔어요. 바이러스는 모두 몇 마리일까요?`,
      },
      {
        op: 'ten', hero: ':wbc', item: ':virus', unit: '마리',
        text: (a, b, n) => `바이러스 ${n(b)}를 모두 물리쳐야 몸이 나아요. 지금까지 ${n(a)}를 물리쳤어요. 몇 마리를 더 물리쳐야 할까요?`,
      },
      {
        op: 'split', hero: ':wbc', item: ':virus', unit: '마리',
        text: (a, b, n) => `바이러스 ${n(a)}가 코와 목에 나눠 숨었어요. 코에서 ${n(b)}를 찾았어요. 목에는 몇 마리가 숨어 있을까요?`,
      },
      {
        op: 'compare', hero: ':wbc', item: '🦠', itemB: ':virus', unit: '마리',
        text: () => '세균과 바이러스가 쳐들어왔어요! 어느 쪽이 더 많을까요? 더 많은 쪽의 숫자를 눌러요.',
      },
      {
        op: 'add', hero: '🦠', item: ':wbc', unit: '마리',
        text: (a, b, n) => `백혈구 ${n(a)}가 세균과 싸우고 있어요. 친구 백혈구 ${n(b)}가 도와주러 왔어요. 백혈구는 모두 몇 마리일까요?`,
      },
      {
        op: 'add', hero: ':wbc', item: '🦠', unit: '마리',
        text: (a, b, n) => `콧속에 세균 ${n(a)}가 들어왔어요. 입으로 ${n(b)}가 더 들어왔어요. 세균은 모두 몇 마리일까요?`,
      },
      {
        op: 'add', hero: ':wbc', item: '🦠', unit: '마리',
        text: (a, b, n) => `백혈구 대장이 아침에 세균 ${n(a)}를 잡았어요. 저녁에 ${n(b)}를 더 잡았어요. 잡은 세균은 모두 몇 마리일까요?`,
      },
      {
        op: 'ten', hero: '🦠', item: ':wbc', unit: '마리',
        text: (a, b, n) => `세균을 물리치려면 백혈구 ${n(b)}가 필요해요. 지금 ${n(a)}가 모였어요. 몇 마리가 더 와야 할까요?`,
      },
      {
        op: 'ten', hero: ':wbc', item: '🦠', unit: '마리',
        text: (a, b, n) => `백혈구가 세균 ${n(b)}를 잡으려고 해요. 지금까지 ${n(a)}를 잡았어요. 몇 마리를 더 잡아야 할까요?`,
      },
      {
        op: 'split', hero: '🛡️', item: ':wbc', unit: '마리',
        text: (a, b, n) => `백혈구 ${n(a)}가 두 편으로 나눠 몸을 지켜요. 이쪽 편에 ${n(b)}가 있어요. 상자 뒤에는 몇 마리가 있을까요?`,
      },
      {
        op: 'split', hero: ':wbc', item: '🦠', unit: '마리',
        text: (a, b, n) => `세균 ${n(a)}가 두 곳에 숨었어요. 이쪽에서 ${n(b)}를 찾았어요. 상자 속에는 몇 마리가 숨어 있을까요?`,
      },
      {
        op: 'three', hero: '🛡️', item: ':wbc', unit: '마리',
        text: (a, b, n, c) => `백혈구가 몸을 지켜요. 코에 ${n(a)}, 목에 ${n(b)}, 배에 ${n(c)}가 있어요. 백혈구는 모두 몇 마리일까요?`,
      },
      {
        op: 'three', hero: ':wbc', item: '🦠', unit: '마리',
        text: (a, b, n, c) => `백혈구가 세균을 아침에 ${n(a)}, 점심에 ${n(b)}, 저녁에 ${n(c)}를 잡았어요. 잡은 세균은 모두 몇 마리일까요?`,
      },
      {
        op: 'compare', hero: '🛡️', item: ':wbc', itemB: '🦠', unit: '마리',
        text: () => '백혈구와 세균이 마주 섰어요! 어느 쪽이 더 많을까요? 더 많은 쪽의 숫자를 눌러요.',
      },
      {
        op: 'fewer', hero: '🛡️', item: ':wbc', itemB: '🦠', unit: '마리',
        text: () => '백혈구와 세균이 마주 섰어요! 어느 쪽이 더 적을까요? 더 적은 쪽의 숫자를 눌러요.',
      },
    ],
    stickers: [
      st('b-germ', '🦠', '세균'), st('b-shield', '🛡️', '방패'), st('b-soap', '🧼', '비누'),
      st('b-bubble', '🫧', '비누 거품'), st('b-band', '🩹', '반창고'), st('b-doctor', '🧑‍⚕️', '의사 선생님'),
      st('b-scope', '🔬', '현미경'), st('b-steth', '🩺', '청진기'), st('b-heart', '❤️', '심장'),
      st('b-tooth', '🦷', '튼튼한 이'), st('b-muscle', '💪', '튼튼한 팔'), st('b-medal', '🏅', '용감한 메달'),
    ],
  },
]

// 수 감각 문제 이야기를 각 세계에 붙입니다
for (const w of WORLDS) w.scenarios.push(...basicScenarios(w.basics))

export const ALL_STICKERS: Sticker[] = WORLDS.flatMap((w) => w.stickers)

/** 단계 이름을 읽을 말: '3 + □ = 7'처럼 읽기 어려운 설명은 빼요 */
export const levelSay = (label: string, sub: string) => (/[+□−]/.test(sub) ? label : `${label} ${sub}`)
