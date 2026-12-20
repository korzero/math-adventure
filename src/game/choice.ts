// 보기를 골라 푸는 놀이(한글 놀이, 생각 놀이)가 함께 쓰는 문제 모양

export interface Choice {
  id: string
  text?: string // 글자·낱말
  emoji?: string // 그림
  img?: string // 사진 주소 (공룡)
  name: string // 틀렸을 때 읽어 줄 이름
  wide?: boolean // 그림 두 개를 나란히 보여 주는 넓은 보기
  shape?: ShapeId // 평면 모양(네모·세모·동그라미) 그림
  frac?: FracPic // 나눈 피자·초콜릿 그림 (반으로 나누기)
}

export type ShapeId = 'sq' | 'tri' | 'cir'

/** 나눈 피자(pie)·초콜릿(bar): parts는 조각 크기 비율, shade는 색칠한 조각 */
export interface FracPic {
  shape: 'pie' | 'bar'
  parts: number[]
  shade?: number[]
}

/** 들이 재기 그릇 하나: w·h는 크기(단위 칸), level은 물 높이(0~1), cups는 부은 컵 수, bands는 물을 컵만큼 나눈 칸 수 */
export interface CupItem {
  label: string
  w: number
  h: number
  level: number
  cups?: number
  bands?: number
}

/** 양팔 저울 하나: 양쪽 접시에 올린 것, tilt는 내려간 쪽 (-1 왼쪽, 0 수평, 1 오른쪽) */
export interface ScaleView {
  left: string[]
  right: string[]
  tilt: -1 | 0 | 1
}

/** 동네 지도의 장소 */
export interface TownPlace {
  emoji: string
  name: string
}

export interface ChoiceQuestion {
  kind: string
  /** 화면 가운데 보여 줄 것 */
  show: {
    emoji?: string
    img?: string // 사진 주소 (공룡)
    text?: string
    parts?: string[] // ㄱ + ㅏ = ? 처럼 칸으로 나눈 것 ('?'는 빈칸)
    listen?: boolean // 소리만 듣는 문제
    clock?: { h: number; m: number }
    coins?: number[]
    pattern?: string[] // 규칙 찾기 줄 ('?'는 빈칸)
    blocks?: { tens: number; ones: number } // 십 묶음 막대와 낱개
    share?: { item: string; total: number; friends: string[] } // 똑같이 나누기
    line?: { items: string[]; fromLeft: boolean; mark: number; ask?: number } // 줄 선 친구들 (몇째일까)
    grid?: string[] // 3×3 칸 (위치와 방향)
    gridMark?: number // 맞히면 빛나는 칸
    pile?: string[] // 섞여 있는 것들 (분류하기)
    tally?: { emoji: string; count: number }[] // 맞히면 보여 줄 그림그래프
    ask?: string // 세어 볼 것 (분류하기)
    fade?: number // pile의 마지막 몇 개를 흐리게 (떠난 것, 덧셈·뺄셈 가족)
    chart?: { from: number; rows: number; hole: number; mark?: number } // 100판 일부 (from: 첫 칸 수)
    pairs?: { emoji: string; n: number } // 둘씩 짝짓기 (짝수·홀수)
    shape?: ShapeId // 평면 모양 하나 (뾰족한 곳 세기)
    shapePic?: { id: string; ask: ShapeId } // 모양으로 꾸민 그림 (ask 모양을 세어요)
    eqs?: string[][] // 식 여러 줄 ('?'는 빈칸)
    groups?: { emoji: string; size: number; count: number } // 묶어 세기
    ruler?: { bars: { emoji: string; name: string; len: number }[]; unit: Unit; more?: Unit } // 길이 재기 (len: 작은 칸 수, more: 맞힌 뒤 함께 보여 줄 단위)
    passage?: string // 들려줄 이야기
    sentence?: { text: string; mark: string } // 문장 부호 (끝에 빈칸)
    hands?: number[] // 손마다 펴진 손가락 수 (손가락 수)
    stack?: number[][] // 쌓기나무: 뒷줄부터, 칸마다 높이
    dice?: number[] // 주사위 눈
    seesaw?: { left: number[]; right: number[]; emoji: string } // 시소 양쪽 무더기 (-1은 ?)
    handsMax?: boolean // 접힌 손가락도 또렷하게 (열이 되려면)
    graph?: { title: string; rows: { emoji: string; name: string; count: number }[]; ask?: string[] } // 그림그래프 (ask: 눈여겨볼 줄)
    frac?: FracPic // 나눈 피자·초콜릿 (반으로 나누기)
    cups?: { items: CupItem[]; unit: string; legend?: boolean } // 그릇과 물 (들이 재기). 맞히면 정답 그릇이 빛나요
    town?: { cols: number; cells: (TownPlace | null)[]; me: number; goal: number; path: number[] } // 동네 지도: 맞히면 발자국이 길을 따라가요
    scales?: ScaleView[] // 양팔 저울
    scatter?: { emoji: string; spots: [number, number][] } // 흩어 놓은 것 (어림하기, 자리는 %)
  }
  prompt: string // 화면 글
  say: string // 읽어 줄 말
  choices: Choice[]
  answer: string
  /** 맞힌 뒤 보여 줄 그림·낱말과 읽어 줄 말 */
  reveal: { emoji?: string; text?: string; say: string }
  /** 'stack': 긴 문장 보기를 위아래로 쌓아요 */
  layout?: 'stack'
  /** 영어로 먼저 읽어 줄 말 (알파벳 놀이). 있으면 이것을 영어 목소리로 읽고 say를 이어서 읽어요 */
  sayEn?: string
  revealEn?: string
}

/** 길이 재기 단위: size는 작은 칸 몇 개 길이인지 */
export interface Unit {
  icon: string
  name: string
  size: number
}
