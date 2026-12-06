import { beforeEach, describe, expect, it } from 'vitest';
import { TESOURO } from '../config.js';
import { abrirBau, bau, bauAberto, motivoNaoAbrirBau, totalDoTesouro } from '../exploracao.js';
import { ilhaPorId, pontoNaCosta } from '../ilha.js';
import { capacidadeDoEstoque, totalNoEstoque } from '../inventario.js';
import { clicar, criarMundo, passo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { DT } from './ajudantes.js';

// ===================== O baú da Ilhota do Tesouro (plano 12, fase 4) =====================
// O Jones desembarcado na ilhota, na praia, perto do baú (a família fica de fora)
function jonesNaIlhota() {
  mundo.agentes = [mundo.jogador];
  const ilha = ilhaPorId('tesouro');
  const p = pontoNaCosta(ilha, 0, 12);
  Object.assign(mundo.jogador, { x: p.x, y: p.y, ilha: 'tesouro', destino: null, rota: null });
}
function rodar(segundos) {
  for (let t = 0; t < segundos; t += DT) passo(DT);
}

beforeEach(() => criarMundo(42));

describe('baú do tesouro', () => {
  it('nasce fechado, no meio da ilhota', () => {
    const b = bau();
    const ilha = ilhaPorId('tesouro');
    expect(b).toMatchObject({ tipo: 'bau', nivel: 0, ilha: 'tesouro', x: ilha.x, y: ilha.y });
    expect(bauAberto()).toBe(false);
  });

  it('só se abre com o Jones na ilhota, fora da jangada', () => {
    expect(motivoNaoAbrirBau()).toBe('Vá até a ilhota para abrir o baú');
    abrirBau();
    expect(mundo.jogador.tarefa).toBeFalsy();
    jonesNaIlhota();
    mundo.jogador.embarcado = { tripulacao: [] };
    expect(motivoNaoAbrirBau()).toBe('Desembarque na ilhota para abrir o baú');
    mundo.jogador.embarcado = null;
    expect(motivoNaoAbrirBau()).toBeNull();
  });

  it('tocar no baú abre o painel dele', () => {
    jonesNaIlhota();
    clicar({ x: bau().x, y: bau().y });
    expect(mundo.ui.painel).toEqual({ tipo: 'bau', alvo: bau() });
  });

  it('abre uma vez só e o tesouro entra inteiro', () => {
    jonesNaIlhota();
    const antes = { ...mundo.inventario };
    abrirBau();
    expect(mundo.jogador.tarefa?.tipo).toBe('abrirBau');
    for (let t = 0; t < TESOURO.tempo + 3 && !bauAberto(); t += DT) passo(DT);
    expect(bauAberto()).toBe(true);
    for (const [r, q] of Object.entries(TESOURO.recompensa)) expect(mundo.inventario[r] - antes[r]).toBe(q);
    expect(mundo.textos.some(t => t.msg === 'Tesouro! 💰')).toBe(true);

    const depois = { ...mundo.inventario };
    expect(motivoNaoAbrirBau()).toBe('O baú já está vazio');
    abrirBau();
    rodar(TESOURO.tempo + 1);
    expect(mundo.inventario).toEqual(depois);
  });

  it('com o estoque sem espaço para o tesouro, não começa', () => {
    jonesNaIlhota();
    mundo.inventario.madeira += capacidadeDoEstoque() - totalNoEstoque() - totalDoTesouro() + 1;
    expect(motivoNaoAbrirBau()).toBe('Estoque cheio: abra espaço para o tesouro');
    abrirBau();
    expect(mundo.jogador.tarefa).toBeFalsy();
    expect(bauAberto()).toBe(false);
  });
});
