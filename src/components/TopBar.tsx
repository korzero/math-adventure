import type { ReactNode } from 'react'
import { sfx } from '../lib/sound'

interface Props {
  onBack?: () => void
  backIcon?: string
  stars?: number
  children?: ReactNode
}

export function TopBar({ onBack, backIcon = '◀', stars, children }: Props) {
  return (
    <header className="topbar">
      {onBack ? (
        <button
          className="round-btn"
          aria-label="뒤로"
          onClick={() => {
            sfx.tap()
            onBack()
          }}
        >
          {backIcon}
        </button>
      ) : (
        <span className="round-spacer" />
      )}
      <div className="topbar-center">{children}</div>
      {stars !== undefined ? <div className="star-count">⭐ {stars}</div> : <span className="round-spacer" />}
    </header>
  )
}
