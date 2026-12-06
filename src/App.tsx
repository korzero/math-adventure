import { useEffect, useState } from 'react'
import { ALL_STICKERS, WORLDS, type Level, type Sticker, type World } from './game/data'
import { pick } from './game/questions'
import { isMastered, levelName, recommendedLevel, reviewFacts } from './game/stats'
import {
  bestKey,
  dateKey,
  emptyProgress,
  goalStreak,
  loadProgress,
  overTimeLimit,
  saveProgress,
  todayDaily,
  type Attempt,
  type Progress,
} from './lib/storage'
import { setSlowSpeech, stopSpeaking } from './lib/speech'
import { loadClips } from './lib/voice'
import { Home, Levels, Playground, Rest, Worlds, type MiniKind } from './screens/Menus'
import { Game } from './screens/Game'
import { Result, type DailyInfo, type MasteryInfo } from './screens/Result'
import { StickerBook } from './screens/StickerBook'
import { Parent } from './screens/Parent'
import { Shop } from './screens/Shop'
import { Balloon } from './screens/Balloon'
import { Stones } from './screens/Stones'
import { Trace } from './screens/Trace'

const GOAL_BONUS = 5
const TICK = 5 // 이용 시간을 재는 간격(초)

type Screen =
  | { name: 'home' }
  | { name: 'worlds' }
  | { name: 'levels'; world: World }
  | { name: 'game'; world: World; level: Level; round: number }
  | { name: 'playground' }
  | { name: 'mini'; kind: MiniKind; world: World; round: number }
  | {
      name: 'result'
      world: World
      results: boolean[]
      earned: number
      sticker: Sticker | null
      daily: DailyInfo
      mastery: MasteryInfo | null
      timeUp: boolean
      again: Screen
      back: Screen
    }
  | { name: 'stickers'; back: Screen }
  | { name: 'parent' }
  | { name: 'shop' }
  | { name: 'rest' }

