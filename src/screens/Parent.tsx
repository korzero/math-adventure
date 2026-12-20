import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ALL_STICKERS, LEARNING_PATH } from '../game/data'
import { allReviewFacts, levelName, masteredLevels, summarize } from '../game/stats'
import { TopBar } from '../components/TopBar'
import { HANGUL_KINDS } from '../hangul/questions'
import { BOOKS } from '../hangul/books'
import { BOOK_MAX_SECONDS, deleteBookClip, loadBookClips, pageKey, saveBookClip } from '../lib/bookVoice'
import { THINK_KINDS } from '../think/questions'
import { LettersSection, WeekReport } from './WeekReport'
import { DINOS } from '../hangul/dinos'
import { downloadState, loadIndex, onDownload } from '../lib/clips'
import { koreanVoices, onVoicesChanged, setVoicePreference, speak, voiceQuality } from '../lib/speech'
import {
  cleanName,
  dateKey,
  exportBackup,
  goalStreak,
  importBackup,
  ROUND_SIZES,
  todayDaily,
  type Progress,
  type Settings,
} from '../lib/storage'
import {
  MAX_CLIPS,
  MAX_SECONDS,
  canRecord,
  deleteAllClips,
  deleteClip,
  loadClips,
  playClip,
  saveClip,
  startRecording,
  type Clip,
} from '../lib/voice'

interface Props {
  progress: Progress
  onBack: () => void
  onSettings: (s: Settings) => void
  onRestore: (p: Progress) => void
  onClearLog: () => void
  onResetAll: () => void
}

const pct = (r: number) => `${Math.round(r * 100)}%`
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]

