// 한글 놀이 또 더: 소리와 글자가 다른 낱말, 문장 부호, 고운 말, 이야기 듣고 답하기, 낱말 카드로 문장 만들기
import type { Choice, ChoiceQuestion } from '../game/choice'
import { pick, shuffle } from '../game/questions'

const euroW = (w: string) => {
  // 받침 없거나 ㄹ 받침이면 '로', 아니면 '으로'
  const code = w.charCodeAt(w.length - 1) - 0xac00
  const jong = code >= 0 ? code % 28 : 0
  return jong === 0 || jong === 8 ? '로' : '으로'
}
const word = (text: string, name = text): Choice => ({ id: text, text, name })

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

// ---------- 소리와 글자가 다른 낱말 ----------

/** [바른 글자, 소리 나는 대로, 흔히 틀리는 글자, 그림] */
const LIAISON: [string, string, string, string][] = [
  ['음악', '으막', '음막', '🎵'],
  ['놀이', '노리', '놀리', '🛝'],
  ['얼음', '어름', '얼름', '🧊'],
  ['웃음', '우슴', '웃슴', '😄'],
  ['목욕', '모굑', '목굑', '🛁'],
  ['낙엽', '나겹', '낙겹', '🍂'],
  ['국어', '구거', '국거', '📚'],
  ['금요일', '그묘일', '금묘일', '📅'],
  ['일요일', '이료일', '일료일', '🗓️'],
  ['발음', '바름', '발름', '👄'],
  ['단어', '다너', '단너', '🔤'],
  ['검은색', '거믄색', '검믄색', '⚫'],
  ['길이', '기리', '길리', '📏'],
  ['손잡이', '손자비', '손잡비', '🚪'],
  ['꽃이 피어요', '꼬치 피어요', '꽃치 피어요', '🌸'],
  ['책을 읽어요', '채글 일거요', '책글 읽거요', '📖'],
  ['밥을 먹어요', '바블 머거요', '밥블 먹거요', '🍚'],
  ['옷을 입어요', '오슬 이버요', '옷슬 입버요', '👕'],
]

function makeLiaison(i: number): ChoiceQuestion {
  const [right, sound, wrong, emoji] = LIAISON[i]
  return {
    kind: 'liaison',
    show: { emoji, text: `[${sound}]` },
    prompt: `[${sound}] 하고 소리 나요. 바르게 쓴 것은?`,
    say: `${right}. 소리 나는 대로 쓰면 틀려요. 바르게 쓴 것을 골라요.`,
    choices: shuffle([right, sound, wrong]).map((t) => word(t)),
    answer: right,
    reveal: { text: right, say: `${right}! 소리는 ${sound} 하고 나지만, 글자는 ${right}${euroW(right)} 써요.` },
  }
}

// ---------- 문장 부호 ----------

const MARKS = [
  { mark: '.', name: '마침표', what: '설명하는 문장 끝' },
  { mark: '?', name: '물음표', what: '묻는 문장 끝' },
  { mark: '!', name: '느낌표', what: '느낌이 큰 문장 끝' },
]
const PUNCT: { text: string; mark: string; emoji: string }[] = [
  { text: '나는 사과를 좋아해요', mark: '.', emoji: '🍎' },
  { text: '고양이가 잠을 자요', mark: '.', emoji: '🐱' },
  { text: '오늘은 비가 와요', mark: '.', emoji: '🌧️' },
  { text: '우리는 공원에 갔어요', mark: '.', emoji: '🌳' },
  { text: '강아지가 꼬리를 흔들어요', mark: '.', emoji: '🐶' },
  { text: '너는 몇 살이니', mark: '?', emoji: '🎂' },
  { text: '어디에 가니', mark: '?', emoji: '🚶' },
  { text: '이것은 무엇일까요', mark: '?', emoji: '🎁' },
  { text: '같이 놀래', mark: '?', emoji: '⚽' },
  { text: '누가 문을 두드렸을까요', mark: '?', emoji: '🚪' },
  { text: '우아, 정말 멋지다', mark: '!', emoji: '🎆' },
  { text: '앗, 뜨거워', mark: '!', emoji: '🔥' },
  { text: '만세, 우리가 이겼다', mark: '!', emoji: '🏆' },
  { text: '조심해', mark: '!', emoji: '⚠️' },
  { text: '와, 눈이 온다', mark: '!', emoji: '❄️' },
]

