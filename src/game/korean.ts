// 숫자 읽기와 조사

const NATIVE_1 = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']
const COUNT_1 = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉']

const NATIVE_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔']

/** 단위 앞에 붙는 고유어 수: 한(개), 열세(개), 스무(개), 서른두(개) */
export function nativeNum(n: number): string {
  if (n === 0) return '영'
  if (n === 20) return '스무'
  if (n >= 100) return String(n)
  return NATIVE_TENS[Math.floor(n / 10)] + NATIVE_1[n % 10]
}

/** 셀 때 쓰는 말: 하나, 둘 … 열하나 … 스물 … 서른둘 */
export function countWord(n: number): string {
  if (n >= 100 || n <= 0) return String(n)
  return NATIVE_TENS[Math.floor(n / 10)] + COUNT_1[n % 10]
}

/** 한글 단어의 마지막 글자에 받침이 있는지 */
export function hasBatchim(word: string): boolean {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}

/** 한자어로 읽은 숫자(이, 사, 오, 구 …)가 모음으로 끝나는지 */
const numVowelEnd = (n: number) => [2, 4, 5, 9].includes(n % 10)

export const iGa = (w: string | number) => (typeof w === 'number' ? (numVowelEnd(w) ? '가' : '이') : hasBatchim(w) ? '이' : '가')
export const eunNeun = (n: number) => (numVowelEnd(n) ? '는' : '은')
export const waGwa = (n: number) => (numVowelEnd(n) ? '와' : '과')
/** 낱말 뒤 '와/과': 사과와, 곰과 */
export const waGwaW = (w: string) => (hasBatchim(w) ? '과' : '와')
export const eulReul = (w: string) => (hasBatchim(w) ? '을' : '를')
/** 받침이 있으면 '이에요'(별이에요), 없으면 '예요'(강아지예요) */
export const ieyo = (w: string) => (hasBatchim(w) ? '이에요' : '예요')
