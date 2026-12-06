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
