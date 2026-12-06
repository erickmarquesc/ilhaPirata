import { afterEach, describe, expect, it } from 'vitest';
import { mundo } from '../mundo.js';
import { partida } from './ajudantes.js';

// ===================== Retrato (teste de caracterização) =====================
// Grava como o mundo termina depois de 3 minutos de partida, com o jogador aleatório.
// Uma refatoração não pode mudar o retrato. Se uma mudança de regra do jogo mudar,
// confira o diff, atualize com `npm run test:tudo -- -u` e explique no PR (ver docs/padroes.md).
const DURACAO = 3 * 60;

afterEach(() => {
  mundo.dev = false;
});

describe('retrato', () => {
  for (const semente of [1, 42, 2026]) {
    it(`semente ${semente}`, () => {
      expect(partida(semente, DURACAO)).toMatchSnapshot();
    }, 60000);
  }
});
