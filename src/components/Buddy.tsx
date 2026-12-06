import { useState } from 'react'
import { itemById } from '../game/shop'
import type { Progress } from '../lib/storage'
import { pick } from '../game/questions'
import { speak } from '../lib/speech'
import { sfx } from '../lib/sound'

const CHEERS = ['안녕! 같이 놀자!', '오늘도 힘내자!', '숫자 놀이 좋아!', '나랑 모험 떠날래?', '최고야!']

interface Props {
  equip: Progress['shop']['equip']
  size?: 'big' | 'mid' | 'small'
  sleeping?: boolean
  talk?: boolean
}

/** 꾸미기 상점에서 고른 내 친구. 모자는 위, 장식은 오른쪽 아래. */
export function Buddy({ equip, size = 'big', sleeping = false, talk = true }: Props) {
  const [hop, setHop] = useState(0)
  const buddy = itemById(equip.buddy) ?? itemById('b-dog')!
  const hat = itemById(equip.hat)
  const deco = itemById(equip.deco)

  return (
    <button
      className={`buddy buddy-${size}${sleeping ? ' sleeping' : ''}`}
      aria-label={buddy.name}
      key={hop}
      onClick={() => {
        if (!talk) return
        sfx.pop()
        speak(sleeping ? '쿨쿨… 내일 또 놀자.' : pick(CHEERS))
        setHop(hop + 1)
      }}
    >
      <span className="buddy-body">{buddy.emoji}</span>
      {hat && <span className="buddy-hat">{hat.emoji}</span>}
      {deco && <span className="buddy-deco">{deco.emoji}</span>}
      {sleeping && <span className="buddy-zzz">💤</span>}
    </button>
  )
}
