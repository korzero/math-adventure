import { Component, type ReactNode } from 'react'

/**
 * 화면 하나가 고장 나도 하얀 화면 대신 다시 여는 단추를 보여 줘요.
 * 기록은 바뀔 때마다 기기에 저장되므로 다시 열어도 그대로예요.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('화면 오류', error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="screen notice-screen">
        <div className="notice-card">
          <span className="notice-emoji">🙈</span>
          <h2>앗, 잠깐 멈췄어요</h2>
          <p>단추를 누르면 처음 화면으로 돌아가요. 모은 별과 기록은 그대로 있어요.</p>
          <button className="big-btn primary" onClick={() => location.reload()}>
            🏠 다시 열기
          </button>
        </div>
      </div>
    )
  }
}
