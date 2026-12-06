import { beforeEach, describe, expect, it } from 'vitest';
import { TAXA_TROCA, TEMPO_FAVOR } from '../config.js';
import { ilhaPrincipal } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { atualizarFavor, favorAtivo, oferecerEspeto, podeOferecer, podeTrocar, recebidoNaTroca, trocarComDeuses } from '../oferenda.js';
import { FOLGA, colocarConstrucao, rodarPor } from './ajudantes.js';

// ===================== Oferenda e troca com os deuses (plano 16) =====================
beforeEach(() => {
  criarMundo(1);
  const p = ilhaPrincipal();
  colocarConstrucao('fogueira', p.x - 60, p.y);
  colocarConstrucao('totem', p.x + 60, p.y);
  Object.assign(mundo.inventario, { madeira: 0, pedra: 0 });
});

describe('oferenda', () => {
  it('o espeto oferecido libera a fogueira e vira o favor dos deuses, por TEMPO_FAVOR', () => {
    mundo.comida.servido = { prato: 'churrasco', pedacos: 3 };
    oferecerEspeto();
    expect(mundo.comida.servido).toBeNull();
    expect(favorAtivo()).toBe(true);
    rodarPor(TEMPO_FAVOR - FOLGA, { dt: 1, quadro: atualizarFavor });
    expect(favorAtivo()).toBe(true);
    rodarPor(2 * FOLGA, { dt: 1, quadro: atualizarFavor });
    expect(favorAtivo()).toBe(false);
    expect(mundo.textos.at(-1).msg).toBe('O favor dos deuses acabou');
  });

  it('o favor não acumula: com ele ativo não se oferece de novo', () => {
    mundo.comida.servido = { prato: 'churrasco', pedacos: 3 };
    oferecerEspeto();
    mundo.comida.servido = { prato: 'peixada', pedacos: 3 };
    expect(podeOferecer()).toBe(false);
    oferecerEspeto();
    expect(mundo.comida.servido).not.toBeNull();
  });
});

describe('troca com os deuses', () => {
  it('só troca com o Totem, com o recurso dado e entre recursos diferentes', () => {
    mundo.inventario.madeira = 10;
    expect(podeTrocar('madeira', 'pedra', 10)).toBe(true);
    expect(podeTrocar('madeira', 'pedra', 12)).toBe(false); // falta madeira
    expect(podeTrocar('madeira', 'madeira', 10)).toBe(false);
    expect(podeTrocar('madeira', 'pedra', 1)).toBe(false); // 1 por TAXA_TROCA não dá nada
    mundo.estruturas = mundo.estruturas.filter(s => s.tipo !== 'totem');
    expect(podeTrocar('madeira', 'pedra', 10)).toBe(false);
  });

  it('a troca gasta o que foi dado e entrega recebidoNaTroca: TAXA_TROCA por 1, ou 1 por 1 com o favor', () => {
    mundo.inventario.madeira = 20;
    trocarComDeuses('madeira', 'pedra', 10);
    expect(mundo.inventario).toMatchObject({ madeira: 10, pedra: 10 / TAXA_TROCA });
    mundo.favor = TEMPO_FAVOR;
    expect(recebidoNaTroca(10)).toBe(10);
    trocarComDeuses('madeira', 'pedra', 10);
    expect(mundo.inventario).toMatchObject({ madeira: 0, pedra: 10 / TAXA_TROCA + 10 });
  });
});
