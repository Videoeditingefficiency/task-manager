import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/task-manager/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'タスク管理',
        short_name: 'タスク',
        description: 'シンプルなタスク管理アプリ',
        theme_color: '#4a90e2',
        background_color: '#f5f5f5',
        display: 'standalone',
        start_url: '/task-manager/',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
})
