// 생각 놀이: 시계 보기, 돈 세기, 규칙 찾기, 십 묶음 세기, 요일 순서, 똑같이 나누기, 길이·무게 비교
import type { Choice, ChoiceQuestion } from '../game/choice'
import { eulReul, ieyo, iGa, waGwaW } from '../game/korean'
import { nativeNum, pick, rand, shuffle } from '../game/questions'
import { makeMoreRound, MORE_MAKERS, type MoreKind } from './more'
import { EXTRA_MAKERS, makeExtraRound, type ExtraKind } from './extra'
import { makeSixRound, SIX_MAKERS, type SixKind } from './six'
import { makeSevenRound, SEVEN_MAKERS, type SevenKind } from './seven'
import { EIGHT_MAKERS, makeEightRound, type EightKind } from './eight'
import { makeNineRound, NINE_MAKERS, type NineKind } from './nine'
import { makeTenRound, TEN_MAKERS, type TenKind } from './ten'

export type ThinkKind = 'clock' | 'money' | 'pattern' | 'tens' | 'week' | 'share' | 'measure' | MoreKind | ExtraKind | SixKind | SevenKind | EightKind | NineKind | TenKind | CustomThink
/** 보기 고르기가 아니라 따로 만든 화면으로 하는 생각 놀이 */
export type CustomThink = 'sudoku' | 'mirror' | 'simon' | 'diff' | 'order' | 'dice' | 'code' | 'versus' | 'tangram' | 'routine' | 'tictac' | 'rhythm' | 'moves' | 'geo' | 'slide' | 'pipes' | 'market' | 'fishing'
export const CUSTOM_THINK: CustomThink[] = ['sudoku', 'mirror', 'simon', 'diff', 'order', 'dice', 'code', 'versus', 'tangram', 'routine', 'tictac', 'rhythm', 'moves', 'geo', 'slide', 'pipes', 'market', 'fishing']

/** 놀이터 묶음 */
export type PlayGroup = 'play' | 'number' | 'shape' | 'life'

