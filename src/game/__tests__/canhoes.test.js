import { beforeEach, describe, expect, it } from 'vitest';
import { CANHOES, RECARGA_CANHOES } from '../config.js';
import { atualizarCanhoes, dispararCanhoes, podeDisparar } from '../canhoes.js';
import { ilhaPrincipal } from '../ilha.js';
import { embarcar } from '../jangada.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { DT, FOLGA, jangadaEm, rodarAte, rodarPor } from './ajudantes.js';

// ===================== Canhões do barco pirata (plano 16) =====================
const BOCAS = 2 * CANHOES.xs.length; // os dois lados

// O barco nível 5 na água, na frente da principal, com o Jones a bordo (rumo 0)
function aBordo(nivel = 5) {
  const est = jangadaEm(ilhaPrincipal(), 0, nivel);
  est.rumoVisual = 0;
  embarcar(mundo.jogador, est);
  return est;
}

beforeEach(() => criarMundo(1));

describe('canhões', () => {
  it('só disparam embarcado, com o barco no nível 5 e na água', () => {
    const est = aBordo(4);
    expect(podeDisparar()).toBe(false);
    est.nivel = 5;
    expect(podeDisparar()).toBe(true);
    est.empurrar = 0.5; // ainda saindo da praia
    expect(podeDisparar()).toBe(false);
    est.empurrar = 1;
    mundo.jogador.embarcado = null;
    expect(dispararCanhoes()).toBe(false);
    expect(mundo.balas).toHaveLength(0);
  });

  it('disparam dos dois lados, uma bala por boca', () => {
    aBordo();
    expect(dispararCanhoes()).toBe(true);
    expect(mundo.balas).toHaveLength(BOCAS);
    // rumo 0: um lado atira para +y e o outro para −y
    expect(mundo.balas.filter(b => b.vy > 0)).toHaveLength(BOCAS / 2);
    expect(mundo.balas.filter(b => b.vy < 0)).toHaveLength(BOCAS / 2);
  });

  it('durante a recarga não disparam de novo', () => {
    aBordo();
    dispararCanhoes();
    mundo.balas = [];
    dispararCanhoes();
    expect(mundo.balas).toHaveLength(0);
    rodarPor(RECARGA_CANHOES + DT, { quadro: atualizarCanhoes });
    mundo.balas = [];
    dispararCanhoes();
    expect(mundo.balas).toHaveLength(BOCAS);
  });

  it('a bala que cai na água espirra água e some', () => {
    const p = ilhaPrincipal();
    mundo.balas.push({ x: p.x + 2000, y: p.y, h: 5, vx: 0, vy: 0, vh: 0 });
    expect(rodarAte(() => mundo.balas.length === 0, FOLGA, { quadro: atualizarCanhoes })).toBe(true);
    expect(mundo.estouros.at(-1).tipo).toBe('agua');
  });

  it('a bala que cai na areia levanta poeira, acima da água, e some', () => {
    const p = ilhaPrincipal();
    mundo.balas.push({ x: p.x, y: p.y, h: 5, vx: 0, vy: 0, vh: 0 });
    expect(rodarAte(() => mundo.balas.length === 0, FOLGA, { quadro: atualizarCanhoes })).toBe(true);
    expect(mundo.estouros.at(-1)).toMatchObject({ tipo: 'fumaca' });
    expect(mundo.estouros.at(-1).h).toBeGreaterThan(0);
  });
});
