import { Pic } from './Pic'
import { sequenceNumbers, type Question } from '../game/questions'

interface Props {
  q: Question
  leaving: boolean
  revealed: boolean
  solved: boolean
  counted: Record<string, number>
  onTapItem: (key: string) => void
  onReveal: () => void
}

interface Slot {
  key: string
  kind: 'item' | 'leaver' | 'empty' | 'moved'
}

export function Scene({ q, leaving, revealed, solved, counted, onTapItem, onReveal }: Props) {
  const { scenario } = q
  const style = scenario.leaveStyle ?? 'eat'

  const renderGroup = (slots: Slot[], delayBase: number, extraClass = '', item = scenario.item) => (
    <div className={`group ${extraClass}`} style={{ gridTemplateColumns: `repeat(${Math.min(slots.length, 5)}, 1fr)` }}>
      {slots.map((s, i) => {
        const gone = s.kind === 'leaver' && leaving
        const num = counted[s.key]
        const cls = [
          'item',
          gone && `gone leave-${style}`,
          s.kind === 'empty' && 'empty-slot',
          s.kind === 'moved' && 'moved',
          num && 'counted',
        ]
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
              <span className="item-emoji"><Pic s={gone && scenario.leaveItem ? scenario.leaveItem : item} /></span>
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
    case 'three': {
      const c = q.c ?? 0
      return (
        <div className="scene three">
          {renderGroup(slots('a', q.a, () => 'item'), 0)}
          <div className="scene-op">+</div>
          {renderGroup(slots('b', q.b, () => 'item'), q.a + 2)}
          <div className="scene-op">+</div>
          {renderGroup(slots('c', c, () => 'item'), q.a + q.b + 4)}
        </div>
      )
    }
    case 'add2':
      return (
        <div className="scene">
          <TensBlocks n={q.a} />
          <div className="scene-op">+</div>
          <TensBlocks n={q.b} />
        </div>
      )
    case 'add2c':
      return solved ? (
        <div className="scene">
          <RegroupBlocks a={q.a} b={q.b} />
        </div>
      ) : (
        <div className="scene">
          <TensBlocks n={q.a} />
          <div className="scene-op">+</div>
          <TensBlocks n={q.b} />
        </div>
      )
    case 'sub2':
      return (
        <div className="scene">
          <TensBlocks n={q.a} take={q.b} leaving={leaving} />
        </div>
      )
    case 'skip': {
      const nums = sequenceNumbers(q)
      return (
        <div className="scene">
          <div className="stones-row skip-row">
            <span className="stones-hero"><Pic s={scenario.hero} /></span>
            {nums.map((n, i) => (
              <div key={i} className="skip-step">
                {i > 0 && <span className="skip-hop">+{q.c}</span>}
                <div className={`stone${i === q.b ? ' missing' : ''}${i === q.b && solved ? ' filled' : ''}`}>
                  {i === q.b ? (solved ? n : '?') : n}
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    }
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
    case 'part': {
      // 10 만들기는 10칸 틀, 빈칸 채우기는 b칸: 채워진 칸 + 빈칸(눌러서 셀 수 있음)
      const total = q.op === 'ten' ? 10 : q.b
      return (
        <div className="scene">
          {renderGroup(
            [...slots('a', q.a, () => 'item'), ...slots('e', total - q.a, () => 'empty')],
            0,
            q.op === 'ten' ? 'ten-frame' : '',
          )}
        </div>
      )
    }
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
    case 'carry': {
      // 8 + 5: 첫 번째 10칸 틀을 b에서 2개 옮겨 채우고, 남은 3개는 두 번째 틀로
      const fill = 10 - q.a
      const rest = q.b - fill
      return (
        <div className="scene carry">
          <div className="carry-frame">
            {renderGroup([...slots('a', q.a, () => 'item'), ...slots('m', fill, () => 'moved')], 0, 'ten-frame')}
            <span className="carry-label">10</span>
          </div>
          <div className="scene-op">+</div>
          <div className="carry-frame">
            {renderGroup(slots('r', rest, () => 'item'), 12, 'ten-frame')}
            <span className="carry-label">{rest}</span>
          </div>
        </div>
      )
    }
    case 'borrow': {
      // 13 − 5: 10칸 틀에서 5개가 떠나고, 남은 5개와 낱개 3개를 더해요
      const ones = q.a - 10
      return (
        <div className="scene carry">
          <div className="carry-frame">
            {renderGroup(slots('a', 10, (i) => (i >= 10 - q.b ? 'leaver' : 'item')), 0, 'ten-frame')}
            <span className="carry-label">10</span>
          </div>
          <div className="carry-frame">
            {renderGroup(slots('r', ones, () => 'item'), 12, 'ten-frame')}
            <span className="carry-label">{ones}</span>
          </div>
        </div>
      )
    }
    case 'compare':
    case 'fewer':
      return (
        <div className="scene compare">
          {renderGroup(slots('a', q.a, () => 'item'), 0)}
          <div className="scene-op vs">?</div>
          {renderGroup(slots('b', q.b, () => 'item'), 0, '', scenario.itemB)}
        </div>
      )
    case 'sequence':
    case 'countdown': {
      const nums = sequenceNumbers(q)
      return (
        <div className="scene">
          <div className="stones-row">
            <span className="stones-hero">
              <Pic s={scenario.hero} />
            </span>
            {nums.map((n, i) => (
              <div key={i} className={`stone${i === q.b ? ' missing' : ''}${i === q.b && solved ? ' filled' : ''}`}>
                {i === q.b ? (solved ? n : '?') : n}
              </div>
            ))}
          </div>
        </div>
      )
    }
    case 'match':
      return (
        <div className="scene">
          <div className="numeral-card">
            <span className="numeral">{q.a}</span>
            <span className="numeral-item"><Pic s={scenario.item} /></span>
          </div>
        </div>
      )
  }
}

/** 받아올림: 낱개 열 개가 막대 하나가 되어 십 묶음 쪽으로 가요 */
function RegroupBlocks({ a, b }: { a: number; b: number }) {
  const tens = Math.floor(a / 10) + Math.floor(b / 10)
  const left = (a % 10) + (b % 10) - 10
  return (
    <div className="tens-blocks regroup" role="img" aria-label={`십 묶음 ${tens + 1}개, 낱개 ${left}개`}>
      <div className="blocks">
        {Array.from({ length: tens }, (_, i) => (
          <span key={i} className="ten-bar">
            {Array.from({ length: 10 }, (_, k) => (
              <i key={k} />
            ))}
          </span>
        ))}
        <span className="ten-bar made">
          {Array.from({ length: 10 }, (_, k) => (
            <i key={k} />
          ))}
        </span>
        {left > 0 && (
          <span className="ones">
            {Array.from({ length: left }, (_, k) => (
              <i key={k} />
            ))}
          </span>
        )}
      </div>
      <span className="regroup-note">낱개 10개 → 막대 1개</span>
      <span className="tens-num">{a + b}</span>
    </div>
  )
}

/** 두 자리 수: 열 칸 막대(십)와 낱개. take만큼은 빠져나가요(빼기) */
function TensBlocks({ n, take = 0, leaving = false }: { n: number; take?: number; leaving?: boolean }) {
  const tens = Math.floor(n / 10)
  const ones = n % 10
  const goTens = Math.floor(take / 10)
  const goOnes = take % 10
  return (
    <div className="tens-blocks" role="img" aria-label={`십 묶음 ${tens}개, 낱개 ${ones}개`}>
      <div className="blocks">
        {Array.from({ length: tens }, (_, i) => (
          <span key={i} className={`ten-bar${leaving && i >= tens - goTens ? ' going' : ''}`}>
            {Array.from({ length: 10 }, (_, k) => (
              <i key={k} />
            ))}
          </span>
        ))}
        {ones > 0 && (
          <span className="ones">
            {Array.from({ length: ones }, (_, k) => (
              <i key={k} className={leaving && k >= ones - goOnes ? 'going' : ''} />
            ))}
          </span>
        )}
      </div>
      <span className="tens-num">{n}</span>
    </div>
  )
}
