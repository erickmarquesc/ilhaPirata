import { describe, expect, it } from 'vitest';
import { aterrarAteLigar } from '../expansao.js';
import { tirarJangadaDoRumo } from '../jangada.js';
import { novoAgente } from '../agentes.js';
import { anguloDe, dentroDe, ilhaEm, ilhaPorId, ilhaPrincipal, pontoNaCosta } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { executar } from '../tarefas.js';
import { DT, aterrarAteAConcha, jangadaEm } from './ajudantes.js';

// ===================== Ponte de terra até a Ilha da Concha (plano 12, fase 3) =====================
const SEMENTES = [1, 42, 2026, 7, 99];

describe('ponte de terra', () => {
  for (const semente of SEMENTES) {
    it(`semente ${semente}: os aterros ligam a Concha à principal`, () => {
      criarMundo(semente);
      const concha = ilhaPorId('concha');
      const arvoresDaConcha = mundo.arvores.filter(t => t.ilha === 'concha');
      expect(dentroDe(ilhaPrincipal(), concha.x, concha.y)).toBe(false);

      const aterros = aterrarAteAConcha();
      expect(concha.ligadaA).toBe('principal');
      expect(aterros).toBeGreaterThanOrEqual(5);
      expect(aterros).toBeLessThanOrEqual(10);
      // agora é terra da principal: andar, coletar, plantar e construir lá
      expect(dentroDe(ilhaPrincipal(), concha.x, concha.y)).toBe(true);
      expect(ilhaEm(concha.x, concha.y)).toBe(ilhaPrincipal());
      expect(arvoresDaConcha.every(t => t.ilha === 'principal')).toBe(true);
    });
  }

  // O atalho do modo dev (atalhos.js): tira a jangada do rumo e aterra
  it('com a jangada no rumo da ponte, os aterros param antes de enterrar a jangada', () => {
    criarMundo(42);
    const principal = ilhaPrincipal(),
      concha = ilhaPorId('concha');
    const jangada = jangadaEm(principal, anguloDe(principal, concha.x, concha.y));
    expect(aterrarAteLigar(concha)).toBeNull();
    expect(concha.ligadaA).toBeFalsy();
    expect(ilhaEm(jangada.x, jangada.y)).toBeNull(); // continua no mar
  });

  for (const semente of SEMENTES) {
    it(`semente ${semente}: a jangada no rumo vai para o outro lado, e a ponte liga`, () => {
      criarMundo(semente);
      const principal = ilhaPrincipal(),
        concha = ilhaPorId('concha');
      const rumo = anguloDe(principal, concha.x, concha.y);
      const jangada = jangadaEm(principal, rumo);
      tirarJangadaDoRumo(rumo);
      expect(aterrarAteLigar(concha)).not.toBeNull();
      expect(concha.ligadaA).toBe('principal');
      expect(ilhaEm(jangada.x, jangada.y)).toBeNull(); // no mar, do outro lado
      expect(Math.cos(anguloDe(principal, jangada.x, jangada.y) - rumo)).toBeLessThan(0);
    });
  }

  it('antes da ponte, ninguém chega à Concha a pé', () => {
    criarMundo(1);
    const concha = ilhaPorId('concha');
    const a = novoAgente('adulto', ilhaPrincipal().x, ilhaPrincipal().y);
    a.destino = { x: concha.x, y: concha.y };
    for (let t = 0; t < 30; t += DT) executar(a, DT);
    expect(dentroDe(ilhaPrincipal(), a.x, a.y, -1)).toBe(true);
    expect(Math.hypot(a.x - concha.x, a.y - concha.y)).toBeGreaterThan(500);
  });

  for (const semente of SEMENTES) {
    it(`semente ${semente}: depois da ponte, um filho vai a pé até a Concha e volta`, () => {
      criarMundo(semente);
      aterrarAteAConcha();
      const concha = ilhaPorId('concha'),
        principal = ilhaPrincipal();
      const a = novoAgente('adulto', principal.x, principal.y);
      mundo.agentes.push(a);
      const chegou = (alvo, segundos) => {
        a.destino = { ...alvo };
        a.rota = null;
        for (let t = 0; t < segundos && a.destino; t += DT) executar(a, DT);
        return Math.hypot(a.x - alvo.x, a.y - alvo.y) < 20;
      };
      // o centro da Concha pode ter árvore: mira um pouco ao lado, em terra livre
      const la = pontoNaCosta(concha, anguloDe(concha, principal.x, principal.y) + Math.PI, 40);
      expect(chegou(la, 40)).toBe(true);
      expect(chegou({ x: principal.x + 20, y: principal.y + 20 }, 40)).toBe(true);
    });
  }
});
