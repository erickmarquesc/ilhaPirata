import { describe, expect, it } from 'vitest';
import { NOMES_FILHOS, nomeDoFilho, nomeDoNeto, romano } from '../config.js';

// ===================== Família: nomes =====================
describe('nomes', () => {
  it('números romanos de verdade', () => {
    expect([1, 2, 3, 4, 5, 9, 14, 40, 49].map(romano)).toEqual(['I', 'II', 'III', 'IV', 'V', 'IX', 'XIV', 'XL', 'XLIX']);
  });

  it('a lista dos filhos recomeça com II, III e IV', () => {
    const n = NOMES_FILHOS.length;
    expect(nomeDoFilho(1)).toBe('Jack');
    expect(nomeDoFilho(n + 1)).toBe('Jack II');
    expect(nomeDoFilho(3 * n + 1)).toBe('Jack IV');
  });

  it('o neto leva o nome do pai com "Neto" e número do segundo em diante', () => {
    expect([1, 2, 4].map(n => nomeDoNeto('Will', n))).toEqual(['Will Neto', 'Will Neto II', 'Will Neto IV']);
    expect(nomeDoNeto('Jack II', 1)).toBe('Jack II Neto');
    expect(nomeDoNeto('Jack II', 2)).toBe('Jack II Neto II');
  });
});
