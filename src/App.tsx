import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { ALL_STICKERS, REVIEW_LEVEL, WORLDS, type Level, type Sticker, type World } from './game/data'
import { pick, shuffle } from './game/questions'
import { allReviewFacts, isMastered, levelName, recommendedLevel, reviewFacts } from './game/stats'
import {
  addAct,
  addKindStat,
  addMissed,
  addPlayTime,
  bestKey,
  dateKey,
  emptyProgress,
  GARDEN_LAST,
  goalStreak,
  loadProgress,
  MAX_COLORINGS,
  MAX_DRAWINGS,
  MAX_LETTERS,
  overTimeLimit,
  recentDays,
  removeMissed,
  saveProgress,
  todayDaily,
  type Artwork,
  type Attempt,
  type Little,
  type MissedArea,
  type Progress,
} from './lib/storage'
import { setSlowSpeech, setVoicePreference, stopSpeaking } from './lib/speech'
import { setChildName } from './game/phrases'
import { downloadAll } from './lib/clips'
import { loadClips } from './lib/voice'
import { loadBookClips } from './lib/bookVoice'
import { Home, Levels, Playground, Rest, Worlds, type MiniKind } from './screens/Menus'
import { Game } from './screens/Game'
import { Result, type DailyInfo, type MasteryInfo } from './screens/Result'
import { StickerBook } from './screens/StickerBook'
import { Shop } from './screens/Shop'
import { Notice } from './components/Notice'
import { ChoiceGame } from './components/ChoiceGame'
import { House, type HouseSub } from './house/House'
import { LittleDone, LittleRoom, STAMPS_PER_BOARD, type LittleKind } from './little/LittleRoom'
import type { QuizKind } from './little/info'
import { HangulMenu } from './hangul/HangulMenu'
import type { ChoiceQuestion } from './game/choice'
import { challengeRound } from './game/challenge'
import { digitItems } from './game/trace'
import { HANGUL_KINDS, isEnglishKind, makeHangulRound, type HangulKind } from './hangul/questions'
import { abcTraceItems, hangulTraceItems } from './hangul/write'
import { arrangeRound } from './hangul/extra'
import { makeDictationRound, storyRound } from './hangul/more'
import { todayWord } from './hangul/words'
import { THINK_KINDS, makeThinkRound, type ThinkKind } from './think/questions'
import { routineRound } from './think/seven'

// ---------- 필요할 때 불러오는 화면 ----------
// 첫 화면을 빨리 열려고, 자주 쓰지 않는 화면은 처음 열 때 불러와요 (PWA가 미리 받아 두어 오프라인에서도 열려요)

const RELOADED = 'math-adventure-chunk-reload'

/**
 * 모듈에서 이름으로 내보낸 화면 하나를 React.lazy로.
 * 새 버전이 올라와 옛 파일이 사라졌으면 한 번만 새로 고쳐 새 버전을 받아요.
 */
// eslint-disable-next-line typescript/no-explicit-any -- React.lazy가 받는 꼴 그대로
function later<K extends string, M extends Record<K, ComponentType<any>>>(load: () => Promise<M>, name: K): LazyExoticComponent<M[K]> {
  return lazy(async () => {
    try {
      const m = await load()
      sessionStorage.removeItem(RELOADED)
      return { default: m[name] }
    } catch (e) {
      if (sessionStorage.getItem(RELOADED)) throw e
      sessionStorage.setItem(RELOADED, '1')
      location.reload()
      return new Promise<never>(() => {})
    }
  })
}
const plays = () => import('./think/screens')
const little = () => import('./little/screens')
const house = () => import('./house/screens')
const hangul = () => import('./hangul/screens')