interface Finish {
  world: World
  level?: Level
  attempts: Attempt[]
  extraStars?: number
  again: Screen
  back: Screen
}

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const playing = screen.name === 'game' || screen.name === 'mini'

  useEffect(() => saveProgress(progress), [progress])
  useEffect(() => setSlowSpeech(progress.settings.slowSpeech), [progress.settings.slowSpeech])
  useEffect(() => void loadClips(), [])

  // 문제를 푸는 동안, 화면이 켜져 있을 때만 이용 시간을 잽니다
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setProgress((p) => {
        const d = todayDaily(p)
        return { ...p, daily: { ...d, seconds: d.seconds + TICK } }
      })
    }, TICK * 1000)
    return () => clearInterval(id)
  }, [playing])

  const go = (next: Screen) => {
    // 시간을 다 썼으면 새 판 대신 쉬는 화면
    if ((next.name === 'game' || next.name === 'mini') && overTimeLimit(progress)) {
      stopSpeaking()
      setScreen({ name: 'rest' })
    } else setScreen(next)
  }

  const finishRound = ({ world, level, attempts, extraStars = 0, again, back }: Finish) => {
    const p = progress
    const earned = attempts.filter((a) => a.ok).length + extraStars
    const missingHere = world.stickers.filter((s) => !p.stickers.includes(s.id))
    const missingAll = ALL_STICKERS.filter((s) => !p.stickers.includes(s.id))
    const pool = missingHere.length ? missingHere : missingAll
    const sticker = pool.length ? pick(pool) : null

    const today = dateKey()
    const goal = p.settings.dailyGoal
    const d = todayDaily(p)
    const done = d.rounds + 1
    const justReached = done === goal && !p.goalDays.includes(today)
    const bonus = justReached ? GOAL_BONUS : 0
    const log = [...p.log, ...attempts]

    let mastery: MasteryInfo | null = null
    if (level && !isMastered(p.log, level.id) && isMastered(log, level.id)) {
      const rec = recommendedLevel(log)
      mastery = {
        name: levelName(level.id),
        next: rec ? levelName(rec) : null,
        tryNumbers: level.numbersOk && !p.settings.numbersOnly,
      }
    }

    const best = level
      ? { ...p.best, [bestKey(world.id, level.id)]: Math.max(p.best[bestKey(world.id, level.id)] ?? 0, earned) }
      : p.best

    const next: Progress = {
      ...p,
      stars: p.stars + earned + bonus,
      stickers: sticker ? [...p.stickers, sticker.id] : p.stickers,
      best,
      log,
      daily: { ...d, rounds: done },
      goalDays: justReached ? [...p.goalDays, today] : p.goalDays,
    }
    setProgress(next)
    setScreen({
      name: 'result',
      world,
      results: attempts.map((a) => a.ok),
      earned,
      sticker,
      daily: { done, goal, justReached, bonus, streak: goalStreak(next) },
      mastery,
      timeUp: overTimeLimit(next),
      again,
      back,
    })
  }

  const startGame = (world: World, level: Level) => go({ name: 'game', world, level, round: Date.now() })
  const startMini = (kind: MiniKind) => go({ name: 'mini', kind, world: pick(WORLDS), round: Date.now() })

  switch (screen.name) {
    case 'home':
      return (
        <Home
          progress={progress}
          onStart={() => setScreen({ name: 'worlds' })}
          onStickers={() => setScreen({ name: 'stickers', back: screen })}
          onShop={() => setScreen({ name: 'shop' })}
          onParent={() => setScreen({ name: 'parent' })}
        />
      )
    case 'worlds':
      return (
        <Worlds
          stars={progress.stars}
          onBack={() => setScreen({ name: 'home' })}
          onPick={(world) => setScreen({ name: 'levels', world })}
          onPlayground={() => setScreen({ name: 'playground' })}
        />
      )
    case 'levels':
      return (
        <Levels
          world={screen.world}
          progress={progress}
          onBack={() => setScreen({ name: 'worlds' })}
          onPick={(level) => startGame(screen.world, level)}
          onNumbersOnly={(on) => setProgress({ ...progress, settings: { ...progress.settings, numbersOnly: on } })}
        />
      )
    case 'game':
      return (
        <Game
          key={screen.round}
          world={screen.world}
          level={screen.level}
          review={reviewFacts(progress.log, screen.level.id)}
          numbersOnly={progress.settings.numbersOnly}
          voicePraise={progress.settings.voicePraise}
          onBack={() => setScreen({ name: 'levels', world: screen.world })}
          onFinish={(attempts) =>
            finishRound({
              world: screen.world,
              level: screen.level,
              attempts,
              again: { ...screen, round: Date.now() },
              back: { name: 'levels', world: screen.world },
            })
          }
        />
      )
    case 'playground':
      return <Playground stars={progress.stars} onBack={() => setScreen({ name: 'worlds' })} onPick={startMini} />
    case 'mini': {
      const k = screen.round
      const common = { onBack: () => setScreen({ name: 'playground' }) }
      const finish = (attempts: Attempt[], extraStars = 0) =>
        finishRound({
          world: screen.world,
          attempts,
          extraStars,
          again: { ...screen, round: Date.now() },
          back: { name: 'playground' },
        })
      if (screen.kind === 'balloon')
        return <Balloon key={k} {...common} world={screen.world.id} voicePraise={progress.settings.voicePraise} onFinish={finish} />
      if (screen.kind === 'stones')
        return <Stones key={k} {...common} world={screen.world.id} voicePraise={progress.settings.voicePraise} onFinish={finish} />
      return (
        <Trace
          key={k}
          {...common}
          traced={progress.traced}
          onDigit={(d) => setProgress((p) => ({ ...p, traced: { ...p.traced, [d]: (p.traced[d] ?? 0) + 1 } }))}
          onFinish={(done) => finish([], done.length)}
        />
      )
    }
    case 'result':
      return (
        <Result
          world={screen.world.id}
          results={screen.results}
          earned={screen.earned}
          sticker={screen.sticker}
          daily={screen.daily}
          mastery={screen.mastery}
          timeUp={screen.timeUp}
          equip={progress.shop.equip}
          onAgain={() => go(screen.again)}
          onWorlds={() => setScreen(screen.back)}
          onStickers={() => setScreen({ name: 'stickers', back: screen.back })}
          onRest={() => setScreen({ name: 'rest' })}
        />
      )
    case 'stickers':
      return <StickerBook owned={progress.stickers} stars={progress.stars} onBack={() => setScreen(screen.back)} />
    case 'shop':
      return (
        <Shop
          progress={progress}
          onBack={() => setScreen({ name: 'home' })}
          onChange={(shop, stars) => setProgress({ ...progress, shop, stars })}
        />
      )
    case 'rest':
      return (
        <Rest
          progress={progress}
          onHome={() => setScreen({ name: 'home' })}
          onExtend={() => {
            setProgress({ ...progress, daily: { ...todayDaily(progress), extended: true } })
            setScreen({ name: 'home' })
          }}
        />
      )
    case 'parent':
      return (
        <Parent
          progress={progress}
          onBack={() => setScreen({ name: 'home' })}
          onSettings={(settings) => setProgress({ ...progress, settings })}
          onRestore={(p) => setProgress(p)}
          onClearLog={() => setProgress({ ...progress, log: [] })}
          onResetAll={() => setProgress(emptyProgress(progress.settings))}
        />
      )
  }
}
