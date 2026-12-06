import type { ShopSlot } from '../lib/storage'

export interface ShopItem {
  id: string
  slot: ShopSlot
  emoji: string
  name: string
  price: number
}

const it = (slot: ShopSlot, id: string, emoji: string, name: string, price: number): ShopItem => ({ id, slot, emoji, name, price })

export const SHOP_ITEMS: ShopItem[] = [
  // 내 친구
  it('buddy', 'b-dog', '🐶', '강아지', 0),
  it('buddy', 'b-cat', '🐱', '고양이', 10),
  it('buddy', 'b-rabbit', '🐰', '토끼', 10),
  it('buddy', 'b-panda', '🐼', '판다', 15),
  it('buddy', 'b-trex', '🦖', '티라노', 15),
  it('buddy', 'b-bronto', '🦕', '목이 긴 공룡', 15),
  it('buddy', 'b-car', '🚗', '자동차', 15),
  it('buddy', 'b-firetruck', '🚒', '소방차', 20),
  it('buddy', 'b-unicorn', '🦄', '유니콘', 30),
  it('buddy', 'b-dragon', '🐉', '용', 40),
  // 모자
  it('hat', 'h-ribbon', '🎀', '리본', 6),
  it('hat', 'h-cap', '🧢', '야구 모자', 8),
  it('hat', 'h-tophat', '🎩', '신사 모자', 10),
  it('hat', 'h-helmet', '⛑️', '안전모', 12),
  it('hat', 'h-grad', '🎓', '박사 모자', 15),
  it('hat', 'h-crown', '👑', '왕관', 25),
  // 장식
  it('deco', 'd-flower', '🌸', '꽃', 5),
  it('deco', 'd-heart', '❤️', '하트', 5),
  it('deco', 'd-star', '⭐', '반짝 별', 5),
  it('deco', 'd-balloon', '🎈', '풍선', 8),
  it('deco', 'd-butterfly', '🦋', '나비', 8),
  it('deco', 'd-ball', '⚽', '축구공', 10),
  // 배경
  it('bg', 'bg-basic', '🌤️', '기본', 0),
  it('bg', 'bg-rainbow', '🌈', '무지개', 15),
  it('bg', 'bg-beach', '🏖️', '바닷가', 20),
  it('bg', 'bg-night', '🌙', '밤하늘', 20),
  it('bg', 'bg-candy', '🍭', '사탕 나라', 25),
  it('bg', 'bg-space', '🪐', '우주', 30),
]

export const SLOT_LABEL: Record<ShopSlot, string> = { buddy: '친구', hat: '모자', deco: '장식', bg: '배경' }

export const itemById = (id?: string) => SHOP_ITEMS.find((x) => x.id === id)