export const THINK_KINDS: { kind: ThinkKind; emoji: string; title: string; desc: string; say: string; group: PlayGroup }[] = [
  { kind: 'compare', emoji: '🐊', title: '수 크기 비교', desc: '34 < 43', say: '수 크기 비교! 악어 입은 큰 수 쪽으로 벌려요. 어느 수가 더 클까요?', group: 'number' },
  { kind: 'graph', emoji: '📊', title: '그래프 읽기', desc: '가장 많은 것은?', say: '그래프 읽기! 그림그래프를 보고 가장 많은 것, 몇 명 더 많은지 알아봐요.', group: 'number' },
  { kind: 'dice2', emoji: '🎯', title: '주사위 더하기', desc: '눈을 한눈에', say: '주사위 더하기! 주사위 눈을 한눈에 알아보고 더해 봐요.', group: 'number' },
  { kind: 'seesaw', emoji: '⚖️', title: '시소 균형', desc: '3 + □ = 5', say: '시소 균형! 시소가 똑바로 되려면 몇 개를 놓아야 할까요?', group: 'number' },
  { kind: 'fingers', emoji: '✋', title: '손가락 수', desc: '다섯하고 몇?', say: '손가락 수! 펴진 손가락이 몇 개인지 세어 봐요.', group: 'number' },
  { kind: 'tens', emoji: '🧮', title: '십 묶음 세기', desc: '열 개씩 묶어 세요', say: '십 묶음 세기! 열 개 묶음과 낱개를 세어 모두 몇인지 맞혀요.', group: 'number' },
  { kind: 'guess', emoji: '🫙', title: '어림하기', desc: '몇 개쯤일까?', say: '어림하기! 하나하나 세지 말고, 몇 개쯤인지 눈으로 어림해 봐요.', group: 'number' },
  { kind: 'hundred', emoji: '💯', title: '100판', desc: '1 큰 수·10 큰 수', say: '백판! 수 배열판에서 빈칸에 들어갈 수를 찾아요.', group: 'number' },
  { kind: 'evenodd', emoji: '👫', title: '짝수·홀수', desc: '둘씩 짝지어요', say: '짝수 홀수! 둘씩 짝지어서 남는 것이 있는지 알아봐요.', group: 'number' },
  { kind: 'numread', emoji: '🗣️', title: '수 읽기', desc: '세 개? 삼 층?', say: '수 읽기! 하나 둘로 읽을까, 일 이로 읽을까?', group: 'number' },
  { kind: 'ordinal', emoji: '🥇', title: '몇째일까?', desc: '첫째·둘째·셋째', say: '몇째일까? 줄 선 친구들을 차례로 세어 봐요.', group: 'number' },
  { kind: 'family', emoji: '👨‍👩‍👧', title: '덧셈·뺄셈 가족', desc: '3 + 4 = 7 → 7 − 4', say: '덧셈 뺄셈 가족! 덧셈식을 보고 뺄셈식을 만들어요.', group: 'number' },
  { kind: 'groups', emoji: '🍱', title: '묶어 세기', desc: '2씩 3묶음', say: '묶어 세기! 몇 개씩 몇 묶음인지 세어 봐요.', group: 'number' },
  { kind: 'times', emoji: '✖️', title: '곱셈 맛보기', desc: '2씩 3묶음 = 2 × 3', say: '곱셈 맛보기! 같은 수씩 묶어 세고, 곱셈식으로 나타내요.', group: 'number' },
  { kind: 'share', emoji: '🍬', title: '똑같이 나누기', desc: '사이좋게 나눠요', say: '똑같이 나누기! 친구들과 똑같이 나누면 한 명이 몇 개씩 가질까?', group: 'number' },
  { kind: 'half', emoji: '🍕', title: '반으로 나누기', desc: '똑같이 둘로·넷으로', say: '반으로 나누기! 피자와 초콜릿을 똑같이 나눠 봐요.', group: 'number' },
  { kind: 'pattern', emoji: '🧩', title: '규칙 찾기', desc: '다음에 올 것은?', say: '규칙 찾기! 다음에 무엇이 올지 찾아요.', group: 'number' },
  { kind: 'plane', emoji: '🔷', title: '평면 모양', desc: '네모·세모·동그라미', say: '평면 모양! 네모, 세모, 동그라미 모양을 찾아요.', group: 'shape' },
  { kind: 'blocks', emoji: '🧱', title: '쌓기나무 세기', desc: '가려진 것도 세요', say: '쌓기나무 세기! 쌓기나무가 모두 몇 개인지 세어 봐요.', group: 'shape' },
  { kind: 'geo', emoji: '📍', title: '점판 모양 만들기', desc: '점을 이어 세모·네모', say: '점판 모양 만들기! 점을 이어서 세모와 네모를 만들어요.', group: 'shape' },
  { kind: 'tangram', emoji: '🔶', title: '모양 조각 맞추기', desc: '세모·네모로 그림', say: '모양 조각 맞추기! 세모와 네모 조각으로 그림을 완성해요.', group: 'shape' },
  { kind: 'solid', emoji: '📦', title: '입체 모양', desc: '상자·둥근기둥·공', say: '입체 모양! 상자 모양, 둥근기둥 모양, 공 모양을 찾아요.', group: 'shape' },
  { kind: 'measure', emoji: '📏', title: '어느 것이 더?', desc: '길이·무게·크기', say: '어느 것이 더? 더 긴 것, 더 무거운 것을 찾아요.', group: 'shape' },
  { kind: 'ruler', emoji: '📎', title: '길이 재기', desc: '클립 몇 개?', say: '길이 재기! 클립으로 길이를 재어 봐요.', group: 'shape' },
  { kind: 'cups', emoji: '🥛', title: '들이 재기', desc: '컵으로 몇 번?', say: '들이 재기! 그릇에 물이 얼마나 들어가는지 컵으로 재어 봐요.', group: 'shape' },
  { kind: 'scale', emoji: '🪶', title: '양팔 저울', desc: '어느 쪽이 무거울까?', say: '양팔 저울! 저울이 내려간 쪽이 더 무거워요. 저울을 보고 무게를 견주어 봐요.', group: 'shape' },
  { kind: 'position', emoji: '🧭', title: '어디에 있을까?', desc: '위·아래·왼쪽·오른쪽', say: '어디에 있을까? 위, 아래, 왼쪽, 오른쪽을 알아봐요.', group: 'shape' },
  { kind: 'town', emoji: '🗺️', title: '우리 동네 지도', desc: '오른쪽으로 2칸', say: '우리 동네 지도! 지도를 보고 길을 따라가 봐요.', group: 'shape' },
  { kind: 'sort', emoji: '🧺', title: '분류하기', desc: '나누고 세어요', say: '분류하기! 같은 것끼리 모으고 세어 봐요.', group: 'shape' },
  { kind: 'clock', emoji: '⏰', title: '시계 보기', desc: '몇 시일까?', say: '시계 보기! 시계가 몇 시를 가리키는지 맞혀요.', group: 'life' },
  { kind: 'market', emoji: '🏪', title: '가게 놀이', desc: '동전 내고 거스름돈', say: '가게 놀이! 동전을 내고 물건을 사요. 거스름돈도 알아봐요.', group: 'life' },
  { kind: 'money', emoji: '🪙', title: '돈 세기', desc: '동전으로 사요', say: '돈 세기! 동전을 세어서 얼마인지 맞혀요.', group: 'life' },
  { kind: 'week', emoji: '📅', title: '요일 놀이', desc: '월 화 수 목 금', say: '요일 놀이! 요일 순서를 알아봐요.', group: 'life' },
  { kind: 'season', emoji: '🍁', title: '계절과 달', desc: '봄·여름·가을·겨울', say: '계절과 달! 계절 순서와 달 순서를 알아봐요.', group: 'life' },
  { kind: 'weather', emoji: '🌦️', title: '날씨와 옷', desc: '비 오는 날엔?', say: '날씨와 옷! 날씨에 맞는 옷과 놀이를 골라요.', group: 'life' },
  { kind: 'feel', emoji: '😊', title: '마음 알기', desc: '기뻐요·슬퍼요', say: '마음 알기! 얼굴과 일을 보고 어떤 마음인지 알아봐요.', group: 'life' },
  { kind: 'routine', emoji: '🌞', title: '생활 순서', desc: '손 씻기·이 닦기', say: '생활 순서! 손 씻기, 이 닦기처럼 하는 차례를 맞혀요.', group: 'life' },
  { kind: 'cook', emoji: '🍳', title: '요리 놀이', desc: '차례·재료 세기', say: '요리 놀이! 요리하는 차례를 맞히고 재료를 세어 봐요.', group: 'life' },
  { kind: 'food', emoji: '🥦', title: '골고루 먹기', desc: '밥·고기·채소·우유', say: '골고루 먹기! 음식이 우리 몸에 어떤 힘을 주는지 알아봐요.', group: 'life' },
  { kind: 'science', emoji: '🔬', title: '과학 놀이', desc: '뜰까? 붙을까?', say: '과학 놀이! 물에 뜰까, 자석에 붙을까? 궁금한 것을 알아봐요.', group: 'life' },
  { kind: 'jobs', emoji: '🧑‍🚒', title: '하는 일', desc: '소방관·의사·요리사', say: '하는 일! 소방관, 의사, 요리사는 무슨 일을 할까요?', group: 'life' },
  { kind: 'korea', emoji: '🇰🇷', title: '우리나라', desc: '설날·추석·한글', say: '우리나라! 설날, 추석, 태극기, 한글을 알아봐요.', group: 'life' },
  { kind: 'safety', emoji: '🚦', title: '안전 놀이', desc: '이럴 땐 어떻게?', say: '안전 놀이! 이럴 때는 어떻게 해야 안전할까요?', group: 'life' },
  { kind: 'recycle', emoji: '♻️', title: '분리수거', desc: '어느 통에 버릴까?', say: '분리수거! 다 쓴 물건을 어느 통에 버려야 다시 쓸 수 있을까요?', group: 'life' },
  { kind: 'nature', emoji: '🐳', title: '동물과 자연', desc: '어디에 살까?', say: '동물과 자연! 동물이 사는 곳과 자라는 모습을 알아봐요.', group: 'life' },
  { kind: 'sky', emoji: '🌙', title: '해와 달과 별', desc: '달 모양·우주', say: '해와 달과 별! 하늘과 우주에 대해 알아봐요.', group: 'life' },
  { kind: 'fishing', emoji: '🎣', title: '숫자 낚시', desc: '더해서 10 만들기', say: '숫자 낚시! 물고기를 낚아서 수를 꼭 맞게 만들어요.', group: 'play' },
  { kind: 'tictac', emoji: '⭕', title: '삼목 놀이', desc: '셋을 먼저 이어요', say: '삼목 놀이! 부엉이와 번갈아 놓아서 세 개를 먼저 이으면 이겨요.', group: 'play' },
  { kind: 'logic', emoji: '🧐', title: '누구일까?', desc: '단서 두 개로 찾기', say: '누구일까? 단서 두 개를 잘 듣고 맞는 친구를 찾아요.', group: 'play' },
  { kind: 'colormix', emoji: '🎨', title: '색 섞기', desc: '빨강 + 노랑 = ?', say: '색 섞기! 물감 두 가지를 섞으면 무슨 색이 될까요?', group: 'play' },
  { kind: 'rhythm', emoji: '🥁', title: '리듬 따라 하기', desc: '쿵 짝 쿵쿵', say: '리듬 따라 하기! 동물 친구가 북을 치면 똑같이 따라 쳐요.', group: 'play' },
  { kind: 'moves', emoji: '🤸', title: '따라 해 봐요', desc: '몸으로 따라 하기', say: '따라 해 봐요! 토끼처럼, 펭귄처럼 몸으로 따라 해요.', group: 'play' },
  { kind: 'slide', emoji: '🧩', title: '밀기 퍼즐', desc: '조각을 밀어 맞춰요', say: '밀기 퍼즐! 조각을 밀어서 그림을 맞춰요.', group: 'play' },
  { kind: 'pipes', emoji: '🚰', title: '길 잇기', desc: '물이 꽃까지', say: '길 잇기! 관을 돌려서 물이 꽃까지 가게 해요.', group: 'play' },
  { kind: 'code', emoji: '🤖', title: '코딩 길 찾기', desc: '화살표로 로봇을', say: '코딩 길 찾기! 화살표 카드를 놓아서 로봇을 별까지 데려가요.', group: 'play' },
  { kind: 'versus', emoji: '⚔️', title: '보호자와 대결', desc: '누가 먼저 맞힐까', say: '보호자와 대결! 엄마 아빠와 누가 먼저 맞히나 겨뤄요.', group: 'play' },
  { kind: 'diff', emoji: '🔍', title: '틀린 그림 찾기', desc: '다른 곳은 어디?', say: '틀린 그림 찾기! 두 그림에서 다른 곳을 찾아요.', group: 'play' },
  { kind: 'order', emoji: '🔢', title: '숫자 차례로', desc: '1부터 빨리빨리', say: '숫자 차례로! 흩어진 숫자를 1부터 차례로 눌러요.', group: 'play' },
  { kind: 'dice', emoji: '🎲', title: '주사위 길 놀이', desc: '부엉이와 시합', say: '주사위 길 놀이! 주사위를 굴려 부엉이보다 먼저 도착해요.', group: 'play' },
  { kind: 'sudoku', emoji: '🐾', title: '그림 스도쿠', desc: '줄마다 하나씩', say: '그림 스도쿠! 가로줄, 세로줄, 네모 칸에 동물이 하나씩만 들어가요.', group: 'play' },
  { kind: 'mirror', emoji: '🦋', title: '거울 그림', desc: '반쪽을 똑같이', say: '거울 그림! 반쪽 그림을 보고 나머지 반쪽을 똑같이 칠해요.', group: 'play' },
  { kind: 'simon', emoji: '💡', title: '순서 기억하기', desc: '반짝반짝 따라 해요', say: '순서 기억하기! 불이 켜지는 순서를 잘 보고 똑같이 눌러요.', group: 'play' },
]

