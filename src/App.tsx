import { useEffect, useState } from 'react'
import { ALL_STICKERS, REVIEW_LEVEL, WORLDS, type Level, type Sticker, type World } from './game/data'
import { pick, shuffle } from './game/questions'
import { allReviewFacts, isMastered, levelName, recommendedLevel, reviewFacts } from './game/stats'
import {
  addKindStat,
  addAct,
  addMissed,
  recentDays,
  bestKey,
  removeMissed,
  MAX_LETTERS,
  type MissedArea,
  dateKey,
  emptyProgress,
  goalStreak,
  loadProgress,
  overTimeLimit,
  saveProgress,
  todayDaily,
  MAX_COLORINGS,
  MAX_DRAWINGS,
  type Artwork,
  type Attempt,
  type Little,
  type Progress,
} from './lib/storage'
import { setSlowSpeech, setVoicePreference, stopSpeaking } from './lib/speech'
import { setChildName } from './game/phrases'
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
import { Notice } from './components/Notice'
import { CodePath } from './think/CodePath'
import { Versus } from './think/Versus'
import { Tangram } from './think/Tangram'
import { Rhythm } from './think/Rhythm'
import { Moves } from './think/Moves'
import { Geoboard } from './think/Geoboard'
import { Sliding } from './think/Sliding'
import { Pipes } from './think/Pipes'
import { Market } from './think/Market'
import { House, type HouseSub } from './house/House'
import { Timer } from './house/Timer'
import { Chores } from './house/Chores'
import { Diary } from './house/Diary'
import { LetterWriter } from './house/Letter'
import { Bedtime } from './house/Bedtime'
import { TicTac } from './think/TicTac'
import { routineRound } from './think/seven'
import { challengeRound } from './game/challenge'
import type { ChoiceQuestion } from './game/choice'
import { digitItems } from './game/trace'
import { LittleDone, LittleRoom, STAMPS_PER_BOARD, type LittleKind } from './little/LittleRoom'
import { Coloring } from './little/Coloring'
import { Memory } from './little/Memory'
import { Hidden } from './little/Hidden'
import { Maze } from './little/Maze'
import { Puzzle } from './little/Puzzle'
import { Quiz } from './little/Quiz'
import { Bubbles } from './little/Bubbles'
import { Piano } from './little/Piano'
import { Dots } from './little/Dots'
import { HangulMenu } from './hangul/HangulMenu'
import { ChoiceGame } from './components/ChoiceGame'
import { HANGUL_KINDS, makeHangulRound, type HangulKind } from './hangul/questions'
import { abcTraceItems, hangulTraceItems } from './hangul/write'
import { WordOfDay } from './hangul/WordOfDay'
import { Dictation } from './hangul/Dictation'
import { StoryOrder } from './hangul/StoryOrder'
import { SentenceBuild } from './hangul/SentenceBuild'
import { arrangeRound } from './hangul/extra'
import { makeDictationRound, storyRound } from './hangul/more'
import { todayWord } from './hangul/words'
import { THINK_KINDS, makeThinkRound } from './think/questions'
import { Sudoku } from './think/Sudoku'
import { SpotDiff } from './think/SpotDiff'
import { NumberOrder } from './think/NumberOrder'
import { DiceRoad } from './think/DiceRoad'
import { PictureBook } from './hangul/PictureBook'
import { loadBookClips } from './lib/bookVoice'
import { Mirror } from './think/Mirror'
import { Simon } from './think/Simon'

const GOAL_BONUS = 5
/** 이용 시간을 재고, 시간을 다 쓰면 막는 화면 */
const PLAY_SCREENS = ['game', 'review', 'mini', 'hangul-game', 'review-choice', 'challenge']

const CHALLENGE_SIZE = 5
const CHALLENGE_BONUS = 5
const TICK = 5 // 이용 시간을 재는 간격(초)

type Screen =
  | { name: 'home' }
  | { name: 'worlds' }
  | { name: 'levels'; world: World }
  | { name: 'game'; world: World; level: Level; round: number }
  | { name: 'review'; world: World; round: number }
  | { name: 'word' }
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
  | { name: 'little' }
  | { name: 'hangul' }
  | { name: 'hangul-game'; kind: HangulKind; round: number }
  | { name: 'little-play'; kind: LittleKind; round: number }
  | { name: 'little-done'; kind: LittleKind; trophy: boolean }
  | { name: 'review-choice'; area: MissedArea; round: number }
  | { name: 'challenge'; round: number }
  | { name: 'house'; sub?: HouseSub }

