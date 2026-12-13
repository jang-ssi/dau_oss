import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// GitHub Pages(/dau_oss/)와 PR 프리뷰(/dau_oss/pr-preview/pr-N/)는 VITE_BASE로 경로를 바꾼다.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react()],
})
