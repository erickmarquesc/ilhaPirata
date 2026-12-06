import { beforeEach, describe, expect, it } from 'vitest';
import { CRESCIMENTO_NA_CHUVA, SEMENTES_TRIGO_POR_COLHEITA, TEMPO_TRIGO_CRESCER, TRIGO_POR_COLHEITA } from '../config.js';
import { comecarChuva } from '../chuva.js';
import { ilhaPrincipal } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { TAREFAS_DO_TRIGO, atualizarCanteiros, clicarCampo, criarCanteiros, tarefaNoCanteiro } from '../trigo.js';
import { FOLGA, colocarConstrucao, rodarPor } from './ajudantes.js';

// ===================== Campo de trigo (plano 16) =====================
let campo, canteiro;
beforeEach(() => {
  criarMundo(1);
  const p = ilhaPrincipal();
  campo = colocarConstrucao('campoTrigo', p.x - 80, p.y);
  campo.canteiros = criarCanteiros(campo); // como em novaEstrutura (obras.js)
  canteiro = campo.canteiros[0];
  Object.assign(mundo.inventario, { trigo: 0, sementesTrigo: 0 });
});
const concluir = tipo => TAREFAS_DO_TRIGO[tipo].concluir(mundo.jogador, tarefaNoCanteiro(tipo, canteiro));
const crescer = segundos => rodarPor(segundos, { dt: 1, quadro: atualizarCanteiros });

describe('trigo', () => {
  it('tocar num canteiro vazio, com semente, manda o Jones plantar', () => {
    mundo.inventario.sementesTrigo = 1;
    clicarCampo(campo, canteiro);
    expect(mundo.jogador.tarefa).toMatchObject({ tipo: 'plantarTrigo', canteiro });
  });

  it('tocar num canteiro vazio, sem semente, só avisa', () => {
    clicarCampo(campo, canteiro);
    expect(mundo.jogador.tarefa).toBeFalsy();
    expect(mundo.textos.at(-1).msg).toBe('Sem sementes de trigo');
  });

  it('tocar num canteiro crescendo só mostra quanto falta', () => {
    Object.assign(canteiro, { estado: 'crescendo', idade: TEMPO_TRIGO_CRESCER - 10 });
    clicarCampo(campo, canteiro);
    expect(mundo.jogador.tarefa).toBeFalsy();
    expect(mundo.textos.at(-1).msg).toBe('Trigo crescendo (10s)');
  });

  it('plantar gasta uma semente, e só no canteiro vazio', () => {
    mundo.inventario.sementesTrigo = 2;
    concluir('plantarTrigo');
    expect(canteiro.estado).toBe('crescendo');
    expect(mundo.inventario.sementesTrigo).toBe(1);
    concluir('plantarTrigo'); // o canteiro já está plantado
    expect(mundo.inventario.sementesTrigo).toBe(1);
  });

  it('o trigo amadurece em TEMPO_TRIGO_CRESCER', () => {
    canteiro.estado = 'crescendo';
    crescer(TEMPO_TRIGO_CRESCER - FOLGA);
    expect(canteiro.estado).toBe('crescendo');
    crescer(2 * FOLGA);
    expect(canteiro.estado).toBe('maduro');
  });

  it('na chuva o trigo cresce CRESCIMENTO_NA_CHUVA vezes mais rápido', () => {
    canteiro.estado = 'crescendo';
    comecarChuva();
    crescer(TEMPO_TRIGO_CRESCER / CRESCIMENTO_NA_CHUVA + 1);
    expect(canteiro.estado).toBe('maduro');
  });

  it('colher dá TRIGO_POR_COLHEITA e SEMENTES_TRIGO_POR_COLHEITA, e o canteiro fica vazio', () => {
    canteiro.estado = 'maduro';
    concluir('colher');
    expect(mundo.inventario).toMatchObject({ trigo: TRIGO_POR_COLHEITA, sementesTrigo: SEMENTES_TRIGO_POR_COLHEITA });
    expect(canteiro.estado).toBe('vazio');
  });
});
