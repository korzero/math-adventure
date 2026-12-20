import { useState } from 'react'
import { SECTIONS, WORLDS, levelById, levelSay, type Level, type World } from '../game/data'
import { masteredLevels, recommendedLevel } from '../game/stats'
import { Pic } from '../components/Pic'
import { TopBar } from '../components/TopBar'
import { Buddy } from '../components/Buddy'
import { ParentGate } from '../components/ParentGate'
import { bestKey, dateKey, goalStreak, roundsToday, type Progress } from '../lib/storage'
import { speak } from '../lib/speech'
import { sfx, unlockAudio } from '../lib/sound'
import { THINK_KINDS, type PlayGroup, type ThinkKind } from '../think/questions'

export function Home({
  progress,
  onStart,
  onStickers,
  onShop,
  onParent,
  onLittle,
  onHangul,
  onChallenge,
  onHouse,
}: {
  progress: Progress
  onStart: () => void
  onStickers: () => void
  onShop: () => void
  onParent: () => void
  onLittle: () => void
  onHangul: () => void
  onChallenge: () => void
  onHouse: () => void
}) {
  const [gate, setGate] = useState(false)
  const goal = progress.settings.dailyGoal
  const done = roundsToday(progress)
  const streak = goalStreak(progress)
  const name = progress.settings.childName.replace(/[ㄱ-ㅣ]/g, '')
  const challenged = progress.challengeDays.includes(dateKey())

  return (
    <div className={`screen home ${progress.shop.equip.bg ?? 'bg-basic'}`}>
      <TopBar stars={progress.stars} />
      <Buddy equip={progress.shop.equip} />
      <h1 className="title">{name ? `${name}의 숫자 모험` : '숫자 모험'}</h1>
      <div className="home-goal-row">
        <DailyGoal done={done} goal={goal} streak={streak} />
        <button
          className={`challenge-btn${challenged ? ' done' : ''}`}
          onClick={() => {
            unlockAudio()
            sfx.tap()
            speak(challenged ? '오늘의 도전! 한 번 더 해 볼까?' : '오늘의 도전! 다섯 문제를 풀면 보너스 별을 받아요.')
            onChallenge()
          }}
        >
          {challenged ? '✅' : '🌟'} 오늘의 도전
        </button>
      </div>
      <button
        className="big-btn primary"
        onClick={() => {
          unlockAudio()
          sfx.fanfare()
          speak('숫자 모험을 떠나 볼까?')
          onStart()
        }}
      >
        시작하기 ▶
      </button>
      <button
        className="big-btn hangul-btn"
        onClick={() => {
          unlockAudio()
          sfx.tap()
          speak('가나다 한글 놀이')
          onHangul()
        }}
      >
        가나다 한글 놀이 ▶
      </button>
      <div className="home-row">
        <button
          className="big-btn secondary half"
          onClick={() => {
            unlockAudio()
            sfx.tap()
            speak('스티커북')
            onStickers()
          }}
        >
          📒 스티커북
        </button>
        <button
          className="big-btn secondary half"
          onClick={() => {
            unlockAudio()
            sfx.tap()
            speak('꾸미기 가게')
            onShop()
          }}
        >
          🛍️ 꾸미기
        </button>
        <button
          className="big-btn secondary half little-btn"
          onClick={() => {
            unlockAudio()
            sfx.tap()
            speak('꼬마 놀이방')
            onLittle()
          }}
        >
          🧸 꼬마 놀이방
        </button>
        <button
          className="big-btn secondary half house-btn"
          onClick={() => {
            unlockAudio()
            sfx.tap()
            speak('우리 집')
            onHouse()
          }}
        >
          🏡 우리 집
        </button>
      </div>
      <button className="parent-link" onClick={() => setGate(true)}>
        보호자
      </button>
      {gate && (
        <ParentGate
          onCancel={() => setGate(false)}
          onPass={() => {
            setGate(false)
            onParent()
          }}
        />
      )}
    </div>
  )
}

