import { useEffect, useState } from 'react'
import { ALL_STICKERS, type Level, type Sticker, type World } from './game/data'
import { pick } from './game/questions'
import { bestKey, loadProgress, saveProgress, type Progress } from './lib/storage'
import { Home, Levels, Worlds } from './screens/Menus'
import { Game } from './screens/Game'
import { Result } from './screens/Result'
import { StickerBook } from './screens/StickerBook'

type Screen =
  | { name: 'home' }
  | { name: 'worlds' }
  | { name: 'levels'; world: World }
  | { name: 'game'; world: World; level: Level; round: number }
  | { name: 'result'; world: World; level: Level; results: boolean[]; sticker: Sticker | null }
  | { name: 'stickers'; back: Screen }

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })

  useEffect(() => saveProgress(progress), [progress])

  const finishRound = (world: World, level: Level, results: boolean[]) => {
    const earned = results.filter(Boolean).length
    const missingHere = world.stickers.filter((s) => !progress.stickers.includes(s.id))
    const missingAll = ALL_STICKERS.filter((s) => !progress.stickers.includes(s.id))
    const pool = missingHere.length ? missingHere : missingAll
    const sticker = pool.length ? pick(pool) : null
    const key = bestKey(world.id, level.id)
    setProgress((p) => ({
      stars: p.stars + earned,
      stickers: sticker ? [...p.stickers, sticker.id] : p.stickers,
      best: { ...p.best, [key]: Math.max(p.best[key] ?? 0, earned) },
    }))
    setScreen({ name: 'result', world, level, results, sticker })
  }

  switch (screen.name) {
    case 'home':
      return (
        <Home
          stars={progress.stars}
          onStart={() => setScreen({ name: 'worlds' })}
          onStickers={() => setScreen({ name: 'stickers', back: screen })}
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
          onPick={(level) => setScreen({ name: 'game', world: screen.world, level, round: Date.now() })}
        />
      )
    case 'game':
      return (
        <Game
          key={screen.round}
          world={screen.world}
          level={screen.level}
          onBack={() => setScreen({ name: 'levels', world: screen.world })}
          onFinish={(results) => finishRound(screen.world, screen.level, results)}
        />
      )
    case 'result':
      return (
        <Result
          world={screen.world}
          results={screen.results}
          sticker={screen.sticker}
          onAgain={() => setScreen({ name: 'game', world: screen.world, level: screen.level, round: Date.now() })}
          onWorlds={() => setScreen({ name: 'worlds' })}
          onStickers={() => setScreen({ name: 'stickers', back: { name: 'levels', world: screen.world } })}
        />
      )
    case 'stickers':
      return <StickerBook owned={progress.stickers} stars={progress.stars} onBack={() => setScreen(screen.back)} />
  }
}
