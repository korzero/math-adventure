// 한글 글자 나누기·만들기와 낱말 목록

const BASE = 0xac00
export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
export const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ']

/** 자음 이름 (소리 내어 읽을 때) */
export const CONSONANT_NAME: Record<string, string> = {
  ㄱ: '기역', ㄴ: '니은', ㄷ: '디귿', ㄹ: '리을', ㅁ: '미음', ㅂ: '비읍', ㅅ: '시옷',
  ㅇ: '이응', ㅈ: '지읒', ㅊ: '치읓', ㅋ: '키읔', ㅌ: '티읕', ㅍ: '피읖', ㅎ: '히읗',
  ㄲ: '쌍기역', ㄸ: '쌍디귿', ㅃ: '쌍비읍', ㅆ: '쌍시옷', ㅉ: '쌍지읒',
}

/** 받침 놀이에 쓰는 받침(종성 번호 → 자음) */
export const JONG: Record<number, string> = { 1: 'ㄱ', 4: 'ㄴ', 8: 'ㄹ', 16: 'ㅁ', 17: 'ㅂ', 19: 'ㅅ', 21: 'ㅇ' }

/** 글자 만들기에 쓰는 쉬운 자음과 모음 */
export const EASY_CONSONANTS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
export const EASY_VOWELS = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ']
/** 모음은 이응을 붙여 읽습니다: ㅏ → 아 */
export const vowelSound = (v: string) => compose('ㅇ', v)

export function decompose(ch: string): { cho: string; jung: string; jong: number } | null {
  const code = ch.charCodeAt(0) - BASE
  if (code < 0 || code > 11171) return null
  return { cho: CHO[Math.floor(code / 588)], jung: JUNG[Math.floor((code % 588) / 28)], jong: code % 28 }
}

export function compose(cho: string, jung: string, jong = 0): string {
  return String.fromCharCode(BASE + CHO.indexOf(cho) * 588 + JUNG.indexOf(jung) * 28 + jong)
}

export const initialOf = (word: string) => decompose(word[0])?.cho ?? ''

/** '기역으로', '리을로' */
export function euro(word: string): string {
  const d = decompose(word[word.length - 1])
  return d && d.jong !== 0 && d.jong !== 8 ? '으로' : '로'
}

export interface Word {
  word: string
  emoji: string
}

// 그림으로 알아보기 쉬운 낱말 (띄어쓰기 없는 낱말만)
export const WORDS: Word[] = [
  { word: '강아지', emoji: '🐶' }, { word: '고양이', emoji: '🐱' }, { word: '토끼', emoji: '🐰' },
  { word: '사자', emoji: '🦁' }, { word: '호랑이', emoji: '🐯' }, { word: '기린', emoji: '🦒' },
  { word: '코끼리', emoji: '🐘' }, { word: '돼지', emoji: '🐷' }, { word: '오리', emoji: '🦆' },
  { word: '거북이', emoji: '🐢' }, { word: '나비', emoji: '🦋' }, { word: '개구리', emoji: '🐸' },
  { word: '여우', emoji: '🦊' }, { word: '곰', emoji: '🐻' }, { word: '원숭이', emoji: '🐵' },
  { word: '펭귄', emoji: '🐧' }, { word: '공룡', emoji: '🦖' }, { word: '고래', emoji: '🐳' },
  { word: '문어', emoji: '🐙' }, { word: '하마', emoji: '🦛' }, { word: '개미', emoji: '🐜' },
  { word: '바나나', emoji: '🍌' }, { word: '사과', emoji: '🍎' }, { word: '포도', emoji: '🍇' },
  { word: '딸기', emoji: '🍓' }, { word: '수박', emoji: '🍉' }, { word: '우유', emoji: '🥛' },
  { word: '토마토', emoji: '🍅' }, { word: '오이', emoji: '🥒' }, { word: '당근', emoji: '🥕' },
  { word: '피자', emoji: '🍕' }, { word: '사탕', emoji: '🍬' }, { word: '나무', emoji: '🌳' },
  { word: '구름', emoji: '☁️' }, { word: '우산', emoji: '☂️' }, { word: '자동차', emoji: '🚗' },
  { word: '버스', emoji: '🚌' }, { word: '기차', emoji: '🚂' }, { word: '비행기', emoji: '✈️' },
  { word: '로켓', emoji: '🚀' }, { word: '자전거', emoji: '🚲' }, { word: '시계', emoji: '⏰' },
  { word: '가방', emoji: '🎒' }, { word: '모자', emoji: '🧢' }, { word: '해', emoji: '☀️' },
  { word: '별', emoji: '⭐' }, { word: '달', emoji: '🌙' }, { word: '꽃', emoji: '🌸' },
  { word: '배', emoji: '⛵' }, { word: '소', emoji: '🐮' }, { word: '양', emoji: '🐑' },
  { word: '치즈', emoji: '🧀' }, { word: '케이크', emoji: '🍰' }, { word: '라면', emoji: '🍜' },
  { word: '도넛', emoji: '🍩' }, { word: '고슴도치', emoji: '🦔' }, { word: '부엉이', emoji: '🦉' },
  { word: '파도', emoji: '🌊' }, { word: '무지개', emoji: '🌈' }, { word: '선물', emoji: '🎁' },
]

