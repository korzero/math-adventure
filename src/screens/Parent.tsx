import { useMemo, useState } from 'react'
import { ALL_STICKERS } from '../game/data'
import { summarize } from '../game/stats'
import { TopBar } from '../components/TopBar'
import { goalStreak, type Progress, type Settings } from '../lib/storage'

interface Props {
  progress: Progress
  onBack: () => void
  onSettings: (s: Settings) => void
  onClearLog: () => void
  onResetAll: () => void
}

const pct = (r: number) => `${Math.round(r * 100)}%`

export function Parent({ progress, onBack, onSettings, onClearLog, onResetAll }: Props) {
  const s = useMemo(() => summarize(progress.log), [progress.log])
  const maxDay = Math.max(1, ...s.days.map((d) => d.count))
  const { settings } = progress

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

        <section className="p-card">
          <h3>최근 7일</h3>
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
          <p className="p-note">막대는 처음에 바로 맞힌 비율입니다.</p>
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
          <p className="p-note">최근 2주 안에 틀린 문제는 같은 단계를 할 때 한 판에 2개까지 다시 나옵니다.</p>
        </section>

        <section className="p-card">
          <h3>설정</h3>
          <div className="setting">
            <span>하루 목표</span>
            <div className="seg">
              {[2, 3, 5].map((g) => (
                <button
                  key={g}
                  className={settings.dailyGoal === g ? 'on' : ''}
                  onClick={() => onSettings({ ...settings, dailyGoal: g })}
                >
                  {g}판
                </button>
              ))}
            </div>
          </div>
          <div className="setting">
            <span>음성 속도</span>
            <div className="seg">
              {[false, true].map((slow) => (
                <button
                  key={String(slow)}
                  className={settings.slowSpeech === slow ? 'on' : ''}
                  onClick={() => onSettings({ ...settings, slowSpeech: slow })}
                >
                  {slow ? '천천히' : '보통'}
                </button>
              ))}
            </div>
          </div>
          <div className="setting danger">
            <ConfirmButton label="학습 기록 지우기" confirm="정말 지울까요? 한 번 더 누르세요" onConfirm={onClearLog} />
            <ConfirmButton
              label="처음부터 다시 (별·스티커 포함)"
              confirm="별과 스티커도 모두 지워져요. 한 번 더 누르세요"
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
