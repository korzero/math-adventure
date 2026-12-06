import { HANGUL_KINDS } from '../hangul/questions'
import { CHORES } from '../house/data'
import { LetterCard } from '../house/Letter'
import { dateKey, type Progress } from '../lib/storage'
import { THINK_KINDS } from '../think/questions'

/** 주간 보고: 최근 7일 동안 무엇을 얼마나 했는지, 어디서 자주 틀렸는지 한눈에 */

const AREA: Record<string, string> = {
  math: '🔢 숫자 모험',
  think: '🎪 놀이터',
  hangul: '가나다 한글',
  review: '🔁 다시 하기',
  challenge: '🌟 오늘의 도전',
  house: '🏡 우리 집',
}

function kindName(k: string): string {
  const [area, kind] = k.split(':')
  if (area === 'think') return THINK_KINDS.find((x) => x.kind === kind)?.title ?? kind
  if (area === 'hangul') return HANGUL_KINDS.find((x) => x.kind === kind)?.title ?? kind
  if (area === 'math') return kind === 'review' ? '숫자 다시 풀기' : '숫자 모험 단계'
  if (area === 'review') return kind === 'think' ? '놀이터 다시 하기' : '한글 다시 하기'
  if (area === 'challenge') return '오늘의 도전'
  if (area === 'house') return kind === 'diary' ? '그림일기' : kind === 'garden' ? '씨앗 키우기' : '편지 쓰기'
  return k
}

function last7(): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return dateKey(d)
  })
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–')

export function WeekReport({ progress }: { progress: Progress }) {
  const days = last7()
  const acts = progress.acts.filter((a) => days.includes(a.d))
  const quiz = acts.filter((a) => !a.k.startsWith('house:'))
  const total = quiz.reduce((n, a) => n + a.n, 0)
  const ok = quiz.reduce((n, a) => n + a.ok, 0)
  const minutes = Math.round(days.reduce((n, d) => n + (progress.usage[d] ?? 0), 0) / 60)
  const activeDays = days.filter((d) => acts.some((a) => a.d === d) || progress.usage[d]).length

  // 영역별
  const byArea = new Map<string, { n: number; ok: number }>()
  for (const a of quiz) {
    const area = a.k.split(':')[0]
    const cur = byArea.get(area) ?? { n: 0, ok: 0 }
    byArea.set(area, { n: cur.n + a.n, ok: cur.ok + a.ok })
  }
  // 놀이별
  const byKind = new Map<string, { n: number; ok: number }>()
  for (const a of quiz) {
    const cur = byKind.get(a.k) ?? { n: 0, ok: 0 }
    byKind.set(a.k, { n: cur.n + a.n, ok: cur.ok + a.ok })
  }
  const kinds = [...byKind.entries()]
  const most = [...kinds].sort((a, b) => b[1].n - a[1].n).slice(0, 5)
  const hard = kinds
    .filter(([, v]) => v.n >= 5 && v.ok / v.n < 0.75)
    .sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)
    .slice(0, 3)

  const chores = days.flatMap((d) => progress.chores[d] ?? [])
  const choreTop = CHORES.map((c) => ({ ...c, n: chores.filter((x) => x === c.id).length }))
    .filter((c) => c.n)
    .sort((a, b) => b.n - a.n)
  const timers = days.reduce((n, d) => n + (progress.timers[d]?.length ?? 0), 0)
  const diaries = acts.filter((a) => a.k === 'house:diary').reduce((n, a) => n + a.n, 0)
  const gardenDays = acts.filter((a) => a.k === 'house:garden').length
  const weekLetters = progress.letters.filter((l) => days.includes(dateKey(new Date(l.t))))

  return (
    <section className="p-card week-report">
      <h3>📊 이번 주 보고 (최근 7일)</h3>
      {!acts.length && !minutes && !chores.length ? (
        <p className="p-note">아직 이번 주 기록이 없어요. 놀이를 하면 여기에 모여요.</p>
      ) : (
        <>
          <div className="p-summary wr-summary">
            <div>
              <b>{activeDays}일</b>
              <span>놀이한 날</span>
            </div>
            <div>
              <b>{minutes}분</b>
              <span>이용 시간</span>
            </div>
            <div>
              <b>{total}</b>
              <span>푼 문제</span>
            </div>
            <div>
              <b>{pct(ok, total)}</b>
              <span>한 번에 맞힘</span>
            </div>
          </div>
          {byArea.size > 0 && (
            <table className="wr-table">
              <tbody>
                {[...byArea.entries()]
                  .sort((a, b) => b[1].n - a[1].n)
                  .map(([area, v]) => (
                    <tr key={area}>
                      <th>{AREA[area] ?? area}</th>
                      <td>{v.n}문제</td>
                      <td>
                        <span className="wr-bar">
                          <i style={{ width: `${v.n ? (v.ok / v.n) * 100 : 0}%` }} />
                        </span>
                      </td>
                      <td>{pct(v.ok, v.n)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
          {most.length > 0 && (
            <p className="wr-line">
              <b>많이 한 놀이</b> {most.map(([k, v]) => `${kindName(k)}(${v.n})`).join(' · ')}
            </p>
          )}
          <p className="wr-line">
            <b>어려워한 놀이</b>{' '}
            {hard.length ? hard.map(([k, v]) => `${kindName(k)} ${pct(v.ok, v.n)}`).join(' · ') : '없어요 — 잘하고 있어요!'}
          </p>
          <p className="wr-line">
            <b>생활</b> 칭찬판 ⭐ {chores.length}개{choreTop.length ? ` (${choreTop.slice(0, 3).map((c) => `${c.emoji} ${c.text} ${c.n}`).join(', ')})` : ''} · 생활 타이머 {timers}번 · 씨앗 돌본 날 {gardenDays}일 · 그림일기 {diaries}장 · 편지 {weekLetters.length}통
          </p>
          <p className="p-note">이 보고는 이 기기에 남은 기록으로 만들어요. 문제 수는 이 기능을 넣은 뒤부터 쌓여요.</p>
        </>
      )}
    </section>
  )
}

export function LettersSection({ progress }: { progress: Progress }) {
  const list = [...progress.letters].reverse()
  return (
    <section className="p-card">
      <h3>💌 받은 편지</h3>
      {list.length ? (
        <div className="p-letters">
          {list.map((l) => (
            <div key={l.id} className="p-letter">
              <span className="p-note">{new Date(l.t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}</span>
              <LetterCard letter={l} />
            </div>
          ))}
        </div>
      ) : (
        <p className="p-note">아직 받은 편지가 없어요. 아이가 ‘우리 집 → 편지 쓰기’에서 보내면 여기에 모여요.</p>
      )}
    </section>
  )
}
