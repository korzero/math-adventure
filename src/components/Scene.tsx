import type { Question } from '../game/questions'

interface Props {
  q: Question
  leaving: boolean
  counted: Record<string, number>
  onTapItem: (key: string) => void
}

interface ItemSpec {
  key: string
  leaver: boolean
}

export function Scene({ q, leaving, counted, onTapItem }: Props) {
  const { scenario } = q
  const style = scenario.leaveStyle ?? 'eat'

  const renderGroup = (prefix: string, count: number, leaverFrom: number, delayBase: number) => {
    const items: ItemSpec[] = Array.from({ length: count }, (_, i) => ({
      key: `${prefix}${i}`,
      leaver: i >= leaverFrom,
    }))
    const cols = Math.min(count, 5)
    return (
      <div className="group" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {items.map((it, i) => {
          const gone = it.leaver && leaving
          const num = counted[it.key]
          return (
            <button
              key={it.key}
              className={`item${gone ? ` gone leave-${style}` : ''}${num ? ' counted' : ''}`}
              style={{ animationDelay: `${(delayBase + i) * 70}ms` }}
              disabled={gone}
              onClick={() => onTapItem(it.key)}
            >
              <span className="item-emoji">{gone && scenario.leaveItem ? scenario.leaveItem : scenario.item}</span>
              {num ? <span className="badge">{num}</span> : null}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div className="scene">
      {q.op === 'add' ? (
        <>
          {renderGroup('a', q.a, Infinity, 0)}
          <div className="scene-op">+</div>
          {renderGroup('b', q.b, Infinity, q.a + 3)}
        </>
      ) : (
        renderGroup('a', q.a, q.a - q.b, 0)
      )}
    </div>
  )
}