export function Parent({ progress, onBack, onSettings, onRestore, onClearLog, onResetAll }: Props) {
  const s = useMemo(() => summarize(progress.log), [progress.log])
  const mastered = useMemo(() => masteredLevels(progress.log), [progress.log])
  const maxDay = Math.max(1, ...s.days.map((d) => d.count))
  const { settings } = progress
  const todayMin = Math.floor(todayDaily(progress).seconds / 60)

  return (
    <div className="screen parent">
      <TopBar onBack={onBack} backIcon="🏠">
        <h2 className="screen-title">보호자 화면</h2>
      </TopBar>

      <div className="parent-body">
        <section className="p-card p-summary">
          <div>
            <b>{s.todayCount}</b>
            <span>오늘 푼 문제</span>
          </div>
          <div>
            <b>{s.todayCount ? pct(s.todayRate) : '–'}</b>
            <span>오늘 한 번에 맞힘</span>
          </div>
          <div>
            <b>{todayMin}분</b>
            <span>오늘 이용 시간</span>
          </div>
          <div>
            <b>{goalStreak(progress)}일</b>
            <span>목표 연속 달성</span>
          </div>
          <div>
            <b>
              {progress.stickers.length}/{ALL_STICKERS.length}
            </b>
            <span>스티커</span>
          </div>
        </section>

        <WeekReport progress={progress} />

        <LettersSection progress={progress} />

        <section className="p-card">
          <h3>최근 7일 숫자 모험</h3>
          <div className="week">
            {s.days.map((d) => (
              <div key={d.date} className="week-col">
                <span className="week-num">{d.count || ''}</span>
                <div className="week-bar">
                  <div className="week-fill" style={{ height: `${(d.count / maxDay) * 100}%` }}>
                    <div className="week-ok" style={{ height: d.count ? `${(d.ok / d.count) * 100}%` : 0 }} />
                  </div>
                </div>
                <span className="week-label">{d.label}</span>
              </div>
            ))}
          </div>
          <p className="p-note">
            <i className="key key-ok" /> 한 번에 맞힘 <i className="key key-all" /> 다시 풀어서 맞힘
          </p>
        </section>

        <section className="p-card">
          <h3>단계 완성</h3>
          <div className="path">
            {LEARNING_PATH.map((id) => (
              <span key={id} className={`path-step${mastered.has(id) ? ' done' : ''}`}>
                {mastered.has(id) ? '👑 ' : ''}
                {levelName(id)}
              </span>
            ))}
          </div>
          <p className="p-note">
            최근 10문제 중 8문제 이상을 한 번에 맞히면 완성으로 보고, 아이 화면에서 다음 단계에 &lsquo;추천!&rsquo; 표시를 합니다.
          </p>
        </section>

        <section className="p-card">
          <h3>영역별 실력</h3>
          <div className="skills">
            {s.skills.map((k) => (
              <div key={k.label} className="skill-row">
                <span className="skill-label">{k.label}</span>
                {k.count ? (
                  <>
                    <div className="skill-bar">
                      <div style={{ width: pct(k.rate) }} />
                    </div>
                    <span className="skill-num">{pct(k.rate)}</span>
                    <span className="skill-meta">
                      {k.count}문제 · 평균 {k.avgSec.toFixed(1)}초
                    </span>
                  </>
                ) : (
                  <span className="skill-empty">아직 안 했어요</span>
                )}
              </div>
            ))}
          </div>
          <p className="p-note">
            막대는 처음에 바로 맞힌 비율입니다. 놀이터 미니게임은 더하기·빼기에 포함됩니다.
            {s.numbersOnlyCount > 0 && ` 숫자만 모드: ${s.numbersOnlyCount}문제, 한 번에 맞힘 ${pct(s.numbersOnlyRate)}.`}
          </p>
        </section>

        <section className="p-card">
          <h3>자주 틀린 문제</h3>
          {s.hard.length ? (
            <ul className="hard">
              {s.hard.map((h) => (
                <li key={h.text}>
                  <span className="hard-eq">{h.text}</span>
                  <span className="hard-meta">
                    {h.total}번 중 {h.wrong}번 틀림
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-note">아직 틀린 문제가 없어요.</p>
          )}
          <p className="p-note">
            최근 2주 안에 틀린 문제는 같은 단계를 할 때 한 판에 2개까지 다시 나옵니다. 세계 고르기 화면의 '틀린 문제 다시
            하기'로 모아서 풀 수도 있어요 (지금 {allReviewFacts(progress.log).length}문제).
          </p>
        </section>

        <section className="p-card">
          <h3>숫자 쓰기</h3>
          <div className="digits">
            {DIGITS.map((d) => (
              <span key={d} className={`digit${progress.traced[d] ? ' done' : ''}`}>
                <b>{d}</b>
                <small>{progress.traced[d] ? `${progress.traced[d]}번` : '–'}</small>
              </span>
            ))}
          </div>
        </section>

        <KindStats title="가나다 한글 놀이" kinds={HANGUL_KINDS} stats={progress.hangul}>
          처음에 바로 맞힌 비율입니다 (따라 쓰기는 다 쓴 비율). 📦 낱말 상자에 낱말 <b>{progress.words.length}</b>개를
          모았어요.
        </KindStats>

        <KindStats title="생각 놀이 (놀이터)" kinds={THINK_KINDS} stats={progress.think}>
          시계 보기, 돈 세기, 규칙 찾기. 처음에 바로 맞힌 비율입니다.
        </KindStats>

        <section className="p-card">
          <h3>🧸 꼬마 놀이방</h3>
          <div className="little-stats">
            <span>
              <b>{progress.little.plays}</b>번 놀았어요
            </span>
            <span>
              도장 <b>{progress.little.stamps}</b>/10
            </span>
            <span>
              🏆 <b>{progress.little.trophies}</b>
            </span>
            <span>
              🖼️ 그림 <b>{progress.little.gallery.length}</b>장
            </span>
          </div>
          <p className="p-note">
            동생용 놀이방 기록은 별·스티커·학습 기록과 따로 모아요. 이용 시간 알림에도 넣지 않아요. 그림은 이 기기에만
            저장되고 오래된 것부터 지워져요 (색칠 24장, 그리기 8장).
          </p>
        </section>

        <section className="p-card">
          <h3>설정</h3>
          <label className="setting name-field">
            <span>아이 이름</span>
            <input
              type="text"
              value={settings.childName}
              maxLength={6}
              placeholder="예: 시우"
              autoComplete="off"
              onChange={(e) => onSettings({ ...settings, childName: cleanName(e.target.value) })}
            />
          </label>
          <p className="p-note setting-note">
            이름을 넣으면 한글 놀이의 &lsquo;내 이름 쓰기&rsquo;에서 이름을 따라 쓰고, 칭찬할 때 가끔 이름을 불러 줍니다. 이 기기에만 저장됩니다.
          </p>
          <Seg
            label="하루 목표"
            value={settings.dailyGoal}
            options={[2, 3, 5].map((g) => [g, `${g}판`])}
            onChange={(v) => onSettings({ ...settings, dailyGoal: v })}
          />
          <Seg
            label="한 판 문제 수"
            value={settings.roundSize}
            options={ROUND_SIZES.map((n) => [n, `${n}문제`])}
            onChange={(v) => onSettings({ ...settings, roundSize: v })}
          />
          <Seg
            label="이용 시간 알림"
            value={settings.timeLimit}
            options={[[0, '끔'], [10, '10분'], [15, '15분'], [20, '20분'], [30, '30분']]}
            onChange={(v) => onSettings({ ...settings, timeLimit: v })}
          />
          <p className="p-note setting-note">
            시간이 지나면 하던 판은 끝까지 하고, 그다음에 &lsquo;오늘은 여기까지&rsquo; 화면이 나옵니다. 그 화면에서 보호자가 오늘 더 하기를 허락할 수 있습니다.
          </p>
          <Seg
            label="음성 속도"
            value={settings.slowSpeech ? 1 : 0}
            options={[[0, '보통'], [1, '천천히']]}
            onChange={(v) => onSettings({ ...settings, slowSpeech: v === 1 })}
          />
          <Seg
            label="녹음한 칭찬 틀기"
            value={settings.voicePraise ? 1 : 0}
            options={[[1, '켜기'], [0, '끄기']]}
            onChange={(v) => onSettings({ ...settings, voicePraise: v === 1 })}
          />
        </section>

        <VoicePicker f1={settings.f1} value={settings.voice} onChange={(voice, f1) => onSettings({ ...settings, voice, f1 })} />

        <VoiceSection />

        <BookVoiceSection />

        <BackupSection progress={progress} onRestore={onRestore} />

        <CreditsSection />

        <section className="p-card">
          <h3>초기화</h3>
          <div className="setting danger">
            <ConfirmButton label="학습 기록 지우기" confirm="정말 지울까요? 한 번 더 누르세요" onConfirm={onClearLog} />
            <ConfirmButton
              label="처음부터 다시 (별·스티커·꾸미기 포함)"
              confirm="모두 지워져요. 한 번 더 누르세요"
              onConfirm={onResetAll}
            />
          </div>
          <p className="p-note">
            모든 기록은 이 기기의 브라우저에만 저장되고 어디로도 전송되지 않습니다. 총 {s.total}문제, {s.playedDays}일 기록.
          </p>
        </section>
      </div>
    </div>
  )
}

function Seg({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: number
  options: [number, string][]
  onChange: (v: number) => void
}) {
  return (
    <div className="setting">
      <span>{label}</span>
      <div className="seg">
        {options.map(([v, text]) => (
          <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 그림과 목소리의 출처 (CC BY·BY-SA와 OpenRAIL-M이 바라는 표시) */
function CreditsSection() {
  return (
    <section className="p-card">
      <h3>그림과 목소리 출처</h3>
      <p className="p-note top">
        공룡 그림은 위키미디어 공용의 복원 그림이에요(딜로포사우루스는 공원 모형 사진). 크기를 맞추고 일부는 배경을 넣었으며, 고친 그림도 같은 라이선스를 따릅니다.
      </p>
      <ul className="credits">
        {DINOS.map((d) => (
          <li key={d.id}>
            {d.name}:{' '}
            <a href={d.page} target="_blank" rel="noreferrer">
              {d.by}
            </a>{' '}
            ({d.lic})
          </li>
        ))}
      </ul>
      <p className="p-note">
        F1 목소리는 사람이 녹음한 것이 아니라 AI 음성 합성 모델{' '}
        <a href="https://huggingface.co/Supertone/supertonic-3" target="_blank" rel="noreferrer">
          Supertonic 3
        </a>
        (Supertone, OpenRAIL-M)으로 만들었습니다.
      </p>
    </section>
  )
}

function ConfirmButton({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  return (
    <button
      className={`danger-btn${armed ? ' armed' : ''}`}
      onClick={() => {
        if (armed) {
          onConfirm()
          setArmed(false)
        } else {
          setArmed(true)
          setTimeout(() => setArmed(false), 4000)
        }
      }}
    >
      {armed ? confirm : label}
    </button>
  )
}

const SAMPLE = '안녕! 숫자 모험을 떠나 볼까? 토끼가 당근 세 개를 가지고 있어요.'

/** 읽어 주는 목소리 고르기. 기본은 기기 목소리, 미리 만들어 둔 F1 목소리도 고를 수 있어요 */
function VoicePicker({ f1, value, onChange }: { f1: boolean; value: string; onChange: (uri: string, f1: boolean) => void }) {
  const got = useSyncExternalStore(onDownload, downloadState)
  const [ready, setReady] = useState(false)
  useEffect(() => void loadIndex().then((ix) => setReady(!!ix)), [])
  const [voices, setVoices] = useState(koreanVoices)
  useEffect(() => onVoicesChanged(() => setVoices(koreanVoices())), [])
  const label = { premium: '프리미엄', enhanced: '고음질', '': '' }
  // 고음질 목소리를 위로
  const sorted = [...voices].sort((a, b) => (voiceQuality(b) ? 1 : 0) - (voiceQuality(a) ? 1 : 0))
  const missing = !f1 && value !== '' && !voices.some((v) => v.voiceURI === value)

  return (
    <section className="p-card">
      <h3>읽어 주는 목소리</h3>
      <p className="p-note top">
        눌러서 들어 보고 고르세요. F1은 이 앱에 들어 있는 목소리로, 한국어와 영어를 모두 읽어요. 아이 이름처럼 미리 만들 수 없는 말만 기기 목소리로 읽습니다. &lsquo;기기 설정 그대로&rsquo;는 아이패드 설정 → 손쉬운 사용 → 음성 콘텐츠 → 음성에서 고른
        한국어 목소리를 씁니다.
      </p>
      <ul className="voices">
        <li>
          <button
            className={f1 ? 'on' : ''}
            disabled={!ready && !f1}
            onClick={() => {
              onChange(value, true)
              setVoicePreference(value, true)
              speak(SAMPLE)
            }}
          >
            {f1 ? '✅' : '⚪️'} F1 목소리 <span className="q-tag">{ready ? '새 목소리' : '준비 중'}</span>
          </button>
        </li>
        <li>
          <button className={!f1 && value === '' ? 'on' : ''} onClick={() => (onChange('', false), speak(SAMPLE, 0.95, null))}>
            {!f1 && value === '' ? '✅' : '⚪️'} 기기 설정 그대로
          </button>
        </li>
        {sorted.map((v) => (
          <li key={v.voiceURI}>
            <button className={!f1 && value === v.voiceURI ? 'on' : ''} onClick={() => (onChange(v.voiceURI, false), speak(SAMPLE, 0.95, v))}>
              {!f1 && value === v.voiceURI ? '✅' : '⚪️'} {v.name}
              {voiceQuality(v) && <span className="q-tag">{label[voiceQuality(v)]}</span>}
            </button>
          </li>
        ))}
      </ul>
      {f1 && got.total > 0 && (
        <p className="p-note">
          {got.done >= got.total
            ? '목소리를 모두 내려받았어요. 인터넷이 없어도 읽어 줘요.'
            : `목소리를 내려받는 중이에요 (${got.done}/${got.total}). 앱을 켜 두면 저절로 끝나요.`}
        </p>
      )}
      {voices.length === 0 && <p className="p-note">이 브라우저에서 한국어 목소리 목록을 읽지 못했어요. 기기 설정 목소리로 읽습니다.</p>}
      {missing && <p className="p-note">고른 목소리를 이 기기에서 찾을 수 없어 기기 설정 목소리로 읽고 있어요.</p>}
    </section>
  )
}

/** 칭찬 녹음: 이 기기에만 저장 */
function VoiceSection() {
  const [clips, setClips] = useState<Clip[]>([])
  const [rec, setRec] = useState<{ stop: () => void } | null>(null)
  const [left, setLeft] = useState(0)
  const [err, setErr] = useState('')
  const tick = useRef(0)

  useEffect(() => {
    void loadClips().then(setClips)
    return () => clearInterval(tick.current)
  }, [])

  const start = async () => {
    setErr('')
    try {
      const r = await startRecording()
      setRec(r)
      setLeft(MAX_SECONDS)
      tick.current = window.setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000)
      const blob = await r.done
      clearInterval(tick.current)
      setRec(null)
      if (blob.size > 0) setClips(await saveClip(blob))
    } catch {
      clearInterval(tick.current)
      setRec(null)
      setErr('마이크를 쓸 수 없어요. 아이패드 설정에서 Safari의 마이크 권한을 확인해 주세요.')
    }
  }

  return (
    <section className="p-card">
      <h3>칭찬 녹음</h3>
      <p className="p-note top">
        &ldquo;잘했어, 최고야!&rdquo;처럼 짧게(최대 {MAX_SECONDS}초) 녹음해 두면, 아이가 정답을 맞혔을 때 가끔 대신 들려줍니다.
        녹음은 이 기기에만 저장되고 백업 파일에도 들어가지 않습니다.
      </p>
      {canRecord() ? (
        <div className="voice-row">
          {rec ? (
            <button className="rec-btn recording" onClick={() => rec.stop()}>
              ⏹ 멈추기 ({left}초)
            </button>
          ) : (
            <button className="rec-btn" disabled={clips.length >= MAX_CLIPS} onClick={() => void start()}>
              🎙️ 녹음하기 {clips.length >= MAX_CLIPS ? `(최대 ${MAX_CLIPS}개)` : ''}
            </button>
          )}
        </div>
      ) : (
        <p className="p-note">이 브라우저는 녹음을 지원하지 않아요.</p>
      )}
      {err && <p className="p-error">{err}</p>}
      {clips.length > 0 && (
        <ul className="clips">
          {clips.map((c, i) => (
            <li key={c.id}>
              <span>칭찬 {i + 1}</span>
              <button onClick={() => void playClip(c.url)}>▶ 듣기</button>
              <ConfirmButton label="삭제" confirm="한 번 더" onConfirm={() => void deleteClip(c.id).then(setClips)} />
            </li>
          ))}
        </ul>
      )}
      {clips.length > 1 && (
        <ConfirmButton label="녹음 모두 지우기" confirm="한 번 더 누르면 모두 지워져요" onConfirm={() => void deleteAllClips().then(setClips)} />
      )}
    </section>
  )
}

/** 기록 백업: 파일로 저장하고, 파일에서 복원 */
function BackupSection({ progress, onRestore }: { progress: Progress; onRestore: (p: Progress) => void }) {
  const [pending, setPending] = useState<Progress | null>(null)
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const save = () => {
    const blob = new Blob([exportBackup(progress)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `숫자모험-백업-${dateKey()}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    setMsg('백업 파일을 만들었어요. 아이패드에서는 ‘파일’ 앱의 다운로드 폴더에 저장됩니다.')
  }

  const load = async (f: File | undefined) => {
    if (!f) return
    const p = importBackup(await f.text())
    if (file.current) file.current.value = ''
    if (!p) {
      setPending(null)
      setMsg('숫자 모험 백업 파일이 아니에요. 파일을 다시 확인해 주세요.')
      return
    }
    setPending(p)
    setMsg('')
  }

  return (
    <section className="p-card">
      <h3>기록 백업</h3>
      <p className="p-note top">
        별, 스티커, 꾸미기, 학습 기록, 설정을 파일 하나로 저장합니다. Safari 데이터를 지우거나 기기를 바꿀 때 이 파일로 되살릴 수 있어요.
      </p>
      <div className="setting danger">
        <button className="plain-btn" onClick={save}>
          💾 파일로 저장
        </button>
        <button className="plain-btn" onClick={() => file.current?.click()}>
          📂 파일에서 복원
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void load(e.target.files?.[0])} />
      </div>
      {pending && (
        <div className="restore-box">
          <p>
            백업 내용: 별 {pending.stars}개, 스티커 {pending.stickers.length}개, 학습 기록 {pending.log.length}문제.
            <br />
            복원하면 지금 기기의 기록이 이 내용으로 바뀝니다.
          </p>
          <ConfirmButton
            label="이 백업으로 복원"
            confirm="지금 기록이 바뀌어요. 한 번 더 누르세요"
            onConfirm={() => {
              onRestore(pending)
              setPending(null)
              setMsg('복원했어요.')
            }}
          />
          <button className="plain-btn" onClick={() => setPending(null)}>
            취소
          </button>
        </div>
      )}
      {msg && <p className="p-note">{msg}</p>}
    </section>
  )
}

/** 놀이 종류별 정답률 */
function KindStats({
  title,
  kinds,
  stats,
  children,
}: {
  title: string
  kinds: { kind: string; emoji: string; title: string }[]
  stats: Record<string, { n: number; ok: number }>
  children: ReactNode
}) {
  return (
    <section className="p-card">
      <h3>{title}</h3>
      <div className="little-stats">
        {kinds.map((k) => {
          const st = stats[k.kind]
          return (
            <span key={k.kind}>
              {k.emoji} {k.title}{' '}
              {st?.n ? (
                <>
                  <b>{Math.round((st.ok / st.n) * 100)}%</b> ({st.n}문제)
                </>
              ) : (
                '–'
              )}
            </span>
          )
        })}
      </div>
      <p className="p-note">
        {children} 별·스티커·하루 목표·이용 시간에 함께 들어갑니다.
      </p>
    </section>
  )
}

/** 그림책 녹음: 보호자가 쪽마다 읽어 녹음하면, 아이가 그림책 읽기에서 그 목소리로 들어요 */
function BookVoiceSection() {
  const [bi, setBi] = useState(0)
  const [clips, setClips] = useState<Record<string, string>>({})
  const [rec, setRec] = useState<{ key: string; stop: () => void } | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    void loadBookClips().then(setClips)
  }, [])
  const book = BOOKS[bi]
  const rows = [{ p: -1, text: `${book.title} (표지)` }, ...book.pages.map((pg, p) => ({ p, text: pg.text }))]

  const start = async (key: string) => {
    setErr('')
    try {
      const r = await startRecording(BOOK_MAX_SECONDS)
      setRec({ key, stop: r.stop })
      const blob = await r.done
      setRec(null)
      setClips(await saveBookClip(key, blob))
    } catch {
      setRec(null)
      setErr('마이크를 쓸 수 없어요. 아이패드 설정에서 Safari의 마이크 권한을 확인해 주세요.')
    }
  }

  return (
    <section className="p-card">
      <h3>그림책 녹음</h3>
      <p className="p-note top">
        한글 놀이의 &lsquo;그림책 읽기&rsquo;를 엄마·아빠 목소리로 들려줄 수 있어요. 쪽마다 최대 {BOOK_MAX_SECONDS}초까지 녹음하고, 녹음하지 않은 쪽은
        읽어 주는 목소리로 읽어요. 녹음은 이 기기에만 저장되고 백업 파일에는 들어가지 않습니다.
      </p>
      <div className="book-pick">
        {BOOKS.map((b, i) => (
          <button key={b.title} className={i === bi ? 'on' : ''} onClick={() => setBi(i)}>
            {b.cover} {b.title}
            {[-1, 0, 1, 2, 3].every((p) => clips[pageKey(b.title, p)]) ? ' ✅' : ''}
          </button>
        ))}
      </div>
      {!canRecord() && <p className="p-note">이 브라우저는 녹음을 지원하지 않아요.</p>}
      {err && <p className="p-error">{err}</p>}
      <ul className="clips book-pages">
        {rows.map(({ p, text }) => {
          const key = pageKey(book.title, p)
          const url = clips[key]
          return (
            <li key={key}>
              <span className="bp-text">{text}</span>
              {rec?.key === key ? (
                <button className="rec-btn recording" onClick={() => rec.stop()}>
                  ⏹ 멈추기
                </button>
              ) : (
                <button className="rec-btn small" disabled={!canRecord() || !!rec} onClick={() => void start(key)}>
                  🎙️ {url ? '다시' : '녹음'}
                </button>
              )}
              {url && <button onClick={() => void playClip(url)}>▶ 듣기</button>}
              {url && <ConfirmButton label="삭제" confirm="한 번 더" onConfirm={() => void deleteBookClip(key).then(setClips)} />}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

