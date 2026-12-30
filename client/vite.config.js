import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Settings for the frontend tests. jsdom acts as the browser.
  test: { environment: 'jsdom' },
  server: {
    // The app calls /api/readings and Vite sends it to the server as /readings.
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