export function DailyGoal({ done, goal, streak }: { done: number; goal: number; streak: number }) {
  const reached = done >= goal
  return (
    <div className={`daily${reached ? ' reached' : ''}`}>
      <span className="daily-label">{reached ? '🏆 오늘 목표 달성!' : '오늘의 목표'}</span>
      <span className="daily-chips">
        {Array.from({ length: goal }, (_, i) => (
          <span key={i} className={`chip${i < done ? ' on' : ''}`}>
            {i < done ? '🏅' : ''}
          </span>
        ))}
      </span>
      {streak >= 2 && <span className="daily-streak">🔥 {streak}일 연속</span>}
    </div>
  )
}

export function Worlds({
  stars,
  reviewCount,
  onBack,
  onPick,
  onPlayground,
  onReview,
}: {
  stars: number
  reviewCount: number
  onBack: () => void
  onPick: (w: World) => void
  onPlayground: () => void
  onReview: () => void
}) {
  return (
    <div className="screen worlds">
      <TopBar onBack={onBack} backIcon="🏠" stars={stars}>
        <h2 className="screen-title">어디로 갈까?</h2>
      </TopBar>
      {reviewCount > 0 && (
        <button
          className="review-banner"
          onClick={() => {
            sfx.tap()
            speak('어려웠던 문제를 다시 해 볼까?')
            onReview()
          }}
        >
          🔁 틀린 문제 다시 하기 <b>{reviewCount}</b>
        </button>
      )}
      <div className="world-cards">
        {WORLDS.map((w) => (
          <button
            key={w.id}
            className={`world-card world-${w.id}`}
            onClick={() => {
              sfx.tap()
              speak(`${w.name}! ${w.intro}`)
              onPick(w)
            }}
          >
            <span className="world-emoji">{w.id === 'body' ? <Pic s=":wbc" /> : w.emoji}</span>
            <span className="world-name">{w.name}</span>
            <span className="world-deco">{w.deco.slice(0, 3).join(' ')}</span>
          </button>
        ))}
        <button
          className="world-card world-play"
          onClick={() => {
            sfx.tap()
            speak('놀이터! 시계, 돈, 규칙 찾기, 몇째일까, 분류하기처럼 재미있는 생각 놀이가 많아요!')
            onPlayground()
          }}
        >
          <span className="world-emoji">🎪</span>
          <span className="world-name">놀이터</span>
          <span className="world-deco">🎈 ⏰ 🪙</span>
        </button>
      </div>
    </div>
  )
}

