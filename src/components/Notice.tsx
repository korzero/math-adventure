import { useEffect } from 'react'
import { TopBar } from './TopBar'
import { speak } from '../lib/speech'

/** 놀이를 시작할 수 없을 때 까닭을 알려 주는 화면 */
export function Notice({ emoji, title, text, say, onBack }: { emoji: string; title: string; text: string; say: string; onBack: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(() => speak(say), 300)
    return () => clearTimeout(id)
  }, [say])
  return (
    <div className="screen notice-screen">
      <TopBar onBack={onBack} />
      <div className="notice-card">
        <span className="notice-emoji">{emoji}</span>
        <h2>{title}</h2>
        <p>{text}</p>
        <button className="big-btn primary" onClick={onBack}>
          돌아가기
        </button>
      </div>
    </div>
  )
}
