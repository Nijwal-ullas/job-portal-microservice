import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:4010',
      '/socket.io': {
        target: 'http://localhost:4010',
        ws: true,
      },
      '/notification-socket.io': {
        target: 'http://localhost:4010',
        ws: true,
      },
    },
  },
});