export function Levels({
  world,
  progress,
  onBack,
  onPick,
  onNumbersOnly,
}: {
  world: World
  progress: Progress
  onBack: () => void
  onPick: (l: Level) => void
  onNumbersOnly: (on: boolean) => void
}) {
  const mastered = masteredLevels(progress.log)
  const rec = recommendedLevel(progress.log)
  const np = progress.settings.numbersOnly

  return (
    <div className={`screen levels world-bg-${world.id}`}>
      <Deco world={world} />
      <TopBar onBack={onBack} stars={progress.stars}>
        <h2 className="screen-title">
          {world.emoji} {world.name}
        </h2>
      </TopBar>
      <div className="mode-toggle" role="group" aria-label="보기 방식">
        {[false, true].map((on) => (
          <button
            key={String(on)}
            className={np === on ? 'on' : ''}
            onClick={() => {
              sfx.tap()
              speak(on ? '숫자만 보고 풀어 볼까?' : '그림을 보면서 풀어요')
              onNumbersOnly(on)
            }}
          >
            {on ? '🔢 숫자만' : '🖼️ 그림 보기'}
          </button>
        ))}
      </div>
      <div className="level-sections">
        {SECTIONS.map((sec) => (
          <section key={sec.title} className="level-section">
            <h3>{sec.title}</h3>
            <div className="level-grid">
              {sec.levels.map((id) => {
                const l = levelById(id)!
                const best = progress.best[bestKey(world.id, l.id)]
                return (
                  <button
                    key={l.id}
                    className={`level-card${rec === l.id ? ' recommended' : ''}`}
                    onClick={() => {
                      sfx.tap()
                      speak(levelSay(l.label, l.sub))
                      onPick(l)
                    }}
                  >
                    {rec === l.id && <span className="rec-ribbon">추천!</span>}
                    <span className="level-icon">{l.icon}</span>
                    <span className="level-text">
                      <span className="level-label">{l.label}</span>
                      <span className="level-sub">{l.sub}</span>
                      <span className="level-best">
                        {mastered.has(l.id) ? '👑 ' : ''}
                        {best !== undefined ? '⭐'.repeat(best) || '👍' : ''}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function Deco({ world }: { world: World }) {
  return (
    <div className="deco" aria-hidden>
      {world.deco.map((d, i) => (
        <span key={i} className={`deco-${i}`}>
          {d}
        </span>
      ))}
    </div>
  )
}

export type MiniKind = 'balloon' | 'stones' | 'trace' | ThinkKind

const PLAY_SECTIONS: { group: PlayGroup; label: string }[] = [
  { group: 'play', label: '🎈 신나는 놀이' },
  { group: 'number', label: '🔢 수와 계산' },
  { group: 'shape', label: '📐 모양과 재기' },
  { group: 'life', label: '🕰️ 생활 속 놀이' },
]

export function Playground({
  stars,
  reviewCount,
  onReview,
  onBack,
  onPick,
}: {
  stars: number
  reviewCount: number
  onReview: () => void
  onBack: () => void
  onPick: (k: MiniKind) => void
}) {
  const games: { kind: MiniKind; emoji: string; name: string; desc: string; say: string; group: PlayGroup }[] = [
    { kind: 'balloon', emoji: '🎈', name: '풍선 터뜨리기', desc: '정답 풍선을 톡!', say: '풍선 터뜨리기! 정답이 적힌 풍선을 터뜨려요.', group: 'play' },
    { kind: 'stones', emoji: '🦖', name: '공룡 징검다리', desc: '앞으로 뒤로 폴짝', say: '공룡 징검다리! 공룡이 몇 번 돌에 갈까요?', group: 'play' },
    { kind: 'trace', emoji: '✏️', name: '숫자 쓰기', desc: '손가락으로 따라 써요', say: '숫자 쓰기! 손가락으로 숫자를 따라 써요.', group: 'play' },
    ...THINK_KINDS.map((k) => ({ kind: k.kind, emoji: k.emoji, name: k.title, desc: k.desc, say: k.say, group: k.group })),
  ]
  return (
    <div className="screen worlds playground">
      <TopBar onBack={onBack} stars={stars}>
        <h2 className="screen-title">🎪 놀이터</h2>
      </TopBar>
      <div className="play-sections">
        {reviewCount > 0 && (
          <button
            className="review-banner"
            onClick={() => {
              sfx.tap()
              speak('틀렸던 문제를 다시 해 볼까?')
              onReview()
            }}
          >
            🔁 틀린 문제 다시 하기 <b>{reviewCount}</b>
          </button>
        )}
        {PLAY_SECTIONS.map((sec) => (
          <section key={sec.group}>
            <h3 className="play-sec-title">{sec.label}</h3>
            <div className="world-cards">
              {games
                .filter((g) => g.group === sec.group)
                .map((g) => (
                  <button
                    key={g.kind}
                    className={`world-card play-${g.kind}`}
                    onClick={() => {
                      sfx.tap()
                      speak(g.say)
                      onPick(g.kind)
                    }}
                  >
                    <span className="world-emoji">{g.emoji}</span>
                    <span className="world-name">{g.name}</span>
                    <span className="world-desc">{g.desc}</span>
                  </button>
                ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

/** 하루 이용 시간을 다 쓴 뒤 보이는 화면 */
export function Rest({ progress, onHome, onExtend }: { progress: Progress; onHome: () => void; onExtend: () => void }) {
  const [gate, setGate] = useState(false)
  return (
    <div className="screen rest">
      <Buddy equip={progress.shop.equip} sleeping />
      <h1 className="title small">오늘은 여기까지!</h1>
      <p className="subtitle">눈도 쉬고, 내일 또 만나요 🌙</p>
      <button className="big-btn primary" onClick={onHome}>
        🏠 처음으로
      </button>
      <button className="parent-link" onClick={() => setGate(true)}>
        보호자: 오늘 더 하기
      </button>
      {gate && (
        <ParentGate
          onCancel={() => setGate(false)}
          onPass={() => {
            setGate(false)
            onExtend()
          }}
        />
      )}
    </div>
  )
}
