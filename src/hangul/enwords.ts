// 영어 낱말 묶음: 영어 그림 카드와 영어 낱말 놀이가 함께 써요

/** [영어, 그림, 한국어] */
export type EnWord = [string, string, string]
export interface EnTheme {
  id: string
  emoji: string
  title: string
  words: EnWord[]
}

/** 한 문제의 보기는 같은 묶음에서 골라요 (그림만 보고 헷갈리지 않는 낱말만) */
export const EN_THEMES: EnTheme[] = [
  { id: 'color', emoji: '🎨', title: '색깔', words: [['red', '🔴', '빨간색'], ['blue', '🔵', '파란색'], ['yellow', '🟡', '노란색'], ['green', '🟢', '초록색'], ['black', '⚫', '검은색'], ['white', '⚪', '하얀색'], ['purple', '🟣', '보라색'], ['brown', '🟤', '갈색']] },
  { id: 'animal', emoji: '🐶', title: '동물', words: [['dog', '🐶', '강아지'], ['cat', '🐱', '고양이'], ['rabbit', '🐰', '토끼'], ['bear', '🐻', '곰'], ['elephant', '🐘', '코끼리'], ['lion', '🦁', '사자'], ['monkey', '🐵', '원숭이'], ['pig', '🐷', '돼지'], ['cow', '🐮', '소'], ['frog', '🐸', '개구리'], ['duck', '🦆', '오리'], ['penguin', '🐧', '펭귄']] },
  { id: 'food', emoji: '🍎', title: '음식', words: [['apple', '🍎', '사과'], ['banana', '🍌', '바나나'], ['strawberry', '🍓', '딸기'], ['grapes', '🍇', '포도'], ['watermelon', '🍉', '수박'], ['peach', '🍑', '복숭아'], ['carrot', '🥕', '당근'], ['bread', '🍞', '빵'], ['milk', '🥛', '우유'], ['egg', '🥚', '달걀']] },
  { id: 'family', emoji: '👨‍👩‍👧', title: '가족', words: [['mom', '👩', '엄마'], ['dad', '👨', '아빠'], ['baby', '👶', '아기'], ['grandma', '👵', '할머니'], ['grandpa', '👴', '할아버지']] },
  { id: 'body', emoji: '👃', title: '우리 몸', words: [['eye', '👁️', '눈'], ['nose', '👃', '코'], ['ear', '👂', '귀'], ['mouth', '👄', '입'], ['hand', '✋', '손'], ['foot', '🦶', '발'], ['tooth', '🦷', '이']] },
  { id: 'feel', emoji: '😊', title: '마음', words: [['happy', '😊', '기쁘다'], ['sad', '😢', '슬프다'], ['angry', '😡', '화나다'], ['sleepy', '😴', '졸리다'], ['scared', '😱', '무섭다'], ['sick', '🤒', '아프다']] },
  { id: 'action', emoji: '🏃', title: '움직임', words: [['run', '🏃', '달리다'], ['swim', '🏊', '수영하다'], ['dance', '💃', '춤추다'], ['sing', '🎤', '노래하다'], ['read', '📖', '읽다'], ['draw', '🖍️', '그리다'], ['sleep', '🛌', '잠자다']] },
  { id: 'wear', emoji: '👕', title: '옷', words: [['shirt', '👕', '셔츠'], ['pants', '👖', '바지'], ['dress', '👗', '원피스'], ['shoes', '👟', '신발'], ['socks', '🧦', '양말'], ['cap', '🧢', '모자'], ['gloves', '🧤', '장갑'], ['scarf', '🧣', '목도리']] },
  { id: 'nature', emoji: '🌈', title: '하늘과 자연', words: [['sun', '☀️', '해'], ['moon', '🌙', '달'], ['star', '⭐', '별'], ['cloud', '☁️', '구름'], ['rain', '🌧️', '비'], ['snow', '❄️', '눈'], ['rainbow', '🌈', '무지개'], ['tree', '🌳', '나무'], ['flower', '🌷', '꽃']] },
  { id: 'ride', emoji: '🚗', title: '탈것', words: [['car', '🚗', '자동차'], ['bus', '🚌', '버스'], ['train', '🚂', '기차'], ['airplane', '✈️', '비행기'], ['ship', '🚢', '배'], ['bike', '🚲', '자전거'], ['rocket', '🚀', '로켓']] },
  { id: 'thing', emoji: '🎒', title: '내 물건', words: [['bag', '🎒', '가방'], ['book', '📕', '책'], ['pencil', '✏️', '연필'], ['scissors', '✂️', '가위'], ['ball', '⚽', '공'], ['robot', '🤖', '로봇'], ['teddy bear', '🧸', '곰 인형'], ['clock', '⏰', '시계']] },
  { id: 'number', emoji: '🔢', title: '숫자', words: [['one', '1', '하나'], ['two', '2', '둘'], ['three', '3', '셋'], ['four', '4', '넷'], ['five', '5', '다섯'], ['six', '6', '여섯'], ['seven', '7', '일곱'], ['eight', '8', '여덟'], ['nine', '9', '아홉'], ['ten', '10', '열']] },
]
