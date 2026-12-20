// 읽을 말을 짧은 마디로 나눠요. 목소리 파일을 만들 때(scripts/voice)와 틀 때가 똑같이 나눠야 해요.

export interface Unit {
  /** 목소리 파일을 찾는 이름. 문장 부호를 빼되 묻는 말은 ?, 뒷말로 이어지는 조각은 ~를 남겨요 */
  key: string
  /** 합성할 때 읽힐 말 */
  text: string
  raw: string
  /** 뒤에 쉬는 길이(초) */
  gap: number
}

const clean = (s: string) =>
  s
    .replace(/\p{Extended_Pictographic}|\u200d|\ufe0f|['"‘’“”「」]/gu, '')
    .replace(/…/g, '.')
    .replace(/[·~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const NUM = '(?:\\d+|(?:열|스물|서른|마흔|쉰|예순|일흔|여든|아흔)?(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)|열|스무|서른|마흔|쉰|예순|일흔|여든|아흔)'
/** 열하나가 넘는 우리말 수: 이야기 문제에서 따로 떼야 같은 조각을 여러 문제에 쓸 수 있어요 */
const BIG = '(?:(?:열|스물|서른|마흔|쉰|예순|일흔|여든|아흔)(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉)|스무|서른|마흔|쉰|예순|일흔|여든|아흔)'

/** 수가 많이 바뀌는 말은 뜻이 끊기는 곳에서 한 번 더 나눠요: '45 더하기 / 7은 / 52', '공룡이 / 열두 마리가 / 놀고 있어요' */
const SOFT = [
  /(?<=\d (?:더하기|빼기|곱하기)) (?=\d)/,
  /(?<=\d(?:은|는|하고|까지|와|과)) (?=\d)/,
  /(?<=수는) (?=\d)/,
  /(?<=[은는]|원에서) (?=\d+ 원)/,
  new RegExp(`(?<=중에서|개하고) (?=${NUM} )`),
  new RegExp(`(?<=^|\\s)(?=${BIG} [가-힣]+(?: |$))`),
  new RegExp(`(?<=(?:^|\\s)${BIG} [가-힣]+) (?=[가-힣])`),
]

function soft(text: string): string[] {
  let out = [text]
  for (const re of SOFT) out = out.flatMap((t) => t.split(re))
  return out.map((t) => t.trim()).filter(Boolean)
}

function split(text: string, keep: RegExp, parts: (t: string) => string[]): Unit[] {
  const out: Unit[] = []
  for (const sentence of text.split(/(?<=[.!?,…:])\s+/)) {
    const list = parts(clean(sentence))
    list.forEach((raw, i) => {
      const body = raw.replace(/^[\s.,!?:]+|[\s.,!?:]+$/g, '')
      if (!keep.test(body)) return
      if (i < list.length - 1) {
        out.push({ key: `${body}~`, text: `${body},`, raw, gap: 0.02 })
        return
      }
      const end = /\?$/.test(raw) ? '?' : /!$/.test(raw) ? '!' : ''
      out.push({ key: end === '?' ? `${body}?` : body, text: body + (end || '.'), raw, gap: /[,:]$/.test(raw) ? 0.09 : 0.22 })
    })
  }
  return out
}

export const splitKo = (text: string) => split(text, /[가-힣ㄱ-ㅣ0-9A-Za-z]/, soft)
export const splitEn = (text: string) => split(text, /[A-Za-z0-9]/, (t) => [t])
