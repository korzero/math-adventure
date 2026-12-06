import { useState } from 'react'
import { rand } from '../game/questions'

/** 아이가 우연히 들어가지 않도록 곱셈 문제로 잠급니다 */
export function ParentGate({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [[x, y], setPair] = useState(() => [rand(6, 9), rand(6, 9)])
  const [input, setInput] = useState('')
  const [bad, setBad] = useState(false)

  const press = (k: string) => {
    if (k === '⌫') return setInput((v) => v.slice(0, -1))
    if (k === '확인') {
      if (Number(input) === x * y) return onPass()
      setBad(true)
      setInput('')
      setPair([rand(6, 9), rand(6, 9)])
      setTimeout(() => setBad(false), 500)
      return
    }
    setInput((v) => (v.length < 3 ? v + k : v))
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className={`modal${bad ? ' shake' : ''}`} onClick={(e) => e.stopPropagation()}>
        <h2>보호자 확인</h2>
        <p className="gate-q">
          {x} × {y} = <span className="gate-input">{input || '\u00a0'}</span>
        </p>
        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '확인'].map((k) => (
            <button key={k} className={k === '확인' ? 'ok' : ''} onClick={() => press(k)}>
              {k}
            </button>
          ))}
        </div>
        <button className="modal-close" onClick={onCancel}>
          닫기
        </button>
      </div>
    </div>
  )
}
