// 파일 없이 Web Audio로 만드는 효과음
let ctx: AudioContext | null = null

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  if (!ctx) return
  const t = ctx.currentTime + start
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

export const sfx = {
  tap: () => tone(660, 0, 0.12, 'triangle', 0.15, 990),
  pop: () => tone(520, 0, 0.1, 'sine', 0.2, 1040),
  correct: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.2)),
  wrong: () => tone(330, 0, 0.35, 'sine', 0.15, 220),
  /** 순서 기억하기의 버튼 소리 */
  note: (freq: number) => tone(freq, 0, 0.45, 'triangle', 0.2),
  whoosh: () => tone(900, 0, 0.4, 'sawtooth', 0.04, 200),
  fanfare: () =>
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, i === 5 ? 0.6 : 0.2, 'square', 0.08)),
}
