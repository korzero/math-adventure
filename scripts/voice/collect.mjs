// 앱이 하는 말을 모두 모아 짧은 마디로 나눠요 → units.json (synth.py가 읽어서 F1 목소리로 만들어요)
// 쓰기: npx tsx scripts/voice/collect.mjs 나갈파일.json
//
// 1) 보기를 골라 푸는 놀이: 문제 만들기를 여러 번 돌려서 나온 말
// 2) 소스의 한국어 문자열 전부 (이름·설명·이야기)
// 3) 변수가 들어간 말: 아래 LINES에 나올 수 있는 값을 넣어서
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

// .tsx에서 불러오는 것이 있어서
globalThis.React = await import('react')

const SRC = fileURLToPath(new URL('../../src/', import.meta.url))
const babel = createRequire(import.meta.url)('@babel/core')
const load = (p) => import(SRC + p)
const { readNumbers } = await import('./readNumber.mjs')
const { splitKo, splitEn } = await load('lib/voiceText.ts')
const ko = await load('game/korean.ts')
const { THINK_KINDS, CUSTOM_THINK, makeThinkRound } = await load('think/questions.ts')
const { HANGUL_KINDS, CUSTOM_HANGUL, makeHangulRound } = await load('hangul/questions.ts')
const { WORLDS, LEVELS, levelSay } = await load('game/data.ts')
const Q = await load('game/questions.ts')
const { LETTERS, ABC_WORDS, koName } = await load('hangul/abc.ts')
const { EN_THEMES } = await load('hangul/enwords.ts')
const { EN_BOOKS } = await load('hangul/enbooks.ts')
const { DINOS } = await load('hangul/dinos.ts')
const floors = await load('hangul/floors.ts')
const { WORDS, compose } = await load('hangul/hangul.ts')

/** 마디 → { group, 나온 횟수, 말투(!로 끝난 횟수) } */
const units = new Map()
const note = (lang, text, group) => {
  for (const u of lang === 'ko' ? splitKo(text) : splitEn(text)) {
    const id = `${lang}:${u.key}`
    const x = units.get(id) ?? { lang, key: u.key, text: {}, groups: {}, n: 0 }
    x.n++
    x.text[u.text] = (x.text[u.text] ?? 0) + 1
    x.groups[group] = (x.groups[group] ?? 0) + 1
    units.set(id, x)
  }
}
const say = (group, ...texts) =>
  texts.flat(4).forEach((t) => {
    if (typeof t === 'string') note('ko', t, group)
    else if (t) throw new Error(`${group}: 글이 아니에요 ${JSON.stringify(t)}`)
  })
const sayEn = (group, ...texts) => texts.flat(3).forEach((t) => t && note('en', t, group))

// ---------- 1) 문제 만들기 ----------
const ROUNDS = Number(process.env.ROUNDS ?? 500)
const run = (area, kinds, custom, make) => {
  for (const { kind } of kinds) {
    if (custom.includes(kind)) continue
    for (let i = 0; i < ROUNDS; i++)
      for (const q of make(kind, 10)) {
        say(`${area}-${kind}`, q.say, q.reveal.say, q.choices.map((c) => wrongLine(c)))
        sayEn(`${area}-${kind}`, q.sayEn, q.revealEn)
      }
  }
}
const wrongLine = (c) => {
  const name = c.text && c.text.length === 1 ? `'${c.name}'` : c.name
  return `이건 ${name}${ko.ieyo(c.name.replace(/'/g, ''))}.`
}
run('think', THINK_KINDS, CUSTOM_THINK, makeThinkRound)
run('hangul', HANGUL_KINDS, CUSTOM_HANGUL, makeHangulRound)

