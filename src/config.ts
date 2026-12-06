/**
 * 아이 이름. 공개 저장소에는 넣지 않고, 맥의 .env.local(깃에 올라가지 않음)에
 * VITE_KID_NAME=이름 으로 적어 두면 로컬 실행 때만 화면과 음성에 나옵니다.
 */
export const KID_NAME: string = (import.meta.env.VITE_KID_NAME ?? '').trim()

const hasBatchim = (word: string) => {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  return code >= 0 && code <= 11171 && code % 28 !== 0
}

/** "하늘이의 숫자 모험" 또는 "숫자 모험" */
export const APP_TITLE = KID_NAME ? `${KID_NAME}의 숫자 모험` : '숫자 모험'

/** "하늘아, " / "민수야, " / 이름이 없으면 "" */
export const CALL = KID_NAME ? `${KID_NAME}${hasBatchim(KID_NAME) ? '아' : '야'}, ` : ''
