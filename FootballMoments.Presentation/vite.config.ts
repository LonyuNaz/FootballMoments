import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Same-origin requests in development, so the API needs no CORS setup.
    proxy: {
      '/graphql': { target: 'http://localhost:5276', ws: true },
      // In development the API serves the question images from a local folder.
      '/question-images': { target: 'http://localhost:5276' },
    },
  },
})