const opt = (id: string, name: string, text = id): Choice => ({ id, text, name })

// ---------- 시계 ----------

const clockLabel = (h: number, m: number) => `${h}시${m ? ' 반' : ''}`
const clockSay = (h: number, m: number) => `${nativeNum(h)} 시${m ? ' 반' : ''}`
const nextHour = (h: number, d: number) => ((h - 1 + d + 12) % 12) + 1

function makeClock(h: number, m: number): ChoiceQuestion {
  const ans = clockLabel(h, m)
  const pool: [number, number][] =
    m === 30
      ? // 반일 때는 짧은 바늘이 두 숫자 사이에 있어 헷갈려요: 다음 시 반, 같은 시 정각
        [[nextHour(h, 1), 30], [h, 0], [nextHour(h, -1), 30]]
      : [[nextHour(h, 1), 0], [nextHour(h, -1), 0], [nextHour(h, rand(3, 9)), 0]]
  const dis = shuffle(pool).slice(0, 2)
  return {
    kind: 'clock',
    show: { clock: { h, m } },
    prompt: '시계가 몇 시를 가리킬까요?',
    say: '시계를 잘 봐요. 몇 시일까?',
    choices: shuffle([[h, m] as [number, number], ...dis]).map(([a, b]) => opt(clockLabel(a, b), clockSay(a, b))),
    answer: ans,
    reveal: {
      text: ans,
      say:
        m === 0
          ? `${clockSay(h, m)}! 짧은 바늘이 ${h}, 긴 바늘이 12를 가리켜요.`
          : `${clockSay(h, m)}! 긴 바늘이 6을 가리키면 반이에요.`,
    },
  }
}

