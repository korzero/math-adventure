import { hasClip, loadIndex, play, prepare, stopClips, unlockClips, type Lang } from './clips'
import { splitEn, splitKo } from './voiceText'

const synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let voice: SpeechSynthesisVoice | null = null
let preferred = '' // 보호자가 고른 목소리(voiceURI). 비어 있으면 기기 설정의 목소리를 그대로 씁니다.
let rateScale = 1
let useClips = false

/** 보호자 설정: 천천히 말하기 */
export function setSlowSpeech(slow: boolean) {
  rateScale = slow ? 0.8 : 1
}

/** 이 기기에서 쓸 수 있는 한국어 목소리 */
export function koreanVoices(): SpeechSynthesisVoice[] {
  return synth ? synth.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ko')) : []
}

/** 고음질(향상됨·프리미엄) 목소리인지: 이름이나 voiceURI로 짐작합니다 */
export function voiceQuality(v: SpeechSynthesisVoice): 'premium' | 'enhanced' | '' {
  const s = `${v.voiceURI} ${v.name}`.toLowerCase()
  if (/premium|프리미엄/.test(s)) return 'premium'
  if (/enhanced|향상|고품질|고음질/.test(s)) return 'enhanced'
  return ''
}

function pickVoice() {
  // 고른 목소리가 없으면 voice를 비워 두어 기기 설정(음성 콘텐츠)에서 고른 목소리로 읽게 합니다
  voice = preferred ? (koreanVoices().find((v) => v.voiceURI === preferred) ?? null) : null
}

/** 보호자 설정: F1 목소리를 쓸지, 안 쓰면 어느 기기 목소리로 읽을지 (''이면 기기 설정 그대로) */
export function setVoicePreference(uri: string, f1: boolean) {
  preferred = uri
  useClips = f1
  pickVoice()
  if (f1) {
    unlockClips()
    void loadIndex()
  }
}

/** 목록이 늦게 채워지는 기기를 위해 */
export function onVoicesChanged(cb: () => void): () => void {
  if (!synth?.addEventListener) return () => {}
  synth.addEventListener('voiceschanged', cb)
  return () => synth.removeEventListener('voiceschanged', cb)
}

if (synth) synth.addEventListener?.('voiceschanged', pickVoice)

// ---------- 읽기 ----------

interface Line {
  text: string
  lang: Lang
  rate?: number
}

/** 새로 말하거나 멈추면 늘어나요. 앞서 준비하던 말은 버려요 */
let turn = 0

function utter(line: Line, with_?: SpeechSynthesisVoice | null): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(line.text)
  if (line.lang === 'en') {
    u.lang = 'en-US'
    const v = englishVoice()
    if (v) u.voice = v
    u.rate = 0.8 * rateScale
    return u
  }
  if (preferred && !voice) pickVoice()
  u.lang = 'ko-KR'
  const v = with_ === undefined ? voice : with_
  if (v) u.voice = v
  u.rate = (line.rate ?? 0.95) * rateScale
  // 음높이를 많이 올리면 기계음처럼 들려서 살짝만
  u.pitch = 1.05
  return u
}

/** 기기 목소리로 읽기 */
function device(lines: Line[], onEnd?: () => void, with_?: SpeechSynthesisVoice | null) {
  if (!synth) return onEnd?.()
  synth.cancel()
  lines.forEach((line, i) => {
    const u = utter(line, with_)
    if (onEnd && i === lines.length - 1) u.onend = () => onEnd()
    synth.speak(u)
  })
}