const Parent = later(() => import('./screens/Parent'), 'Parent')
const Balloon = later(plays, 'Balloon')
const Stones = later(plays, 'Stones')
const Trace = later(plays, 'Trace')
const Coloring = later(little, 'Coloring')
const Quiz = later(little, 'Quiz')
const Timer = later(house, 'Timer')
const Chores = later(house, 'Chores')
const Diary = later(house, 'Diary')
const LetterWriter = later(house, 'LetterWriter')
const Bedtime = later(house, 'Bedtime')
const Garden = later(house, 'Garden')
const WordOfDay = later(hangul, 'WordOfDay')
const Dictation = later(hangul, 'Dictation')
const StoryOrder = later(hangul, 'StoryOrder')
const SentenceBuild = later(hangul, 'SentenceBuild')
const PictureBook = later(hangul, 'PictureBook')
const EnPictureBook = later(hangul, 'EnPictureBook')
const Tower = later(hangul, 'Tower')
const DinoHangul = later(hangul, 'DinoHangul')
const AbcBoard = later(hangul, 'AbcBoard')
const AbcFind = later(hangul, 'AbcFind')
const AbcTrain = later(hangul, 'AbcTrain')
const EnCards = later(hangul, 'EnCards')

/** 놀이터에서 따로 화면을 쓰는 놀이 (나머지는 보기를 골라 푸는 ChoiceGame) */
type ThinkScreen = ComponentType<{ onBack: () => void; onFinish: (results: boolean[]) => void }>
const THINK_SCREENS: Partial<Record<ThinkKind, LazyExoticComponent<ThinkScreen>>> = {
  sudoku: later(plays, 'Sudoku'),
  mirror: later(plays, 'Mirror'),
  simon: later(plays, 'Simon'),
  diff: later(plays, 'SpotDiff'),
  order: later(plays, 'NumberOrder'),
  dice: later(plays, 'DiceRoad'),
  code: later(plays, 'CodePath'),
  versus: later(plays, 'Versus'),
  tangram: later(plays, 'Tangram'),
  rhythm: later(plays, 'Rhythm'),
  moves: later(plays, 'Moves'),
  geo: later(plays, 'Geoboard'),
  slide: later(plays, 'Sliding'),
  pipes: later(plays, 'Pipes'),
  market: later(plays, 'Market'),
  tictac: later(plays, 'TicTac'),
  fishing: later(plays, 'Fishing'),
}

/** 꼬마 놀이방 놀이 (색칠놀이와 퀴즈는 따로) */
type LittleScreen = ComponentType<{ onBack: () => void; onDone: () => void }>
const LITTLE_SCREENS: Partial<Record<LittleKind, LazyExoticComponent<LittleScreen>>> = {
  memory: later(little, 'Memory'),
  hidden: later(little, 'Hidden'),
  maze: later(little, 'Maze'),
  puzzle: later(little, 'Puzzle'),
  bubbles: later(little, 'Bubbles'),
  piano: later(little, 'Piano'),
  dots: later(little, 'Dots'),
}

// ---------- 화면과 규칙 ----------

const GOAL_BONUS = 5
const CHALLENGE_SIZE = 5
const CHALLENGE_BONUS = 5
/** 이용 시간을 재는 간격(초)과, 모아 둔 시간을 기록에 넣는 간격(초) */
const TICK = 5
const SAVE_TIME_EVERY = 60

/** 이용 시간을 재고, 시간을 다 쓰면 막는 화면 */
const PLAY_SCREENS = ['game', 'review', 'mini', 'hangul-game', 'review-choice', 'challenge']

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
  | { name: 'hangul'; english?: boolean }
  | { name: 'hangul-game'; kind: HangulKind; round: number }
  | { name: 'little-play'; kind: LittleKind; round: number }
  | { name: 'little-done'; kind: LittleKind; trophy: boolean }
  | { name: 'review-choice'; area: MissedArea; english?: boolean; round: number }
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
  /** '또 하기'로 갈 화면 (round는 누를 때 새로 붙여요) */
  again: Screen
  back: Screen
}

/** 같은 놀이를 새 판으로 */
const renew = (s: Screen): Screen => ('round' in s ? { ...s, round: Date.now() } : s)

/** 주간 보고에 쓸 '오늘 한 놀이' 이름 */
function actOf(screen: Screen): string {
  switch (screen.name) {
    case 'game':
      return `math:${screen.world.id}-${screen.level.id}`
    case 'review':
      return 'math:review'
    case 'mini':
      return `think:${screen.kind}`
    case 'hangul-game':
      return `hangul:${screen.kind}`
    case 'review-choice':
      return `review:${screen.area}`
    case 'challenge':
      return 'challenge:today'
    default:
      return `etc:${screen.name}`
  }
}

