export type QuizKind = 'colors' | 'shapes' | 'animals' | 'count' | 'shadow'

export const QUIZ_INFO: Record<QuizKind, { title: string; emoji: string; say: string }> = {
  colors: { title: '색깔 찾기', emoji: '🌈', say: '색깔 찾기! 말하는 색깔 풍선을 찾아요.' },
  shapes: { title: '모양 찾기', emoji: '🔺', say: '모양 찾기! 말하는 모양을 찾아요.' },
  animals: { title: '누구 소리일까?', emoji: '🐮', say: '누구 소리일까? 소리를 듣고 동물을 찾아요.' },
  count: { title: '하나 둘 셋', emoji: '🍎', say: '하나 둘 셋! 몇 개인지 세어 봐요.' },
  shadow: { title: '그림자 찾기', emoji: '👤', say: '그림자 찾기! 누구의 그림자인지 찾아요.' },
}
