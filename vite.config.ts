import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // 상대 경로: Vercel, Netlify, GitHub Pages 어디에 올려도 동작
  base: './',
  server: { host: true },
  preview: { host: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'dino/*.jpg'],
      manifest: {
        name: '숫자 모험',
        short_name: '숫자 모험',
        description: '수 놀이, 한글 놀이, 생각 놀이, 생활 놀이를 함께하는 6살 놀이 앱',
        lang: 'ko',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#fff3c4',
        theme_color: '#ff7a59',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
