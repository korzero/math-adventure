// 한글 놀이: 세는 말, 낱말 무리, 가나다 순서, 높임말
import type { Choice, ChoiceQuestion } from '../game/choice'
import { eulReul, hasBatchim, ieyo, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'
import { compose, CONSONANT_NAME, EASY_CONSONANTS, EASY_VOWELS, euro, vowelSound } from './hangul'

function unique(count: number, make: () => ChoiceQuestion): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = make()
    const key = q.prompt + q.answer
    if (seen.has(key) && g < 200) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

const word = (text: string, name = text): Choice => ({ id: text, text, name })
const eunNeunW = (w: string) => (hasBatchim(w) ? '은' : '는')

// ---------- 세는 말 ----------

/** [그림, 이름, 세는 말]. '개'는 거의 모든 것에 써도 되니 보기로 쓰지 않아요 */
const COUNTERS: [string, string, string][] = [
  ['✏️', '연필', '자루'], ['🖍️', '크레파스', '자루'], ['📕', '책', '권'], ['📒', '공책', '권'],
  ['🚗', '자동차', '대'], ['🚌', '버스', '대'], ['✈️', '비행기', '대'], ['🐶', '강아지', '마리'],
  ['🐟', '물고기', '마리'], ['🐔', '닭', '마리'], ['🌸', '꽃', '송이'], ['🍇', '포도', '송이'],
  ['👟', '운동화', '켤레'], ['🧦', '양말', '켤레'], ['🌳', '나무', '그루'], ['🧒', '친구', '명'],
  ['👕', '옷', '벌'], ['📄', '종이', '장'], ['🖼️', '사진', '장'], ['🏠', '집', '채'], ['🥛', '우유', '잔'],
]
const ALL_COUNTERS = [...new Set(COUNTERS.map((c) => c[2]))]

function makeCounter(): ChoiceQuestion {
  const [emoji, noun, unit] = pick(COUNTERS)
  const n = rand(1, 3)
  const num = nativeNum(n)
  const wrongs = shuffle(ALL_COUNTERS.filter((u) => u !== unit)).slice(0, 2)
  return {
    kind: 'counter',
    show: { emoji: Array(n).fill(emoji).join(''), parts: [noun, num, '?'] },
    prompt: `${noun} ${num} □. 알맞은 세는 말은 무엇일까요?`,
    say: `${noun} ${num}, 그다음에 무슨 말이 올까? 개 말고, ${noun}에 꼭 맞는 세는 말을 찾아봐요.`,
    choices: shuffle([unit, ...wrongs]).map((u) => word(u)),
    answer: unit,
    reveal: { text: `${noun} ${num} ${unit}`, say: `${noun} ${num} ${unit}! ${noun}${eunNeunW(noun)} ${unit}${euro(unit)} 세어요.` },
  }
}

// ---------- 낱말 무리 ----------

/** 무리 이름과 낱말들 (헷갈리는 수박·토마토·딸기·배는 뺐어요) */
const CATEGORIES: { name: string; emoji: string; words: string[] }[] = [
  { name: '과일', emoji: '🍎', words: ['사과', '포도', '귤', '복숭아', '바나나', '감', '키위', '자두'] },
  { name: '채소', emoji: '🥕', words: ['당근', '오이', '배추', '감자', '양파', '시금치', '무', '호박'] },
  { name: '동물', emoji: '🐘', words: ['사자', '토끼', '코끼리', '기린', '원숭이', '곰', '호랑이', '여우'] },
  { name: '탈것', emoji: '🚌', words: ['버스', '기차', '비행기', '자전거', '택시', '트럭', '오토바이', '지하철'] },
  { name: '옷', emoji: '👕', words: ['바지', '치마', '외투', '원피스', '조끼', '잠옷', '티셔츠', '셔츠'] },
  { name: '학용품', emoji: '✏️', words: ['연필', '지우개', '공책', '가위', '크레파스', '필통', '자', '색종이'] },
  { name: '악기', emoji: '🎹', words: ['피아노', '북', '기타', '바이올린', '나팔', '탬버린', '실로폰', '피리'] },
  { name: '우리 몸', emoji: '👃', words: ['눈', '코', '입', '귀', '손', '발', '무릎', '어깨'] },
]

function makeCategory(): ChoiceQuestion {
  const [cat, other] = shuffle(CATEGORIES).slice(0, 2)
  if (Math.random() < 0.5) {
    // 다른 하나 찾기
    const three = shuffle(cat.words).slice(0, 3)
    const odd = pick(other.words)
    return {
      kind: 'category',
      show: { emoji: '🧺' },
      prompt: '어울리지 않는 낱말 하나는 무엇일까요?',
      say: `${[...three, odd].sort().join(', ')}. 이 중에서 다른 무리인 낱말 하나는?`,
      choices: shuffle([...three, odd]).map((w) => word(w)),
      answer: odd,
      reveal: { text: `${odd} → ${other.name}`, say: `${three.join(', ')}${eunNeunW(three[2])} ${cat.name}! ${odd}${eunNeunW(odd)} ${other.name}${ieyo(other.name)}.` },
    }
  }
  // 한마디로 하면?
  const three = shuffle(cat.words).slice(0, 3)
  const third = shuffle(CATEGORIES.filter((c) => c !== cat && c !== other))[0]
  return {
    kind: 'category',
    show: { text: three.join(' · ') },
    prompt: '세 낱말을 한마디로 하면 무엇일까요?',
    say: `${three.join(', ')}. 한마디로 하면 무엇일까?`,
    choices: shuffle([cat, other, third]).map((c) => ({ id: c.name, emoji: c.emoji, text: c.name, name: c.name })),
    answer: cat.name,
    reveal: { emoji: cat.emoji, text: cat.name, say: `${three.join(', ')}${eunNeunW(three[2])} 모두 ${cat.name}${ieyo(cat.name)}.` },
  }
}

// ---------- 가나다 순서 ----------

const GANADA = EASY_CONSONANTS.map((c) => compose(c, 'ㅏ')) // 가 나 다 라 …

function makeAbc(): ChoiceQuestion {
  const r = Math.random()
  const list = r < 0.4 ? EASY_CONSONANTS : r < 0.75 ? GANADA : EASY_VOWELS
  const what = r < 0.4 ? '자음' : r < 0.75 ? '글자' : '모음'
  const name = (x: string) => (r < 0.4 ? CONSONANT_NAME[x] : r < 0.75 ? x : vowelSound(x))
  const start = rand(0, list.length - 4)
  const hole = rand(1, 3)
  const seq = list.slice(start, start + 4)
  const ans = seq[hole]
  // 흔한 실수: 하나 건너뛴 것, 바로 앞의 것
  const near = [list[start + hole + 1], list[start + hole + 2], list[start + hole - 2], list[start - 1]].filter((x) => x && !seq.includes(x))
  const wrongs = shuffle([...new Set(near)]).slice(0, 2)
  while (wrongs.length < 2) {
    const x = pick(list)
    if (x !== ans && !wrongs.includes(x)) wrongs.push(x)
  }
  return {
    kind: 'abc',
    show: { pattern: seq.map((x, i) => (i === hole ? '?' : x)) },
    prompt: `${what} 차례예요. 물음표에 무엇이 올까요?`,
    say: `${seq.map((x, i) => (i === hole ? '물음표' : name(x))).join(', ')}. 물음표에 들어갈 ${what}${eunNeunW(what)}?`,
    choices: shuffle([ans, ...wrongs]).map((x) => word(x, name(x))),
    answer: ans,
    reveal: { say: `${seq.map(name).join(', ')}!` },
  }
}

// ---------- 높임말 ----------

/** [보통 말, 높임말, 쓰는 예] */
const HONOR_WORDS: [string, string, string][] = [
  ['밥', '진지', '할머니, 진지 드세요.'],
  ['자요', '주무세요', '할아버지께서 주무세요.'],
  ['먹어요', '드세요', '할머니께서 떡을 드세요.'],
  ['나이', '연세', '할아버지 연세가 어떻게 되세요?'],
  ['집', '댁', '할머니 댁에 가요.'],
  ['생일', '생신', '할아버지 생신을 축하드려요.'],
  ['있어요', '계세요', '선생님께서 교실에 계세요.'],
  ['말', '말씀', '선생님 말씀을 잘 들어요.'],
  ['아파요', '편찮으세요', '할머니께서 편찮으세요.'],
  ['이름', '성함', '선생님 성함이 무엇인가요?'],
]

/** [그림, 상황, 정답 문장, 틀린 문장 둘] */
const HONOR_TALK: [string, string, string, [string, string]][] = [
  ['👵', '할머니께 밥 먹자고 할 때', '할머니, 진지 드세요.', ['할머니, 밥 먹어.', '할머니, 밥 먹어라.']],
  ['👴', '할아버지께 잘 자라고 할 때', '안녕히 주무세요.', ['잘 자.', '빨리 자.']],
  ['🧑‍🏫', '선생님께 물어볼 때', '선생님, 이건 뭐예요?', ['야, 이거 뭐야?', '선생님, 이거 뭐야?']],
  ['👵', '할머니께 물건을 드릴 때', '할머니, 이거 받으세요.', ['할머니, 이거 가져.', '할머니, 받아.']],
  ['👨‍🦳', '어른께 나이를 여쭐 때', '연세가 어떻게 되세요?', ['몇 살이야?', '나이가 몇이야?']],
  ['🧑‍⚕️', '의사 선생님께 고마울 때', '고맙습니다.', ['고마워.', '됐어.']],
]

function makeHonor(): ChoiceQuestion {
  if (Math.random() < 0.55) {
    const [plain, honor, example] = pick(HONOR_WORDS)
    const wrongs = shuffle(HONOR_WORDS.filter((x) => x[1] !== honor)).slice(0, 2).map((x) => x[1])
    return {
      kind: 'honor',
      show: { emoji: '🙇', text: `${plain} → ?` },
      prompt: `어른께는 '${plain}'${eulReul(plain)} 뭐라고 높여 말할까요?`,
      say: `어른께 말할 때는 ${plain}${eulReul(plain)} 뭐라고 높여서 말할까?`,
      choices: shuffle([honor, ...wrongs]).map((w) => word(w)),
      answer: honor,
      reveal: { text: example, say: `${plain}의 높임말은 ${honor}! ${example}` },
    }
  }
  const [emoji, when, right, wrongs] = pick(HONOR_TALK)
  return {
    kind: 'honor',
    show: { emoji, text: when },
    prompt: `${when}, 어떻게 말할까요?`,
    say: `${when}, 어떻게 말하면 좋을까?`,
    choices: shuffle([right, ...wrongs]).map((w) => word(w)),
    answer: right,
    reveal: { text: right, say: `${right} 어른께는 높여서 말해요.` },
    layout: 'stack',
  }
}

// ---------- 몇 글자일까 (박수 치며 글자 수 세기) ----------

/** [그림, 낱말] 글자 수는 낱말 길이 */
const CLAP_WORDS: [string, string][] = [
  ['🍐', '배'], ['⭐', '별'], ['⚽', '공'], ['🦀', '게'], ['🐴', '말'], ['🌸', '꽃'], ['🏠', '집'], ['🌙', '달'],
  ['🍎', '사과'], ['🍇', '포도'], ['🥛', '우유'], ['🐰', '토끼'], ['🦆', '오리'], ['🦋', '나비'], ['🚂', '기차'], ['☂️', '우산'], ['🍓', '딸기'], ['🥔', '감자'],
  ['🐱', '고양이'], ['🐶', '강아지'], ['✈️', '비행기'], ['🐘', '코끼리'], ['🍌', '바나나'], ['🐢', '거북이'], ['🐸', '개구리'], ['🌽', '옥수수'], ['🍔', '햄버거'], ['🌈', '무지개'], ['⛄', '눈사람'], ['🎹', '피아노'],
  ['🌻', '해바라기'], ['🐞', '무당벌레'], ['🏍️', '오토바이'], ['🚁', '헬리콥터'], ['🦖', '티라노'], ['🍦', '아이스크림'],
]
const CLAP_N = ['', '한', '두', '세', '네', '다섯']

function makeClap(): ChoiceQuestion {
  if (Math.random() < 0.65) {
    const [emoji, w] = pick(CLAP_WORDS.filter(([, x]) => x.length <= 4))
    const n = w.length
    const opts = shuffle([1, 2, 3, 4].filter((k) => k !== n)).slice(0, 2)
    return {
      kind: 'clap',
      show: { emoji },
      prompt: `${w}${eunNeunW(w)} 몇 글자일까요? 박수 치며 말해 봐요.`,
      say: `${w}! 한 글자에 박수 한 번씩 치며 말해 봐요. ${w}${eunNeunW(w)} 몇 글자일까?`,
      choices: [n, ...opts].sort((a, b) => a - b).map((k) => word(`${CLAP_N[k]} 글자`)),
      answer: `${CLAP_N[n]} 글자`,
      reveal: { text: [...w].join(' · '), say: `${[...w].join(', ')}! 짝짝, ${CLAP_N[n]} 글자예요.` },
    }
  }
  // 글자 수가 가장 많은 것 / 가장 적은 것
  const lens = shuffle([1, 2, 3, 4]).slice(0, 3)
  const items = lens.map((k) => pick(CLAP_WORDS.filter(([, x]) => x.length === k)))
  const most = Math.random() < 0.6
  const ans = items.reduce((a, b) => (most ? (b[1].length > a[1].length ? b : a) : b[1].length < a[1].length ? b : a))
  return {
    kind: 'clap',
    show: { emoji: '👏' },
    prompt: `글자가 가장 ${most ? '많은' : '적은'} 낱말은 어느 것일까요?`,
    say: `${items.map(([, x]) => x).join(', ')}. 박수 치며 말해 봐요. 글자가 가장 ${most ? '많은' : '적은'} 것은 어느 것일까?`,
    choices: shuffle(items).map(([e, x]) => ({ id: e, emoji: e, name: x })),
    answer: ans[0],
    reveal: { emoji: ans[0], text: [...ans[1]].join(' · '), say: `${[...ans[1]].join(', ')}! ${ans[1]}${eunNeunW(ans[1])} ${CLAP_N[ans[1].length]} 글자예요.` },
  }
}

export const PLUS_HANGUL_MAKERS = {
  clap: makeClap,
  counter: makeCounter,
  category: makeCategory,
  abc: makeAbc,
  honor: makeHonor,
}
export type PlusHangulKind = keyof typeof PLUS_HANGUL_MAKERS
export const makePlusHangulRound = (kind: PlusHangulKind, count: number) => unique(count, PLUS_HANGUL_MAKERS[kind])
