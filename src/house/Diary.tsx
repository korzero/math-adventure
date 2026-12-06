import { useEffect, useMemo, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { DrawPage } from '../little/Coloring'
import { dateKey } from '../lib/storage'
import { deleteDiary, loadDiary, saveDiary, type DiaryEntry } from '../lib/diary'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { canRecord, playClip, startRecording, stopClip } from '../lib/voice'

/** 그림일기: 그림 그리기 → 기분 고르기 → 한 줄 만들기(또는 녹음) → 일기장에 모아요 */

const MOODS = [
  { emoji: '😊', name: '기뻤어요' },
  { emoji: '🤩', name: '신났어요' },
  { emoji: '🥰', name: '행복했어요' },
  { emoji: '😢', name: '슬펐어요' },
  { emoji: '😠', name: '화났어요' },
  { emoji: '😴', name: '피곤했어요' },
]
const WHO = ['엄마와', '아빠와', '가족과', '친구와', '동생과', '형·언니와', '할머니와', '선생님과', '혼자서']
const WHERE = ['집에서', '놀이터에서', '유치원에서', '공원에서', '마트에서', '바다에서', '할머니 댁에서', '도서관에서']
const WHAT = ['놀았어요', '밥을 먹었어요', '책을 읽었어요', '그림을 그렸어요', '산책했어요', '자전거를 탔어요', '블록을 쌓았어요', '노래를 불렀어요']
const REC_SECONDS = 15

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const dateText = (d: string) => {
  const [, m, day] = d.split('-').map(Number)
  return `${m}월 ${day}일`
}

type Step = { name: 'book' } | { name: 'draw' } | { name: 'write'; img: string } | { name: 'view'; id: string }

export function Diary({ onBack, onSaved }: { onBack: () => void; onSaved: () => void }) {
  const [step, setStep] = useState<Step>({ name: 'book' })
  const [list, setList] = useState<DiaryEntry[]>([])

  useEffect(() => {
    void loadDiary().then(setList)
    return () => {
      stopClip()
      stopSpeaking()
    }
  }, [])

  if (step.name === 'draw')
    return <DrawPage title="📔 오늘 있었던 일을 그려요" done="➡️ 다음" onBack={() => setStep({ name: 'book' })} onSave={(img) => setStep({ name: 'write', img })} />

  if (step.name === 'write')
    return (
      <DiaryWrite
        img={step.img}
        onBack={() => setStep({ name: 'draw' })}
        onSave={async (e) => {
          setList(await saveDiary(e))
          onSaved()
          setStep({ name: 'view', id: e.id })
        }}
      />
    )

  if (step.name === 'view') {
    const e = list.find((x) => x.id === step.id)
    if (e) return <DiaryView entry={e} onBack={() => setStep({ name: 'book' })} onDelete={async () => {
      setList(await deleteDiary(e.id))
      setStep({ name: 'book' })
    }} />
  }

  const wroteToday = list.some((e) => e.date === dateKey())
  return (
    <div className="screen house-sub diary-book">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">📔 그림일기</h2>
      </TopBar>
      <button
        className={`big-btn primary diary-new${wroteToday ? '' : ' pulse'}`}
        onClick={() => {
          sfx.tap()
          speak('오늘 있었던 일을 그림으로 그려 볼까?')
          setStep({ name: 'draw' })
        }}
      >
        ✏️ {wroteToday ? '일기 하나 더 쓰기' : '오늘 일기 쓰기'}
      </button>
      {list.length ? (
        <div className="diary-list">
          {list.map((e) => (
            <button key={e.id} className="diary-thumb" onClick={() => setStep({ name: 'view', id: e.id })}>
              <img src={e.img} alt="" draggable={false} />
              <span className="dt-date">
                {e.mood} {dateText(e.date)}
                {e.audio ? ' 🎙️' : ''}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="house-hint">아직 일기가 없어요. 오늘 있었던 일을 그려 봐요!</p>
      )}
    </div>
  )
}

function DiaryWrite({ img, onBack, onSave }: { img: string; onBack: () => void; onSave: (e: DiaryEntry) => void }) {
  const [mood, setMood] = useState<string | null>(null)
  const [who, setWho] = useState<string | null>(null)
  const [where, setWhere] = useState<string | null>(null)
  const [what, setWhat] = useState<string | null>(null)
  const [audio, setAudio] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [rec, setRec] = useState<{ stop: () => void } | null>(null)
  const [err, setErr] = useState('')
  const line = who && where && what ? `오늘은 ${who} ${where} ${what}` : ''

  useEffect(() => {
    const id = window.setTimeout(() => speak('오늘 기분은 어땠어요? 그리고 누구와, 어디에서, 무엇을 했는지 골라요.'), 400)
    return () => clearTimeout(id)
  }, [])

  const record = async () => {
    setErr('')
    try {
      const r = await startRecording(REC_SECONDS)
      stopSpeaking()
      setRec(r)
      const blob = await r.done
      setRec(null)
      setAudio(blob)
      if (audioUrl) URL.revokeObjectURL(audioUrl)
      setAudioUrl(URL.createObjectURL(blob))
      sfx.pop()
    } catch {
      setRec(null)
      setErr('마이크를 쓸 수 없어요.')
    }
  }

  const row = (label: string, opts: string[], value: string | null, set: (v: string) => void) => (
    <div className="dw-row">
      <span className="dw-label">{label}</span>
      <div className="dw-opts">
        {opts.map((o) => (
          <button
            key={o}
            className={`dw-opt${value === o ? ' on' : ''}`}
            onClick={() => {
              sfx.tap()
              speak(o, 1)
              set(o)
            }}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <div className="screen house-sub diary-write">
      <TopBar onBack={onBack}>
        <h2 className="screen-title">📔 오늘의 일기</h2>
      </TopBar>
      <div className="dw-main">
        <div className="dw-left">
          <img className="dw-img" src={img} alt="내 그림" />
          <p className={`dw-line${line ? '' : ' empty'}`}>{line || '오늘은 … '}</p>
        </div>
        <div className="dw-right">
          <div className="dw-row">
            <span className="dw-label">기분</span>
            <div className="dw-opts">
              {MOODS.map((m) => (
                <button
                  key={m.emoji}
                  className={`dw-mood${mood === m.emoji ? ' on' : ''}`}
                  aria-label={m.name}
                  onClick={() => {
                    sfx.tap()
                    speak(m.name, 1)
                    setMood(m.emoji)
                  }}
                >
                  {m.emoji}
                </button>
              ))}
            </div>
          </div>
          {row('누구와', WHO, who, setWho)}
          {row('어디에서', WHERE, where, setWhere)}
          {row('무엇을', WHAT, what, setWhat)}
          <div className="dw-row dw-rec">
            <span className="dw-label">말로 하기</span>
            {rec ? (
              <button className="rec-btn recording" onClick={() => rec.stop()}>
                ⏹ 다 말했어요
              </button>
            ) : (
              <button className="rec-btn" disabled={!canRecord()} onClick={() => void record()}>
                🎙️ {audio ? '다시 녹음' : `녹음하기 (${REC_SECONDS}초)`}
              </button>
            )}
            {audio && !rec && (
              <button className="plain-btn" onClick={() => audioUrl && void playClip(audioUrl)}>
                ▶ 들어 보기
              </button>
            )}
            {err && <span className="p-error">{err}</span>}
          </div>
        </div>
      </div>
      <button
        className="big-btn primary dw-save"
        disabled={!mood || (!line && !audio) || !!rec}
        onClick={() => {
          sfx.fanfare()
          confetti({ particleCount: 140, spread: 100, origin: { y: 0.6 } })
          speak(`일기장에 넣었어요! ${line}`)
          onSave({ id: newId(), t: Date.now(), date: dateKey(), img, mood: mood!, line, audio: audio ?? undefined })
        }}
      >
        📔 일기장에 넣기
      </button>
    </div>
  )
}

function DiaryView({ entry, onBack, onDelete }: { entry: DiaryEntry; onBack: () => void; onDelete: () => void }) {
  const [armed, setArmed] = useState(false)
  // 녹음이 있으면 재생 주소를 만들고, 나갈 때 치워요
  const audio = useMemo(() => (entry.audio ? URL.createObjectURL(entry.audio) : null), [entry])
  useEffect(() => {
    if (!audio) return
    const id = window.setTimeout(() => void playClip(audio), 400)
    return () => {
      clearTimeout(id)
      URL.revokeObjectURL(audio)
    }
  }, [audio])
  useEffect(() => {
    if (entry.audio) return
    const id = window.setTimeout(() => {
      if (entry.line) speak(`${dateText(entry.date)}. ${entry.line}`)
    }, 400)
    return () => clearTimeout(id)
  }, [entry])
  return (
    <div className="screen house-sub diary-view">
      <TopBar
        onBack={() => {
          stopClip()
          stopSpeaking()
          onBack()
        }}
      >
        <h2 className="screen-title">
          {entry.mood} {dateText(entry.date)}
        </h2>
      </TopBar>
      <div className="dv-page">
        <img className="dv-img" src={entry.img} alt="그림일기" />
        {entry.line && <p className="dv-line">{entry.line}</p>}
      </div>
      <div className="dv-actions">
        <button
          className="big-btn secondary"
          onClick={() => {
            sfx.tap()
            if (audio) void playClip(audio)
            else speak(entry.line)
          }}
        >
          🔊 {audio ? '내 목소리 듣기' : '읽어 줘요'}
        </button>
        <button
          className={`plain-btn danger-lite${armed ? ' armed' : ''}`}
          onClick={() => {
            if (armed) onDelete()
            else {
              setArmed(true)
              window.setTimeout(() => setArmed(false), 2500)
            }
          }}
        >
          {armed ? '한 번 더 누르면 지워요' : '🗑️ 지우기'}
        </button>
      </div>
    </div>
  )
}
