import { useState } from 'react'
import confetti from 'canvas-confetti'
import { SHOP_ITEMS, SLOT_LABEL, type ShopItem } from '../game/shop'
import { TopBar } from '../components/TopBar'
import { Buddy } from '../components/Buddy'
import type { Progress, ShopSlot } from '../lib/storage'
import { speak } from '../lib/speech'
import { sfx } from '../lib/sound'
import { iGa } from '../game/korean'

interface Props {
  progress: Progress
  onBack: () => void
  onChange: (shop: Progress['shop'], stars: number) => void
}

const SLOTS: ShopSlot[] = ['buddy', 'hat', 'deco', 'bg']

export function Shop({ progress, onBack, onChange }: Props) {
  const [slot, setSlot] = useState<ShopSlot>('buddy')
  const [asking, setAsking] = useState<ShopItem | null>(null)
  const [shake, setShake] = useState<string | null>(null)
  const { owned, equip } = progress.shop

  const equipItem = (item: ShopItem, ownedNow = owned, stars = progress.stars) => {
    const optional = item.slot === 'hat' || item.slot === 'deco'
    const off = optional && equip[item.slot] === item.id
    onChange({ owned: ownedNow, equip: { ...equip, [item.slot]: off ? undefined : item.id } }, stars)
  }

  const tapItem = (item: ShopItem) => {
    sfx.tap()
    if (owned.includes(item.id)) {
      equipItem(item)
      speak(item.name)
      return
    }
    if (progress.stars >= item.price) {
      setAsking(item)
      speak(`${item.name}! 별 ${item.price}개로 살까요?`)
    } else {
      setShake(item.id)
      setTimeout(() => setShake(null), 500)
      sfx.wrong()
      speak(`별이 ${item.price - progress.stars}개 더 필요해요. 문제를 풀고 별을 모아 볼까?`)
    }
  }

  const buy = (item: ShopItem) => {
    sfx.fanfare()
    confetti({ particleCount: 120, spread: 90, origin: { y: 0.35 } })
    speak(`와! ${item.name}${iGa(item.name)} 생겼어요!`)
    equipItem(item, [...owned, item.id], progress.stars - item.price)
    setAsking(null)
  }

  return (
    <div className={`screen shop ${equip.bg ?? 'bg-basic'}`}>
      <TopBar onBack={onBack} stars={progress.stars}>
        <h2 className="screen-title">🛍️ 꾸미기</h2>
      </TopBar>
      <div className="shop-stage">
        <Buddy equip={equip} size="mid" />
      </div>
      <div className="shop-tabs" role="tablist">
        {SLOTS.map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={slot === s}
            className={slot === s ? 'on' : ''}
            onClick={() => {
              sfx.tap()
              setSlot(s)
            }}
          >
            {SLOT_LABEL[s]}
          </button>
        ))}
      </div>
      <div className="shop-grid">
        {SHOP_ITEMS.filter((x) => x.slot === slot).map((item) => {
          const has = owned.includes(item.id)
          const on = equip[item.slot] === item.id
          return (
            <button
              key={item.id}
              className={`shop-item${has ? ' owned' : ''}${on ? ' equipped' : ''}${shake === item.id ? ' shake' : ''}`}
              onClick={() => tapItem(item)}
            >
              <span className="shop-emoji">{item.emoji}</span>
              <span className="shop-name">{item.name}</span>
              <span className="shop-price">{on ? '✔ 쓰는 중' : has ? '가지고 있어요' : `⭐ ${item.price}`}</span>
            </button>
          )
        })}
      </div>
      {asking && (
        <div className="modal-backdrop" onClick={() => setAsking(null)}>
          <div className="modal buy" onClick={(e) => e.stopPropagation()}>
            <span className="buy-emoji">{asking.emoji}</span>
            <h2>{asking.name}</h2>
            <p className="buy-price">⭐ {asking.price}개로 살까요?</p>
            <div className="buy-actions">
              <button className="big-btn primary small" onClick={() => buy(asking)}>
                살래요!
              </button>
              <button className="big-btn secondary small" onClick={() => setAsking(null)}>
                안 살래요
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