// ---------- 2) 소스의 문자열 ----------
const files = (d) => readdirSync(d).flatMap((f) => (statSync(d + f).isDirectory() ? files(`${d}${f}/`) : [d + f]))
const props = {} // 파일 → 속성 이름 → 문자열들
const strings = {} // 파일 → 문자열들
for (const f of files(SRC)) {
  if (!/\.tsx?$/.test(f) || /Parent|WeekReport/.test(f)) continue
  const rel = f.slice(SRC.length)
  const ast = babel.parseSync(readFileSync(f, 'utf8'), { configFile: false, babelrc: false, sourceType: 'module', parserOpts: { plugins: ['typescript', ...(f.endsWith('x') ? ['jsx'] : [])] } })
  const p = (props[rel] = {})
  const s = (strings[rel] = new Set())
  const walk = (n) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) return n.forEach(walk)
    if (n.type === 'ImportDeclaration' || n.type === 'TSLiteralType' || n.type === 'JSXAttribute' || n.type === 'JSXText') {
      if (n.type === 'JSXAttribute' && n.value?.type === 'JSXExpressionContainer') walk(n.value)
      if (n.type === 'JSXAttribute' && n.name.name === 'say' && n.value?.type === 'StringLiteral') s.add(n.value.value)
      return
    }
    if (n.type === 'ObjectProperty' && n.value.type === 'StringLiteral') (p[n.key.name ?? n.key.value] ??= new Set()).add(n.value.value)
    const t = n.type === 'StringLiteral' ? n.value : n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null
    if (t && /[가-힣]/.test(t)) s.add(t)
    // 변수가 들어간 말에서 변수가 없는 문장
    if (n.type === 'TemplateLiteral' && n.expressions.length) {
      const whole = n.quasis.map((q) => q.value.cooked).join('\uE000').replace(/\uE000(?=\s)/g, '\uE000.').replace(/(?<=[.!?])\uE000/g, ' \uE000')
      splitKo(whole).forEach((u) => !u.text.includes('\uE000') && /[가-힣]/.test(u.text) && s.add(u.raw))
    }
    for (const k in n) if (!['loc', 'leadingComments', 'trailingComments', 'innerComments'].includes(k)) walk(n[k])
  }
  walk(ast.program)
}
/** 화면에만 나오고 읽지 않는 것은 빼요 */
const SILENT = new Set(['desc', 'prompt', 'label', 'sub', 'title', 'alt'])
const READ_ALL = /books|Letter|Timer|Bedtime|more\.ts|Piano|House|enwords|floors|little\//
for (const [rel, set] of Object.entries(strings)) {
  const silent = new Set(Object.entries(props[rel]).filter(([k]) => SILENT.has(k) && !READ_ALL.test(rel)).flatMap(([, v]) => [...v]))
  const group = rel.replace(/\/.*/, '') + '-text'
  for (const t of set) if (!/[□+=]/.test(t) && !silent.has(t) && !/^[^가-힣]*$/.test(t)) say(group, t)
}

// ---------- 3) 변수가 들어간 말 ----------
const { iGa, eulReul, ieyo, eunNeun, waGwa, nativeNum, countWord, hasBatchim } = ko
const of = (file, ...keys) => [...new Set(keys.flatMap((k) => [...(props[file]?.[k] ?? [])]))]
const upto = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const each = (list, fn) => list.flatMap(fn)
const eunNeunW = (w) => (hasBatchim(w) ? '은' : '는')
const eulReulN = (n) => ([2, 4, 5, 9].includes(n % 10) ? '를' : '을')

// 숫자 모험
for (const w of WORLDS) {
  say('math', `${w.name}! ${w.intro}`)
  for (const lv of LEVELS)
    for (let i = 0; i < 250; i++)
      for (const q of Q.makeRound(w, lv, [], 10)) {
        say('math', Q.storyText(q, true), Q.equationQuestion(q), `${Q.equationSpeech(q)}!`)
        const { a, b, c = 0 } = q
        if (q.op === 'carry') say('math', `${a} 더하기 ${10 - a}${eunNeun(10 - a)} 10, 남은 ${a + b - 10}${eunNeun(a + b - 10)}?`)
        if (q.op === 'borrow') say('math', `10 빼기 ${b}${eunNeun(b)} ${10 - b}, ${10 - b} 더하기 ${a - 10}${eunNeun(a - 10)}?`)
        if (q.op === 'three')
          say('math', `${a} 더하기 ${b}${eunNeun(b)} ${a + b}, 그다음 ${c}${eulReulN(c)} 더하면?`, `${a} 더하기 ${b}${eunNeun(b)} 10! 10 더하기 ${c}${eunNeun(c)}?`, `${a}${waGwa(a)} ${c}${iGa(c)} 만나면 10! 10 더하기 ${b}${eunNeun(b)}?`)
      }
}
say('math', upto(10, 18).map((n) => `낱개끼리 더하면 ${n}!`), [2, 5, 10].map((c) => `${c}씩 커져요. 앞의 수에 ${c}${eulReulN(c)} 더해 볼까?`))
say('math', each(upto(0, 10), (a) => each(upto(1, 5), (b) => [`공룡이 ${a}번 돌에 있어요. 앞으로 ${b}칸 뛰면 몇 번 돌에 갈까요?`, `뒤로 ${b}칸 뛰면 몇 번 돌에 갈까요?`])))
say('common', upto(0, 100).map((n) => [String(n), countWord(n), nativeNum(n), `${n}!`]))
say('common', upto(0, 20).map((d) => [`숫자 ${d}, ${countWord(d)}! 따라 써 볼까?`, `잘 썼어요! 숫자 ${d}!`]))

