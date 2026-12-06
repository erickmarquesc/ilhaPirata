import { beforeEach, describe, expect, it } from 'vitest';
import { PEDACOS_POR_PRATO, TEMPO_TORRAR } from '../config.js';
import { cancelar, novoAgente } from '../agentes.js';
import { atualizarPedidosDeComida, pedidoDe, pratoServido } from '../fogueira.js';
import { ilhaPrincipal } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { iniciarTarefa } from '../tarefas.js';
import { DT, FOLGA, colocarConstrucao, rodarPor } from './ajudantes.js';

// ===================== Fogueira: servir e torrar (plano 16) =====================
// A família já conhece a comida, ninguém faz pedido novo sozinho (espera infinita) e cada
// pedido é montado com quem já está na fogueira. A regra é atualizarPedidosDeComida.
beforeEach(() => {
  criarMundo(1);
  const p = ilhaPrincipal();
  colocarConstrucao('fogueira', p.x, p.y);
  mundo.agentes = [mundo.jogador];
  Object.assign(mundo.comida, { conhece: true, espera: Infinity });
});
// Alguém da família na fogueira, pedindo o prato
function comFome(prato) {
  const p = ilhaPrincipal();
  const a = novoAgente('adulto', p.x + 40, p.y + 10 * mundo.agentes.length, { nome: `Filho ${mundo.agentes.length}`, raio: 10, velocidade: 160 });
  mundo.agentes.push(a);
  iniciarTarefa(a, { tipo: 'pedirComida', prato, x: a.x, y: a.y, raio: 4 });
  expect(a.acao, 'chegou à fogueira').toBeTruthy();
  mundo.comida.pedidos.push({ quem: a, prato });
  return a;
}
const servir = (prato, pedacos = PEDACOS_POR_PRATO) => (mundo.comida.servido = { prato, pedacos });
const atualizar = dt => atualizarPedidosDeComida(dt);

describe('fogueira', () => {
  it('quem pediu o prato servido come um pedaço, e o pedido sai da lista', () => {
    servir('churrasco');
    const a = comFome('churrasco');
    atualizar(DT);
    expect(pratoServido().pedacos).toBe(PEDACOS_POR_PRATO - 1);
    expect(pedidoDe(a)).toBeUndefined();
    expect(a.tarefa).toBeNull();
  });

  it('quem pediu outro prato continua esperando', () => {
    servir('churrasco');
    const a = comFome('peixada');
    atualizar(DT);
    expect(pratoServido().pedacos).toBe(PEDACOS_POR_PRATO);
    expect(pedidoDe(a)).toBeDefined();
  });

  it('o último pedaço acaba com o prato servido', () => {
    servir('churrasco', 1);
    comFome('churrasco');
    atualizar(DT);
    expect(pratoServido()).toBeNull();
    expect(mundo.textos.at(-1).msg).toBe('Churrasco acabou!');
  });

  it('com mais da metade da família querendo outro prato, o servido torra depois de TEMPO_TORRAR', () => {
    servir('churrasco');
    comFome('churrasco');
    comFome('peixada');
    comFome('peixada'); // 2 de 3 querem outro
    rodarPor(TEMPO_TORRAR - FOLGA, { quadro: atualizar });
    expect(pratoServido()).not.toBeNull();
    rodarPor(2 * FOLGA, { quadro: atualizar });
    expect(pratoServido()).toBeNull();
    expect(mundo.textos.at(-1).msg).toBe('Churrasco torrou! Os pedaços se perderam');
  });

  it('com metade ou menos da família querendo outro prato, nada torra', () => {
    servir('churrasco');
    comFome('churrasco');
    comFome('churrasco');
    comFome('peixada');
    comFome('peixada'); // 2 de 4 querem outro
    rodarPor(TEMPO_TORRAR + FOLGA, { quadro: atualizar });
    expect(pratoServido()).not.toBeNull();
  });

  it('se a vontade de outro prato passa antes, o prato não torra', () => {
    servir('churrasco');
    comFome('churrasco');
    const fome = [comFome('peixada'), comFome('peixada')];
    rodarPor(TEMPO_TORRAR / 2, { quadro: atualizar });
    expect(mundo.comida.torrando).not.toBeNull();
    fome.forEach(cancelar); // desistiram (foram chamados para outra coisa)
    rodarPor(TEMPO_TORRAR + FOLGA, { quadro: atualizar });
    expect(pratoServido()).not.toBeNull();
    expect(mundo.comida.torrando).toBeNull();
  });
});
