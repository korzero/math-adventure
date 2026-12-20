import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { unlockAudio } from './lib/sound'

// 아이패드: 핀치 확대와 길게 누르기 메뉴 막기, 첫 터치에 소리 켜기
document.addEventListener('gesturestart', (e) => e.preventDefault())
document.addEventListener('contextmenu', (e) => e.preventDefault())
// (아이패드는 손을 뗄 때 허락하고, 다른 앱에 다녀오면 소리가 멈춰 있어서 누를 때마다 확인해요)
for (const e of ['pointerdown', 'click']) document.addEventListener(e, unlockAudio, { capture: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
