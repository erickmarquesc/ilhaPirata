import { beforeEach, describe, expect, it } from 'vitest';
import { NOMES_FILHOS, nomeDoFilho, nomeDoNeto, romano } from '../config.js';
import { novoAgente } from '../agentes.js';
import { entrarNaCabana } from '../cabana.js';
import { estruturaDoTipo } from '../estruturas.js';
import { atividadeDe, resumoFilhos } from '../familia.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { colocarConstrucao } from './ajudantes.js';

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

// ===================== Família: o que cada um faz =====================
describe('atividadeDe', () => {
  beforeEach(() => criarMundo(42));
  const adulto = () => novoAgente('adulto', 0, 0, { nome: 'Filho', raio: 10 });

  it('quem está dentro da choupana aparece "Na choupana"', () => {
    const a = adulto();
    entrarNaCabana(a, estruturaDoTipo('choupana'));
    expect(atividadeDe(a)).toBe('Na choupana');
  });

  it('quem está dentro da cabana aparece "Na cabana"', () => {
    const a = adulto();
    const { x, y } = mundo.jogador;
    entrarNaCabana(a, colocarConstrucao('cabana', x + 80, y));
    expect(atividadeDe(a)).toBe('Na cabana');
  });
});

// ===================== Família: resumo do HUD =====================
describe('resumoFilhos', () => {
  beforeEach(() => criarMundo(42));
  const entrar = (tipo, extra) => mundo.agentes.push(novoAgente(tipo, 0, 0, extra));

  it('separa os filhos do Jones dos netos', () => {
    entrar('adulto', { geracao: 1 });
    entrar('crianca', { geracao: 1 });
    entrar('crianca', { geracao: 2 });
    expect(resumoFilhos()).toMatchObject({ filhos: 2, netos: 1 });
  });

  it('conta o bebê no colo da Syrena e o da nora', () => {
    entrar('esposa', { cuidado: 5 });
    entrar('nora', { cuidado: 5 });
    entrar('nora', { cuidado: 0 });
    expect(resumoFilhos().bebes).toBe(2);
  });

  it('a esposa, a moça e o Jones não contam como filhos', () => {
    entrar('esposa', { cuidado: 0 });
    expect(mundo.agentes.some(a => a.tipo === 'moca')).toBe(true);
    expect(resumoFilhos()).toEqual({ filhos: 0, netos: 0, bebes: 0 });
  });
});
