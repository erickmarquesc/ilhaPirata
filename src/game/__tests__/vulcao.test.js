import { beforeEach, describe, expect, it } from 'vitest';
import { MONTES, OBSIDIANA_POR_MINEIRO, QTD_POR_MONTE, TEMPO_COLETAR, TEMPO_RECARGA_MONTE, VULCAO } from '../config.js';
import { TAREFAS_DAS_ARVORES, tarefaSerrar, tempoSerrar } from '../arvores.js';
import { CONSTRUCOES } from '../construcoes.js';
import { linhaDoNivel } from '../estruturas.js';
import { TAREFAS_DOS_MONTES, atualizarMontes, coletarUma, tarefaColetar } from '../montes.js';
import { PEDIDOS, podeRealizarPedido, realizarPedido } from '../pedidos.js';
import { ilhaPorId, ilhaPrincipal, pontoNaCosta } from '../ilha.js';
import { desembarcar, embarcar, ilhaDaJangada, podeDesembarcar } from '../jangada.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { escolherViagem } from '../viagens.js';
import { acordarVulcao } from '../vulcao.js';
import { FOLGA, colocarConstrucao, filhoAdulto, jangadaEm, prontoParaViajar, rodarAte, rodarPor } from './ajudantes.js';

// ===================== Ilha do Fogo: obsidiana, vulcão e mineração (plano 12, fase 2) =====================
const SEMENTE = 42;
const monteDeObsidiana = () => mundo.montes.find(m => m.tipo === 'obsidiana');
const fogo = () => ilhaPorId('fogo');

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

  // a escolha da viagem (escolherViagem) é a menor peça: a expedição completa está no teste acima
  it('com a jangada nível 1 ninguém vai minerar', () => {
    const { est } = prontoParaViajar({ nivel: 1 });
    est.ultimaViagem = 'pesca'; // a vez é da mineração
    mundo.pausas.peixe = true;
    expect(escolherViagem(est)).toBeNull();
  });

  it('com a obsidiana pausada ninguém sai em expedição', () => {
    const { est } = prontoParaViajar();
    est.ultimaViagem = 'pesca';
    mundo.pausas.obsidiana = true;
    expect(escolherViagem(est)).toBe('pesca');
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
  it('acordar o vulcão só vale com ele calmo, e não pula a fumaça', () => {
    expect(acordarVulcao()).toBe(true);
    expect(mundo.vulcao.tempo).toBe(0);
    mundo.vulcao.fase = 'fumegando';
    mundo.vulcao.tempo = VULCAO.fumaca;
    expect(acordarVulcao()).toBe(false);
    expect(mundo.vulcao.tempo).toBe(VULCAO.fumaca);
  });

  it('fumega, entra em erupção e, no fim, o monte de obsidiana volta cheio', () => {
    monteDeObsidiana().restante = 3;
    Object.assign(mundo.vulcao, { fase: 'calmo', tempo: 0.01 });
    // o relógio do vulcão não depende da precisão do movimento: passo de 1/4 s
    const fase = f => () => mundo.vulcao.fase === f,
      passoLargo = { dt: 1 / 4 };
    expect(rodarAte(fase('fumegando'), FOLGA, passoLargo)).toBe(true);
    rodarPor(VULCAO.fumaca - FOLGA, passoLargo);
    expect(mundo.vulcao.fase).toBe('fumegando');
    expect(rodarAte(fase('erupcao'), 2 * FOLGA, passoLargo)).toBe(true);
    expect(monteDeObsidiana().restante).toBe(3);
    rodarPor(VULCAO.erupcao - FOLGA, passoLargo);
    expect(mundo.vulcao.fase).toBe('erupcao');
    expect(rodarAte(fase('calmo'), 2 * FOLGA, passoLargo)).toBe(true);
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
