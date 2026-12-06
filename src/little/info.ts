export type QuizKind = 'colors' | 'shapes' | 'animals' | 'count' | 'shadow' | 'size' | 'words' | 'vehicles' | 'odd' | 'feed' | 'more' | 'body'

export const QUIZ_INFO: Record<QuizKind, { title: string; emoji: string; say: string }> = {
  colors: { title: '색깔 찾기', emoji: '🌈', say: '색깔 찾기! 말하는 색깔 풍선을 찾아요.' },
  shapes: { title: '모양 찾기', emoji: '🔺', say: '모양 찾기! 말하는 모양을 찾아요.' },
  animals: { title: '누구 소리일까?', emoji: '🐮', say: '누구 소리일까? 소리를 듣고 동물을 찾아요.' },
  count: { title: '하나 둘 셋', emoji: '🍎', say: '하나 둘 셋! 몇 개인지 세어 봐요.' },
  shadow: { title: '그림자 찾기', emoji: '👤', say: '그림자 찾기! 누구의 그림자인지 찾아요.' },
  size: { title: '큰 것 작은 것', emoji: '🐘', say: '큰 것 작은 것! 가장 큰 것과 가장 작은 것을 찾아요.' },
  words: { title: '이름 찾기', emoji: '🍌', say: '이름 찾기! 말하는 그림을 찾아요.' },
  vehicles: { title: '탈것 소리', emoji: '🚒', say: '탈것 소리! 소리를 듣고 탈것을 찾아요.' },
  odd: { title: '다른 하나', emoji: '👀', say: '다른 하나! 혼자만 다른 그림을 찾아요.' },
  feed: { title: '누가 먹을까?', emoji: '🥕', say: '누가 먹을까? 동물 친구가 좋아하는 먹이를 찾아요.' },
  more: { title: '어느 쪽이 많을까?', emoji: '🍪', say: '어느 쪽이 많을까? 더 많은 쪽을 찾아요.' },
  body: { title: '우리 몸', emoji: '👃', say: '우리 몸! 눈, 코, 입, 손, 발을 찾아요.' },
}
