// 생각 놀이: 쌓기나무 세기, 주사위 두 개, 시소 균형, 생활 순서
import type { Choice, ChoiceQuestion } from '../game/choice'
import { countWord, nativeNum } from '../game/korean'
import { pick, rand, shuffle } from '../game/questions'
import type { Story } from '../hangul/more'

function unique(count: number, make: () => ChoiceQuestion): ChoiceQuestion[] {
  const out: ChoiceQuestion[] = []
  const seen = new Set<string>()
  for (let g = 0; out.length < count && g < 300; g++) {
    const q = make()
    const key = q.say + q.answer + JSON.stringify(q.show)
    if (seen.has(key) && g < 200) continue
    seen.add(key)
    out.push(q)
  }
  return out
}

const numOpt = (n: number): Choice => ({ id: String(n), text: String(n), name: countWord(n) })
/** 정답 가까운 수 둘 (범위 안에서) */
function near(ans: number, lo: number, hi: number): number[] {
  const c = shuffle([ans - 1, ans + 1, ans - 2, ans + 2].filter((v) => v >= lo && v <= hi && v !== ans))
  return c.slice(0, 2)
}

// ---------- 쌓기나무 세기 ----------

function makeBlocks(): ChoiceQuestion {
  const rows = Math.random() < 0.45 ? 1 : 2
  const cols = rand(2, 3)
  // 뒷줄이 앞줄보다 낮지 않게: 위에서 보면 모든 기둥의 꼭대기가 보여요
  const front = Array.from({ length: cols }, () => rand(1, 3))
  const back = rows === 2 ? front.map((h) => Math.min(4, h + rand(0, 1))) : []
  const stack = rows === 2 ? [back, front] : [front]
  const total = stack.flat().reduce((a, b) => a + b, 0)
  const tallest = Math.max(...stack.flat())
  if (Math.random() < 0.25) {
    return {
      kind: 'blocks',
      show: { stack },
      prompt: '가장 높은 곳은 몇 층일까요?',
      say: '쌓기나무를 봐요. 가장 높은 곳은 몇 층일까?',
      choices: shuffle([tallest, ...near(tallest, 1, 5)]).map(numOpt),
      answer: String(tallest),
      reveal: { text: `${tallest}층`, say: `가장 높은 곳은 ${tallest}층이에요.` },
    }
  }
  return {
    kind: 'blocks',
    show: { stack },
    prompt: rows === 2 ? '쌓기나무는 모두 몇 개일까요? 가려진 것도 세어요.' : '쌓기나무는 모두 몇 개일까요?',
    say: rows === 2 ? '쌓기나무는 모두 몇 개일까? 뒤에 가려진 것도 잊지 말고 세어 봐요.' : '쌓기나무는 모두 몇 개일까? 한 층씩 세어 봐요.',
    choices: shuffle([total, ...near(total, 2, 24)]).map(numOpt),
    answer: String(total),
    reveal: { text: `${total}개`, say: `모두 ${nativeNum(total)} 개예요. 아래에 받치고 있는 것도 셌지요?` },
  }
}

// ---------- 주사위 두 개 ----------

function makeDice(): ChoiceQuestion {
  if (Math.random() < 0.3) {
    const n = rand(1, 6)
    return {
      kind: 'dice2',
      show: { dice: [n] },
      prompt: '주사위 눈은 몇 개일까요?',
      say: '주사위 눈은 몇 개일까? 하나씩 세지 않고 한눈에 알아볼까?',
      choices: shuffle([n, ...near(n, 1, 6)]).map(numOpt),
      answer: String(n),
      reveal: { text: String(n), say: `${countWord(n)}!` },
    }
  }
  const a = rand(1, 6)
  const b = rand(1, 6)
  return {
    kind: 'dice2',
    show: { dice: [a, b] },
    prompt: '두 주사위 눈을 더하면 모두 몇?',
    say: '두 주사위 눈을 더하면 모두 몇 개일까?',
    choices: shuffle([a + b, ...near(a + b, 2, 12)]).map(numOpt),
    answer: String(a + b),
    reveal: { text: `${a} + ${b} = ${a + b}`, say: `${countWord(a)}하고 ${countWord(b)}, 모두 ${countWord(a + b)}!` },
  }
}

// ---------- 시소 균형 ----------

const WEIGHTS = ['🍎', '🧸', '⚽', '🍩', '🐥', '🧱']

