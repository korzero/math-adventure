import { useEffect, useRef, useState } from 'react'
import { TopBar } from '../components/TopBar'
import { callName, getChildName } from '../game/phrases'
import { BOOKS, type Book } from '../hangul/books'
import { bookClip, pageKey } from '../lib/bookVoice'
import { sfx } from '../lib/sound'
import { speak, speakThen, stopSpeaking } from '../lib/speech'
import { playClip, stopClip } from '../lib/voice'

/** 잠자리 그림책: 어두운 화면에서 저절로 넘기며 읽어 주고, 다 읽으면 "잘 자" 하고 끝나요 */

const PAUSE = 1600 // 한 쪽을 다 읽고 다음 쪽으로 넘어가기 전 쉼

export function Bedtime({ onBack }: { onBack: () => void }) {
  const [book, setBook] = useState<Book | null>(null)
  const [page, setPage] = useState(-1) // -1 표지, pages.length 끝(잘 자)
  const [auto, setAuto] = useState(true)
  const token = useRef(0) // 쪽을 넘기면 늘어나요. 지난 쪽의 "다 읽었어요"는 무시
  const timer = useRef<number | undefined>(undefined)

  const stopAll = () => {
    token.current++
    clearTimeout(timer.current)
    stopSpeaking()
    stopClip()
  }
  useEffect(() => () => stopAll(), [])

  useEffect(() => {
    if (!book) return
    stopAll()
    const my = token.current
    const next = () => {
      if (token.current !== my || !auto) return
      timer.current = window.setTimeout(() => token.current === my && setPage((p) => p + 1), PAUSE)
    }
    const id = window.setTimeout(() => {
      if (page >= book.pages.length) {
        const name = getChildName()
        speak(`${book.title}, 끝. ${name ? callName() + ', ' : ''}오늘도 수고했어요. 잘 자요. 좋은 꿈 꿔요.`, 0.82)
        return
      }
      const clip = bookClip(pageKey(book.title, page))
      if (clip) void playClip(clip).then(next)
      else speakThen(page < 0 ? `${book.title}.` : book.pages[page].text, next, 0.82)
    }, 500)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book, page, auto])

  if (!book)
    return (
      <div className="screen bedtime">
        <TopBar onBack={onBack}>
          <h2 className="screen-title">🌙 잠자리 그림책</h2>
        </TopBar>
        <p className="bt-hint">어떤 그림책을 읽을까요? 저절로 넘어가요.</p>
        <div className="bt-books">
          {BOOKS.map((b) => (
            <button
              key={b.title}
              className="bt-book"
              onClick={() => {
                sfx.tap()
                setPage(-1)
                setBook(b)
              }}
            >
              <span className="bt-cover">{b.cover}</span>
              <span className="bt-name">{b.title}</span>
            </button>
          ))}
        </div>
      </div>
    )

  const end = page >= book.pages.length
  return (
    <div className="screen bedtime reading">
      <TopBar
        onBack={() => {
          stopAll()
          setBook(null)
        }}
      >
        <div className="progress">
          {book.pages.map((_, i) => (
            <span key={i} className={`dot${i === page ? ' now' : ''}`}>
              {i < page ? '⭐' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      {end ? (
        <div className="bt-end">
          <span className="bt-moon">🌙</span>
          <h2>잘 자요{getChildName() ? `, ${getChildName()}` : ''}</h2>
          <p>좋은 꿈 꿔요 ✨</p>
          <div className="bt-actions">
            <button className="bt-btn" onClick={() => setPage(-1)}>
              🔁 한 번 더
            </button>
            <button
              className="bt-btn"
              onClick={() => {
                stopAll()
                onBack()
              }}
            >
              🛏️ 끝내기
            </button>
          </div>
        </div>
      ) : (
        <div className="bt-page" key={page}>
          <div className="bt-pic">{page < 0 ? book.cover : book.pages[page].pic}</div>
          <p className="bt-text">{page < 0 ? book.title : book.pages[page].text}</p>
        </div>
      )}
      {!end && (
        <div className="bt-actions">
          <button className="bt-btn" disabled={page < 0} aria-label="앞 쪽" onClick={() => setPage(page - 1)}>
            ◀
          </button>
          <button
            className={`bt-btn${auto ? ' on' : ''}`}
            onClick={() => {
              sfx.tap()
              setAuto(!auto)
            }}
          >
            {auto ? '⏸ 저절로 넘기기' : '▶ 저절로 넘기기'}
          </button>
          <button className="bt-btn" aria-label="다음 쪽" onClick={() => setPage(page + 1)}>
            ▶
          </button>
        </div>
      )}
    </div>
  )
}
