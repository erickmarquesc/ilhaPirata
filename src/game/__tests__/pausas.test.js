import { beforeEach, describe, expect, it } from 'vitest';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { PAUSAVEIS, algumaPausa, alternarPausa, pausado } from '../pausas.js';

// ===================== Pausar a produção da família (plano 16) =====================
beforeEach(() => criarMundo(1));

describe('pausas', () => {
  it('alternarPausa pausa e retoma o recurso, e algumaPausa acompanha', () => {
    expect(algumaPausa()).toBe(false);
    alternarPausa('peixe');
    expect(pausado('peixe')).toBe(true);
    expect(algumaPausa()).toBe(true);
    expect(mundo.textos.at(-1).msg).toBe(`${PAUSAVEIS.peixe.nome} pausada ${PAUSAVEIS.peixe.icone}`);
    alternarPausa('peixe');
    expect(pausado('peixe')).toBe(false);
    expect(algumaPausa()).toBe(false);
    expect(mundo.textos.at(-1).msg).toBe(`${PAUSAVEIS.peixe.nome} retomada ${PAUSAVEIS.peixe.icone}`);
  });

  it('o aviso concorda com o nome: "Corte de árvores pausado"', () => {
    alternarPausa('madeira');
    expect(mundo.textos.at(-1).msg).toBe('Corte de árvores pausado 🪵');
  });

  it('um recurso que não se pausa é ignorado', () => {
    alternarPausa('sementes');
    expect(algumaPausa()).toBe(false);
    expect(mundo.pausas.sementes).toBeUndefined();
  });
});
