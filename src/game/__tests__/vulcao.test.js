import { beforeEach, describe, expect, it } from 'vitest';
import { MONTES, OBSIDIANA_POR_MINEIRO, QTD_POR_MONTE, TEMPO_COLETAR, TEMPO_RECARGA_MONTE, VULCAO } from '../config.js';
import { TAREFAS_DAS_ARVORES, tarefaSerrar, tempoSerrar } from '../arvores.js';
import { CONSTRUCOES } from '../construcoes.js';
import { linhaDoNivel } from '../estruturas.js';
import { TAREFAS_DOS_MONTES, atualizarMontes, coletarUma, tarefaColetar } from '../montes.js';
import { PEDIDOS, podeRealizarPedido, realizarPedido } from '../pedidos.js';
import { novoAgente } from '../agentes.js';
import { lugarLivrePerto } from '../espaco.js';
import { dentroDe, ilhaDe, ilhaPorId, ilhaPrincipal, pontoNaCosta } from '../ilha.js';
import { desembarcar, embarcar, ilhaDaJangada, podeDesembarcar, prepararJangada } from '../jangada.js';
import { criarMundo, passo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { escolherViagem } from '../viagens.js';
import { emErupcao } from '../vulcao.js';
import { DT, FOLGA, colocarConstrucao, rodarAte, rodarPor } from './ajudantes.js';

// ===================== Ilha do Fogo: obsidiana, vulcão e mineração (plano 12, fase 2) =====================
const SEMENTE = 42;
const angulo = (de, para) => Math.atan2(para.y - de.y, para.x - de.x);
const monteDeObsidiana = () => mundo.montes.find(m => m.tipo === 'obsidiana');
const fogo = () => ilhaPorId('fogo');

// Jangada na água, na frente da costa indicada
function jangadaEm(ilha, ang, nivel = 2) {
  const p = pontoNaCosta(ilha, ang, -30);
  const est = { tipo: 'jangada', x: p.x, y: p.y, raio: 22, nivel, empurrar: 1 };
  prepararJangada(est);
  mundo.estruturas.push(est);
  return est;
}
function filhoAdulto(ilha, perto) {
  const pos = lugarLivrePerto(perto.x, perto.y, 30, ilha);
  const f = novoAgente('adulto', pos.x, pos.y, { ilha: ilha.id, raio: 10, velocidade: 160, nome: 'Filho', espera: 0.5 });
  mundo.agentes.push(f);
  return f;
}
// Ilha principal com a jangada virada para o Fogo e dois filhos adultos ao lado dela.
// Barro e pedra pausados: senão a obrigação dos adultos (os montes) vem antes das viagens.
function prontoParaViajar({ nivel = 2 } = {}) {
  const principal = ilhaPrincipal();
  const est = jangadaEm(principal, angulo(principal, fogo()), nivel);
  const praia = pontoNaCosta(principal, angulo(principal, fogo()), 30);
  const filhos = [filhoAdulto(principal, praia), filhoAdulto(principal, praia)];
  Object.assign(mundo.pausas, { pedra: true, tijolo: true, carne: true, madeira: true });
  return { est, filhos };
}
const vulcaoDormindo = () => Object.assign(mundo.vulcao, { fase: 'calmo', tempo: 9999 });

beforeEach(() => {
  criarMundo(SEMENTE);
  vulcaoDormindo();
});

describe('Ilha do Fogo', () => {
  it('tem o vulcão no meio e o monte de obsidiana cheio, que ninguém atravessa', () => {
    const ilha = fogo();
    const monte = monteDeObsidiana();
    expect(ilha.vulcao.raio).toBe(VULCAO.raio);
    expect(monte.ilha).toBe('fogo');
    expect(monte.restante).toBe(MONTES.obsidiana.quantidade);
    expect(mundo.montes.filter(m => m.ilha === 'principal').map(m => m.tipo)).toEqual(['barro', 'pedra']);
    expect(mundo.inventario.obsidiana).toBe(0);
  });

  it('o monte de obsidiana não recarrega sozinho', () => {
    // esvaziados pela coleta, como no jogo; o de barro mostra que o tempo bastaria para recarregar
    const obsidiana = monteDeObsidiana(),
      barro = mundo.montes.find(m => m.tipo === 'barro');
    for (const m of [obsidiana, barro]) {
      m.restante = 1;
      coletarUma(m, mundo.jogador);
    }
    rodarPor(TEMPO_RECARGA_MONTE + FOLGA, { dt: 1, quadro: atualizarMontes });
    expect(barro.restante).toBe(MONTES.barro.quantidade ?? QTD_POR_MONTE);
    expect(obsidiana.restante).toBe(0);
  });
});

describe('expedição de mineração', () => {
  it('vão ao vulcão, coletam até 15 cada e voltam com a obsidiana', () => {
    const { est, filhos } = prontoParaViajar();
    est.ultimaViagem = 'pesca'; // a vez é da mineração
    expect(rodarAte(() => est.viagem?.tipo === 'mineracao', 30)).toBe(true);
    // desembarcam no Fogo e coletam
    expect(rodarAte(() => est.viagem?.fase === 'minerar', 90)).toBe(true);
    expect(filhos.every(f => f.ilha === 'fogo' && !f.embarcado)).toBe(true);
    expect(est.tripulacao).toHaveLength(0);
    expect(est.reservadaPor).toBe('filhos');
    // voltam para casa
    expect(rodarAte(() => est.viagem === null, 240)).toBe(true);
    expect(filhos.every(f => f.ilha === 'principal')).toBe(true);
    expect(ilhaDaJangada(est)).toBe(ilhaPrincipal());
    expect(mundo.inventario.obsidiana).toBe(2 * OBSIDIANA_POR_MINEIRO);
    expect(monteDeObsidiana().restante).toBe(MONTES.obsidiana.quantidade - 2 * OBSIDIANA_POR_MINEIRO);
  });

  it('com a jangada nível 1 ninguém vai minerar', () => {
    const { est } = prontoParaViajar({ nivel: 1 });
    mundo.pausas.peixe = true;
    rodarPor(30);
    expect(est.viagem).toBeNull();
    expect(est.reservadaPor).toBeNull();
  });

  it('com a obsidiana pausada ninguém sai em expedição', () => {
    const { est } = prontoParaViajar();
    est.ultimaViagem = 'pesca';
    mundo.pausas.obsidiana = true;
    expect(rodarAte(() => est.viagem?.tipo === 'mineracao', 60)).toBe(false);
    expect(mundo.inventario.obsidiana).toBe(0);
  });
});

describe('pescar ou minerar', () => {
  it('a primeira é pesca e depois alternam', () => {
    const { est } = prontoParaViajar();
    expect(escolherViagem(est)).toBe('pesca');
    est.ultimaViagem = 'pesca';
    expect(escolherViagem(est)).toBe('mineracao');
    est.ultimaViagem = 'mineracao';
    expect(escolherViagem(est)).toBe('pesca');
  });

  it('com o vulcão acordado na vez da mineração eles pescam, e a próxima volta a ser mineração', () => {
    const { est } = prontoParaViajar();
    est.ultimaViagem = 'pesca';
    mundo.vulcao.fase = 'erupcao';
    expect(escolherViagem(est)).toBe('pesca');
    rodarAte(() => !!est.viagem, 30);
    expect(est.viagem.tipo).toBe('pesca');
    expect(est.ultimaViagem).toBe('pesca');
    vulcaoDormindo();
    expect(escolherViagem(est)).toBe('mineracao');
  });

  it('sem cardume nem mineração possível, não viajam', () => {
    const { est } = prontoParaViajar();
    mundo.cardumes = [];
    monteDeObsidiana().restante = 0;
    expect(escolherViagem(est)).toBeNull();
  });
});

describe('erupção', () => {
  it('fumega, entra em erupção e, no fim, o monte de obsidiana volta cheio', () => {
    monteDeObsidiana().restante = 3;
    Object.assign(mundo.vulcao, { fase: 'calmo', tempo: 0.01 });
    rodarPor(1);
    expect(mundo.vulcao.fase).toBe('fumegando');
    rodarPor(VULCAO.fumaca);
    expect(mundo.vulcao.fase).toBe('erupcao');
    expect(monteDeObsidiana().restante).toBe(3);
    rodarPor(VULCAO.erupcao);
    expect(mundo.vulcao.fase).toBe('calmo');
    expect(monteDeObsidiana().restante).toBe(MONTES.obsidiana.quantidade);
    expect(mundo.vulcao.tempo).toBeGreaterThanOrEqual(VULCAO.intervalo[0] - 2);
  });

  it('a expedição que está minerando volta quando o vulcão acorda', () => {
    const { est, filhos } = prontoParaViajar();
    est.ultimaViagem = 'pesca';
    rodarAte(() => est.viagem?.fase === 'minerar', 120);
    Object.assign(mundo.vulcao, { fase: 'calmo', tempo: 0.01 });
    expect(rodarAte(() => est.viagem.fase === 'voltar', VULCAO.fumaca)).toBe(true);
    expect(filhos.every(f => f.embarcado === est)).toBe(true);
    expect(mundo.vulcao.fase).toBe('fumegando'); // saíram já no aviso, antes da erupção
    expect(mundo.inventario.obsidiana).toBeLessThan(2 * OBSIDIANA_POR_MINEIRO);
  });

  it('o Jones e o filho que estão no Fogo correm para a jangada, e ninguém desembarca lá', () => {
    const ilha = fogo();
    const est = jangadaEm(ilha, ilha.pedras.abertura);
    Object.assign(est, pontoNaCosta(ilha, ilha.pedras.abertura, -20)); // na praia, por dentro das pedras
    const { jogador } = mundo;
    const filho = filhoAdulto(ilhaPrincipal(), ilhaPrincipal());
    embarcar(jogador, est);
    embarcar(filho, est);
    expect(podeDesembarcar(est)).toBe(true);
    desembarcar();
    expect(jogador.ilha).toBe('fogo');
    expect(filho.ilha).toBe('fogo');
    Object.assign(mundo.vulcao, { fase: 'fumegando', tempo: 0.01 });
    expect(rodarAte(() => jogador.embarcado === est && filho.embarcado === est, 20)).toBe(true);
    expect(podeDesembarcar(est)).toBe(false);
  });
});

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

describe('ferramentas de obsidiana', () => {
  it('o pedido cobra 100 obsidiana, some do Totem e deixa serrar e coletar 25% mais rápidos', () => {
    const principal = ilhaPrincipal();
    colocarConstrucao('totem', principal.x, principal.y);
    const arvore = mundo.arvores.find(t => t.ilha === 'principal');
    const serrar = () => TAREFAS_DAS_ARVORES.serrar.duracao(mundo.jogador, tarefaSerrar(arvore));
    const coletar = tipo => TAREFAS_DOS_MONTES.coletar.duracao(mundo.jogador, tarefaColetar(mundo.montes.find(m => m.tipo === tipo)));
    expect(serrar()).toBe(tempoSerrar(arvore));
    expect(coletar('obsidiana')).toBe(TEMPO_COLETAR);

    mundo.inventario.obsidiana = 99;
    expect(podeRealizarPedido('ferramentas')).toBe(false);
    mundo.inventario.obsidiana = 100;
    expect(podeRealizarPedido('ferramentas')).toBe(true);
    realizarPedido('ferramentas');
    expect(mundo.inventario.obsidiana).toBe(0);
    expect(mundo.ferramentas).toBe(true);
    expect(PEDIDOS.ferramentas.disponivel()).toBe(false);

    expect(serrar()).toBeCloseTo(tempoSerrar(arvore) / 1.25);
    for (const tipo of ['barro', 'pedra', 'obsidiana']) expect(coletar(tipo)).toBeCloseTo(TEMPO_COLETAR / 1.25);
  });

  it('jangada 4 e 5, moinho 4 e 5 e abrigos 5 pedem obsidiana; a jangada 2 e 3 não', () => {
    const obsidiana = (id, nivel) => linhaDoNivel(CONSTRUCOES[id], nivel).custo.obsidiana ?? 0;
    expect([1, 2, 3, 4, 5].map(n => obsidiana('jangada', n))).toEqual([0, 0, 0, 40, 80]);
    expect([1, 2, 3, 4, 5].map(n => obsidiana('moinho', n))).toEqual([0, 0, 0, 30, 60]);
    for (const abrigo of ['galinheiro', 'curral', 'pasto']) expect(obsidiana(abrigo, 5)).toBe(20);
  });
});