function clockRound(count: number): ChoiceQuestion[] {
  // 처음 판들은 정각을 더 많이, 반은 가끔
  const hours = shuffle(Array.from({ length: 12 }, (_, i) => i + 1))
  return Array.from({ length: count }, (_, i) => makeClock(hours[i % 12], Math.random() < 0.35 ? 30 : 0))
}

// ---------- 돈 ----------

const SNACKS = [
  { emoji: '🍬', name: '사탕' }, { emoji: '🍪', name: '과자' }, { emoji: '🍌', name: '바나나' },
  { emoji: '🍎', name: '사과' }, { emoji: '🍦', name: '아이스크림' }, { emoji: '🍩', name: '도넛' },
  { emoji: '🥛', name: '우유' }, { emoji: '🍮', name: '푸딩' }, { emoji: '🧃', name: '주스' },
]

function coinSet(): number[] {
  const r = Math.random()
  if (r < 0.5) return Array(rand(1, 9)).fill(10) // 10원짜리만: 십, 이십, 삼십…
  if (r < 0.8) return [50, ...Array(rand(1, 4)).fill(10)]
  return Math.random() < 0.5 ? [100, ...Array(rand(1, 4)).fill(10)] : [100, 50, ...Array(rand(0, 3)).fill(10)]
}

