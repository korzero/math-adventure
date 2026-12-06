// 보기를 골라 푸는 놀이(한글 놀이, 생각 놀이)가 함께 쓰는 문제 모양

export interface Choice {
  id: string
  text?: string // 글자·낱말
  emoji?: string // 그림
  name: string // 틀렸을 때 읽어 줄 이름
  wide?: boolean // 그림 두 개를 나란히 보여 주는 넓은 보기
}

export interface ChoiceQuestion {
  kind: string
  /** 화면 가운데 보여 줄 것 */
  show: {
    emoji?: string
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
  }
  prompt: string // 화면 글
  say: string // 읽어 줄 말
  choices: Choice[]
  answer: string
  /** 맞힌 뒤 보여 줄 그림·낱말과 읽어 줄 말 */
  reveal: { emoji?: string; text?: string; say: string }
}
