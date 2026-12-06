import { afterEach, describe, expect, it } from 'vitest';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { partida } from './ajudantes.js';

// ===================== Determinismo =====================
// Ilha povoada com o jogador aleatório por 2 minutos: a mesma semente tem que
// terminar com o mesmo mundo, e outra semente, com um mundo diferente.
const DURACAO = 2 * 60;

afterEach(() => {
  mundo.dev = false;
});

describe('determinismo', () => {
  it('a semente fica em mundo.semente', () => {
    criarMundo(42);
    expect(mundo.semente).toBe(42);
    criarMundo();
    expect(Number.isInteger(mundo.semente)).toBe(true);
  });

  it('a mesma semente termina com o mesmo mundo', () => {
    expect(partida(42, DURACAO)).toEqual(partida(42, DURACAO));
  }, 60000);

  it('outra semente termina com um mundo diferente', () => {
    expect(partida(42, DURACAO)).not.toEqual(partida(43, DURACAO));
  }, 60000);
});