function makeMoney(coins: number[]): ChoiceQuestion {
  const total = coins.reduce((a, b) => a + b, 0)
  const snack = pick(SNACKS)
  // 흔한 실수: 50원·100원도 10원처럼 동전 개수만 세기
  const countErr = coins.length * 10
  const near = shuffle([total + 10, total - 10, total + 20, total - 20])
  const dis = [...new Set([...(countErr !== total ? [countErr] : []), ...near])].filter((x) => x > 0 && x !== total).slice(0, 2)
  let run = 0
  const counting = coins.map((c) => (run += c)).join(', ')
  return {
    kind: 'money',
    show: { emoji: snack.emoji, coins },
    prompt: `${snack.name} 값이에요. 동전을 모두 세면 얼마일까요?`,
    say: `${snack.name}${eulReul(snack.name)} 사려고 해요. 동전을 모두 세면 얼마일까?`,
    choices: shuffle([total, ...dis]).map((v) => opt(`${v}원`, `${v}원`)),
    answer: `${total}원`,
    reveal: { text: `${total}원`, say: `${counting}! ${total}원이에요.` },
  }
}

const moneyRound = (count: number) => {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 200; g++) {
    const c = coinSet().sort((a, b) => b - a)
    const key = c.join(',')
    if (seen.has(key) && g < 150) continue
    seen.add(key)
    out.push(makeMoney(c))
  }
  return out
}

// ---------- 규칙 ----------

const SETS: { emoji: string; name: string }[][] = [
  [{ emoji: '🍎', name: '사과' }, { emoji: '🍌', name: '바나나' }, { emoji: '🍇', name: '포도' }, { emoji: '🍓', name: '딸기' }],
  [{ emoji: '🐶', name: '강아지' }, { emoji: '🐱', name: '고양이' }, { emoji: '🐰', name: '토끼' }, { emoji: '🐻', name: '곰' }],
  [{ emoji: '🔴', name: '빨간 동그라미' }, { emoji: '🔵', name: '파란 동그라미' }, { emoji: '🟡', name: '노란 동그라미' }, { emoji: '🟢', name: '초록 동그라미' }],
  [{ emoji: '⭐', name: '별' }, { emoji: '🌙', name: '달' }, { emoji: '☀️', name: '해' }, { emoji: '☁️', name: '구름' }],
  [{ emoji: '🚗', name: '자동차' }, { emoji: '🚌', name: '버스' }, { emoji: '🚂', name: '기차' }, { emoji: '✈️', name: '비행기' }],
]
/** 반복되는 묶음: 0, 1, 2는 서로 다른 것 */
const UNITS = [[0, 1], [0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]]

