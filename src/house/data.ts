// 우리 집: 칭찬판 할 일과 생활 타이머 종류 (보호자 화면의 주간 보고에서도 써요)

export const CHORES = [
  { id: 'meal', emoji: '🍚', text: '밥 다 먹기' },
  { id: 'tidy', emoji: '🧸', text: '장난감 정리' },
  { id: 'teeth', emoji: '🪥', text: '이 닦기' },
  { id: 'dress', emoji: '👕', text: '혼자 옷 입기' },
  { id: 'hello', emoji: '🙇', text: '인사 잘하기' },
  { id: 'help', emoji: '🧺', text: '심부름·집안일 돕기' },
  { id: 'sleep', emoji: '🛏️', text: '제시간에 자기' },
  { id: 'kind', emoji: '💝', text: '친구·동생에게 친절하게' },
]

export interface TimerKind {
  id: string
  emoji: string
  title: string
  seconds: number
  steps: { at: number; text: string; emoji: string }[]
  done: string
}

export const TIMERS: TimerKind[] = [
  {
    id: 'teeth',
    emoji: '🪥',
    title: '이 닦기',
    seconds: 120,
    steps: [
      { at: 0, emoji: '😁', text: '윗니 바깥쪽을 치카치카' },
      { at: 20, emoji: '😬', text: '아랫니 바깥쪽을 치카치카' },
      { at: 40, emoji: '👄', text: '윗니 안쪽을 살살' },
      { at: 60, emoji: '👅', text: '아랫니 안쪽을 살살' },
      { at: 80, emoji: '🦷', text: '씹는 곳을 앞뒤로 쓱쓱' },
      { at: 100, emoji: '😛', text: '혀도 살살 닦아요' },
    ],
    done: '이를 다 닦았어요! 이가 반짝반짝해요. 물로 입을 헹궈요.',
  },
  {
    id: 'hands',
    emoji: '🧼',
    title: '손 씻기',
    seconds: 30,
    steps: [
      { at: 0, emoji: '🙌', text: '손바닥을 비벼요' },
      { at: 5, emoji: '🤚', text: '손등도 비벼요' },
      { at: 10, emoji: '🖐️', text: '손가락 사이사이' },
      { at: 15, emoji: '👍', text: '엄지손가락을 돌려 가며' },
      { at: 20, emoji: '☝️', text: '손톱 밑도 손바닥에 콕콕' },
      { at: 25, emoji: '💧', text: '물로 깨끗이 헹궈요' },
    ],
    done: '손이 깨끗해졌어요! 수건으로 닦아요.',
  },
  {
    id: 'tidy',
    emoji: '🧸',
    title: '장난감 정리',
    seconds: 180,
    steps: [
      { at: 0, emoji: '🧸', text: '인형을 제자리에' },
      { at: 45, emoji: '🧱', text: '블록을 상자에 쏙쏙' },
      { at: 90, emoji: '📚', text: '책을 책꽂이에' },
      { at: 135, emoji: '🖍️', text: '크레파스도 통에 넣어요' },
    ],
    done: '정리 끝! 방이 깨끗해졌어요.',
  },
]


/** 씨앗 키우기: 심을 수 있는 씨앗 (fruit: 꽃 대신 열매가 열려요) */
export const SEEDS = [
  { id: 'sunflower', emoji: '🌻', name: '해바라기', fruit: false },
  { id: 'tulip', emoji: '🌷', name: '튤립', fruit: false },
  { id: 'rose', emoji: '🌹', name: '장미', fruit: false },
  { id: 'tomato', emoji: '🍅', name: '방울토마토', fruit: true },
  { id: 'strawberry', emoji: '🍓', name: '딸기', fruit: true },
  { id: 'pumpkin', emoji: '🎃', name: '호박', fruit: true },
]

/** 자라는 차례 (0 씨앗 ~ 5 꽃·열매) */
export const STAGES = ['씨앗', '싹', '떡잎', '잎과 줄기', '꽃봉오리', '꽃']
