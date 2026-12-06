import type { Question } from '../game/questions'

interface Props {
  q: Question
  leaving: boolean
  revealed: boolean
  counted: Record<string, number>
  onTapItem: (key: string) => void
  onReveal: () => void
}

interface Slot {
  key: string
  kind: 'item' | 'leaver' | 'empty'
}

export function Scene({ q, leaving, revealed, counted, onTapItem, onReveal }: Props) {
  const { scenario } = q
  const style = scenario.leaveStyle ?? 'eat'

  const renderGroup = (slots: Slot[], delayBase: number, extraClass = '') => (
    <div className={`group ${extraClass}`} style={{ gridTemplateColumns: `repeat(${Math.min(slots.length, 5)}, 1fr)` }}>
      {slots.map((s, i) => {
        const gone = s.kind === 'leaver' && leaving
        const num = counted[s.key]
        const cls = ['item', gone && `gone leave-${style}`, s.kind === 'empty' && 'empty-slot', num && 'counted']
          .filter(Boolean)
          .join(' ')
        return (
          <button
            key={s.key}
            className={cls}
            style={{ animationDelay: `${(delayBase + i) * 70}ms` }}
            disabled={gone}
            aria-label={s.kind === 'empty' ? '빈자리' : undefined}
            onClick={() => onTapItem(s.key)}
          >
            {s.kind !== 'empty' && (
              <span className="item-emoji">{gone && scenario.leaveItem ? scenario.leaveItem : scenario.item}</span>
            )}
            {num ? <span className="badge">{num}</span> : null}
          </button>
        )
      })}
    </div>
  )

  const slots = (prefix: string, count: number, kind: (i: number) => Slot['kind']): Slot[] =>
    Array.from({ length: count }, (_, i) => ({ key: `${prefix}${i}`, kind: kind(i) }))

  switch (q.op) {
    case 'add':
      return (
        <div className="scene">
          {renderGroup(slots('a', q.a, () => 'item'), 0)}
          <div className="scene-op">+</div>
          {renderGroup(slots('b', q.b, () => 'item'), q.a + 3)}
        </div>
      )
    case 'sub':
      return (
        <div className="scene">
          {renderGroup(
            slots('a', q.a, (i) => (i >= q.a - q.b ? 'leaver' : 'item')),
            0,
          )}
        </div>
      )
    case 'ten':
      // 10칸 틀: 채워진 칸 + 빈칸(눌러서 셀 수 있음)
      return (
        <div className="scene">
          {renderGroup(
            [...slots('a', q.a, () => 'item'), ...slots('e', 10 - q.a, () => 'empty')],
            0,
            'ten-frame',
          )}
        </div>
      )
    case 'split':
      return (
        <div className="scene split">
          <div className="split-total">
            모두 {q.a}
            {scenario.unit}
          </div>
          <div className="split-row">
            {renderGroup(slots('a', q.b, () => 'item'), 0)}
            <div className="scene-op">+</div>
            {revealed ? (
              renderGroup(slots('b', q.answer, () => 'item'), 0, 'revealed')
            ) : (
              <button className="gift" onClick={onReveal} aria-label="상자 열기">
                <span className="gift-box">🎁</span>
                <span className="gift-q">?</span>
              </button>
            )}
          </div>
        </div>
      )
  }
}