function makePattern(): ChoiceQuestion {
  const set = shuffle(pick(SETS))
  const unit = pick(UNITS).map((i) => set[i])
  const len = rand(5, 6) // 빈칸까지 합친 길이
  const seq = Array.from({ length: len }, (_, i) => unit[i % unit.length])
  const ans = seq[len - 1]
  const used = [...new Set(unit)]
  const choices = [...used, ...set.filter((x) => !used.includes(x))].slice(0, 3)
  return {
    kind: 'pattern',
    show: { pattern: [...seq.slice(0, -1).map((x) => x.emoji), '?'] },
    prompt: '규칙을 찾아요. 물음표에 무엇이 올까요?',
    say: `${seq.slice(0, -1).map((x) => x.name).join(', ')}, 다음에는 무엇이 올까?`,
    choices: shuffle(choices).map((x) => ({ id: x.emoji, emoji: x.emoji, name: x.name })),
    answer: ans.emoji,
    reveal: { say: `${seq.map((x) => x.name).join(', ')}!` },
  }
}

// ---------- 십 묶음 ----------

const SINO_1 = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
/** 한자어로 읽기: 23 → 이십삼 */
function sinoNum(n: number): string {
  const t = Math.floor(n / 10)
  const o = n % 10
  return (t ? (t > 1 ? SINO_1[t] : '') + '십' : '') + SINO_1[o] || '영'
}

function makeTens(n: number): ChoiceQuestion {
  const t = Math.floor(n / 10)
  const o = n % 10
  // 흔한 실수: 십의 자리와 일의 자리 바꾸기(23 ↔ 32), 묶음을 하나 덜·더 세기, 낱개 하나 차이
  const cands = [o > 0 && o !== t && o <= 4 ? o * 10 + t : 0, n + 10, n - 10, n + 1, n - 1]
  const dis = [...new Set(cands.filter((x) => x >= 10 && x <= 49 && x !== n))]
  const pickDis = [dis[0], ...shuffle(dis.slice(1))].filter((x) => x !== undefined).slice(0, 2)
  const counting = [
    ...Array.from({ length: t }, (_, i) => sinoNum((i + 1) * 10)),
    ...Array.from({ length: o }, (_, i) => sinoNum(t * 10 + i + 1)),
  ].join(', ')
  return {
    kind: 'tens',
    show: { blocks: { tens: t, ones: o } },
    prompt: '열 개 묶음과 낱개를 세어 봐요. 모두 몇일까요?',
    say: `열 개 묶음이 ${t}개, 낱개가 ${o}개 있어요. 모두 몇일까?`.replace(', 낱개가 0개', ''),
    choices: shuffle([n, ...pickDis]).map((v) => opt(String(v), sinoNum(v))),
    answer: String(n),
    reveal: { text: String(n), say: `${counting}! ${sinoNum(n)}${ieyo(sinoNum(n))}.` },
  }
}

function tensRound(count: number): ChoiceQuestion[] {
  // 앞쪽은 10~29, 뒤로 갈수록 30~49까지
  const out: number[] = []
  for (let g = 0; out.length < count && g < 200; g++) {
    const hi = out.length < count / 2 ? 29 : 49
    const n = rand(11, hi)
    if (!out.includes(n)) out.push(n)
  }
  return out.map(makeTens)
}

// ---------- 요일 ----------

const DAYS = ['일', '월', '화', '수', '목', '금', '토']
const dayName = (i: number) => `${DAYS[(i + 7) % 7]}요일`
const dayOpt = (i: number) => {
  const d = DAYS[(i + 7) % 7]
  return opt(d, dayName(i), dayName(i))
}

