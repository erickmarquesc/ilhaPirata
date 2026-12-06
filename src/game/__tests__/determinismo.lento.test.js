import { afterEach, describe, expect, it } from 'vitest';
import { mundo } from '../mundo.js';
import { partida } from './ajudantes.js';

// ===================== Determinismo =====================
// Ilha povoada com o jogador aleatório por 1 minuto (uma divergência de sorteio aparece logo):
// a mesma semente tem que terminar com o mesmo mundo. Que outra semente gera outro mundo, o
// ilhas.test.js confere.
const DURACAO = 60;

afterEach(() => {
  mundo.dev = false;
});

describe('determinismo', () => {
  it('a mesma semente termina com o mesmo mundo', () => {
    expect(partida(42, DURACAO)).toEqual(partida(42, DURACAO));
  }, 60000);
});
