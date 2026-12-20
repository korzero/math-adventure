// 숫자를 소리 나는 대로 풀어 써요. 합성기가 '3마리'를 '삼 마리'로 읽지 않게
const D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
export function sino(n) {
  if (n === 0) return '영'
  let out = ''
  const man = Math.floor(n / 10000)
  if (man) out += (man > 1 ? sino(man) : '') + '만'
  for (const [u, w] of [[1000, '천'], [100, '백'], [10, '십']]) {
    const d = Math.floor((n % (u * 10)) / u)
    if (d) out += (d > 1 ? D[d] : '') + w
  }
  return out + D[n % 10]
}
const T = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔']
const O = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉']
const native = (n) => (n === 20 ? '스무' : T[Math.floor(n / 10)] + O[n % 10])
const COUNTER = '개월|번째|글자|시간|군데|걸음|조각|송이|그루|자루|켤레|마리|개|칸|살|명|장|권|대|판|줄|시|잔|병|벌|곳|쪽지'

export function readNumbers(text) {
  return text
    .replace(/6월/g, '유월')
    .replace(/10월/g, '시월')
    .replace(new RegExp(`(\\d+)(${COUNTER})(?![가-힣]*월)`, 'g'), (m, n, c) => (c === '개월' || +n >= 100 || +n === 0 ? `${sino(+n)} ${c}` : `${native(+n)} ${c}`))
    .replace(/(\d+)(?=(층|번|초|분|점|원|등|호|일(?!까)|월|년))/g, (m, n) => `${sino(+n)}${/\d/.test(m) ? ' ' : ''}`)
    .replace(/\d+/g, (n) => sino(+n))
    .replace(/ +/g, ' ')
}