function makeWeek(): ChoiceQuestion {
  const start = rand(0, 6)
  if (Math.random() < 0.5) {
    // 이어지는 요일 넷 중 하나가 빈칸
    const hole = rand(0, 3)
    const ans = start + hole
    // 흔한 실수: 빈칸 반대쪽 이웃, 하나 건너뛴 요일
    const dis = shuffle([ans + 2, ans - 2, ans + 3]).slice(0, 2)
    return {
      kind: 'week',
      show: { pattern: Array.from({ length: 4 }, (_, i) => (i === hole ? '?' : DAYS[(start + i) % 7])) },
      prompt: '요일 순서를 찾아요. 물음표에 무슨 요일이 올까요?',
      say: `${Array.from({ length: 4 }, (_, i) => (i === hole ? '물음표' : dayName(start + i))).join(', ')}. 물음표에 무슨 요일이 올까?`,
      choices: shuffle([ans, ...dis]).map(dayOpt),
      answer: DAYS[(ans + 7) % 7],
      reveal: { say: `${Array.from({ length: 4 }, (_, i) => dayName(start + i)).join(', ')}!` },
    }
  }
  // 오늘이 ○요일이면 내일은? 어제는?
  const tomorrow = Math.random() < 0.6
  const ans = start + (tomorrow ? 1 : -1)
  const word = tomorrow ? '내일은' : '어제는'
  const dis = [start + (tomorrow ? -1 : 1), start + (tomorrow ? 2 : -2)]
  return {
    kind: 'week',
    show: { emoji: '🗓️', text: `오늘 ${dayName(start)}` },
    prompt: `오늘이 ${dayName(start)}이면 ${word} 무슨 요일일까요?`,
    say: `오늘이 ${dayName(start)}이면, ${word} 무슨 요일일까?`,
    choices: shuffle([ans, ...dis]).map(dayOpt),
    answer: DAYS[(ans + 7) % 7],
    reveal: { text: `${word.slice(0, 2)} ${dayName(ans)}`, say: `${dayName(start)} ${tomorrow ? '다음' : '앞'}은 ${dayName(ans)}! ${word} ${dayName(ans)}이에요.` },
  }
}