function makeSeesaw(): ChoiceQuestion {
  const emoji = pick(WEIGHTS)
  if (Math.random() < 0.6) {
    // 왼쪽 a + ? = 오른쪽 c
    const c = rand(3, 9)
    const a = rand(1, c - 1)
    const ans = c - a
    return {
      kind: 'seesaw',
      show: { seesaw: { left: [a, -1], right: [c], emoji } },
      prompt: `시소가 똑바로 되려면 ?에 몇 개를 놓아야 할까요?`,
      say: `왼쪽에 ${nativeNum(a)} 개, 오른쪽에 ${nativeNum(c)} 개가 있어요. 시소가 똑바로 되려면 왼쪽에 몇 개를 더 놓아야 할까?`,
      choices: shuffle([ans, ...near(ans, 1, 9)]).map(numOpt),
      answer: String(ans),
      reveal: { text: `${a} + ${ans} = ${c}`, say: `${countWord(a)}하고 ${countWord(ans)}, ${countWord(c)}! 시소가 똑바로 되었어요.` },
    }
  }
  // 왼쪽 a + b = 오른쪽 ?
  const a = rand(1, 5)
  const b = rand(1, 5)
  const ans = a + b
  return {
    kind: 'seesaw',
    show: { seesaw: { left: [a, b], right: [-1], emoji } },
    prompt: '시소가 똑바로 되려면 오른쪽에 몇 개를 놓아야 할까요?',
    say: `왼쪽에 ${nativeNum(a)} 개하고 ${nativeNum(b)} 개가 있어요. 오른쪽에 몇 개를 놓으면 시소가 똑바로 될까?`,
    choices: shuffle([ans, ...near(ans, 2, 10)]).map(numOpt),
    answer: String(ans),
    reveal: { text: `${a} + ${b} = ${ans}`, say: `${countWord(a)}하고 ${countWord(b)}, 모두 ${countWord(ans)}! 시소가 똑바로 되었어요.` },
  }
}

export const SEVEN_MAKERS = {
  blocks: makeBlocks,
  dice2: makeDice,
  seesaw: makeSeesaw,
}
export type SevenKind = keyof typeof SEVEN_MAKERS
export const makeSevenRound = (kind: SevenKind, count: number) => unique(count, SEVEN_MAKERS[kind])

// ---------- 생활 순서 (이야기 순서 화면을 그대로 써요) ----------

export const ROUTINES: Story[] = [
  { title: '손 씻기', intro: '손 씻기! 손을 씻는 차례대로 그림을 놓아요.', steps: [
    { emoji: '🚰', say: '물을 틀어 손을 적셔요' }, { emoji: '🧼', say: '비누로 거품을 내요' },
    { emoji: '👐', say: '손바닥, 손등, 손가락 사이를 싹싹 문질러요' }, { emoji: '💦', say: '물로 깨끗이 헹궈요' }, { emoji: '🧻', say: '수건으로 닦아요' },
  ] },
  { title: '이 닦기', intro: '이 닦기! 이를 닦는 차례대로 그림을 놓아요.', steps: [
    { emoji: '🪥', say: '칫솔에 치약을 짜요' }, { emoji: '😁', say: '위아래로 치카치카 닦아요' },
    { emoji: '🥛', say: '물로 입을 헹궈요' }, { emoji: '✨', say: '이가 반짝반짝해요' },
  ] },
  { title: '아침', intro: '아침에 하는 일! 차례대로 그림을 놓아요.', steps: [
    { emoji: '⏰', say: '일어나요' }, { emoji: '🚿', say: '세수를 해요' },
    { emoji: '🍚', say: '아침밥을 먹어요' }, { emoji: '👕', say: '옷을 입어요' }, { emoji: '🎒', say: '유치원에 가요' },
  ] },
  { title: '저녁', intro: '저녁에 하는 일! 차례대로 그림을 놓아요.', steps: [
    { emoji: '🏠', say: '집에 와요' }, { emoji: '🍽️', say: '저녁밥을 먹어요' },
    { emoji: '🛁', say: '목욕을 해요' }, { emoji: '📖', say: '그림책을 읽어요' }, { emoji: '😴', say: '잠을 자요' },
  ] },
  { title: '길 건너기', intro: '길 건너기! 안전하게 건너는 차례대로 놓아요.', steps: [
    { emoji: '🛑', say: '횡단보도 앞에 멈춰요' }, { emoji: '🚦', say: '초록불을 기다려요' },
    { emoji: '👀', say: '왼쪽 오른쪽을 살펴요' }, { emoji: '🙋', say: '손을 들고 건너요' },
  ] },
  { title: '밥 먹기', intro: '밥 먹기! 밥 먹을 때 하는 일을 차례대로 놓아요.', steps: [
    { emoji: '🧼', say: '손을 씻어요' }, { emoji: '🙏', say: '잘 먹겠습니다 인사해요' },
    { emoji: '🥄', say: '꼭꼭 씹어 먹어요' }, { emoji: '🍽️', say: '그릇을 정리해요' },
  ] },
  { title: '장난감 정리', intro: '장난감 정리! 차례대로 그림을 놓아요.', steps: [
    { emoji: '🧸', say: '다 논 장난감을 모아요' }, { emoji: '📦', say: '상자에 넣어요' }, { emoji: '🧹', say: '바닥을 깨끗이 해요' },
  ] },
]

export const routineRound = (count: number): Story[] => shuffle(ROUTINES).slice(0, Math.min(count, 5))
