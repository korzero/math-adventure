const synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let voice: SpeechSynthesisVoice | null = null
let preferred = '' // 보호자가 고른 목소리(voiceURI). 비어 있으면 기기 설정의 목소리를 그대로 씁니다.
let rateScale = 1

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

/** 보호자 설정: 목소리 고르기 (''이면 기기 설정 그대로) */
export function setVoicePreference(uri: string) {
  preferred = uri
  pickVoice()
}

/** 목록이 늦게 채워지는 기기를 위해 */
export function onVoicesChanged(cb: () => void): () => void {
  if (!synth?.addEventListener) return () => {}
  synth.addEventListener('voiceschanged', cb)
  return () => synth.removeEventListener('voiceschanged', cb)
}

if (synth) synth.addEventListener?.('voiceschanged', pickVoice)

export function speak(text: string, rate = 0.95, with_?: SpeechSynthesisVoice | null, onEnd?: () => void) {
  if (!synth) {
    onEnd?.()
    return
  }
  if (preferred && !voice) pickVoice()
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ko-KR'
  const v = with_ === undefined ? voice : with_
  if (v) u.voice = v
  u.rate = rate * rateScale
  // 음높이를 많이 올리면 기계음처럼 들려서 살짝만
  u.pitch = 1.05
  if (onEnd) u.onend = () => onEnd()
  synth.speak(u)
}

/** 다 읽으면 onEnd를 불러요 (잠자리 그림책의 저절로 넘기기) */
export const speakThen = (text: string, onEnd: () => void, rate = 0.9) => speak(text, rate, undefined, onEnd)

/** 영어 목소리 (알파벳 놀이). 기기에 영어 목소리가 없으면 기본 목소리로 */
function englishVoice(): SpeechSynthesisVoice | null {
  const list = synth ? synth.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('en')) : []
  return list.find((v) => /en-us/i.test(v.lang.replace('_', '-')) && voiceQuality(v)) ?? list.find((v) => /en-us/i.test(v.lang.replace('_', '-'))) ?? list[0] ?? null
}

/** 영어 한마디를 읽고, 이어서 한국어 설명을 읽어요 */
export function speakEn(en: string, then?: string) {
  if (!synth) return
  synth.cancel()
  const u = new SpeechSynthesisUtterance(en)
  u.lang = 'en-US'
  const v = englishVoice()
  if (v) u.voice = v
  u.rate = 0.8 * rateScale
  synth.speak(u)
  if (then) {
    const k = new SpeechSynthesisUtterance(then)
    k.lang = 'ko-KR'
    if (voice) k.voice = voice
    k.rate = 0.95 * rateScale
    k.pitch = 1.05
    synth.speak(k)
  }
}

export function stopSpeaking() {
  synth?.cancel()
}