function weekRound(count: number): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 200; g++) {
    const q = makeWeek()
    const key = q.say
    if (seen.has(key) && g < 150) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

// ---------- 똑같이 나누기 ----------

const TREATS = [
  { emoji: '🍬', name: '사탕' }, { emoji: '🍪', name: '쿠키' }, { emoji: '🍓', name: '딸기' },
  { emoji: '🍎', name: '사과' }, { emoji: '🎈', name: '풍선' }, { emoji: '🖍️', name: '크레파스' },
  { emoji: '⭐', name: '별 스티커' }, { emoji: '🧁', name: '컵케이크' },
]
const FRIENDS = ['🐶', '🐱', '🐰', '🐻']
const PEOPLE = ['', '한', '두', '세', '네']

function makeShare(friends: number, each: number): ChoiceQuestion {
  const total = friends * each
  const t = pick(TREATS)
  const dis = shuffle([each + 1, each - 1, each + 2, total].filter((x) => x > 0 && x !== each))
  // 흔한 실수: 나누지 않고 모두 세기(total)는 가끔만
  const pickDis = [...new Set(dis)].slice(0, 2)
  return {
    kind: 'share',
    show: { share: { item: t.emoji, total, friends: FRIENDS.slice(0, friends) } },
    prompt: `${t.name} ${total}개를 친구 ${friends}명이 똑같이 나눠요. 한 명이 몇 개씩 가질까요?`,
    say: `${t.name} ${nativeNum(total)} 개를 친구 ${PEOPLE[friends]} 명이 똑같이 나눠요. 한 명이 몇 개씩 가질까?`,
    choices: shuffle([each, ...pickDis]).map((v) => opt(String(v), `${nativeNum(v)} 개`)),
    answer: String(each),
    reveal: {
      text: `${each}개씩`,
      say: `하나씩 나눠 주면 ${Array.from({ length: each }, (_, i) => `${nativeNum(i + 1)} 개`).join(', ')}! ${nativeNum(each)} 개씩 가져요.`,
    },
  }
}

function shareRound(count: number): ChoiceQuestion[] {
  const pairs = shuffle([2, 3, 4].flatMap((f) => Array.from({ length: f === 2 ? 5 : f === 3 ? 3 : 2 }, (_, i) => [f, i + 1])))
  // 처음엔 둘이 나누기부터
  pairs.sort((a, b) => a[0] * a[1] - b[0] * b[1] + (Math.random() - 0.5) * 6)
  const out = pairs.slice(0, count)
  while (out.length < count) out.push([2, rand(1, 5)])
  return out.map(([f, e]) => makeShare(f, e))
}

// ---------- 길이·무게·크기 ----------

type Thing = { emoji: string; name: string }
const T = (emoji: string, name: string): Thing => ({ emoji, name })
/** 작은 것부터 큰 것 순서로 늘어놓은 목록 (서로 차이가 뚜렷한 것끼리) */
const MEASURES: { icon: string; more: string; less: string; sayMore: string; sayLess: string; list: Thing[] }[] = [
  {
    icon: '⚖️', more: '더 무거운', less: '더 가벼운', sayMore: '더 무거워요', sayLess: '더 가벼워요',
    list: [T('🪶', '깃털'), T('🍎', '사과'), T('🐱', '고양이'), T('🐻', '곰'), T('🐘', '코끼리')],
  },
  {
    icon: '📏', more: '더 긴', less: '더 짧은', sayMore: '더 길어요', sayLess: '더 짧아요',
    list: [T('🐜', '개미'), T('🖍️', '크레파스'), T('🐊', '악어'), T('🚂', '기차')],
  },
  {
    icon: '🦒', more: '키가 더 큰', less: '키가 더 작은', sayMore: '키가 더 커요', sayLess: '키가 더 작아요',
    list: [T('🐭', '쥐'), T('🐧', '펭귄'), T('🧒', '어린이'), T('🦒', '기린'), T('🏢', '빌딩')],
  },
  {
    icon: '🏁', more: '더 빠른', less: '더 느린', sayMore: '더 빨라요', sayLess: '더 느려요',
    list: [T('🐌', '달팽이'), T('🐢', '거북이'), T('🐇', '토끼'), T('🚗', '자동차'), T('✈️', '비행기')],
  },
  {
    icon: '🔍', more: '더 큰', less: '더 작은', sayMore: '더 커요', sayLess: '더 작아요',
    list: [T('🫐', '블루베리'), T('🍊', '귤'), T('🍉', '수박'), T('🏠', '집'), T('⛰️', '산')],
  },
]

function makeMeasure(): ChoiceQuestion {
  const m = pick(MEASURES)
  // 목록에서 두 개를 골라요 (붙어 있는 것보다 하나 이상 떨어진 것이 쉬워요)
  let i = rand(0, m.list.length - 1)
  let j = rand(0, m.list.length - 1)
  while (Math.abs(i - j) < 2) {
    i = rand(0, m.list.length - 1)
    j = rand(0, m.list.length - 1)
  }
  const [lo, hi] = i < j ? [m.list[i], m.list[j]] : [m.list[j], m.list[i]]
  const askMore = Math.random() < 0.65
  const ans = askMore ? hi : lo
  const word = askMore ? m.more : m.less
  return {
    kind: 'measure',
    show: { emoji: m.icon, text: `${word} 것은?` },
    prompt: `어느 것이 ${word} 것일까요?`,
    say: `${lo.name}${waGwaW(lo.name)} ${hi.name}. 어느 것이 ${word} 것일까?`,
    choices: shuffle([lo, hi]).map((x) => ({ id: x.emoji, emoji: x.emoji, name: x.name })),
    answer: ans.emoji,
    reveal: { emoji: ans.emoji, text: ans.name, say: `${ans.name}${iGa(ans.name)} ${askMore ? m.sayMore : m.sayLess}.` },
  }
}

function measureRound(count: number): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = makeMeasure()
    if (seen.has(q.prompt + q.answer) && g < 200) continue
    seen.add(q.prompt + q.answer)
    out.push(q)
  }
  return out
}

export function makeThinkRound(kind: ThinkKind, count: number): ChoiceQuestion[] {
  if (kind in MORE_MAKERS) return makeMoreRound(kind as MoreKind, count)
  if (kind in EXTRA_MAKERS) return makeExtraRound(kind as ExtraKind, count)
  if (kind in SIX_MAKERS) return makeSixRound(kind as SixKind, count)
  if (kind in SEVEN_MAKERS) return makeSevenRound(kind as SevenKind, count)
  if (kind in EIGHT_MAKERS) return makeEightRound(kind as EightKind, count)
  if (kind in NINE_MAKERS) return makeNineRound(kind as NineKind, count)
  if (kind in TEN_MAKERS) return makeTenRound(kind as TenKind, count)
  if (kind === 'share') return shareRound(count)
  if (kind === 'measure') return measureRound(count)
  if (kind === 'tens') return tensRound(count)
  if (kind === 'week') return weekRound(count)
  if (kind === 'clock') return clockRound(count)
  if (kind === 'money') return moneyRound(count)
  return Array.from({ length: count }, makePattern)
}
