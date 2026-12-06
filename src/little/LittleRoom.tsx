import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import type { Little } from '../lib/storage'
import { QUIZ_INFO, type QuizKind } from './info'

export type LittleKind = 'coloring' | 'memory' | 'hidden' | 'maze' | 'puzzle' | 'bubbles' | 'piano' | 'dots' | QuizKind

export const STAMPS_PER_BOARD = 10
const STAMP_FACES = ['🐶', '🦖', '🚗', '🐰', '🦕', '🚒', '🐻', '🐢', '🚌', '🦁']

type Group = 'make' | 'look' | 'listen' | 'think'
const SECTIONS: { group: Group; label: string }[] = [
  { group: 'make', label: '🎨 만들고 놀기' },
  { group: 'look', label: '👀 보고 찾기' },
  { group: 'listen', label: '👂 듣고 찾기' },
  { group: 'think', label: '🍎 세고 견주기' },
]

const quiz = (k: QuizKind, group: Group) => ({ kind: k, group, ...QUIZ_INFO[k] })
const GAMES: { kind: LittleKind; emoji: string; title: string; say: string; group: Group }[] = [
  { kind: 'coloring', emoji: '🎨', title: '색칠놀이', say: '색칠놀이! 그림을 골라 예쁘게 칠해요.', group: 'make' },
  { kind: 'bubbles', emoji: '🫧', title: '비눗방울', say: '비눗방울! 둥실둥실 비눗방울을 톡 터뜨려요.', group: 'make' },
  { kind: 'piano', emoji: '🎹', title: '동물 피아노', say: '동물 피아노! 건반을 눌러 노래를 쳐요.', group: 'make' },
  { kind: 'dots', emoji: '✏️', title: '점 잇기', say: '점 잇기! 숫자 차례로 점을 이으면 그림이 나와요.', group: 'make' },
  { kind: 'maze', emoji: '🌀', title: '미로 찾기', say: '미로 찾기! 손가락으로 길을 따라가요.', group: 'make' },
  { kind: 'puzzle', emoji: '🧩', title: '조각 퍼즐', say: '조각 퍼즐! 조각을 맞춰 그림을 완성해요.', group: 'make' },
  quiz('colors', 'look'),
  quiz('shapes', 'look'),
  quiz('shadow', 'look'),
  quiz('odd', 'look'),
  { kind: 'hidden', emoji: '🔎', title: '숨은 그림 찾기', say: '숨은 그림 찾기! 그림 속에 숨은 친구를 찾아요.', group: 'look' },
  { kind: 'memory', emoji: '🃏', title: '짝 맞추기', say: '짝 맞추기! 같은 그림을 찾아요.', group: 'look' },
  quiz('animals', 'listen'),
  quiz('vehicles', 'listen'),
  quiz('words', 'listen'),
  quiz('body', 'listen'),
  quiz('count', 'think'),
  quiz('more', 'think'),
  quiz('size', 'think'),
  quiz('feed', 'think'),
]

function StampBoard({ stamps, fresh = false }: { stamps: number; fresh?: boolean }) {
  return (
    <div className="stamp-board" aria-label={`도장 ${stamps}개`}>
      {STAMP_FACES.map((f, i) => (
        <span key={i} className={`stamp${i < stamps ? ' on' : ''}${fresh && i === stamps - 1 ? ' new' : ''}`}>
          {i < stamps ? f : ''}
        </span>
      ))}
    </div>
  )
}

export function LittleRoom({ little, onBack, onPick }: { little: Little; onBack: () => void; onPick: (k: LittleKind) => void }) {
  return (
    <div className="screen little-room">
      <TopBar onBack={onBack} backIcon="🏠">
        <h2 className="screen-title">🧸 꼬마 놀이방</h2>
      </TopBar>
      <div className="little-sections">
        {SECTIONS.map((sec) => (
          <section key={sec.group}>
            <h3 className="play-sec-title">{sec.label}</h3>
            <div className="little-cards">
              {GAMES.filter((g) => g.group === sec.group).map((g) => (
                <button
                  key={g.kind}
                  className={`little-card lc-${g.kind}`}
                  onClick={() => {
                    sfx.tap()
                    speak(g.say)
                    onPick(g.kind)
                  }}
                >
                  <span className="lc-emoji">{g.emoji}</span>
                  <span className="lc-name">{g.title}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="stamp-row">
        <StampBoard stamps={little.stamps} />
        {little.trophies > 0 && <span className="trophies">🏆 {little.trophies}</span>}
      </div>
    </div>
  )
}

/** 놀이 하나를 끝내면 도장 쾅! 10개를 모으면 트로피 */
export function LittleDone({ little, trophy, onAgain, onRoom }: { little: Little; trophy: boolean; onAgain: () => void; onRoom: () => void }) {
  useEffect(() => {
    sfx.fanfare()
    if (trophy) {
      confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 } })
      speak('우와! 도장판을 다 채웠어요! 트로피를 받았어요!')
    } else speak(`도장 쾅! 참 잘했어요! ${STAMPS_PER_BOARD - little.stamps}개 더 모으면 트로피를 받아요.`)
  }, [trophy, little.stamps])

  return (
    <div className="screen little-room little-done">
      {trophy ? (
        <>
          <div className="big-trophy">🏆</div>
          <h1 className="title small">트로피를 받았어요!</h1>
          <StampBoard stamps={STAMPS_PER_BOARD} />
        </>
      ) : (
        <>
          <div className="big-trophy">🌟</div>
          <h1 className="title small">참 잘했어요!</h1>
          <StampBoard stamps={little.stamps} fresh />
        </>
      )}
      <div className="home-row">
        <button
          className="big-btn primary half"
          onClick={() => {
            sfx.tap()
            onAgain()
          }}
        >
          🔁 또 할래
        </button>
        <button
          className="big-btn secondary half"
          onClick={() => {
            sfx.tap()
            onRoom()
          }}
        >
          🧸 놀이방
        </button>
      </div>
    </div>
  )
}