/** F1 목소리로 읽기. 파일이 없는 마디(아이 이름 등)만 기기 목소리로 읽고 이어 가요 */
async function clips(lines: Line[], mine: number, onEnd?: () => void) {
  const alive = () => mine === turn
  await Promise.race([loadIndex(), new Promise((r) => setTimeout(r, WAIT))])
  const units = lines.flatMap((l) => (l.lang === 'ko' ? splitKo(l.text) : splitEn(l.text)).map((u) => ({ ...u, lang: l.lang, clip: hasClip(l.lang, u.key) })))
  const pieces = units.filter((u) => u.clip)
  const slow = 1 / rateScale
  const ready = pieces.length ? await prepare(pieces, slow, WAIT) : null
  if (!alive()) return
  if (!ready) return device(lines, () => alive() && onEnd?.())

  const runs: (typeof units)[] = []
  for (const u of units) {
    const prev = runs.at(-1)?.[0]
    // 기기 목소리는 한국어와 영어가 따로예요
    if (prev && prev.clip === u.clip && (u.clip || prev.lang === u.lang)) runs.at(-1)!.push(u)
    else runs.push([u])
  }
  let used = 0
  const next = (i: number) => {
    if (!alive()) return
    const run = runs[i]
    if (!run) return onEnd?.()
    if (run[0].clip) {
      const bufs = ready.slice(used, (used += run.length))
      // 소리가 시작되지 않으면 남은 말은 기기 목소리로
      const rest = () => {
        const left: Line[] = runs.slice(i).map((r) => ({ text: r.map((u) => u.raw).join(' '), lang: r[0].lang }))
        device(left, () => alive() && onEnd?.())
      }
      return play(bufs, run, slow, () => next(i + 1), () => alive() && rest())
    }
    // 기기가 끝났다고 알려 주지 않아도 이어 가요
    let moved = false
    const go = () => {
      if (moved) return
      moved = true
      clearTimeout(timer)
      next(i + 1)
    }
    const text = run.map((u) => u.raw).join(' ')
    const timer = setTimeout(go, 900 + (text.length * 260) / rateScale)
    if (synth) device([{ text, lang: run[0].lang }], go)
    else go()
  }
  next(0)
}

/** 목소리 파일을 기다리는 시간. 넘으면 기기 목소리로 읽어요 */
const WAIT = 1800

function say(lines: Line[], onEnd?: () => void) {
  stopSpeaking()
  if (useClips) void clips(lines, turn, onEnd)
  else device(lines, onEnd)
}

/** with_를 주면 그 기기 목소리로 읽어요 (목소리 고르기에서 들어 보기) */
export function speak(text: string, rate = 0.95, with_?: SpeechSynthesisVoice | null, onEnd?: () => void) {
  const line: Line = { text, lang: 'ko', rate }
  if (with_ === undefined) return say([line], onEnd)
  stopSpeaking()
  device([line], onEnd, with_)
}

/** 다 읽으면 onEnd를 불러요 (잠자리 그림책의 저절로 넘기기) */
export const speakThen = (text: string, onEnd: () => void, rate = 0.9) => speak(text, rate, undefined, onEnd)

/** 영어 목소리. 기기에 영어 목소리가 없으면 기본 목소리로 */
function englishVoice(): SpeechSynthesisVoice | null {
  const list = synth ? synth.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en')) : []
  return list.find((v) => /en-us/i.test(v.lang.replace('_', '-')) && voiceQuality(v)) ?? list.find((v) => /en-us/i.test(v.lang.replace('_', '-'))) ?? list[0] ?? null
}

/** 영어 한마디를 읽고, 이어서 한국어 설명을 읽어요 */
export function speakEn(en: string, then?: string) {
  say([{ text: en, lang: 'en' }, ...(then ? [{ text: then, lang: 'ko' as const }] : [])])
}

/** 한국어로 말한 뒤 영어를 다시 들려줘요 (틀렸을 때) */
export function speakThenEn(text: string, en: string) {
  say([{ text, lang: 'ko' }, { text: en, lang: 'en' }])
}

export function stopSpeaking() {
  turn++
  stopClips()
  synth?.cancel()
}

// 아이패드는 화면을 누를 때 한 번 소리를 내 두어야 나중에도 F1과 기기 목소리(이름 읽기)를 쓸 수 있어요
let primed = false
document.addEventListener(
  'click',
  () => {
    if (!useClips) return
    unlockClips()
    if (!synth || primed || synth.speaking) return
    primed = true
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    synth.speak(u)
  },
  { capture: true },
)