function makePunct(i: number): ChoiceQuestion {
  const p = PUNCT[i]
  const m = MARKS.find((x) => x.mark === p.mark)!
  return {
    kind: 'punct',
    show: { emoji: p.emoji, sentence: { text: p.text, mark: p.mark } },
    prompt: '문장 끝에 알맞은 문장 부호를 골라요.',
    say: `${p.text}. 문장 끝에 어떤 문장 부호가 어울릴까?`,
    choices: MARKS.map((x) => ({ id: x.mark, text: x.mark, name: x.name })),
    answer: p.mark,
    reveal: { say: `${p.text}${p.mark} ${m.what}에는 ${m.name}를 써요.` },
  }
}

// ---------- 고운 말 ----------

const MANNERS: { emoji: string; text: string; say: string }[] = [
  { emoji: '🎁', text: '친구가 선물을 주었어요', say: '고마워' },
  { emoji: '🦶', text: '실수로 친구 발을 밟았어요', say: '미안해' },
  { emoji: '🙇', text: '친구가 미안하다고 사과했어요', say: '괜찮아' },
  { emoji: '🏫', text: '아침에 선생님을 만났어요', say: '안녕하세요' },
  { emoji: '🍚', text: '밥을 먹기 전이에요', say: '잘 먹겠습니다' },
  { emoji: '😋', text: '밥을 다 먹었어요', say: '잘 먹었습니다' },
  { emoji: '🛏️', text: '잠자기 전에 엄마 아빠께', say: '안녕히 주무세요' },
  { emoji: '🎂', text: '오늘은 친구 생일이에요', say: '생일 축하해' },
  { emoji: '🎒', text: '집에서 유치원에 갈 때', say: '다녀오겠습니다' },
  { emoji: '🏠', text: '유치원에서 집에 왔을 때', say: '다녀왔습니다' },
  { emoji: '👋', text: '친구와 헤어질 때', say: '내일 또 만나' },
  { emoji: '🤕', text: '친구가 넘어져서 아파해요', say: '괜찮니? 많이 아파?' },
]

function makeManners(i: number): ChoiceQuestion {
  const m = MANNERS[i]
  const dis = shuffle(MANNERS.filter((x) => x.say !== m.say && !(m.say.startsWith('잘') && x.say.startsWith('잘')))).slice(0, 2)
  return {
    kind: 'manners',
    show: { emoji: m.emoji, text: m.text },
    prompt: `${m.text}. 뭐라고 말할까요?`,
    say: `${m.text}. 뭐라고 말하면 좋을까?`,
    choices: shuffle([m, ...dis]).map((x) => word(x.say)),
    answer: m.say,
    reveal: { text: m.say, say: `${m.say}! 고운 말을 하면 모두 기분이 좋아요.` },
  }
}

// ---------- 이야기 듣고 답하기 ----------

