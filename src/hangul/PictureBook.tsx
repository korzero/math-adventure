import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { PRAISE } from '../game/phrases'
import { pick, shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'

/** 그림책 읽기: 쪽마다 읽어 주고, 낱말을 누르면 그 낱말을 읽어 줘요. 다 읽으면 물어봐요 */

type Opt = { text: string; emoji?: string }
interface Book {
  title: string
  cover: string
  pages: { pic: string; text: string }[]
  qs: { ask: string; answer: Opt; wrong: [Opt, Opt] }[]
}

const BOOKS: Book[] = [
  {
    title: '꼬마 곰의 생일',
    cover: '🐻🎂',
    pages: [
      { pic: '🐻🎈', text: '오늘은 꼬마 곰의 생일이에요.' },
      { pic: '🐰🎁', text: '토끼가 빨간 선물 상자를 가지고 왔어요.' },
      { pic: '🦊🍓', text: '여우는 딸기를 한 바구니 가져왔어요.' },
      { pic: '🐻🎂🐰🦊', text: '모두 함께 케이크를 먹었어요. 정말 행복한 날이에요!' },
    ],
    qs: [
      { ask: '오늘은 누구의 생일이었나요?', answer: { text: '꼬마 곰', emoji: '🐻' }, wrong: [{ text: '토끼', emoji: '🐰' }, { text: '여우', emoji: '🦊' }] },
      { ask: '여우는 무엇을 가져왔나요?', answer: { text: '딸기', emoji: '🍓' }, wrong: [{ text: '선물 상자', emoji: '🎁' }, { text: '풍선', emoji: '🎈' }] },
    ],
  },
  {
    title: '비 오는 날',
    cover: '☔🐥',
    pages: [
      { pic: '🌧️🐸', text: '비가 주룩주룩 내려요.' },
      { pic: '🐥☂️', text: '병아리는 노란 우산을 썼어요.' },
      { pic: '🐥💦', text: '병아리가 웅덩이에서 첨벙첨벙 뛰었어요.' },
      { pic: '🌈🐥🐸', text: '비가 그치자 하늘에 무지개가 떴어요.' },
    ],
    qs: [
      { ask: '병아리의 우산은 무슨 색이었나요?', answer: { text: '노란색' }, wrong: [{ text: '빨간색' }, { text: '파란색' }] },
      { ask: '비가 그치자 무엇이 떴나요?', answer: { text: '무지개', emoji: '🌈' }, wrong: [{ text: '달', emoji: '🌙' }, { text: '별', emoji: '⭐' }] },
    ],
  },
  {
    title: '아기 공룡의 이',
    cover: '🦖🦷',
    pages: [
      { pic: '🦖🍬', text: '아기 공룡은 사탕을 아주 좋아해요.' },
      { pic: '🦖😣', text: '어느 날 이가 아팠어요. 아야야!' },
      { pic: '🦖🪥', text: '아기 공룡은 치카치카 이를 닦았어요.' },
      { pic: '🦖😁✨', text: '이제 이가 반짝반짝 튼튼해요.' },
    ],
    qs: [
      { ask: '아기 공룡은 무엇을 좋아했나요?', answer: { text: '사탕', emoji: '🍬' }, wrong: [{ text: '당근', emoji: '🥕' }, { text: '우유', emoji: '🥛' }] },
      { ask: '이가 아파서 무엇을 했나요?', answer: { text: '이를 닦았어요' }, wrong: [{ text: '잠을 잤어요' }, { text: '노래했어요' }] },
    ],
  },
  {
    title: '달나라 여행',
    cover: '🐶🚀',
    pages: [
      { pic: '🐶🚀', text: '강아지가 로켓을 타고 하늘로 날아갔어요.' },
      { pic: '⭐✨⭐', text: '반짝반짝 별들이 손을 흔들었어요.' },
      { pic: '🌙🐶', text: '강아지는 달에 도착했어요. 달은 아주 조용했어요.' },
      { pic: '🏠🐶💤', text: '집에 돌아온 강아지는 쿨쿨 잠이 들었어요.' },
    ],
    qs: [
      { ask: '강아지는 무엇을 타고 갔나요?', answer: { text: '로켓', emoji: '🚀' }, wrong: [{ text: '기차', emoji: '🚂' }, { text: '배', emoji: '⛵' }] },
      { ask: '집에 돌아온 강아지는 무엇을 했나요?', answer: { text: '잠을 잤어요' }, wrong: [{ text: '밥을 먹었어요' }, { text: '공놀이했어요' }] },
    ],
  },
  {
    title: '사과 하나',
    cover: '🐿️🍎',
    pages: [
      { pic: '🐿️🍎', text: '다람쥐가 커다란 사과를 하나 찾았어요.' },
      { pic: '🦔😢', text: '고슴도치가 배가 고프다고 했어요.' },
      { pic: '🐿️🍎🦔', text: '다람쥐는 사과를 반으로 나눴어요.' },
      { pic: '🐿️😊🦔', text: '둘이 함께 먹으니 더 맛있었어요.' },
    ],
    qs: [
      { ask: '다람쥐가 찾은 것은 무엇인가요?', answer: { text: '사과', emoji: '🍎' }, wrong: [{ text: '도토리', emoji: '🌰' }, { text: '버섯', emoji: '🍄' }] },
      { ask: '다람쥐는 누구와 나눠 먹었나요?', answer: { text: '고슴도치', emoji: '🦔' }, wrong: [{ text: '토끼', emoji: '🐰' }, { text: '곰', emoji: '🐻' }] },
    ],
  },
  {
    title: '씨앗 하나',
    cover: '🌱🌻',
    pages: [
      { pic: '👧🌰', text: '아이가 작은 씨앗을 땅에 심었어요.' },
      { pic: '🚿💧', text: '날마다 물을 주었어요.' },
      { pic: '☀️🌱', text: '해님이 비추자 새싹이 쏙 나왔어요.' },
      { pic: '🌻👧', text: '새싹은 쑥쑥 자라서 해바라기가 되었어요.' },
    ],
    qs: [
      { ask: '아이는 날마다 무엇을 주었나요?', answer: { text: '물', emoji: '💧' }, wrong: [{ text: '우유', emoji: '🥛' }, { text: '사탕', emoji: '🍬' }] },
      { ask: '씨앗은 무엇이 되었나요?', answer: { text: '해바라기', emoji: '🌻' }, wrong: [{ text: '사과나무', emoji: '🍎' }, { text: '선인장', emoji: '🌵' }] },
    ],
  },
]

interface Props {
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

export function PictureBook({ onBack, onFinish }: Props) {
  const [book] = useState(() => pick(BOOKS))
  const [page, setPage] = useState(-1) // -1: 표지
  const [qi, setQi] = useState(0)
  const [opts] = useState(() => book.qs.map((q) => shuffle([q.answer, ...q.wrong])))
  const [picked, setPicked] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string[]>([])
  const [results, setResults] = useState<boolean[]>([])
  const [word, setWord] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const quiz = page >= book.pages.length

  const readPage = (p: number) => {
    if (p < 0) speak(`${book.title}. 그림책을 읽어 볼까요?`)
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
    },
    [],
  )

  const turn = () => {
    sfx.tap()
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
    speak(`${pick(PRAISE)} ${q.answer.text}!`)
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
                    setWord(i)
                    speak(w.replace(/[.!?,]/g, ''), 0.85)
                  }}
                >
                  {w}
                </button>
              ))}
            </p>
          )}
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
