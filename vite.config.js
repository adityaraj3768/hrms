import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    /**
     * The frontend calls `/api/...` on its own origin and Vite forwards it to
     * the backend. Two things fall out of that: no CORS preflight in
     * development, and the resume proxy (`/api/candidates/:id/attachments/:id`)
     * works from a plain `<a href>` because it is same-origin.
     *
     * Point VITE_API_BASE_URL at a deployed backend to bypass this.
     */
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