type Opt = [string, string] // [그림, 이름]
const LISTEN_STORIES: { text: string; qs: { ask: string; opts: Opt[] }[] }[] = [
  {
    text: '토끼가 숲속에서 당근을 찾았어요. 토끼는 당근을 친구 곰에게 나누어 주었어요.',
    qs: [
      { ask: '토끼가 찾은 것은 무엇일까요?', opts: [['🥕', '당근'], ['🍎', '사과'], ['🍌', '바나나']] },
      { ask: '토끼는 누구에게 나누어 주었나요?', opts: [['🐻', '곰'], ['🐶', '강아지'], ['🐱', '고양이']] },
    ],
  },
  {
    text: '비가 주룩주룩 와요. 지우는 노란 우산을 쓰고 유치원에 갔어요.',
    qs: [
      { ask: '날씨는 어땠나요?', opts: [['🌧️', '비가 와요'], ['☀️', '해가 쨍쨍'], ['❄️', '눈이 와요']] },
      { ask: '우산은 무슨 색이었나요?', opts: [['🟡', '노란색'], ['🔴', '빨간색'], ['🔵', '파란색']] },
    ],
  },
  {
    text: '강아지가 공을 물고 왔어요. 나는 강아지와 마당에서 공놀이를 했어요.',
    qs: [
      { ask: '강아지가 물고 온 것은?', opts: [['⚽', '공'], ['🦴', '뼈다귀'], ['🧸', '곰 인형']] },
      { ask: '어디에서 놀았나요?', opts: [['🏡', '마당'], ['🏖️', '바닷가'], ['🏫', '교실']] },
    ],
  },
  {
    text: '오늘은 할머니 생신이에요. 우리 가족은 케이크에 촛불을 켜고 노래를 불렀어요.',
    qs: [
      { ask: '누구의 생신이었나요?', opts: [['👵', '할머니'], ['👴', '할아버지'], ['👶', '아기']] },
      { ask: '케이크에 무엇을 켰나요?', opts: [['🕯️', '촛불'], ['💡', '전구'], ['🔦', '손전등']] },
    ],
  },
  {
    text: '고양이가 소파에서 낮잠을 자다가 생쥐를 보고 깜짝 놀랐어요.',
    qs: [
      { ask: '고양이는 무엇을 하고 있었나요?', opts: [['😴', '낮잠'], ['🍽️', '밥 먹기'], ['🏃', '달리기']] },
      { ask: '고양이는 무엇을 보고 놀랐나요?', opts: [['🐭', '생쥐'], ['🐶', '강아지'], ['🐦', '새']] },
    ],
  },
  {
    text: '펭귄 가족이 얼음 위를 뒤뚱뒤뚱 걸어가요. 아기 펭귄은 물고기를 세 마리 먹었어요.',
    qs: [
      { ask: '아기 펭귄이 먹은 것은?', opts: [['🐟', '물고기'], ['🍌', '바나나'], ['🥕', '당근']] },
      { ask: '아기 펭귄은 물고기를 몇 마리 먹었나요?', opts: [['3️⃣', '세 마리'], ['2️⃣', '두 마리'], ['5️⃣', '다섯 마리']] },
    ],
  },
  {
    text: '가을이 되자 다람쥐는 도토리를 모아서 나무 구멍에 숨겼어요.',
    qs: [
      { ask: '다람쥐가 모은 것은?', opts: [['🌰', '도토리'], ['🍄', '버섯'], ['🍓', '딸기']] },
      { ask: '어느 계절이었나요?', opts: [['🍁', '가을'], ['🌸', '봄'], ['⛄', '겨울']] },
    ],
  },
  {
    text: '아빠와 나는 바닷가에서 모래성을 쌓았어요. 그런데 큰 파도가 와서 모래성이 무너졌어요.',
    qs: [
      { ask: '어디에 갔나요?', opts: [['🏖️', '바닷가'], ['⛰️', '산'], ['🏞️', '강가']] },
      { ask: '모래성은 왜 무너졌나요?', opts: [['🌊', '파도'], ['🐕', '강아지'], ['🌧️', '비']] },
    ],
  },
  {
    text: '개구리가 연못에서 폴짝 뛰어올라 커다란 연잎 위에 앉았어요. 그리고 개굴개굴 노래를 불렀어요.',
    qs: [
      { ask: '연잎 위에 앉은 동물은?', opts: [['🐸', '개구리'], ['🐢', '거북이'], ['🦆', '오리']] },
      { ask: '개구리는 무엇을 했나요?', opts: [['🎵', '노래'], ['😴', '잠'], ['🍽️', '밥 먹기']] },
    ],
  },
]

function makeListenStory(si: number, qi: number): ChoiceQuestion {
  const st = LISTEN_STORIES[si]
  const q = st.qs[qi]
  const ans = q.opts[0]
  return {
    kind: 'listenstory',
    show: { passage: st.text },
    prompt: q.ask,
    say: `이야기를 잘 들어요. ${st.text} ... ${q.ask}`,
    choices: shuffle(q.opts).map(([e, n]) => ({ id: n, emoji: e, text: n, name: n })),
    answer: ans[1],
    reveal: { emoji: ans[0], text: ans[1], say: `${ans[1]}! 잘 들었어요.` },
  }
}

