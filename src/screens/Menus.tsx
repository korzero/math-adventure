import { LEVELS, WORLDS, type Level, type World } from '../game/data'
import { TopBar } from '../components/TopBar'
import { bestKey, type Progress } from '../lib/storage'
import { speak } from '../lib/speech'
import { sfx, unlockAudio } from '../lib/sound'
import { APP_TITLE, CALL, KID_NAME } from '../config'

if (typeof document !== 'undefined') document.title = APP_TITLE

export function Home({ stars, onStart, onStickers }: { stars: number; onStart: () => void; onStickers: () => void }) {
  return (
    <div className="screen home">
      <TopBar stars={stars} />
      <div className="home-heroes">
        <span>🐶</span>
        <span>🦖</span>
        <span>🚗</span>
      </div>
      <h1 className="title">
        {KID_NAME ? (
          <>
            {KID_NAME}의
            <br />
          </>
        ) : null}
        숫자 모험
      </h1>
      <p className="subtitle">더하기 · 빼기 놀이</p>
      <button
        className="big-btn primary"
        onClick={() => {
          unlockAudio()
          sfx.fanfare()
          speak(`${CALL}숫자 모험을 떠나 볼까?`)
          onStart()
        }}
      >
        시작하기 ▶
      </button>
      <button
        className="big-btn secondary"
        onClick={() => {
          unlockAudio()
          sfx.tap()
          speak('스티커북')
          onStickers()
        }}
      >
        📒 스티커북
      </button>
    </div>
  )
}

export function Worlds({ stars, onBack, onPick }: { stars: number; onBack: () => void; onPick: (w: World) => void }) {
  return (
    <div className="screen worlds">
      <TopBar onBack={onBack} backIcon="🏠" stars={stars}>
        <h2 className="screen-title">어디로 갈까?</h2>
      </TopBar>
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
            <span className="world-emoji">{w.emoji}</span>
            <span className="world-name">{w.name}</span>
            <span className="world-deco">{w.deco.slice(0, 3).join(' ')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Levels({
  world,
  progress,
  onBack,
  onPick,
}: {
  world: World
  progress: Progress
  onBack: () => void
  onPick: (l: Level) => void
}) {
  return (
    <div className={`screen levels world-bg-${world.id}`}>
      <Deco world={world} />
      <TopBar onBack={onBack} stars={progress.stars}>
        <h2 className="screen-title">
          {world.emoji} {world.name}
        </h2>
      </TopBar>
      <div className="level-grid">
        {LEVELS.map((l) => {
          const best = progress.best[bestKey(world.id, l.id)]
          return (
            <button
              key={l.id}
              className="level-card"
              onClick={() => {
                sfx.tap()
                speak(`${l.label}, ${l.sub}`)
                onPick(l)
              }}
            >
              <span className="level-num">{l.id}</span>
              <span className="level-icon">{l.icon}</span>
              <span className="level-label">{l.label}</span>
              <span className="level-sub">{l.sub}</span>
              <span className="level-best">{best !== undefined ? '⭐'.repeat(best) || '👍' : '　'}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Deco({ world }: { world: World }) {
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
