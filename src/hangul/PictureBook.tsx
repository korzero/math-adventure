import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, speakEn, stopSpeaking } from '../lib/speech'
import { BOOKS, type Book, type Opt } from './books'
import { EN_BOOKS } from './enbooks'
import { bookClip, pageKey } from '../lib/bookVoice'
import { playClip, stopClip } from '../lib/voice'

/** 그림책 읽기: 쪽마다 읽어 주고, 낱말을 누르면 그 낱말을 읽어 줘요. 다 읽으면 물어봐요 */

interface Props {
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export const PictureBook = (props: Props) => <BookReader {...props} books={BOOKS} />
/** 영어 그림책: 영어로 읽고 한국어 뜻을 이어서 읽어 줘요 */
export const EnPictureBook = (props: Props) => <BookReader {...props} books={EN_BOOKS} />

function BookReader({ books, onBack, onFinish }: Props & { books: Book[] }) {
  const [book] = useState(() => pick(books))
  const english = !!book.ko
  const [page, setPage] = useState(-1) // -1: 표지
  const [qi, setQi] = useState(0)
  const [opts] = useState(() => book.qs.map((q) => shuffle([q.answer, ...q.wrong])))
  const [picked, setPicked] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string[]>([])
  const [results, setResults] = useState<boolean[]>([])
  const [word, setWord] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const quiz = page >= book.pages.length

  /** 보호자가 녹음해 둔 쪽은 그 목소리로, 아니면 읽어 주는 목소리로 */
  const readPage = (p: number) => {
    const clip = bookClip(pageKey(book.title, p))
    stopSpeaking()
    stopClip()
    if (clip) void playClip(clip)
    else if (english) speakEn(p < 0 ? book.title : book.pages[p].text, p < 0 ? `${book.ko} 영어 그림책을 읽어 볼까요?` : book.pages[p].ko)
    else if (p < 0) speak(`${book.title}. 그림책을 읽어 볼까요?`)
    else if (p < book.pages.length) speak(book.pages[p].text, 0.9)
  }

  useEffect(() => {
    const id = window.setTimeout(() => (quiz ? speak(book.qs[qi].ask) : readPage(page)), 350)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, qi])
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      stopSpeaking()
      stopClip()
    },
    [],
  )

  const turn = () => {
    sfx.tap()
    stopClip()
    setWord(null)
    setPage(page + 1)
  }

  const answer = (o: Opt) => {
    if (picked) return
    const q = book.qs[qi]
    if (o.text !== q.answer.text) {
      sfx.wrong()
      setWrong([...wrong, o.text])
      speak(`음, 다시 생각해 봐요. ${q.ask}`)
      return
    }
    sfx.correct()
    setPicked(o.text)
    const all = [...results, wrong.length === 0]
    setResults(all)
    if (english) speakEn(q.answer.text, cheer())
    else speak(`${cheer()} ${q.answer.text}!`)
    timer.current = window.setTimeout(() => {
      if (qi + 1 < book.qs.length) {
        setQi(qi + 1)
        setPicked(null)
        setWrong([])
      } else {
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 } })
        onFinish(all)
      }
    }, 1800)
  }

  const words = page >= 0 && !quiz ? book.pages[page].text.split(' ') : []
  return (
    <div className="screen game hangul-game book-play">
      <TopBar
        onBack={() => {
          stopSpeaking()
          stopClip()
          onBack()
        }}
      >
        <div className="progress">
          {book.pages.map((_, i) => (
            <span key={i} className={`dot${i === page ? ' now' : ''}`}>
              {i < page ? '📖' : i === page ? i + 1 : ''}
            </span>
          ))}
          {book.qs.map((_, i) => (
            <span key={`q${i}`} className={`dot${quiz && i === qi ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : '❓'}
            </span>
          ))}
        </div>
      </TopBar>

      {!quiz ? (
        <div className={`bk-page${page < 0 ? ' cover' : ''}`} key={page}>
          <div className="bk-pic">{page < 0 ? book.cover : book.pages[page].pic}</div>
          {page < 0 ? (
            <h2 className="bk-title">{book.title}</h2>
          ) : (
            <p className="bk-text">
              {words.map((w, i) => (
                <button
                  key={i}
                  className={`bk-word${word === i ? ' on' : ''}`}
                  onClick={() => {
                    stopClip()
                    setWord(i)
                    const bare = w.replace(/[.!?,]/g, '')
                    if (english) speakEn(bare)
                    else speak(bare, 0.85)
                  }}
                >
                  {w}
                </button>
              ))}
            </p>
          )}
          {english && <p className="bk-ko">{page < 0 ? book.ko : book.pages[page].ko}</p>}
          <div className="bk-tools">
            <button
              className="round-btn speaker"
              aria-label="다시 듣기"
              onClick={() => {
                sfx.tap()
                readPage(page)
              }}
            >
              🔊
            </button>
            <button className="next-btn" onClick={turn}>
              {page < 0 ? '읽기 시작 📖' : page + 1 < book.pages.length ? '다음 쪽 ▶' : '다 읽었어요 ✔'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="story">
            <span className="story-hero">🦉</span>
            <p className="story-text">{book.qs[qi].ask}</p>
            <button className="round-btn speaker" aria-label="다시 듣기" onClick={() => speak(book.qs[qi].ask)}>
              🔊
            </button>
          </div>
          <div className="scene h-scene">
            <span className="h-emoji small">{book.cover}</span>
          </div>
          <div className="choices h-choices" key={qi}>
            {opts[qi].map((o) => (
              <button
                key={o.text}
                className={`choice h-choice${o.emoji ? ' pic' : ' word'}${!o.emoji && o.text.length > 5 ? ' long' : ''}${wrong.includes(o.text) ? ' wrong' : ''}${picked && picked !== o.text ? ' fade' : ''}`}
                disabled={wrong.includes(o.text)}
                onClick={() => answer(o)}
              >
                {o.emoji ? (
                  <span className="h-both">
                    <span>{o.emoji}</span>
                    <small>{o.text}</small>
                  </span>
                ) : (
                  o.text
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
