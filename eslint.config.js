import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import importPlugin from 'eslint-plugin-import';

// Barrel da ui (docs/padroes.md §6, plano 14): de fora, pelo index.js; de dentro, pelo arquivo
const BARREL_DA_UI = { group: ['**/ui/*', '!**/ui/index.js'], message: "Importe as peças da ui pelo barrel: '../ui/index.js' (docs/padroes.md §6)." };
// A origem da cena só o coords.js conhece (docs/padroes.md §1, plano 15)
const ORIGEM_DA_CENA = {
  group: ['**/game/config.js'],
  importNames: ['ILHA'],
  message: 'Converta a posição com o coords.js (paraCena, doMundo, vetorNaCena, posicionarNaCena), sem a ILHA (docs/padroes.md §1).',
};

export default [
  { ignores: ['dist'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react, 'react-hooks': reactHooks, 'react-refresh': reactRefresh, import: importPlugin },
    settings: { 'import/resolver': { node: { extensions: ['.js', '.jsx'] } } },
    rules: {
      // Só as regras clássicas: as do React Compiler acusam mutações normais no react-three-fiber (plano 11)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Sem ela, o no-unused-vars não vê o uso em JSX
      'react/jsx-uses-vars': 'error',
      // Camadas da engine: nenhum ciclo de import (docs/padroes.md §3, plano 13)
      'import/no-cycle': 'error',
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    ignores: ['src/components/ui/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [BARREL_DA_UI] }] },
  },
  // Nos componentes vale também a origem da cena (a regra de baixo substitui a de cima nesses arquivos)
  {
    files: ['src/components/**/*.{js,jsx}'],
    ignores: ['src/components/ui/**', 'src/components/cena/coords.js'],
    rules: { 'no-restricted-imports': ['error', { patterns: [BARREL_DA_UI, ORIGEM_DA_CENA] }] },
  },
  {
    files: ['src/components/ui/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['./index.js', './index'],
              message: "Dentro da ui, importe pelo arquivo ('./Moldura.jsx'): pelo index.js vira ciclo (docs/padroes.md §6).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ['vite.config.js', 'eslint.config.js', 'src/game/__tests__/**'],
    languageOptions: { globals: globals.node },
  },
];
