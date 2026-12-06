// 생각 놀이: 안전 놀이, 동물과 자연, 손가락 수
import type { Choice, ChoiceQuestion } from '../game/choice'
import { countWord, eulReul, hasBatchim, iGa, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'

const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')
const word = (text: string): Choice => ({ id: text, text, name: text })

function unique(count: number, make: () => ChoiceQuestion): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = make()
    const key = q.say + q.answer
    if (seen.has(key) && g < 200) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

// ---------- 안전 놀이 ----------

/** [그림, 상황(화면), 물음(읽어 줄 말), 정답, 틀린 보기 둘, 맞힌 뒤 말] */
const SAFETY: [string, string, string, string, [string, string], string][] = [
  ['🚦', '빨간불이에요', '신호등에 빨간불이 켜졌어요. 어떻게 할까?', '멈춰요', ['건너요', '뛰어가요'], '빨간불에는 멈춰서 기다려요.'],
  ['🚸', '초록불에 건너요', '초록불이 켜졌어요. 어떻게 건널까?', '손 들고 건너요', ['뛰어서 건너요', '눈 감고 건너요'], '초록불이어도 왼쪽 오른쪽을 보고, 손을 들고 건너요.'],
  ['🔥', '불이 났어요!', '불이 났어요! 몇 번에 전화할까?', '119', ['112', '114'], '불이 나거나 다치면 119! 소방관과 구급대원이 와요.'],
  ['🚨', '나쁜 사람을 봤어요', '나쁜 사람을 보면 몇 번에 전화할까?', '112', ['119', '114'], '112에 전화하면 경찰관이 도와줘요.'],
  ['🍭', '모르는 사람이 불러요', '모르는 어른이 사탕을 줄 테니 따라오래요. 어떻게 할까?', '싫어요!', ['따라가요', '사탕 받아요'], '"싫어요!" 하고 크게 말하고, 엄마 아빠나 선생님께 알려요.'],
  ['🧭', '길을 잃었어요', '마트에서 엄마를 잃어버렸어요. 어떻게 할까?', '제자리에 있어요', ['혼자 밖에 나가요', '울면서 뛰어요'], '그 자리에 있거나, 가게 직원에게 도움을 청해요.'],
  ['🚗', '차를 탔어요', '차를 타면 무엇을 할까?', '안전띠 매요', ['창밖에 손 내요', '일어서요'], '차를 타면 꼭 안전띠를 매요. 딸깍!'],
  ['🏊', '물놀이를 해요', '물놀이를 하기 전에는 무엇을 할까?', '준비 운동해요', ['바로 뛰어들어요', '혼자 깊이 가요'], '준비 운동을 하고, 어른과 함께 놀아요.'],
  ['🔌', '콘센트가 있어요', '콘센트를 보면 어떻게 할까?', '안 만져요', ['젓가락 넣어요', '젖은 손으로 만져요'], '콘센트는 만지지 않아요. 찌릿, 위험해요!'],
  ['🛝', '미끄럼틀을 타요', '미끄럼틀을 탈 때는 어떻게 할까?', '차례를 지켜요', ['거꾸로 올라가요', '친구를 밀어요'], '차례차례 한 명씩 타요.'],
  ['🚲', '자전거를 타요', '자전거를 탈 때는 무엇을 쓸까?', '헬멧', ['선글라스', '왕관'], '헬멧을 쓰면 머리를 지켜 줘요.'],
  ['💊', '약이 있어요', '사탕처럼 생긴 약이 있어요. 어떻게 할까?', '어른께 드려요', ['먹어 봐요', '친구 줘요'], '약은 어른이 줄 때만 먹어요.'],
  ['🫨', '땅이 흔들려요', '땅이 흔들려요! 어떻게 할까?', '책상 밑에 숨어요', ['엘리베이터 타요', '창문에 붙어요'], '책상 아래로 들어가 머리를 지켜요.'],
  ['🧯', '연기가 나요', '연기가 가득해요. 어떻게 나갈까?', '몸을 낮춰요', ['똑바로 서서 가요', '숨어 있어요'], '코와 입을 막고 몸을 낮춰서 밖으로 나가요.'],
  ['🔪', '칼이 있어요', '부엌에 칼이 있어요. 어떻게 할까?', '안 만져요', ['들고 놀아요', '친구한테 줘요'], '칼은 어른만 써요. 위험해요.'],
  ['🚪', '누가 문을 두드려요', '혼자 있는데 모르는 사람이 문을 열어 달래요. 어떻게 할까?', '안 열어요', ['문 열어요', '이름 알려 줘요'], '문을 열지 말고 엄마 아빠께 전화해요.'],
]

function makeSafety(): ChoiceQuestion {
  const [emoji, title, say, ans, wrongs, after] = pick(SAFETY)
  return {
    kind: 'safety',
    show: { emoji, text: title },
    prompt: say,
    say,
    choices: shuffle([ans, ...wrongs]).map(word),
    answer: ans,
    reveal: { emoji, text: ans, say: after },
  }
}

// ---------- 동물과 자연 ----------

type Animal = { emoji: string; name: string }
const A = (emoji: string, name: string): Animal => ({ emoji, name })
const HOMES = [
  { id: '물속', emoji: '🌊', verb: '물속에 살아요', list: [A('🐙', '문어'), A('🐳', '고래'), A('🦈', '상어'), A('🐠', '열대어'), A('🐬', '돌고래'), A('🦑', '오징어')] },
  { id: '땅', emoji: '🌳', verb: '땅에 살아요', list: [A('🐘', '코끼리'), A('🦁', '사자'), A('🐇', '토끼'), A('🦒', '기린'), A('🐻', '곰'), A('🦓', '얼룩말')] },
  { id: '하늘', emoji: '☁️', verb: '하늘을 날아요', list: [A('🦅', '독수리'), A('🕊️', '비둘기'), A('🦉', '부엉이'), A('🐦', '참새'), A('🦜', '앵무새')] },
]
const EGG = [A('🐔', '닭'), A('🐢', '거북이'), A('🐍', '뱀'), A('🐸', '개구리'), A('🐊', '악어'), A('🐧', '펭귄')]
const BABY = [A('🐶', '강아지'), A('🐮', '소'), A('🐳', '고래'), A('🐘', '코끼리'), A('🐱', '고양이'), A('🐷', '돼지')]
const INSECTS = [A('🐜', '개미'), A('🐝', '꿀벌'), A('🦋', '나비'), A('🐞', '무당벌레'), A('🦗', '메뚜기')]
const NOT_INSECTS = [A('🕷️', '거미'), A('🐌', '달팽이'), A('🐟', '물고기'), A('🐦', '참새'), A('🐸', '개구리')]
/** [어릴 때 그림, 이름, 자라면, 틀린 보기 둘] */
const GROW: [string, string, Animal, [Animal, Animal]][] = [
  ['🐛', '애벌레', A('🦋', '나비'), [A('🐝', '꿀벌'), A('🐞', '무당벌레')]],
  ['🥚', '달걀', A('🐥', '병아리'), [A('🐶', '강아지'), A('🐟', '물고기')]],
  ['🌱', '새싹', A('🌻', '해바라기'), [A('🍄', '버섯'), A('🪨', '돌')]],
  ['🐣', '병아리', A('🐔', '닭'), [A('🦆', '오리'), A('🦅', '독수리')]],
  ['🌰', '도토리', A('🌳', '나무'), [A('🌵', '선인장'), A('🌷', '튤립')]],
  ['🐶', '강아지', A('🐕', '개'), [A('🐈', '고양이'), A('🦊', '여우')]],
]
const animalOpt = (a: Animal): Choice => ({ id: a.name, emoji: a.emoji, name: a.name })

function makeNature(): ChoiceQuestion {
  const type = rand(0, 3)
  if (type === 0) {
    const home = pick(HOMES)
    const a = pick(home.list)
    return {
      kind: 'nature',
      show: { emoji: a.emoji },
      prompt: `${a.name}${eunNeunW(a.name)} 어디에 살까요?`,
      say: `${a.name}${eunNeunW(a.name)} 어디에 살까?`,
      choices: HOMES.map((h) => ({ id: h.id, emoji: h.emoji, text: h.id, name: h.id })),
      answer: home.id,
      reveal: { emoji: a.emoji, text: home.id, say: `${a.name}${eunNeunW(a.name)} ${home.verb}.` },
    }
  }
  if (type === 1) {
    const egg = Math.random() < 0.5
    const a = pick(egg ? EGG : BABY)
    return {
      kind: 'nature',
      show: { emoji: a.emoji },
      prompt: `${a.name}${eunNeunW(a.name)} 알을 낳을까요, 새끼를 낳을까요?`,
      say: `${a.name}${eunNeunW(a.name)} 알을 낳을까, 새끼를 낳을까?`,
      choices: [
        { id: '알', emoji: '🥚', text: '알', name: '알' },
        { id: '새끼', emoji: '🍼', text: '새끼', name: '새끼' },
      ],
      answer: egg ? '알' : '새끼',
      reveal: {
        emoji: a.emoji,
        text: egg ? '알' : '새끼',
        say: egg ? `${a.name}${eunNeunW(a.name)} 알을 낳아요.` : `${a.name}${eunNeunW(a.name)} 새끼를 낳아 젖을 먹여요.${a.name === '고래' ? ' 고래는 바다에 살지만 물고기가 아니에요!' : ''}`,
      },
    }
  }
  if (type === 2) {
    const ans = pick(INSECTS)
    const dis = shuffle(NOT_INSECTS).slice(0, 2)
    return {
      kind: 'nature',
      show: { text: '다리 6개' },
      prompt: '곤충은 다리가 여섯 개예요. 곤충은 누구일까요?',
      say: '곤충은 다리가 여섯 개예요. 곤충은 누구일까?',
      choices: shuffle([ans, ...dis]).map(animalOpt),
      answer: ans.name,
      reveal: { emoji: ans.emoji, text: ans.name, say: `${ans.name}${eunNeunW(ans.name)} 곤충이에요. 다리가 여섯 개!` },
    }
  }
  const [emoji, name, grown, wrongs] = pick(GROW)
  return {
    kind: 'nature',
    show: { emoji },
    prompt: `${name}${iGa(name)} 자라면 무엇이 될까요?`,
    say: `${name}${iGa(name)} 자라면 무엇이 될까?`,
    choices: shuffle([grown, ...wrongs]).map(animalOpt),
    answer: grown.name,
    reveal: { emoji: grown.emoji, text: grown.name, say: `${name}${iGa(name)} 자라서 ${grown.name}${iGa(grown.name)} 돼요.` },
  }
}

// ---------- 손가락 수 ----------

const numOpt = (n: number): Choice => ({ id: String(n), text: String(n), name: countWord(n) })

function makeFingers(): ChoiceQuestion {
  if (Math.random() < 0.6) {
    // 펴진 손가락은 모두 몇 개?
    const total = rand(1, 10)
    const split = total > 1 && total <= 5 && Math.random() < 0.3 ? rand(1, total - 1) : 0
    const hands = total > 5 ? [5, total - 5] : split ? [split, total - split] : [total, 0]
    const dis = shuffle([total - 1, total + 1, total + 2, total - 2].filter((v) => v >= 1 && v <= 10)).slice(0, 2)
    return {
      kind: 'fingers',
      show: { hands },
      prompt: '펴진 손가락은 모두 몇 개일까요?',
      say: total > 5 && hands[0] === 5 ? '펴진 손가락은 모두 몇 개일까? 한 손은 다섯 개예요.' : '펴진 손가락은 모두 몇 개일까?',
      choices: shuffle([total, ...dis]).map(numOpt),
      answer: String(total),
      reveal: {
        text: String(total),
        say: hands[1] > 0 ? `${countWord(hands[0])}하고 ${countWord(hands[1])}, 모두 ${countWord(total)}!` : `${countWord(total)}!`,
      },
    }
  }
  // 열이 되려면 몇 개 더?
  const have = rand(3, 9)
  const need = 10 - have
  const hands = have > 5 ? [5, have - 5] : [have, 0]
  const dis = shuffle([need - 1, need + 1, have].filter((v) => v >= 0 && v <= 10 && v !== need)).slice(0, 2)
  return {
    kind: 'fingers',
    show: { hands, handsMax: true },
    prompt: '열 손가락을 다 펴려면 몇 개 더 펴야 할까요?',
    say: `손가락이 ${nativeNum(have)} 개 펴졌어요. 열 개가 되려면 몇 개 더 펴야 할까?`,
    choices: shuffle([need, ...dis]).map(numOpt),
    answer: String(need),
    reveal: { text: String(need), say: `${countWord(have)}하고 ${countWord(need)}${eulReul(countWord(need))} 모으면 열! ${nativeNum(need)} 개 더 펴요.` },
  }
}

export const SIX_MAKERS = {
  safety: makeSafety,
  nature: makeNature,
  fingers: makeFingers,
}
export type SixKind = keyof typeof SIX_MAKERS

export const makeSixRound = (kind: SixKind, count: number) => unique(count, SIX_MAKERS[kind])
