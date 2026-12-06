import { describe, expect, it } from 'vitest';
import { CUSTO_EXPANSAO } from '../config.js';
import { novoAgente } from '../agentes.js';
import { expansaoPara, tarefaAterrar } from '../expansao.js';
import { anguloDe, dentroDe, ilhaEm, ilhaPorId, ilhaPrincipal, pontoNaCosta } from '../ilha.js';
import { criarMundo, passo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { executar, iniciarTarefa } from '../tarefas.js';
import { DT } from './ajudantes.js';

// ===================== Ponte de terra até a Ilha da Concha (plano 12, fase 3) =====================
const SEMENTES = [1, 42, 2026, 7, 99];
const MAX_ATERROS = 12;

// O Jones aterra em linha reta, da principal para a Concha, até as ilhas se ligarem.
// Devolve quantos aterros foram feitos.
function aterrarAteAConcha() {
  const concha = ilhaPorId('concha'),
    principal = ilhaPrincipal();
  const ang = anguloDe(principal, concha.x, concha.y);
  let aterros = 0;
  while (!concha.ligadaA && aterros < MAX_ATERROS) {
    const p = pontoNaCosta(principal, ang, -80);
    expect(expansaoPara(p)).not.toBeNull();
    mundo.inventario.madeira = CUSTO_EXPANSAO.madeira;
    const antes = mundo.expansoes.length;
    iniciarTarefa(mundo.jogador, tarefaAterrar(p));
    for (let t = 0; t < 60 && mundo.expansoes.length === antes; t += DT) passo(DT);
    expect(mundo.expansoes.length).toBe(antes + 1);
    aterros++;
  }
  return aterros;
}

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
    }, 60000);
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
    }, 60000);
  }
});