// 결과·가게·스티커
const levelNames = LEVELS.map((l) => levelSay(l.label, l.sub))
say('common', levelNames)
say('common', upto(1, 30).map((n) => `별을 ${n}개 모았어요.`), WORLDS.flatMap((w) => w.stickers).map((s) => [`새 스티커는 ${s.name}!`, s.name]), upto(1, 10).map((n) => [`보너스 별 ${nativeNum(n)} 개!`, `오늘 목표까지 ${nativeNum(n)} 판 남았어요.`]), levelNames.map((n) => [`와, ${n} 단계를 완성했어요!`, `다음은 ${n}에 도전해 볼까?`]))
const shop = Object.keys(props).filter((f) => /shop/i.test(f)).flatMap((f) => of(f, 'name'))
say('common', shop.map((n) => `와! ${n}${iGa(n)} 생겼어요!`), upto(1, 100).map((n) => [`별 ${n}개로 살까요?`, `별이 ${n}개 더 필요해요.`]))

// 한글·영어
const books = props['hangul/books.ts']
say('hangul-book', [...books.title].map((t) => `${t}. 그림책을 읽어 볼까요?`), [...books.ask].map((a) => `음, 다시 생각해 봐요. ${a}`))
// 쪽의 낱말을 누르면 그 낱말만 읽어요
say('hangul-book', [...books.text].flatMap((t) => t.split(' ').map((w) => w.replace(/[.!?,]/g, ''))))
for (const b of EN_BOOKS) {
  say('hangul-enbook', b.ko, `${b.ko} 영어 그림책을 읽어 볼까요?`, b.pages.map((p) => p.ko), b.qs.map((q) => [q.ask, `음, 다시 생각해 봐요. ${q.ask}`]))
  sayEn('hangul-enbook', b.title, b.pages.map((p) => [p.text, p.text.split(' ').map((w) => w.replace(/[.!?,]/g, ''))]), b.qs.map((q) => [q.answer.text]))
}
for (const t of EN_THEMES) {
  say('hangul-encard', t.title, t.words.map((w) => `${w[2]}!`))
  sayEn('hangul-encard', t.words.map((w) => w[0]))
}
for (const l of LETTERS) {
  const n = koName(l)
  sayEn('hangul-abc', l, ABC_WORDS[l][0])
  const [en, , word] = ABC_WORDS[l]
  say('hangul-abc', `${word}${eunNeunW(word)} 영어로 ${en}!`, `${word}${eunNeunW(word)} 영어로 ${en}.`)
  say('hangul-abc', `${ABC_WORDS[l][2]}!`, `${n}!`, `이건 ${n}${ieyo(n)}. ${n}${eulReul(n)} 찾아요.`, `${n}부터 태워요.`, `큰 글자 ${n}! 따라 써 볼까?`, `작은 글자 ${n}! 따라 써 볼까?`, `잘 썼어요! ${n}! ${ABC_WORDS[l][2]}, ${ABC_WORDS[l][0]}!`)
}
const syllables = new Set([...WORDS.map((w) => w.word), ...DINOS.map((d) => d.name), ...floors.TOWERS.ko.stages.flatMap((s) => s.targets)].flatMap((w) => [...w]))
for (const c of 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ') for (const v of 'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ') syllables.add(compose(c, v))
say('hangul-tower', '잘 듣고 찾아요.')
say('hangul-tower', [...syllables].map((c) => [c, `이건 ${c}.`, `이건 ${c}${ieyo(c)}.`, `${c}${eulReul(c)} 찾아요.`]))
for (const t of Object.values(floors.TOWERS)) {
  for (let f = 1; f <= floors.TOP; f++) {
    const target = floors.targetOf(t, f)
    const enemy = floors.enemyAt(f).name
    say('hangul-tower', `${f}층! ${floors.stageOf(t, f).title}! ${enemy}${iGa(enemy)} 나타났어요!`, `${enemy}${eulReul(enemy)} 물리쳤어요!`, `지금 ${f}층이에요.`)
    if (t.lang === 'en') sayEn('hangul-tower', target)
    else say('hangul-tower', `${target}! ${target}${eulReul(target)} 찾아요.`)
    if (t.lang === 'ko') for (let i = 0; i < 400; i++) say('hangul-tower', floors.towerChoices(t, f).map((c) => `이건 ${c}${ieyo(c)}.`))
  }
  say('hangul-tower', t.cards.map((c) => `새 카드를 받았어요! ${c.name}! ${c.text}`), `${t.title} 꼭대기까지 다 올랐어요!`, `${t.title}!`)
  sayEn('hangul-tower', t.cards.map((c) => c.en && `${c.en}!`))
}
say('hangul-dino', DINOS.map((d) => `${d.name}! ${d.fact}`), ['첫', ...upto(2, 8).map(nativeNum)].map((n) => `${n} 번째 글자,`))
for (const { word: w } of WORDS) {
  say('hangul-word', `오늘의 낱말, ${w}!`, `오늘의 낱말은 ${w}${ieyo(w)}.`, `${w}${eulReul(w)} 써 봐요.`, `${w}${eulReul(w)} 찾아요.`, ['첫', '둘째', '셋째', '넷째', '가운데', '끝', '마지막', '첫 번째', '두 번째', '세 번째'].map((x) => `${w}의 ${x} 글자를 찾아요.`))
}
say('hangul-word', upto(1, 120).map((n) => `낱말 상자에 ${n}개 모았어요.`))
// 따라 쓰기, 문장 만들기, 받아쓰기, 이야기 순서는 문제 만들기를 그대로 불러요
const { hangulTraceItems, abcTraceItems } = await load('hangul/write.tsx')
for (let i = 0; i < 400; i++) say('hangul-write', [...hangulTraceItems({}), ...abcTraceItems({})].map((x) => [x.say, x.doneSay]))
const { arrangeRound } = await load('hangul/extra.ts')
const { makeDictationRound, storyRound } = await load('hangul/more.ts')
const ORD = ['첫', '둘째', '셋째', '넷째', '두', '세', '네', '다섯']
for (let i = 0; i < 200; i++) {
  for (const words of arrangeRound(10)) {
    const list = Array.isArray(words) ? words : words.words
    say('hangul-arrange', `${list.join(' ')}.`, list, list.map((t) => `이건 ${t}.`))
  }
  for (const w of makeDictationRound(10)) say('hangul-dictation', JSON.stringify(w).match(/[가-힣]+/g))
  for (const st of storyRound(10)) say('hangul-story', st.intro ?? `${st.title} 이야기! 그림을 일어난 차례대로 놓아요.`, st.steps.map((x) => `${x.say}.`), `${st.steps.map((x) => x.say).join(', ')}.`)
}
say('hangul-story', '무엇이 가장 먼저일까?', '무엇이 그다음일까?', '그다음은 무엇일까?')
say('hangul-arrange', ORD.map((o) => [`${o} 번째 낱말은 무엇일까?`, `${o} 낱말은 무엇일까?`]), '마지막 낱말은 무엇일까?')

// 놀이터
const pics = (f) => of(f, 'name')
const thinkPics = [...new Set(['think/Sliding.tsx', 'think/Mirror.tsx', 'think/Tangram.tsx', 'think/shapeArt.ts', 'little/pictures.ts'].flatMap(pics))]
say('think-play', thinkPics.map((n) => [`${n} 그림이 섞였어요.`, `이번엔 ${n}!`, `${n}${iGa(n)} 다 맞춰졌어요!`, `거울처럼 똑같은 ${n}!`, `${n}${iGa(n)} 완성됐어요!`, `${n} 완성!`]))
say('think-play', pics('think/SpotDiff.tsx').map((n) => `${n} 그림이에요.`), upto(1, 10).map((n) => [`두 그림에서 다른 곳 ${nativeNum(n)} 군데를 찾아요!`, `찾았다! ${nativeNum(n)} 군데 남았어요.`]))
say('think-play', [...strings['think/Sudoku.tsx']].filter((n) => n.length < 7).map((n) => [n, ...['가로줄에', '세로줄에', '굵은 네모 칸에'].map((x) => `${x} 벌써 ${n}${iGa(n)} 있어요.`)]))
say('think-play', of('think/Rhythm.tsx', 'name').map((n) => [`${n}${iGa(n)} 북을 쳐요!`, `${n}${iGa(n)} 쳐요.`]), upto(2, 5).map((n) => [`${nativeNum(n)} 번째 노래!`, `${nativeNum(n)} 번째 길!`]), upto(2, 14).map((n) => [`이번에는 ${nativeNum(n)} 걸음이면 갈 수 있어요.`, `${n}개를 모두 기억했어요!`]))
say('think-play', [9, 10, 12, 15, 16, 20, 25, 30].map((n) => [`1부터 ${n}까지 차례로 눌러요.`]), upto(1, 30).map((n) => `${n}번을 찾아요.`), each([9, 10, 12, 15, 16, 20, 25], (n) => upto(5, 90).map((s) => `${n}까지 ${s}초 만에 다 눌렀어요!`)))
say('think-play', upto(1, 6).map((n) => [`부엉이는 ${countWord(n)}!`, `반짝이는 칸을 하나씩 눌러서 ${nativeNum(n)} 칸 가요.`, `${nativeNum(n)} 칸 앞으로!`, `${nativeNum(n)} 칸 뒤로!`]), of('think/DiceRoad.tsx', 'name').map((n) => [n, `부엉이는 ${n}!`, `부엉이가 ${n}!`]))
say('think-play', upto(5, 10).map((g) => [`물고기 수를 더해서 꼭 ${g}${eunNeun(g)} 만들어요.`, `이번에는 ${g} 만들기!`, `${g}보다 많아졌어요.`, upto(1, 9).map((n) => [`${g}까지 ${n} 더!`])]), upto(1, 19).map((n) => [`앗, ${n}!`, `지금 ${n}.`, `${n} 더 있어야 하는데,`]))
const addUp = (list, sum) => {
  if (list.length > 1 && sum >= 5) say('think-play', `${list.join(' 더하기 ')}${eunNeun(list.at(-1))} ${sum}!`)
  if (list.length < 3) upto(1, 9).forEach((n) => sum + n <= 10 && addUp([...list, n], sum + n))
}
addUp([], 0)
say('think-play', upto(3, 8).map((n) => [`꼭짓점이 ${nativeNum(n)} 개예요.`, `꼭짓점이 ${nativeNum(n)} 개, 변도 ${nativeNum(n)} 개예요.`]), of('think/Geoboard.tsx', 'short').map((s) => `${s} 완성!`), [...strings['think/Tangram.tsx']].filter((n) => n.length < 8).map((n) => `반짝이는 자리는 ${n} 모양이에요.`))
const won = (n) => (n >= 10000 ? String(n) : String(n))
const { sayWon } = await load('think/Market.tsx').catch(() => ({}))
const W = sayWon ?? ((n) => `${won(n)} 원`)
const goods = of('think/Market.tsx', 'name')
say('think-market', upto(1, 70).map((k) => k * 10).concat(upto(8, 30).map((k) => k * 100)).map((v) => [W(v), `${W(v)}이에요.`, `동전을 눌러 ${W(v)}을 내요.`, `${W(v)}을 내면, 거스름돈은 얼마일까?`, `${W(v)} 딱 맞게 냈어요.`, `${W(v)}을 냈어요.`, `거스름돈은 ${W(v)}이에요.`, `${W(v)}!`, `${W(v)}에서 ${W(v)}을 빼면 ${W(v)}!`, `${W(v)}에서 ${W(v)}을 빼 봐요.`]), goods.map((g) => [`${g}${eulReul(g)} 샀어요!`]))
say('think-market', goods.map((g) => `${g}${eunNeunW(g)} ${W(50)}이에요.`))
say('think-play', '먼저 놓아 볼까?', upto(10, 99).map((n) => `${n}하고, ${n}`))
say('think-play', each(upto(0, 5), (a) => upto(0, 5).map((b) => [`${a} 대 ${b}!`])), upto(0, 100).map((n) => `정답은 ${n}!`))
say('think-play', each(upto(1, 10), (a) => upto(1, 10).map((b) => [`${a} 더하기 ${b}${eunNeun(b)}?`, a >= b && `${a} 빼기 ${b}${eunNeun(b)}?`, `${a}하고 ${b} 중에 더 큰 수는?`])))

// 꼬마 놀이방
const L = [...new Set(Object.keys(props).filter((f) => f.startsWith('little/')).flatMap((f) => of(f, 'name', 'animal')))].filter((n) => /^[가-힣 ]+$/.test(n))
const sounds = of('little/Quiz.tsx', 'sound')
say('little', L.map((n) => [`${n} 풍선을 눌러요!`, `${n} 풍선을 찾아볼까?`, `${n}${eulReul(n)} 찾아요!`, `${n}${eulReul(n)} 찾아볼까?`, `이건 ${n}${ieyo(n)}.`, `${n}${ieyo(n)}!`, ['가장 큰', '가장 작은'].map((w) => [`${w} ${n}${eulReul(n)} 눌러요!`, `${w} ${n}${eulReul(n)} 찾아요.`, `${w} ${n}${ieyo(n)}!`]), `그건 ${n}${iGa(n)} 아니에요.`, `${n}${iGa(n)} 혼자 달라요!`, `${n}${eunNeunW(n)} 두 번 나와요.`, `${n}${eunNeunW(n)} 무엇을 좋아할까?`, `${n}${iGa(n)} 몇 개일까?`, `${n} 퍼즐!`, `짠! ${n} 완성!`, `우와! ${n}${iGa(n)} 나왔어요!`, `${n} 색칠하기`, ['큰', '작은'].map((w) => [`${w} ${n}${eulReul(n)} 눌러요!`, `${w} ${n}${eulReul(n)} 찾아요.`]), upto(2, 6).map((k) => `${n}${eulReul(n)} ${countWord(k)} 찾아요!`)]))
say('little', sounds.map((s) => `${s}! 누구 소리일까? ${s}! 무슨 소리일까?`), of('little/Quiz.tsx', 'food').map((f) => `${f}! 냠냠, 맛있어요!`), ['더 많은', '더 적은', '많은', '적은'].map((w) => [`${w} 쪽을 눌러요!`, `${w} 쪽이에요!`, `${w} 쪽은 어디일까?`]), upto(1, 10).map((n) => [`${nativeNum(n)} 개!`, `이건 ${nativeNum(n)} 개예요.`, `${n}개 더 모으면 트로피를 받아요.`]), upto(3, 20).map((n) => [`1부터 ${n}까지 차례로 점을 눌러요.`, `${n}번 점을 찾아요.`]), upto(1, 5).map((n) => `${n}번 점을 찾아요.`))
say('little', of('little/Maze.tsx', 'say').map((s) => `${s}.`), of('little/Piano.tsx', 'title').map((s) => [`${s}!`, `${s}${eulReul(s)} 다 쳤어요!`]))

// 우리 집
const seeds = of('house/data.ts', 'name')
say('house', seeds.map((n) => [`와! ${n} 열매가 열렸어요!`, `와! ${n}${iGa(n)} 활짝 피었어요!`, `${n} 씨앗을 흙에 쏙 심었어요!`, ['꽃', '열매', '나무'].map((w) => `${n} ${w}${eulReul(w)} 꽃밭에 옮겨 심었어요.`)]))
say('house', of('house/data.ts', 'text', 'name').map((t) => [`${t}!`, `${t} 잘했어요!`]), of('house/data.ts', 'title').map((t) => `${t} 시작!`), [...strings['house/Letter.tsx']].filter((n) => n.length < 8).map((n) => [`${n}에게!`, `${n}께!`]), [...books.title].map((t) => `${t}.`))

// ---------- 내보내기 ----------
/** 여러 놀이에 두루 나오는 마디는 common으로 */
const out = [...units.values()].map((x) => {
  const gs = Object.entries(x.groups).sort((a, b) => b[1] - a[1])
  const text = Object.entries(x.text).sort((a, b) => b[1] - a[1])[0][0]
  return { lang: x.lang, key: x.key, text: x.lang === 'ko' ? readNumbers(text) : text, group: gs.length >= 3 ? 'common' : gs[0][0], n: x.n }
})
writeFileSync(process.argv[2], JSON.stringify(out))
console.log(`마디 ${out.length}개, 글자 ${out.reduce((s, x) => s + x.key.length, 0)}자`)
const by = {}
for (const x of out) by[x.group] = (by[x.group] ?? 0) + 1
console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join('  '))