// ---------- 낱말 카드로 문장 만들기 ----------

export interface Arrange {
  words: string[]
  emoji: string
  tiles: string[]
}

const SENTENCES: [string[], string][] = [
  [['고양이가', '우유를', '마셔요'], '🐱🥛'],
  [['강아지가', '공을', '물어요'], '🐶⚽'],
  [['나는', '사과를', '먹어요'], '🧒🍎'],
  [['아기가', '쿨쿨', '자요'], '👶😴'],
  [['새가', '하늘을', '날아요'], '🐦☁️'],
  [['토끼가', '깡충깡충', '뛰어요'], '🐰'],
  [['물고기가', '바다에서', '헤엄쳐요'], '🐟🌊'],
  [['아빠가', '자동차를', '닦아요'], '👨🚗'],
  [['비가', '주룩주룩', '내려요'], '🌧️'],
  [['엄마가', '꽃에', '물을', '줘요'], '👩🌷'],
  [['우리는', '공원에서', '같이', '놀아요'], '🧒🌳'],
  [['친구와', '그림을', '그려요'], '🎨'],
  [['곰이', '꿀을', '맛있게', '먹어요'], '🐻🍯'],
  [['기차가', '칙칙폭폭', '달려요'], '🚂'],
]

export function arrangeRound(count: number): Arrange[] {
  // 세 낱말 문장부터, 뒤로 갈수록 네 낱말 문장
  const three = shuffle(SENTENCES.filter(([w]) => w.length === 3))
  const four = shuffle(SENTENCES.filter(([w]) => w.length === 4))
  const n4 = Math.min(four.length, Math.floor(count / 3))
  const list = [...three.slice(0, count - n4), ...four.slice(0, n4)]
  return list.map(([words, emoji]) => {
    let tiles = shuffle(words)
    while (tiles.join() === words.join()) tiles = shuffle(words)
    return { words, emoji, tiles }
  })
}

// ---------- 한 판 만들기 ----------

export type ExtraHangulKind = 'liaison' | 'punct' | 'manners' | 'listenstory'

export function makeExtraHangulRound(kind: ExtraHangulKind, count: number): ChoiceQuestion[] {
  if (kind === 'listenstory') {
    // 한 판에 같은 이야기는 한 번씩 (이야기가 모자라면 두 번째 질문까지)
    const order = shuffle(LISTEN_STORIES.map((_, i) => i))
    const pairs = [...order.map((i) => [i, pick([0, 1])]), ...order.map((i) => [i, -1])]
    const used = new Set<string>()
    const out: ChoiceQuestion[] = []
    for (const [si, q] of pairs) {
      if (out.length >= count) break
      const qi = q >= 0 ? q : LISTEN_STORIES[si].qs.findIndex((_, k) => !used.has(`${si}:${k}`))
      if (qi < 0 || used.has(`${si}:${qi}`)) continue
      used.add(`${si}:${qi}`)
      out.push(makeListenStory(si, qi))
    }
    return out
  }
  const size = kind === 'liaison' ? LIAISON.length : kind === 'punct' ? PUNCT.length : MANNERS.length
  const make = kind === 'liaison' ? makeLiaison : kind === 'punct' ? makePunct : makeManners
  if (kind === 'punct') {
    // 마침표·물음표·느낌표가 골고루
    const by = (m: string) => shuffle(PUNCT.map((p, i) => (p.mark === m ? i : -1)).filter((i) => i >= 0))
    const lists = MARKS.map((m) => by(m.mark))
    const idx: number[] = []
    for (let r = 0; idx.length < count && r < 10; r++) for (const l of shuffle(lists)) if (l[r] !== undefined && idx.length < count) idx.push(l[r])
    return idx.map(makePunct)
  }
  return unique(count, () => make(Math.floor(Math.random() * size)))
}
