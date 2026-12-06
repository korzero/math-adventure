const synth: SpeechSynthesis | null = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
let voice: SpeechSynthesisVoice | null = null

function pickVoice() {
  if (!synth) return
  const ko = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ko'))
  voice = ko.find((v) => /yuna|유나/i.test(v.name)) ?? ko[0] ?? null
}

if (synth) {
  pickVoice()
  synth.addEventListener?.('voiceschanged', pickVoice)
}

export function speak(text: string, rate = 0.95) {
  if (!synth) return
  if (!voice) pickVoice()
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ko-KR'
  if (voice) u.voice = voice
  u.rate = rate
  u.pitch = 1.15
  synth.speak(u)
}

export function stopSpeaking() {
  synth?.cancel()
}