interface Finish {
  world: World
  level?: Level
  attempts: Attempt[]
  extraStars?: number
  /** 결과 화면의 별 줄 (기본: attempts의 정답 여부) */
  results?: boolean[]
  /** 학습 기록 말고 따로 남길 것 (한글 놀이 기록 등) */
  patch?: (p: Progress) => Progress
  again: Screen
  back: Screen
}

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const playing = PLAY_SCREENS.includes(screen.name)

  useEffect(() => saveProgress(progress), [progress])
  useEffect(() => setSlowSpeech(progress.settings.slowSpeech), [progress.settings.slowSpeech])
  useEffect(() => setVoicePreference(progress.settings.voice), [progress.settings.voice])
  useEffect(() => setChildName(progress.settings.childName), [progress.settings.childName])
  useEffect(() => void loadClips(), [])
  useEffect(() => void loadBookClips(), [])

  // 문제를 푸는 동안, 화면이 켜져 있을 때만 이용 시간을 잽니다
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      setProgress((p) => {
        const d = todayDaily(p)
        const day = dateKey()
        return { ...p, daily: { ...d, seconds: d.seconds + TICK }, usage: recentDays({ ...p.usage, [day]: (p.usage[day] ?? 0) + TICK }) }
      })
    }, TICK * 1000)
    return () => clearInterval(id)
  }, [playing])

  const go = (next: Screen) => {
    // 시간을 다 썼으면 새 판 대신 쉬는 화면
    if (PLAY_SCREENS.includes(next.name) && overTimeLimit(progress)) {
      stopSpeaking()
      setScreen({ name: 'rest' })
    } else if (next.name === 'review' && !allReviewFacts(progress.log).length) {
      // 다시 할 문제를 다 맞혔으면 세계 고르기로
      setScreen({ name: 'worlds' })
    } else setScreen(next)
  }

  const finishRound = ({ world, level, attempts, extraStars = 0, results, patch, again, back }: Finish) => {
    const p = patch ? patch(progress) : progress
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

    // 주간 보고에 쓸 오늘 한 놀이
    const act =
      screen.name === 'game'
        ? `math:${screen.world.id}-${screen.level.id}`
        : screen.name === 'review'
          ? 'math:review'
          : screen.name === 'mini'
            ? `think:${screen.kind}`
            : screen.name === 'hangul-game'
              ? `hangul:${screen.kind}`
              : screen.name === 'review-choice'
                ? `review:${screen.area}`
                : screen.name === 'challenge'
                  ? 'challenge:today'
                  : `etc:${screen.name}`
    const resultList = results ?? attempts.map((a) => a.ok)

    const next: Progress = {
      ...p,
      acts: addAct(p.acts, act, resultList),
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
      results: results ?? attempts.map((a) => a.ok),
      earned,
      sticker,
      daily: { done, goal, justReached, bonus, streak: goalStreak(next) },
      mastery,
      timeUp: overTimeLimit(next),
      again,
      back,
    })
  }

  // 꼬마 놀이방: 이용 시간에 세지 않고, 형·언니 기록과 따로 둡니다
  const finishLittle = (kind: LittleKind, change: (l: Little) => Little = (l) => l) => {
    const l = change(progress.little)
    const stamps = l.stamps + 1
    const trophy = stamps >= STAMPS_PER_BOARD
    setProgress({
      ...progress,
      little: { ...l, plays: l.plays + 1, stamps: trophy ? 0 : stamps, trophies: l.trophies + (trophy ? 1 : 0) },
    })
    setScreen({ name: 'little-done', kind, trophy })
  }

  const saveArt = (art: Artwork) =>
    finishLittle('coloring', (l) => {
      // 오래된 것부터 지워 저장 공간을 지킵니다
      const all = [...l.gallery, art]
      const keep = (kind: Artwork['kind'], max: number) => all.filter((a) => a.kind === kind).slice(-max)
      const kept = new Set([...keep('color', MAX_COLORINGS), ...keep('draw', MAX_DRAWINGS)])
      return { ...l, gallery: all.filter((a) => kept.has(a)) }
    })

  const traceOne = (g: string) => setProgress((p) => ({ ...p, traced: { ...p.traced, [g]: (p.traced[g] ?? 0) + 1 } }))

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
          onLittle={() => setScreen({ name: 'little' })}
          onHangul={() => setScreen({ name: 'hangul' })}
          onChallenge={() => go({ name: 'challenge', round: Date.now() })}
          onHouse={() => setScreen({ name: 'house' })}
        />
      )
    case 'worlds':
      return (
        <Worlds
          stars={progress.stars}
          onBack={() => setScreen({ name: 'home' })}
          onPick={(world) => setScreen({ name: 'levels', world })}
          onPlayground={() => setScreen({ name: 'playground' })}
          reviewCount={allReviewFacts(progress.log).length}
          onReview={() => go({ name: 'review', world: pick(WORLDS), round: Date.now() })}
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
          roundSize={progress.settings.roundSize}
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
    case 'review':
      return (
        <Game
          key={screen.round}
          world={screen.world}
          level={REVIEW_LEVEL}
          review={[]}
          fixed={allReviewFacts(progress.log).slice(0, progress.settings.roundSize)}
          numbersOnly={false}
          voicePraise={progress.settings.voicePraise}
          roundSize={progress.settings.roundSize}
          onBack={() => setScreen({ name: 'worlds' })}
          onFinish={(attempts) =>
            finishRound({
              world: screen.world,
              attempts,
              again: { name: 'review', world: pick(WORLDS), round: Date.now() },
              back: { name: 'worlds' },
            })
          }
        />
      )
    case 'playground':
      return (
        <Playground
          stars={progress.stars}
          reviewCount={progress.missed.filter((m) => m.area === 'think').length}
          onReview={() => go({ name: 'review-choice', area: 'think', round: Date.now() })}
          onBack={() => setScreen({ name: 'worlds' })}
          onPick={startMini}
        />
      )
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
        return <Balloon key={k} {...common} count={progress.settings.roundSize} world={screen.world.id} voicePraise={progress.settings.voicePraise} onFinish={finish} />
      if (screen.kind === 'stones')
        return <Stones key={k} {...common} count={progress.settings.roundSize} world={screen.world.id} voicePraise={progress.settings.voicePraise} onFinish={finish} />
      if (screen.kind === 'trace')
        return (
          <Trace
            key={k}
            {...common}
            make={() => digitItems(progress.traced)}
            onGlyph={traceOne}
            onFinish={(done) => finish([], done.length)}
          />
        )
      const think = THINK_KINDS.find((x) => x.kind === screen.kind)!
      const finishThink = (results: boolean[]) =>
        finishRound({
          world: screen.world,
          attempts: [],
          extraStars: results.filter(Boolean).length,
          results,
          patch: (p) => ({ ...p, think: addKindStat(p.think, think.kind, results) }),
          again: { ...screen, round: Date.now() },
          back: { name: 'playground' },
        })
      // 보기를 골라 푸는 놀이는 틀린 문제를 모아 두어요
      const finishThinkChoice = (results: boolean[], qs: ChoiceQuestion[]) => {
        const wrong = qs.filter((_, i) => results[i] === false)
        finishRound({
          world: screen.world,
          attempts: [],
          extraStars: results.filter(Boolean).length,
          results,
          patch: (p) => ({ ...p, think: addKindStat(p.think, think.kind, results), missed: addMissed(p.missed, 'think', wrong) }),
          again: { ...screen, round: Date.now() },
          back: { name: 'playground' },
        })
      }
      if (think.kind === 'sudoku') return <Sudoku key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'mirror') return <Mirror key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'simon') return <Simon key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'diff') return <SpotDiff key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'order') return <NumberOrder key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'dice') return <DiceRoad key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'code') return <CodePath key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'versus') return <Versus key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'tangram') return <Tangram key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'rhythm') return <Rhythm key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'moves') return <Moves key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'geo') return <Geoboard key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'slide') return <Sliding key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'pipes') return <Pipes key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'market') return <Market key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'tictac') return <TicTac key={k} {...common} onFinish={finishThink} />
      if (think.kind === 'routine')
        return (
          <StoryOrder
            key={k}
            {...common}
            make={() => routineRound(progress.settings.roundSize)}
            voicePraise={progress.settings.voicePraise}
            onFinish={finishThink}
          />
        )
      return (
        <ChoiceGame
          key={k}
          {...common}
          make={() => (makeThinkRound(think.kind, progress.settings.roundSize))}
          icon={think.emoji}
          className="think-game"
          voicePraise={progress.settings.voicePraise}
          onFinish={finishThinkChoice}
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
    case 'hangul':
      return (
        <HangulMenu
          stars={progress.stars}
          newWord={!todayWord(progress.words, progress.wordDate).got}
          onBack={() => setScreen({ name: 'home' })}
          onPick={(kind) => go({ name: 'hangul-game', kind, round: Date.now() })}
          onWord={() => setScreen({ name: 'word' })}
          reviewCount={progress.missed.filter((m) => m.area === 'hangul').length}
          onReview={() => go({ name: 'review-choice', area: 'hangul', round: Date.now() })}
        />
      )
    case 'word':
      return (
        <WordOfDay
          words={progress.words}
          wordDate={progress.wordDate}
          stars={progress.stars}
          onBack={() => setScreen({ name: 'hangul' })}
          onCollect={(w) =>
            setProgress((p) => ({ ...p, words: [...p.words.filter((x) => x !== w), w], wordDate: dateKey(), stars: p.stars + 1 }))
          }
        />
      )
    case 'hangul-game': {
      const kind = screen.kind
      const finishHangul = (results: boolean[], more: (p: Progress) => Progress = (p) => p) =>
        finishRound({
          world: pick(WORLDS),
          attempts: [],
          extraStars: results.filter(Boolean).length,
          results,
          patch: (p) => more({ ...p, hangul: addKindStat(p.hangul, kind, results) }),
          again: { ...screen, round: Date.now() },
          back: { name: 'hangul' },
        })
      if (kind === 'write')
        return (
          <Trace
            key={screen.round}
            make={() => hangulTraceItems(progress.traced)}
            onBack={() => setScreen({ name: 'hangul' })}
            onGlyph={traceOne}
            onFinish={(done, total) => finishHangul(Array.from({ length: total }, (_, i) => i < done.length))}
          />
        )
      if (kind === 'abcwrite')
        return (
          <Trace
            key={screen.round}
            make={() => abcTraceItems(progress.traced)}
            onBack={() => setScreen({ name: 'hangul' })}
            onGlyph={traceOne}
            onFinish={(done, total) => finishHangul(Array.from({ length: total }, (_, i) => i < done.length))}
          />
        )
      if (kind === 'dictation')
        return (
          <Dictation
            key={screen.round}
            make={() => makeDictationRound(progress.settings.roundSize)}
            voicePraise={progress.settings.voicePraise}
            onBack={() => setScreen({ name: 'hangul' })}
            onFinish={finishHangul}
          />
        )
      if (kind === 'myname') {
        const name = progress.settings.childName.replace(/[ㄱ-ㅣ]/g, '')
        if (!name)
          return (
            <Notice
              emoji="📛"
              title="이름을 알려 주세요"
              text="보호자 화면 → 설정 → 아이 이름에 이름을 넣으면, 내 이름을 따라 쓸 수 있어요."
              say="엄마 아빠에게 보호자 화면에서 내 이름을 넣어 달라고 해요."
              onBack={() => setScreen({ name: 'hangul' })}
            />
          )
        return (
          <Trace
            key={screen.round}
            make={() =>
              [...name].map((g, i) => ({
                glyph: g,
                say: i === 0 ? `${name}! 내 이름의 첫 글자 ${g}! 따라 써 볼까?` : `${name}의 ${g}! 따라 써 볼까?`,
                doneSay: i === name.length - 1 ? `${name}! 내 이름을 다 썼어요!` : `잘 썼어요! ${g}!`,
                side: (
                  <div className="trace-example name-example">
                    {[...name].map((c, k) => (
                      <span key={k} className={k === i ? 'on' : ''}>
                        {c}
                      </span>
                    ))}
                  </div>
                ),
              }))
            }
            onBack={() => setScreen({ name: 'hangul' })}
            onGlyph={traceOne}
            onFinish={(done, total) => finishHangul(Array.from({ length: total }, (_, i) => i < done.length))}
          />
        )
      }
      if (kind === 'book')
        return (
          <PictureBook
            key={screen.round}
            voicePraise={progress.settings.voicePraise}
            onBack={() => setScreen({ name: 'hangul' })}
            onFinish={finishHangul}
          />
        )
      if (kind === 'arrange')
        return (
          <SentenceBuild
            key={screen.round}
            make={() => arrangeRound(progress.settings.roundSize)}
            voicePraise={progress.settings.voicePraise}
            onBack={() => setScreen({ name: 'hangul' })}
            onFinish={finishHangul}
          />
        )
      if (kind === 'story')
        return (
          <StoryOrder
            key={screen.round}
            make={() => storyRound(progress.settings.roundSize)}
            voicePraise={progress.settings.voicePraise}
            onBack={() => setScreen({ name: 'hangul' })}
            onFinish={finishHangul}
          />
        )
      return (
        <ChoiceGame
          key={screen.round}
          make={() => (makeHangulRound(kind, progress.settings.roundSize))}
          icon={HANGUL_KINDS.find((k) => k.kind === kind)!.emoji}
          className="hangul-game"
          voicePraise={progress.settings.voicePraise}
          onBack={() => setScreen({ name: 'hangul' })}
          onFinish={(results, qs) => {
            const wrong = qs.filter((_, i) => results[i] === false)
            finishHangul(results, (p) => ({ ...p, missed: addMissed(p.missed, 'hangul', wrong) }))
          }}
        />
      )
    }
    case 'review-choice': {
      const area = screen.area
      const back: Screen = area === 'think' ? { name: 'playground' } : { name: 'hangul' }
      const mine = progress.missed.filter((m) => m.area === area)
      if (!mine.length)
        return (
          <Notice
            emoji="🎉"
            title="다시 할 문제가 없어요"
            text="틀렸던 문제를 모두 맞혔어요!"
            say="틀렸던 문제를 모두 맞혔어요! 최고예요!"
            onBack={() => setScreen(back)}
          />
        )
      return (
        <ChoiceGame
          key={screen.round}
          make={() => shuffle(mine.map((m) => m.q)).slice(0, progress.settings.roundSize).map((q) => ({ ...q, choices: shuffle(q.choices) }))}
          icon="🔁"
          className={area === 'think' ? 'think-game' : 'hangul-game'}
          voicePraise={progress.settings.voicePraise}
          onBack={() => setScreen(back)}
          onFinish={(results, qs) => {
            const right = qs.filter((_, i) => results[i])
            finishRound({
              world: pick(WORLDS),
              attempts: [],
              extraStars: results.filter(Boolean).length,
              results,
              patch: (p) => ({ ...p, missed: removeMissed(p.missed, area, right) }),
              again: { ...screen, round: Date.now() },
              back,
            })
          }}
        />
      )
    }
    case 'challenge': {
      const today = dateKey()
      const first = !progress.challengeDays.includes(today)
      return (
        <ChoiceGame
          key={screen.round}
          make={() => (challengeRound(today, CHALLENGE_SIZE))}
          icon="🌟"
          className="think-game challenge-game"
          voicePraise={progress.settings.voicePraise}
          onBack={() => setScreen({ name: 'home' })}
          onFinish={(results, qs) => {
            // 틀린 문제는 놀이터·한글 놀이의 다시 하기로
            const wrong = qs.filter((_, i) => results[i] === false)
            const isHangul = (q: ChoiceQuestion) => HANGUL_KINDS.some((k) => k.kind === q.kind)
            finishRound({
              world: pick(WORLDS),
              attempts: [],
              extraStars: results.filter(Boolean).length + (first ? CHALLENGE_BONUS : 0),
              results,
              patch: (p) => ({
                ...p,
                challengeDays: first ? [...p.challengeDays, today] : p.challengeDays,
                missed: addMissed(addMissed(p.missed, 'think', wrong.filter((q) => !isHangul(q))), 'hangul', wrong.filter(isHangul)),
              }),
              again: { ...screen, round: Date.now() },
              back: { name: 'home' },
            })
          }}
        />
      )
    }
    case 'house': {
      const today = dateKey()
      const toHouse = () => setScreen({ name: 'house' })
      const giveStar = (patch: (p: Progress) => Progress) => setProgress((p) => ({ ...patch(p), stars: p.stars + 1 }))
      if (screen.sub === 'timer')
        return (
          <Timer
            doneToday={progress.timers[today] ?? []}
            onBack={toHouse}
            onDone={(id) => {
              // 종류마다 하루 한 번 별
              const first = !(progress.timers[today] ?? []).includes(id)
              const patch = (p: Progress) => ({ ...p, timers: recentDays({ ...p.timers, [today]: [...(p.timers[today] ?? []), id] }) })
              if (first) giveStar(patch)
              else setProgress(patch)
            }}
          />
        )
      if (screen.sub === 'chores')
        return (
          <Chores
            chores={progress.chores}
            onBack={toHouse}
            onGive={(id) => giveStar((p) => ({ ...p, chores: recentDays({ ...p.chores, [today]: [...new Set([...(p.chores[today] ?? []), id])] }) }))}
          />
        )
      if (screen.sub === 'diary') return <Diary onBack={toHouse} onSaved={() => setProgress((p) => ({ ...p, acts: addAct(p.acts, 'house:diary', [true]) }))} />
      if (screen.sub === 'letter')
        return (
          <LetterWriter
            letters={progress.letters}
            onBack={toHouse}
            onSend={(l) => setProgress((p) => ({ ...p, letters: [...p.letters, l].slice(-MAX_LETTERS), acts: addAct(p.acts, 'house:letter', [true]) }))}
          />
        )
      if (screen.sub === 'bedtime') return <Bedtime onBack={toHouse} />
      const timersToday = progress.timers[today]?.length ?? 0
      const choresToday = progress.chores[today]?.length ?? 0
      return (
        <House
          stars={progress.stars}
          badges={{ timer: timersToday ? `✅ ${timersToday}` : undefined, chores: choresToday ? `⭐ ${choresToday}` : undefined }}
          onBack={() => setScreen({ name: 'home' })}
          onPick={(sub) => setScreen({ name: 'house', sub })}
        />
      )
    }
    case 'little':
      return (
        <LittleRoom
          little={progress.little}
          onBack={() => setScreen({ name: 'home' })}
          onPick={(kind) => setScreen({ name: 'little-play', kind, round: Date.now() })}
        />
      )
    case 'little-play': {
      const toRoom = () => setScreen({ name: 'little' })
      const done = () => finishLittle(screen.kind)
      if (screen.kind === 'coloring')
        return (
          <Coloring
            gallery={progress.little.gallery}
            onBack={toRoom}
            onSave={saveArt}
            onDelete={(id) =>
              setProgress((p) => ({ ...p, little: { ...p.little, gallery: p.little.gallery.filter((a) => a.id !== id) } }))
            }
          />
        )
      if (screen.kind === 'memory') return <Memory key={screen.round} onBack={toRoom} onDone={done} />
      if (screen.kind === 'hidden') return <Hidden key={screen.round} onBack={toRoom} onDone={done} />
      if (screen.kind === 'maze') return <Maze key={screen.round} onBack={toRoom} onDone={done} />
      if (screen.kind === 'puzzle') return <Puzzle key={screen.round} onBack={toRoom} onDone={done} />
      if (screen.kind === 'bubbles') return <Bubbles key={screen.round} onBack={toRoom} onDone={done} />
      if (screen.kind === 'piano') return <Piano key={screen.round} onBack={toRoom} onDone={done} />
      if (screen.kind === 'dots') return <Dots key={screen.round} onBack={toRoom} onDone={done} />
      return <Quiz key={screen.round} kind={screen.kind} onBack={toRoom} onDone={done} />
    }
    case 'little-done':
      return (
        <LittleDone
          little={progress.little}
          trophy={screen.trophy}
          onAgain={() => setScreen({ name: 'little-play', kind: screen.kind, round: Date.now() })}
          onRoom={() => setScreen({ name: 'little' })}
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
