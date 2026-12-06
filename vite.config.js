import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Testes da engine (src/game), sem navegador. Os *.lento.test.js (partidas inteiras) só rodam
  // em `npm run test:tudo` (ver docs/padroes.md §8)
  test: {
    environment: 'node',
    include: ['src/game/__tests__/**/*.test.js'],
    // `npm run test:cobertura`: só para consulta, sem meta mínima
    coverage: {
      provider: 'v8',
      include: ['src/game/**/*.js'],
      exclude: ['src/game/__tests__/**'],
      reporter: ['text', 'json-summary'],
    },
  },
});
