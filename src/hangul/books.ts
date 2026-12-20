// 그림책 읽기에 쓰는 짧은 그림책 (직접 쓴 이야기)

export type Opt = { text: string; emoji?: string }
export interface Book {
  title: string
  ko?: string // 영어 그림책: 제목의 한국어 뜻 (있으면 영어로 읽어요)
  cover: string
  pages: { pic: string; text: string; ko?: string }[]
  qs: { ask: string; answer: Opt; wrong: [Opt, Opt] }[]
}

export const BOOKS: Book[] = [
  {
    title: '꼬마 곰의 생일',
    cover: '🐻🎂',
    pages: [
      { pic: '🐻🎈', text: '오늘은 꼬마 곰의 생일이에요.' },
      { pic: '🐰🎁', text: '토끼가 빨간 선물 상자를 가지고 왔어요.' },
      { pic: '🦊🍓', text: '여우는 딸기를 한 바구니 가져왔어요.' },
      { pic: '🐻🎂🐰🦊', text: '모두 함께 케이크를 먹었어요. 정말 행복한 날이에요!' },
    ],
    qs: [
      { ask: '오늘은 누구의 생일이었나요?', answer: { text: '꼬마 곰', emoji: '🐻' }, wrong: [{ text: '토끼', emoji: '🐰' }, { text: '여우', emoji: '🦊' }] },
      { ask: '여우는 무엇을 가져왔나요?', answer: { text: '딸기', emoji: '🍓' }, wrong: [{ text: '선물 상자', emoji: '🎁' }, { text: '풍선', emoji: '🎈' }] },
    ],
  },
  {
    title: '비 오는 날',
    cover: '☔🐥',
    pages: [
      { pic: '🌧️🐸', text: '비가 주룩주룩 내려요.' },
      { pic: '🐥☂️', text: '병아리는 노란 우산을 썼어요.' },
      { pic: '🐥💦', text: '병아리가 웅덩이에서 첨벙첨벙 뛰었어요.' },
      { pic: '🌈🐥🐸', text: '비가 그치자 하늘에 무지개가 떴어요.' },
    ],
    qs: [
      { ask: '병아리의 우산은 무슨 색이었나요?', answer: { text: '노란색' }, wrong: [{ text: '빨간색' }, { text: '파란색' }] },
      { ask: '비가 그치자 무엇이 떴나요?', answer: { text: '무지개', emoji: '🌈' }, wrong: [{ text: '달', emoji: '🌙' }, { text: '별', emoji: '⭐' }] },
    ],
  },
  {
    title: '아기 공룡의 이',
    cover: '🦖🦷',
    pages: [
      { pic: '🦖🍬', text: '아기 공룡은 사탕을 아주 좋아해요.' },
      { pic: '🦖😣', text: '어느 날 이가 아팠어요. 아야야!' },
      { pic: '🦖🪥', text: '아기 공룡은 치카치카 이를 닦았어요.' },
      { pic: '🦖😁✨', text: '이제 이가 반짝반짝 튼튼해요.' },
    ],
    qs: [
      { ask: '아기 공룡은 무엇을 좋아했나요?', answer: { text: '사탕', emoji: '🍬' }, wrong: [{ text: '당근', emoji: '🥕' }, { text: '우유', emoji: '🥛' }] },
      { ask: '이가 아파서 무엇을 했나요?', answer: { text: '이를 닦았어요' }, wrong: [{ text: '잠을 잤어요' }, { text: '노래했어요' }] },
    ],
  },
  {
    title: '달나라 여행',
    cover: '🐶🚀',
    pages: [
      { pic: '🐶🚀', text: '강아지가 로켓을 타고 하늘로 날아갔어요.' },
      { pic: '⭐✨⭐', text: '반짝반짝 별들이 손을 흔들었어요.' },
      { pic: '🌙🐶', text: '강아지는 달에 도착했어요. 달은 아주 조용했어요.' },
      { pic: '🏠🐶💤', text: '집에 돌아온 강아지는 쿨쿨 잠이 들었어요.' },
    ],
    qs: [
      { ask: '강아지는 무엇을 타고 갔나요?', answer: { text: '로켓', emoji: '🚀' }, wrong: [{ text: '기차', emoji: '🚂' }, { text: '배', emoji: '⛵' }] },
      { ask: '집에 돌아온 강아지는 무엇을 했나요?', answer: { text: '잠을 잤어요' }, wrong: [{ text: '밥을 먹었어요' }, { text: '공놀이했어요' }] },
    ],
  },
  {
    title: '사과 하나',
    cover: '🐿️🍎',
    pages: [
      { pic: '🐿️🍎', text: '다람쥐가 커다란 사과를 하나 찾았어요.' },
      { pic: '🦔😢', text: '고슴도치가 배가 고프다고 했어요.' },
      { pic: '🐿️🍎🦔', text: '다람쥐는 사과를 반으로 나눴어요.' },
      { pic: '🐿️😊🦔', text: '둘이 함께 먹으니 더 맛있었어요.' },
    ],
    qs: [
      { ask: '다람쥐가 찾은 것은 무엇인가요?', answer: { text: '사과', emoji: '🍎' }, wrong: [{ text: '도토리', emoji: '🌰' }, { text: '버섯', emoji: '🍄' }] },
      { ask: '다람쥐는 누구와 나눠 먹었나요?', answer: { text: '고슴도치', emoji: '🦔' }, wrong: [{ text: '토끼', emoji: '🐰' }, { text: '곰', emoji: '🐻' }] },
    ],
  },
  {
    title: '씨앗 하나',
    cover: '🌱🌻',
    pages: [
      { pic: '👧🌰', text: '아이가 작은 씨앗을 땅에 심었어요.' },
      { pic: '🚿💧', text: '날마다 물을 주었어요.' },
      { pic: '☀️🌱', text: '해님이 비추자 새싹이 쏙 나왔어요.' },
      { pic: '🌻👧', text: '새싹은 쑥쑥 자라서 해바라기가 되었어요.' },
    ],
    qs: [
      { ask: '아이는 날마다 무엇을 주었나요?', answer: { text: '물', emoji: '💧' }, wrong: [{ text: '우유', emoji: '🥛' }, { text: '사탕', emoji: '🍬' }] },
      { ask: '씨앗은 무엇이 되었나요?', answer: { text: '해바라기', emoji: '🌻' }, wrong: [{ text: '사과나무', emoji: '🍎' }, { text: '선인장', emoji: '🌵' }] },
    ],
  },
  {
    title: '아기 거북의 바다',
    cover: '🐢🌊',
    pages: [
      { pic: '🏖️🥚', text: '모래밭에서 아기 거북이 태어났어요.' },
      { pic: '🐢🦀', text: '아기 거북은 엉금엉금 바다로 걸어갔어요.' },
      { pic: '🌊🐢', text: '파도가 철썩! 아기 거북은 바다에 풍덩 들어갔어요.' },
      { pic: '🐠🐢🐙', text: '바닷속 친구들이 반갑게 인사했어요.' },
    ],
    qs: [
      { ask: '아기 거북은 어디에서 태어났나요?', answer: { text: '모래밭', emoji: '🏖️' }, wrong: [{ text: '나무 위', emoji: '🌳' }, { text: '눈밭', emoji: '❄️' }] },
      { ask: '바닷속에서 누가 인사했나요?', answer: { text: '물고기', emoji: '🐠' }, wrong: [{ text: '사자', emoji: '🦁' }, { text: '닭', emoji: '🐔' }] },
    ],
  },
  {
    title: '눈 오는 날',
    cover: '⛄❄️',
    pages: [
      { pic: '❄️🏠', text: '밤새 하얀 눈이 펑펑 내렸어요.' },
      { pic: '🧒🧤', text: '아이는 장갑을 끼고 밖으로 나갔어요.' },
      { pic: '⛄🥕', text: '눈을 굴려서 커다란 눈사람을 만들었어요.' },
      { pic: '☕🧒', text: '집에 들어와 따뜻한 코코아를 마셨어요.' },
    ],
    qs: [
      { ask: '아이는 밖에 나갈 때 무엇을 꼈나요?', answer: { text: '장갑', emoji: '🧤' }, wrong: [{ text: '안경', emoji: '👓' }, { text: '반지', emoji: '💍' }] },
      { ask: '아이는 무엇을 만들었나요?', answer: { text: '눈사람', emoji: '⛄' }, wrong: [{ text: '모래성', emoji: '🏰' }, { text: '종이배', emoji: '⛵' }] },
    ],
  },
  {
    title: '꼬마 기차 칙칙폭폭',
    cover: '🚂🎒',
    pages: [
      { pic: '🚂', text: '꼬마 기차가 칙칙폭폭 출발했어요.' },
      { pic: '🚂🐑', text: '첫째 역에서 양이 탔어요.' },
      { pic: '🚂🐑🐷', text: '둘째 역에서 돼지가 탔어요.' },
      { pic: '🎡🐑🐷', text: '모두 함께 놀이공원에 도착했어요!' },
    ],
    qs: [
      { ask: '첫째 역에서 누가 탔나요?', answer: { text: '양', emoji: '🐑' }, wrong: [{ text: '돼지', emoji: '🐷' }, { text: '소', emoji: '🐮' }] },
      { ask: '기차는 어디에 도착했나요?', answer: { text: '놀이공원', emoji: '🎡' }, wrong: [{ text: '바다', emoji: '🌊' }, { text: '학교', emoji: '🏫' }] },
    ],
  },
  {
    title: '잃어버린 양말',
    cover: '🧦🔍',
    pages: [
      { pic: '🧒🧦', text: '아침에 빨간 양말 한 짝이 없어졌어요.' },
      { pic: '🛏️🔍', text: '침대 밑을 봤어요. 양말이 없어요.' },
      { pic: '🧺🔍', text: '빨래 바구니도 봤어요. 여기도 없어요.' },
      { pic: '🐶🧦', text: '강아지가 양말을 물고 꼬리를 흔들었어요!' },
    ],
    qs: [
      { ask: '없어진 양말은 무슨 색이었나요?', answer: { text: '빨간색' }, wrong: [{ text: '노란색' }, { text: '초록색' }] },
      { ask: '양말은 누가 가지고 있었나요?', answer: { text: '강아지', emoji: '🐶' }, wrong: [{ text: '고양이', emoji: '🐱' }, { text: '토끼', emoji: '🐰' }] },
    ],
  },
]
