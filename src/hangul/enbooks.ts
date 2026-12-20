// 영어 그림책 (직접 쓴 이야기): 짧은 문장이 되풀이되어 따라 말하기 쉬워요
import type { Book } from './books'

export const EN_BOOKS: Book[] = [
  {
    title: 'Where Is My Hat?',
    ko: '내 모자 어디 있지?',
    cover: '🐻🎩',
    pages: [
      { pic: '🐻❓', text: 'Where is my hat?', ko: '내 모자 어디 있지?' },
      { pic: '🐱🧦', text: 'No, it is a sock.', ko: '아니, 그건 양말이야.' },
      { pic: '🐶👟', text: 'No, it is a shoe.', ko: '아니, 그건 신발이야.' },
      { pic: '🐰🎩', text: 'Yes! It is my hat!', ko: '맞아! 내 모자야!' },
      { pic: '🐻🎩❤️', text: 'Thank you, Rabbit!', ko: '고마워, 토끼야!' },
    ],
    qs: [
      { ask: '곰은 무엇을 찾고 있었나요?', answer: { text: 'hat', emoji: '🎩' }, wrong: [{ text: 'ball', emoji: '⚽' }, { text: 'book', emoji: '📕' }] },
      { ask: '누가 모자를 찾아 주었나요?', answer: { text: 'rabbit', emoji: '🐰' }, wrong: [{ text: 'cat', emoji: '🐱' }, { text: 'dog', emoji: '🐶' }] },
    ],
  },
  {
    title: 'I See Colors',
    ko: '색깔이 보여요',
    cover: '👀🌈',
    pages: [
      { pic: '👀🍎', text: 'I see a red apple.', ko: '빨간 사과가 보여요.' },
      { pic: '👀🍌', text: 'I see a yellow banana.', ko: '노란 바나나가 보여요.' },
      { pic: '👀🐸', text: 'I see a green frog.', ko: '초록 개구리가 보여요.' },
      { pic: '👀🐳', text: 'I see a blue whale.', ko: '파란 고래가 보여요.' },
      { pic: '👀🌈', text: 'I see a rainbow!', ko: '무지개가 보여요!' },
    ],
    qs: [
      { ask: '초록색은 무엇이었나요?', answer: { text: 'frog', emoji: '🐸' }, wrong: [{ text: 'apple', emoji: '🍎' }, { text: 'whale', emoji: '🐳' }] },
      { ask: '마지막에 무엇이 보였나요?', answer: { text: 'rainbow', emoji: '🌈' }, wrong: [{ text: 'moon', emoji: '🌙' }, { text: 'star', emoji: '⭐' }] },
    ],
  },
  {
    title: 'The Hungry Monkey',
    ko: '배고픈 원숭이',
    cover: '🐵🍽️',
    pages: [
      { pic: '🐵💭', text: 'The monkey is hungry.', ko: '원숭이는 배가 고파요.' },
      { pic: '🍌', text: 'He eats one banana.', ko: '바나나를 한 개 먹어요.' },
      { pic: '🍓🍓', text: 'He eats two strawberries.', ko: '딸기를 두 개 먹어요.' },
      { pic: '🍪🍪🍪', text: 'He eats three cookies.', ko: '쿠키를 세 개 먹어요.' },
      { pic: '🐵😴', text: 'Now he is sleepy. Good night!', ko: '이제 졸려요. 잘 자!' },
    ],
    qs: [
      { ask: '원숭이가 세 개 먹은 것은 무엇인가요?', answer: { text: 'cookies', emoji: '🍪' }, wrong: [{ text: 'banana', emoji: '🍌' }, { text: 'strawberries', emoji: '🍓' }] },
      { ask: '다 먹고 나서 원숭이는 어땠나요?', answer: { text: 'sleepy', emoji: '😴' }, wrong: [{ text: 'angry', emoji: '😡' }, { text: 'sad', emoji: '😢' }] },
    ],
  },
  {
    title: 'Can You Fly?',
    ko: '너는 날 수 있니?',
    cover: '🐧🐦',
    pages: [
      { pic: '🐦☁️', text: 'Bird, can you fly? Yes, I can!', ko: '새야, 날 수 있니? 응, 날 수 있어!' },
      { pic: '🐰🌿', text: 'Rabbit, can you jump? Yes, I can!', ko: '토끼야, 뛸 수 있니? 응, 뛸 수 있어!' },
      { pic: '🐧☁️', text: 'Penguin, can you fly? No, I can not.', ko: '펭귄아, 날 수 있니? 아니, 못 날아.' },
      { pic: '🐧🌊', text: 'But I can swim!', ko: '하지만 나는 수영할 수 있어!' },
    ],
    qs: [
      { ask: '누가 하늘을 날 수 있었나요?', answer: { text: 'bird', emoji: '🐦' }, wrong: [{ text: 'penguin', emoji: '🐧' }, { text: 'rabbit', emoji: '🐰' }] },
      { ask: '펭귄은 무엇을 할 수 있었나요?', answer: { text: 'swim', emoji: '🏊' }, wrong: [{ text: 'fly', emoji: '🕊️' }, { text: 'sing', emoji: '🎤' }] },
    ],
  },
  {
    title: 'Good Night, Moon Bear',
    ko: '잘 자, 반달곰아',
    cover: '🌙🐻',
    pages: [
      { pic: '☀️👋', text: 'Good night, sun.', ko: '잘 자, 해야.' },
      { pic: '🌳🐦', text: 'Good night, little bird.', ko: '잘 자, 작은 새야.' },
      { pic: '🧸🤖', text: 'Good night, my toys.', ko: '잘 자, 내 장난감들아.' },
      { pic: '🐻🛏️', text: 'I am in my bed.', ko: '나는 침대에 누웠어요.' },
      { pic: '🌙⭐', text: 'Good night, moon. I love you!', ko: '잘 자, 달아. 사랑해!' },
    ],
    qs: [
      { ask: '곰은 어디에 누웠나요?', answer: { text: 'bed', emoji: '🛏️' }, wrong: [{ text: 'tree', emoji: '🌳' }, { text: 'car', emoji: '🚗' }] },
      { ask: '마지막에 누구에게 인사했나요?', answer: { text: 'moon', emoji: '🌙' }, wrong: [{ text: 'frog', emoji: '🐸' }, { text: 'bus', emoji: '🚌' }] },
    ],
  },
]