// 받침 하나 있는 한 글자 낱말 (받침 놀이)
export const BATCHIM_WORDS: Word[] = [
  { word: '곰', emoji: '🐻' }, { word: '달', emoji: '🌙' }, { word: '별', emoji: '⭐' },
  { word: '손', emoji: '✋' }, { word: '문', emoji: '🚪' }, { word: '공', emoji: '⚽' },
  { word: '집', emoji: '🏠' }, { word: '밥', emoji: '🍚' }, { word: '말', emoji: '🐴' },
  { word: '눈', emoji: '👀' }, { word: '귤', emoji: '🍊' }, { word: '발', emoji: '🦶' },
  { word: '산', emoji: '⛰️' }, { word: '섬', emoji: '🏝️' }, { word: '물', emoji: '💧' },
  { word: '불', emoji: '🔥' }, { word: '빵', emoji: '🍞' }, { word: '책', emoji: '📚' },
  { word: '양', emoji: '🐑' }, { word: '국', emoji: '🍲' }, { word: '떡', emoji: '🍡' },
  { word: '컵', emoji: '🥤' }, { word: '콩', emoji: '🫘' }, { word: '옷', emoji: '👕' },
  { word: '꿀', emoji: '🍯' }, { word: '붓', emoji: '🖌️' },
]

/** 예사소리·된소리·거센소리 묶음 (ㄱ·ㄲ·ㅋ): 쌍자음 놀이에서 서로 보기로 내요 */
export const SOUND_TRIADS = [['ㄱ', 'ㄲ', 'ㅋ'], ['ㄷ', 'ㄸ', 'ㅌ'], ['ㅂ', 'ㅃ', 'ㅍ'], ['ㅈ', 'ㅉ', 'ㅊ'], ['ㅅ', 'ㅆ', 'ㅈ']]

/** 짧은 문장 읽기: 누가 + 무엇을 해요 */
export const SENT_WHO: Word[] = [
  { word: '강아지', emoji: '🐶' }, { word: '고양이', emoji: '🐱' }, { word: '토끼', emoji: '🐰' },
  { word: '아기', emoji: '👶' }, { word: '곰', emoji: '🐻' }, { word: '오리', emoji: '🦆' },
]
/** say: 문장 끝, adj: 꾸미는 말(자는 강아지) */
export const SENT_DO: { say: string; adj: string; emoji: string }[] = [
  { say: '자요', adj: '자는', emoji: '💤' },
  { say: '밥을 먹어요', adj: '밥 먹는', emoji: '🍚' },
  { say: '공을 차요', adj: '공 차는', emoji: '⚽' },
  { say: '노래해요', adj: '노래하는', emoji: '🎵' },
  { say: '목욕해요', adj: '목욕하는', emoji: '🛁' },
  { say: '책을 읽어요', adj: '책 읽는', emoji: '📖' },
]

// 반대말 짝 (그림으로 뜻을 떠올릴 수 있는 것)
export const OPPOSITES: [Word, Word][] = [
  [{ word: '크다', emoji: '🐘' }, { word: '작다', emoji: '🐭' }],
  [{ word: '빠르다', emoji: '🐇' }, { word: '느리다', emoji: '🐢' }],
  [{ word: '덥다', emoji: '🥵' }, { word: '춥다', emoji: '🥶' }],
  [{ word: '웃다', emoji: '😄' }, { word: '울다', emoji: '😭' }],
  [{ word: '낮', emoji: '☀️' }, { word: '밤', emoji: '🌙' }],
  [{ word: '위', emoji: '⬆️' }, { word: '아래', emoji: '⬇️' }],
  [{ word: '많다', emoji: '🍎🍎🍎' }, { word: '적다', emoji: '🍎' }],
  [{ word: '길다', emoji: '🐍' }, { word: '짧다', emoji: '🐛' }],
  [{ word: '높다', emoji: '🏔️' }, { word: '낮다', emoji: '🏠' }],
  [{ word: '뜨겁다', emoji: '🔥' }, { word: '차갑다', emoji: '🧊' }],
  [{ word: '열다', emoji: '📖' }, { word: '닫다', emoji: '📕' }],
  [{ word: '자다', emoji: '😴' }, { word: '깨다', emoji: '⏰' }],
  [{ word: '밝다', emoji: '💡' }, { word: '어둡다', emoji: '🌑' }],
  [{ word: '무겁다', emoji: '🏋️' }, { word: '가볍다', emoji: '🪶' }],
  [{ word: '앞', emoji: '👉' }, { word: '뒤', emoji: '👈' }],
  [{ word: '들어가다', emoji: '🚪' }, { word: '나오다', emoji: '🏃' }],
]
