import { hasBatchim } from './korean'

export const PRAISE = ['딩동댕! 정답이에요!', '와, 최고예요!', '정말 잘했어요!', '맞았어요! 대단해요!', '우와, 천재다!']
export const ENCOURAGE = ['괜찮아, 다시 세어 볼까?', '한 번 더 해 보자!', '그림을 하나씩 눌러서 세어 봐!']

/** 보호자 화면에서 넣은 아이 이름 (비어 있으면 이름 없이 칭찬) */
let childName = ''
export const setChildName = (name: string) => {
  childName = name.replace(/[ㄱ-ㅣ]/g, '').trim() // 다 쓰지 못한 낱자는 빼요
}
export const getChildName = () => childName

/** 시우 → 시우야, 지민 → 지민아 */
export const callName = (name = childName) => (name ? `${name}${hasBatchim(name) ? '아' : '야'}` : '')

/** 칭찬 한마디. 이름이 있으면 세 번에 한 번쯤 이름을 불러 줘요 */
export function cheer(): string {
  const p = PRAISE[Math.floor(Math.random() * PRAISE.length)]
  return childName && Math.random() < 0.35 ? `${callName()}, ${p}` : p
}
