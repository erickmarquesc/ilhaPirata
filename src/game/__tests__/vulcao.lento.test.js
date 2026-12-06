import { beforeEach, describe, expect, it } from 'vitest';
import { dentroDe, ilhaDe } from '../ilha.js';
import { criarMundo, passo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { emErupcao } from '../vulcao.js';
import { DT, prontoParaViajar } from './ajudantes.js';

// ===================== Ilha do Fogo: muitas viagens (integração) =====================
// Os filhos alternam pesca e mineração por 8 minutos, com erupções no meio (plano 12, fase 2)
beforeEach(() => criarMundo(42));

describe('muitas viagens', () => {
  it('8 minutos de pesca, mineração e erupções: ninguém fica fora da sua ilha nem preso no Fogo', () => {
    const { est, filhos } = prontoParaViajar();
    Object.assign(mundo.vulcao, { fase: 'calmo', tempo: 60 });
    const tipos = new Set();
    let erupcoes = 0,
      faseAntes = mundo.vulcao.fase;
    for (let t = 0; t < 8 * 60; t += DT) {
      passo(DT);
      if (est.viagem) tipos.add(est.viagem.tipo);
      if (mundo.vulcao.fase === 'erupcao' && faseAntes !== 'erupcao') erupcoes++;
      faseAntes = mundo.vulcao.fase;
      for (const a of mundo.agentes) {
        if (a.embarcado) continue;
        expect(dentroDe(ilhaDe(a), a.x, a.y), `${a.nome} fora da ilha ${a.ilha} em ${t.toFixed(1)} s`).toBe(true);
        if (emErupcao()) expect(a.ilha, `${a.nome} no Fogo durante a erupção`).not.toBe('fogo');
      }
    }
    expect([...tipos].sort()).toEqual(['mineracao', 'pesca']);
    expect(erupcoes).toBeGreaterThan(0);
    expect(mundo.inventario.obsidiana).toBeGreaterThan(0);
    expect(filhos.every(f => f.ilha === 'principal' || f.embarcado)).toBe(true);
  }, 60000);
});
