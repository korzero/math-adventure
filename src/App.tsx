import { useEffect, useState } from 'react'
import { ALL_STICKERS, type Level, type Sticker, type World } from './game/data'
import { pick } from './game/questions'
import { reviewFacts } from './game/stats'
import {
  bestKey,
  dateKey,
  emptyProgress,
  goalStreak,
  loadProgress,
  roundsToday,
  saveProgress,
  type Attempt,
  type Progress,
} from './lib/storage'
import { setSlowSpeech } from './lib/speech'
import { Home, Levels, Worlds } from './screens/Menus'
import { Game } from './screens/Game'
import { Result, type DailyInfo } from './screens/Result'
import { StickerBook } from './screens/StickerBook'
import { Parent } from './screens/Parent'

const GOAL_BONUS = 5

type Screen =
  | { name: 'home' }
  | { name: 'worlds' }
  | { name: 'levels'; world: World }
  | { name: 'game'; world: World; level: Level; round: number }
  | { name: 'result'; world: World; level: Level; results: boolean[]; sticker: Sticker | null; daily: DailyInfo }
  | { name: 'stickers'; back: Screen }
  | { name: 'parent' }

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  useEffect(() => saveProgress(progress), [progress])
  useEffect(() => setSlowSpeech(progress.settings.slowSpeech), [progress.settings.slowSpeech])

  const finishRound = (world: World, level: Level, attempts: Attempt[]) => {
    const p = progress
    const earned = attempts.filter((a) => a.ok).length
    const missingHere = world.stickers.filter((s) => !p.stickers.includes(s.id))
    const missingAll = ALL_STICKERS.filter((s) => !p.stickers.includes(s.id))
    const pool = missingHere.length ? missingHere : missingAll
    const sticker = pool.length ? pick(pool) : null

    const today = dateKey()
    const goal = p.settings.dailyGoal
    const done = roundsToday(p) + 1
    const justReached = done === goal && !p.goalDays.includes(today)
    const bonus = justReached ? GOAL_BONUS : 0
    const key = bestKey(world.id, level.id)

    const next: Progress = {
      ...p,
      stars: p.stars + earned + bonus,
      stickers: sticker ? [...p.stickers, sticker.id] : p.stickers,
      best: { ...p.best, [key]: Math.max(p.best[key] ?? 0, earned) },
      log: [...p.log, ...attempts],
      daily: { date: today, rounds: done },
      goalDays: justReached ? [...p.goalDays, today] : p.goalDays,
    }
    setProgress(next)
    setScreen({
      name: 'result',
      world,
      level,
      results: attempts.map((a) => a.ok),
      sticker,
      daily: { done, goal, justReached, bonus, streak: goalStreak(next) },
    })
  }

  const startGame = (world: World, level: Level) => setScreen({ name: 'game', world, level, round: Date.now() })

  switch (screen.name) {
    case 'home':
      return (
        <Home
          progress={progress}
          onStart={() => setScreen({ name: 'worlds' })}
          onStickers={() => setScreen({ name: 'stickers', back: screen })}
          onParent={() => setScreen({ name: 'parent' })}
        />
      )
    case 'worlds':
      return (
        <Worlds
          stars={progress.stars}
          onBack={() => setScreen({ name: 'home' })}
          onPick={(world) => setScreen({ name: 'levels', world })}
        />
      )
    case 'levels':
      return (
        <Levels
          world={screen.world}
          progress={progress}
          onBack={() => setScreen({ name: 'worlds' })}
          onPick={(level) => startGame(screen.world, level)}
        />
      )
    case 'game':
      return (
        <Game
          key={screen.round}
          world={screen.world}
          level={screen.level}
          review={reviewFacts(progress.log, screen.level.id)}
          onBack={() => setScreen({ name: 'levels', world: screen.world })}
          onFinish={(attempts) => finishRound(screen.world, screen.level, attempts)}
        />
      )
    case 'result':
      return (
        <Result
          world={screen.world}
          results={screen.results}
          sticker={screen.sticker}
          daily={screen.daily}
          onAgain={() => startGame(screen.world, screen.level)}
          onWorlds={() => setScreen({ name: 'worlds' })}
          onStickers={() => setScreen({ name: 'stickers', back: { name: 'levels', world: screen.world } })}
        />
      )
    case 'stickers':
      return <StickerBook owned={progress.stickers} stars={progress.stars} onBack={() => setScreen(screen.back)} />
    case 'parent':
      return (
        <Parent
          progress={progress}
          onBack={() => setScreen({ name: 'home' })}
          onSettings={(settings) => setProgress({ ...progress, settings })}
          onClearLog={() => setProgress({ ...progress, log: [] })}
          onResetAll={() => setProgress(emptyProgress(progress.settings))}
        />
      )
  }
}
