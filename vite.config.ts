import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Pages serves the site from /<repo>/; the deploy workflow sets BASE_PATH. Local dev uses '/'.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
})