const wrongOnes = (results: boolean[], qs: ChoiceQuestion[]) => qs.filter((_, i) => results[i] === false)
/** 따라 쓰기 결과: 쓴 글자 수만큼 맞힘, 나머지는 못 함 */
const traceResults = (done: number, total: number) => Array.from({ length: total }, (_, i) => i < done)
const isHangulQ = (q: ChoiceQuestion) => HANGUL_KINDS.some((k) => k.kind === q.kind)

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const playing = PLAY_SCREENS.includes(screen.name)

  // 놀이하는 동안 잰 시간: 화면을 다시 그리지 않으려고 모아 두었다가 가끔 기록에 넣어요
  const pendingTime = useRef(0)
  const latest = useRef(progress)
  const takeTime = () => {
    const s = pendingTime.current
    pendingTime.current = 0
    return s
  }

  useEffect(() => {
    latest.current = progress
    saveProgress(progress)
  }, [progress])
  useEffect(() => setSlowSpeech(progress.settings.slowSpeech), [progress.settings.slowSpeech])
  useEffect(() => setVoicePreference(progress.settings.voice, progress.settings.f1), [progress.settings.voice, progress.settings.f1])
  const { f1 } = progress.settings
  useEffect(() => {
    // 첫 화면이 뜬 다음 천천히. 데이터 절약 모드면 놀이에 필요한 것만 받아요
    if (!f1 || (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData) return
    const id = setTimeout(() => void downloadAll(), 6000)
    return () => clearTimeout(id)
  }, [f1])
  useEffect(() => setChildName(progress.settings.childName), [progress.settings.childName])
  useEffect(() => {
    void loadClips()
    void loadBookClips()
  }, [])

  // 문제를 푸는 동안, 화면이 켜져 있을 때만 이용 시간을 잽니다
  useEffect(() => {
    if (!playing) return
    const flush = () => {
      const s = takeTime()
      if (s) setProgress((p) => addPlayTime(p, s))
    }
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      pendingTime.current += TICK
      if (pendingTime.current >= SAVE_TIME_EVERY) flush()
    }, TICK * 1000)
    // 앱을 닫거나 다른 앱으로 가면 바로 저장해요 (화면이 숨으면 React가 다시 그리지 않을 수도 있어서 직접)
    const onHide = () => {
      if (document.visibilityState !== 'hidden' || !pendingTime.current) return
      const next = addPlayTime(latest.current, takeTime())
      saveProgress(next)
      setProgress(next)
    }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onHide)
      flush()
    }
  }, [playing])

  const go = (next: Screen) => {
    // 시간을 다 썼으면 새 판 대신 쉬는 화면
    if (PLAY_SCREENS.includes(next.name) && overTimeLimit(addPlayTime(progress, pendingTime.current))) {
      stopSpeaking()
      setScreen({ name: 'rest' })
    } else if (next.name === 'review' && !allReviewFacts(progress.log).length) {
      // 다시 할 문제를 다 맞혔으면 세계 고르기로
      setScreen({ name: 'worlds' })
    } else setScreen(next)
  }

  const finishRound = ({ world, level, attempts, extraStars = 0, results, patch, again, back }: Finish) => {
    const timed = addPlayTime(progress, takeTime())
    const p = patch ? patch(timed) : timed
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
        say: levelName(level.id, true),
        nextSay: rec ? levelName(rec, true) : null,
        tryNumbers: level.numbersOk && !p.settings.numbersOnly,
      }
    }

    const key = level ? bestKey(world.id, level.id) : ''
    const best = level ? { ...p.best, [key]: Math.max(p.best[key] ?? 0, earned) } : p.best
    const resultList = results ?? attempts.map((a) => a.ok)

    const next: Progress = {
      ...p,
      acts: addAct(p.acts, actOf(screen), resultList),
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
      results: resultList,
      earned,
      sticker,
      daily: { done, goal, justReached, bonus, streak: goalStreak(next) },
      mastery,
      timeUp: overTimeLimit(next),
      again,
      back,
    })
  }

  /** 보기를 골라 푸는 놀이 한 판 끝: 맞힌 만큼 별, patch로 놀이별 기록 */
  /** 틀린 문제. 한글 놀이는 한글과 영어를 나눠요 */
  const missedIn = (area: MissedArea, english = false) => progress.missed.filter((m) => m.area === area && (area !== 'hangul' || isEnglishKind(m.q.kind) === english))

  const finishChoice = (results: boolean[], patch: (p: Progress) => Progress, again: Screen, back: Screen, bonus = 0) =>
    finishRound({ world: pick(WORLDS), attempts: [], extraStars: results.filter(Boolean).length + bonus, results, patch, again, back })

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
  const { roundSize, voicePraise } = progress.settings

  const view = (): ReactNode => {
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
            onPick={(level) => go({ name: 'game', world: screen.world, level, round: Date.now() })}
            onNumbersOnly={(on) => setProgress((p) => ({ ...p, settings: { ...p.settings, numbersOnly: on } }))}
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
            voicePraise={voicePraise}
            roundSize={roundSize}
            onBack={() => setScreen({ name: 'levels', world: screen.world })}
            onFinish={(attempts) =>
              finishRound({
                world: screen.world,
                level: screen.level,
                attempts,
                again: screen,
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
            fixed={allReviewFacts(progress.log).slice(0, roundSize)}
            numbersOnly={false}
            voicePraise={voicePraise}
            roundSize={roundSize}
            onBack={() => setScreen({ name: 'worlds' })}
            onFinish={(attempts) =>
              finishRound({
                world: screen.world,
                attempts,
                again: { ...screen, world: pick(WORLDS) },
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
            onPick={(kind) => go({ name: 'mini', kind, world: pick(WORLDS), round: Date.now() })}
          />
        )
      case 'mini': {
        const k = screen.round
        const onBack = () => setScreen({ name: 'playground' })
        const again = screen
        const back: Screen = { name: 'playground' }
        const finish = (attempts: Attempt[], extraStars = 0) => finishRound({ world: screen.world, attempts, extraStars, again, back })
        if (screen.kind === 'balloon' || screen.kind === 'stones') {
          const Play = screen.kind === 'balloon' ? Balloon : Stones
          return <Play key={k} onBack={onBack} count={roundSize} world={screen.world.id} voicePraise={voicePraise} onFinish={finish} />
        }
        if (screen.kind === 'trace')
          return <Trace key={k} onBack={onBack} make={() => digitItems(progress.traced)} onGlyph={traceOne} onFinish={(done) => finish([], done.length)} />

        const kind = screen.kind
        // 놀이별 기록, 보기를 골라 푸는 놀이는 틀린 문제도 모아 두어요
        const finishThink = (results: boolean[], wrong: ChoiceQuestion[] = []) =>
          finishChoice(
            results,
            (p) => ({ ...p, think: addKindStat(p.think, kind, results), missed: wrong.length ? addMissed(p.missed, 'think', wrong) : p.missed }),
            again,
            back,
          )
        const Custom = THINK_SCREENS[kind]
        if (Custom) return <Custom key={k} onBack={onBack} onFinish={finishThink} />
        if (kind === 'routine')
          return <StoryOrder key={k} onBack={onBack} make={() => routineRound(roundSize)} voicePraise={voicePraise} onFinish={finishThink} />
        return (
          <ChoiceGame
            key={k}
            onBack={onBack}
            make={() => makeThinkRound(kind, roundSize)}
            icon={THINK_KINDS.find((x) => x.kind === kind)?.emoji ?? '🧩'}
            className="think-game"
            voicePraise={voicePraise}
            onFinish={(results, qs) => finishThink(results, wrongOnes(results, qs))}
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
            onAgain={() => go(renew(screen.again))}
            onWorlds={() => setScreen(screen.back)}
            onStickers={() => setScreen({ name: 'stickers', back: screen.back })}
            onRest={() => setScreen({ name: 'rest' })}
          />
        )
      case 'stickers':
        return <StickerBook owned={progress.stickers} stars={progress.stars} onBack={() => setScreen(screen.back)} />
      case 'shop':
        return <Shop progress={progress} onBack={() => setScreen({ name: 'home' })} onChange={(shop, stars) => setProgress((p) => ({ ...p, shop, stars }))} />
      case 'rest':
        return (
          <Rest
            progress={progress}
            onHome={() => setScreen({ name: 'home' })}
            onExtend={() => {
              setProgress((p) => ({ ...p, daily: { ...todayDaily(p), extended: true } }))
              setScreen({ name: 'home' })
            }}
          />
        )
      case 'hangul':
        return (
          <HangulMenu
            key={screen.english ? 'en' : 'ko'}
            english={screen.english}
            stars={progress.stars}
            newWord={!todayWord(progress.words, progress.wordDate).got}
            onBack={() => setScreen(screen.english ? { name: 'hangul' } : { name: 'home' })}
            onEnglish={() => setScreen({ name: 'hangul', english: true })}
            onPick={(kind) => go({ name: 'hangul-game', kind, round: Date.now() })}
            onWord={() => setScreen({ name: 'word' })}
            reviewCount={missedIn('hangul', screen.english).length}
            onReview={() => go({ name: 'review-choice', area: 'hangul', english: screen.english, round: Date.now() })}
          />
        )
      case 'word':
        return (
          <WordOfDay
            words={progress.words}
            wordDate={progress.wordDate}
            stars={progress.stars}
            onBack={() => setScreen({ name: 'hangul' })}
            onCollect={(w) => setProgress((p) => ({ ...p, words: [...p.words.filter((x) => x !== w), w], wordDate: dateKey(), stars: p.stars + 1 }))}
          />
        )
      case 'hangul-game':
        return hangulGame(screen)
      case 'review-choice': {
        const area = screen.area
        const back: Screen = area === 'think' ? { name: 'playground' } : { name: 'hangul', english: screen.english }
        const mine = missedIn(area, screen.english)
        if (!mine.length)
          return <Notice emoji="🎉" title="다시 할 문제가 없어요" text="틀렸던 문제를 모두 맞혔어요!" say="틀렸던 문제를 모두 맞혔어요! 최고예요!" onBack={() => setScreen(back)} />
        return (
          <ChoiceGame
            key={screen.round}
            make={() => shuffle(mine.map((m) => m.q)).slice(0, roundSize).map((q) => ({ ...q, choices: shuffle(q.choices) }))}
            icon="🔁"
            className={area === 'think' ? 'think-game' : 'hangul-game'}
            voicePraise={voicePraise}
            onBack={() => setScreen(back)}
            onFinish={(results, qs) => {
              const right = qs.filter((_, i) => results[i])
              finishChoice(results, (p) => ({ ...p, missed: removeMissed(p.missed, area, right) }), screen, back)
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
            make={() => challengeRound(today, CHALLENGE_SIZE)}
            icon="🌟"
            className="think-game challenge-game"
            voicePraise={voicePraise}
            onBack={() => setScreen({ name: 'home' })}
            onFinish={(results, qs) => {
              // 틀린 문제는 놀이터·한글 놀이의 다시 하기로
              const wrong = wrongOnes(results, qs)
              finishChoice(
                results,
                (p) => ({
                  ...p,
                  challengeDays: first ? [...p.challengeDays, today] : p.challengeDays,
                  missed: addMissed(addMissed(p.missed, 'think', wrong.filter((q) => !isHangulQ(q))), 'hangul', wrong.filter(isHangulQ)),
                }),
                screen,
                { name: 'home' },
                first ? CHALLENGE_BONUS : 0,
              )
            }}
          />
        )
      }
      case 'house':
        return houseView(screen.sub)
      case 'little':
        return <LittleRoom little={progress.little} onBack={() => setScreen({ name: 'home' })} onPick={(kind) => setScreen({ name: 'little-play', kind, round: Date.now() })} />
      case 'little-play': {
        const toRoom = () => setScreen({ name: 'little' })
        if (screen.kind === 'coloring')
          return (
            <Coloring
              gallery={progress.little.gallery}
              onBack={toRoom}
              onSave={saveArt}
              onDelete={(id) => setProgress((p) => ({ ...p, little: { ...p.little, gallery: p.little.gallery.filter((a) => a.id !== id) } }))}
            />
          )
        const kind = screen.kind
        const done = () => finishLittle(kind)
        const Play = LITTLE_SCREENS[kind]
        if (Play) return <Play key={screen.round} onBack={toRoom} onDone={done} />
        return <Quiz key={screen.round} kind={kind as QuizKind} onBack={toRoom} onDone={done} />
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
            onSettings={(settings) => setProgress((p) => ({ ...p, settings }))}
            onRestore={(p) => setProgress(p)}
            onClearLog={() => setProgress((p) => ({ ...p, log: [] }))}
            onResetAll={() => setProgress((p) => emptyProgress(p.settings))}
          />
        )
    }
  }

  const hangulGame = (screen: Extract<Screen, { name: 'hangul-game' }>): ReactNode => {
    const { kind, round } = screen
    const menu: Screen = { name: 'hangul', english: isEnglishKind(kind) }
    const onBack = () => setScreen(menu)
    const finishHangul = (results: boolean[], more: (p: Progress) => Progress = (p) => p) =>
      finishChoice(results, (p) => more({ ...p, hangul: addKindStat(p.hangul, kind, results) }), screen, menu)
    /** 틀린 문제를 모아 두는 놀이 */
    const finishQuiz = (results: boolean[], qs: ChoiceQuestion[]) => {
      const wrong = wrongOnes(results, qs)
      finishHangul(results, (p) => ({ ...p, missed: addMissed(p.missed, 'hangul', wrong) }))
    }
    const finishTrace = (done: string[], total: number) => finishHangul(traceResults(done.length, total))

    switch (kind) {
      case 'write':
        return <Trace key={round} make={() => hangulTraceItems(progress.traced)} onBack={onBack} onGlyph={traceOne} onFinish={finishTrace} />
      case 'abcwrite':
        return <Trace key={round} make={() => abcTraceItems(progress.traced)} onBack={onBack} onGlyph={traceOne} onFinish={finishTrace} />
      case 'myname': {
        const name = progress.settings.childName.replace(/[ㄱ-ㅣ]/g, '')
        if (!name)
          return (
            <Notice
              emoji="📛"
              title="이름을 알려 주세요"
              text="보호자 화면 → 설정 → 아이 이름에 이름을 넣으면, 내 이름을 따라 쓸 수 있어요."
              say="엄마 아빠에게 보호자 화면에서 내 이름을 넣어 달라고 해요."
              onBack={onBack}
            />
          )
        return <Trace key={round} make={() => nameTraceItems(name)} onBack={onBack} onGlyph={traceOne} onFinish={finishTrace} />
      }
      case 'dictation':
        return <Dictation key={round} make={() => makeDictationRound(roundSize)} voicePraise={voicePraise} onBack={onBack} onFinish={finishHangul} />
      case 'book':
        return <PictureBook key={round} voicePraise={voicePraise} onBack={onBack} onFinish={finishHangul} />
      case 'enbook':
        return <EnPictureBook key={round} voicePraise={voicePraise} onBack={onBack} onFinish={finishHangul} />
      case 'tower':
      case 'entower': {
        const lang = kind === 'tower' ? 'ko' : 'en'
        const field = kind === 'tower' ? 'tower' : 'towerEn'
        return (
          <Tower
            key={round}
            lang={lang}
            best={progress[field]}
            onBack={onBack}
            onFloor={(f: number) => setProgress((p) => ({ ...p, [field]: Math.max(p[field], f) }))}
            onFinish={finishHangul}
          />
        )
      }
      case 'dino':
        return <DinoHangul key={round} onBack={onBack} onFinish={finishHangul} />
      case 'abcboard':
        return <AbcBoard key={round} voicePraise={voicePraise} onBack={onBack} onFinish={finishQuiz} />
      case 'abcfind':
        return <AbcFind key={round} onBack={onBack} onFinish={finishHangul} />
      case 'abctrain':
        return <AbcTrain key={round} onBack={onBack} onFinish={finishHangul} />
      case 'encard':
        return <EnCards key={round} voicePraise={voicePraise} onBack={onBack} onFinish={finishQuiz} />
      case 'arrange':
        return <SentenceBuild key={round} make={() => arrangeRound(roundSize)} voicePraise={voicePraise} onBack={onBack} onFinish={finishHangul} />
      case 'story':
        return <StoryOrder key={round} make={() => storyRound(roundSize)} voicePraise={voicePraise} onBack={onBack} onFinish={finishHangul} />
      default:
        return (
          <ChoiceGame
            key={round}
            make={() => makeHangulRound(kind, roundSize)}
            icon={HANGUL_KINDS.find((k) => k.kind === kind)?.emoji ?? '🔤'}
            className="hangul-game"
            voicePraise={voicePraise}
            onBack={onBack}
            onFinish={finishQuiz}
          />
        )
    }
  }

  const houseView = (sub: HouseSub | undefined): ReactNode => {
    const today = dateKey()
    const toHouse = () => setScreen({ name: 'house' })
    const giveStar = (patch: (p: Progress) => Progress) => setProgress((p) => ({ ...patch(p), stars: p.stars + 1 }))
    const did = (k: string) => (p: Progress) => ({ ...p, acts: addAct(p.acts, k, [true]) })
    switch (sub) {
      case 'timer':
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
      case 'chores':
        return (
          <Chores
            chores={progress.chores}
            onBack={toHouse}
            onGive={(id) => giveStar((p) => ({ ...p, chores: recentDays({ ...p.chores, [today]: [...new Set([...(p.chores[today] ?? []), id])] }) }))}
          />
        )
      case 'diary':
        return <Diary onBack={toHouse} onSaved={() => setProgress(did('house:diary'))} />
      case 'letter':
        return <LetterWriter letters={progress.letters} onBack={toHouse} onSend={(l) => setProgress((p) => did('house:letter')({ ...p, letters: [...p.letters, l].slice(-MAX_LETTERS) }))} />
      case 'bedtime':
        return <Bedtime onBack={toHouse} />
      case 'garden':
        return (
          <Garden
            garden={progress.garden}
            onBack={toHouse}
            // 하루에 한 번 자랄 때 별 하나
            onSave={(garden, grew) => (grew ? giveStar((p) => did('house:garden')({ ...p, garden })) : setProgress((p) => ({ ...p, garden })))}
          />
        )
    }
    const timersToday = progress.timers[today]?.length ?? 0
    const choresToday = progress.chores[today]?.length ?? 0
    const g = progress.garden
    return (
      <House
        stars={progress.stars}
        badges={{
          timer: timersToday ? `✅ ${timersToday}` : undefined,
          chores: choresToday ? `⭐ ${choresToday}` : undefined,
          garden: g.days.includes(today) ? '✅' : g.seed && g.stage < GARDEN_LAST ? '💧' : undefined,
        }}
        onBack={() => setScreen({ name: 'home' })}
        onPick={(s) => setScreen({ name: 'house', sub: s })}
      />
    )
  }

  return <Suspense fallback={<div className="screen loading-screen" aria-busy="true" />}>{view()}</Suspense>
}

/** 내 이름 따라 쓰기: 글자마다 이름 전체를 보여 주고 지금 쓸 글자를 밝혀요 */
function nameTraceItems(name: string) {
  const chars = [...name]
  return chars.map((g, i) => ({
    glyph: g,
    say: i === 0 ? `${name}! 내 이름의 첫 글자 ${g}! 따라 써 볼까?` : `${name}의 ${g}! 따라 써 볼까?`,
    doneSay: i === chars.length - 1 ? `${name}! 내 이름을 다 썼어요!` : `잘 썼어요! ${g}!`,
    side: (
      <div className="trace-example name-example">
        {chars.map((c, k) => (
          <span key={k} className={k === i ? 'on' : ''}>
            {c}
          </span>
        ))}
      </div>
    ),
  }))
}
