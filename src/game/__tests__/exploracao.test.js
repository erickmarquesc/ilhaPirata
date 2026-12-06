import { beforeEach, describe, expect, it } from 'vitest';
import { atualizarExploracao, explorouTudo, ilhasDeFora } from '../exploracao.js';
import { ilhaPorId } from '../ilha.js';
import { criarMundo, passo } from '../jogo.js';
import { moca } from '../moca.js';
import { mundo } from '../mundo.js';
import { fecharConquista } from '../ui.js';
import { DT, aterrarAteAConcha } from './ajudantes.js';

// ===================== Explorar o arquipélago (plano 12, fase 4) =====================
// Põe o Jones no meio da ilha (como se tivesse desembarcado) e roda um quadro
function pisarEm(id, quem = mundo.jogador) {
  const ilha = ilhaPorId(id);
  Object.assign(quem, { x: ilha.x + ilha.raio * 0.4, y: ilha.y, destino: null, rota: null });
  passo(DT);
}

describe('exploração', () => {
  beforeEach(() => criarMundo(42));

  it('a principal nasce visitada; as quatro de fora, não', () => {
    expect(mundo.ilhas[0].visitada).toBe(true);
    expect(ilhasDeFora().map(i => i.id)).toEqual(['fogo', 'concha', 'sementes', 'tesouro']);
    expect(ilhasDeFora().every(i => !i.visitada)).toBe(true);
  });

  it('a ilha é descoberta quando alguém da família pisa nela, com aviso', () => {
    pisarEm('sementes');
    expect(ilhaPorId('sementes').visitada).toBe(true);
    expect(mundo.textos.some(t => t.msg === 'Ilha das Sementes descoberta!')).toBe(true);
    expect(ilhaPorId('tesouro').visitada).toBe(false);
  });

  it('quem está a bordo da jangada não conta', () => {
    const ilha = ilhaPorId('sementes');
    Object.assign(mundo.jogador, { x: ilha.x, y: ilha.y, embarcado: { tripulacao: [] } });
    atualizarExploracao();
    expect(ilhaPorId('sementes').visitada).toBe(false);
  });

  it('a moça, que mora na Concha, não conta como visita', () => {
    const coral = moca();
    expect(Math.hypot(coral.x - ilhaPorId('concha').x, coral.y - ilhaPorId('concha').y)).toBeLessThan(ilhaPorId('concha').raio);
    for (let t = 0; t < 2; t += DT) passo(DT);
    expect(ilhaPorId('concha').visitada).toBe(false);
  });

  it('a conquista abre uma vez só, quando a última ilha é descoberta', () => {
    for (const id of ['fogo', 'concha', 'sementes']) pisarEm(id);
    expect(mundo.ui.conquista).toBe(null);
    expect(explorouTudo()).toBe(false);
    pisarEm('tesouro');
    expect(explorouTudo()).toBe(true);
    expect(mundo.ui.conquista).toEqual({ exploracao: true });
    fecharConquista();
    pisarEm('fogo');
    pisarEm('tesouro');
    expect(mundo.ui.conquista).toBe(null);
  });

  it('depois da ponte, quem chega a pé na Concha também descobre a ilha', () => {
    aterrarAteAConcha();
    const concha = ilhaPorId('concha');
    expect(concha.ligadaA).toBe('principal');
    expect(mundo.jogador.ilha).toBe('principal');
    pisarEm('concha');
    expect(concha.visitada).toBe(true);
  });
});
