import { beforeEach, describe, expect, it } from 'vitest';
import { FIM_DO_MAR, FIM_DO_RASO, PESCA_NO_MAR, TEMPO_NOVO_CARDUME } from '../config.js';
import { atualizarCardumes, cabeNaFaixa, cardumeNoLugar } from '../cardumes.js';
import { ilhaPrincipal, pontoNaCosta } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { FOLGA, rodarAte, rodarPor } from './ajudantes.js';

// ===================== Cardumes (plano 16) =====================
const RAIO = PESCA_NO_MAR.raio;
let ang; // um rumo da principal que não passa perto de nenhuma outra ilha
beforeEach(() => {
  criarMundo(1);
  const principal = ilhaPrincipal();
  const longeDasOutras = a => {
    const p = pontoNaCosta(principal, a, -(FIM_DO_MAR + 300));
    return mundo.ilhas.every(i => i === principal || Math.hypot(p.x - i.x, p.y - i.y) > i.raio + FIM_DO_MAR + 300);
  };
  ang = Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2).find(longeDasOutras);
  expect(ang, 'rumo livre de outras ilhas').toBeDefined();
});
// Ponto a "fora" da costa da principal, no rumo livre
const noMar = fora => pontoNaCosta(ilhaPrincipal(), ang, -fora);

describe('cardumes', () => {
  it('o cardume do mar só cabe entre o mar raso e o mar profundo', () => {
    const meio = noMar((FIM_DO_RASO + FIM_DO_MAR) / 2);
    expect(cabeNaFaixa(meio.x, meio.y, RAIO, false)).toBe(true);
    const raso = noMar(FIM_DO_RASO / 2);
    expect(cabeNaFaixa(raso.x, raso.y, RAIO, false)).toBe(false);
    const profundo = noMar(FIM_DO_MAR + 100);
    expect(cabeNaFaixa(profundo.x, profundo.y, RAIO, false)).toBe(false);
  });

  it('o cardume do mar profundo só cabe além do mar', () => {
    const profundo = noMar(FIM_DO_MAR + 300);
    expect(cabeNaFaixa(profundo.x, profundo.y, RAIO, true)).toBe(true);
    const meio = noMar((FIM_DO_RASO + FIM_DO_MAR) / 2);
    expect(cabeNaFaixa(meio.x, meio.y, RAIO, true)).toBe(false);
  });

  it('nadando para a costa, o cardume dá meia-volta e nunca sai da faixa', () => {
    const p = noMar(FIM_DO_RASO + RAIO * 1.05 + 10); // perto da borda do raso
    const c = { ...p, profundo: false, raio: RAIO, peixes: 1, dir: ang + Math.PI, fase: 0 }; // rumo à costa
    expect(cardumeNoLugar(c)).toBe(true);
    mundo.cardumes = [c];
    mundo.relogioCardume = -Infinity; // sem cardumes novos
    const dirAntes = c.dir;
    rodarPor(10, {
      quadro: dt => {
        atualizarCardumes(dt);
        expect(cardumeNoLugar(c)).toBe(true);
      },
    });
    expect(Math.cos(c.dir - dirAntes)).toBeLessThan(0); // virou para o outro lado
  });

  it('sem cardumes, um novo do mar aparece em TEMPO_NOVO_CARDUME', () => {
    mundo.cardumes = [];
    mundo.relogioCardume = 0;
    expect(rodarAte(() => mundo.cardumes.length > 0, TEMPO_NOVO_CARDUME + FOLGA, { quadro: atualizarCardumes })).toBe(true);
    expect(mundo.cardumes[0].profundo).toBe(false);
    expect(cardumeNoLugar(mundo.cardumes[0])).toBe(true);
  });
});
