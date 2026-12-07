import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CUSTO_EXPANSAO } from '../config.js';
import { custoEvolucao } from '../estruturas.js';
import { TAREFAS_DA_EXPANSAO, expansaoPara, motivoNaoAterrar, tarefaAterrar } from '../expansao.js';
import { anguloDe, ilhaPorId, ilhaPrincipal, pontoNaCosta } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { TAREFAS_DAS_OBRAS, evoluir } from '../obras.js';
import { colocarConstrucao } from './ajudantes.js';

// ===================== Obra e aterro que falham (plano 16) =====================
// A conclusão da obra (concluir) confere de novo: os recursos podem ter acabado no caminho
const concluirEvolucao = est =>
  TAREFAS_DAS_OBRAS.evoluir.concluir(mundo.jogador, { tipo: 'evoluir', construcao: est.tipo, estrutura: est, x: est.x, y: est.y });
const concluirAterro = p => TAREFAS_DA_EXPANSAO.aterrar.concluir(mundo.jogador, tarefaAterrar(p));
const ultimoAviso = () => mundo.textos.at(-1)?.msg;
const vazio = () => Object.keys(mundo.inventario).forEach(r => (mundo.inventario[r] = 0));

let fogueira;
beforeEach(() => {
  criarMundo(1);
  vazio();
  const p = ilhaPrincipal();
  colocarConstrucao('totem', p.x + 60, p.y, 5);
  fogueira = colocarConstrucao('fogueira', p.x - 60, p.y, 1);
});

describe('evoluir', () => {
  it('sem recursos, a evolução nem começa', () => {
    evoluir('fogueira');
    expect(mundo.jogador.tarefa).toBeFalsy();
  });

  it('se os recursos acabaram até a obra terminar, o nível não muda e avisa', () => {
    concluirEvolucao(fogueira);
    expect(fogueira.nivel).toBe(1);
    expect(ultimoAviso()).toBe('Recursos insuficientes');
  });

  it('sem o Totem no nível seguinte, o nível não muda e avisa com a dica do Totem', () => {
    mundo.estruturas.find(s => s.tipo === 'totem').nivel = 1;
    Object.assign(mundo.inventario, custoEvolucao(fogueira));
    concluirEvolucao(fogueira);
    expect(fogueira.nivel).toBe(1);
    expect(ultimoAviso()).toBe('Evolua o Totem da Vida para o nível 2 primeiro');
  });

  it('com recursos e o Totem, evolui e cobra', () => {
    Object.assign(mundo.inventario, custoEvolucao(fogueira));
    concluirEvolucao(fogueira);
    expect(fogueira.nivel).toBe(2);
    expect(Object.values(mundo.inventario).every(q => q === 0)).toBe(true);
  });
});

describe('aterro', () => {
  afterEach(() => {
    mundo.dev = false; // o modo dev sobrevive a criarMundo
  });

  it('no modo dev, o aterro cria terra sem cobrar', () => {
    mundo.dev = true;
    const p = pontoNaCosta(ilhaPrincipal(), 0, -60);
    concluirAterro(p);
    expect(mundo.expansoes).toHaveLength(1);
    expect(mundo.inventario.madeira).toBe(0);
  });

  it('sem madeira, o aterro não cria terra e avisa', () => {
    const principal = ilhaPrincipal();
    const p = pontoNaCosta(principal, 0, -60);
    expect(expansaoPara(p)).not.toBeNull();
    concluirAterro(p);
    expect(mundo.expansoes).toHaveLength(0);
    expect(ultimoAviso()).toBe('Recursos insuficientes');
  });

  it('nas pedras do Fogo o aterro não cria terra, avisa das pedras e não cobra', () => {
    const principal = ilhaPrincipal(),
      fogo = ilhaPorId('fogo');
    const ang = anguloDe(principal, fogo.x, fogo.y);
    // aterra no rumo do Fogo até bater nas pedras
    let p = pontoNaCosta(principal, ang, -60);
    for (let i = 0; i < 30 && expansaoPara(p); i++) {
      mundo.expansoes.push(expansaoPara(p));
      p = pontoNaCosta(principal, ang, -60);
    }
    expect(motivoNaoAterrar(p)).toBe('Pedras grandes demais para aterrar aqui');
    const antes = mundo.expansoes.length;
    mundo.inventario.madeira = CUSTO_EXPANSAO.madeira;
    concluirAterro(p);
    expect(mundo.expansoes).toHaveLength(antes);
    expect(ultimoAviso()).toBe('Pedras grandes demais para aterrar aqui');
    expect(mundo.inventario.madeira).toBe(CUSTO_EXPANSAO.madeira);
  });
});
