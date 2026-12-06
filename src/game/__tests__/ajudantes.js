import { expect } from 'vitest';
import { criarGerador } from '../aleatorio.js';
import { CUSTO_EXPANSAO, ILHA, MUNDO, NOME_MAE } from '../config.js';
import { construirEm } from '../obras.js';
import { TAREFAS_DA_EXPANSAO, expansaoPara, tarefaAterrar } from '../expansao.js';
import { novoAgente } from '../agentes.js';
import { prepararJangada } from '../jangada.js';
import { CONSTRUCOES } from '../construcoes.js';
import { lugarLivrePerto, podeConstruirEm } from '../espaco.js';
import { estruturaDoTipo } from '../estruturas.js';
import { namorar } from '../familia.js';
import { cozinhar, podeCozinhar } from '../fogueira.js';
import { anguloDe, ilhaPorId, ilhaPrincipal, pontoNaCosta, raioIlha } from '../ilha.js';
import { capacidadeDoEstoque, totalNoEstoque } from '../inventario.js';
import { clicar, criarMundo, passo, teclaPressionada } from '../jogo.js';
import { PEDIDOS_DA_MOCA, entregarPedido, responderPedidoDeCasamento } from '../moca.js';
import { mundo } from '../mundo.js';
import { oferecerEspeto, podeOferecer } from '../oferenda.js';
import { PEDIDOS, realizarPedido } from '../pedidos.js';
import { fecharConquista } from '../ui.js';

// ===================== Ajudantes dos testes =====================
// Quadro das simulações: 60 por segundo
export const DT = 1 / 60;
// Folga, em segundos, somada a um tempo da config num limite de rodarAte (TEMPO_X + FOLGA)
export const FOLGA = 2;

// Roda o jogo até a condição valer ou o limite (em segundos) acabar, e devolve se ela valeu.
// A condição é conferida antes de cada quadro: se já vale, nada roda. Um aviso de conquista
// aberto pausa o jogo, então é fechado. Opções: dt (o passo; maior quando a regra não depende
// da precisão do movimento) e quadro(dt, t) (o que roda a cada passo; padrão: o mundo inteiro).
export function rodarAte(condicao, limite, { dt = DT, quadro = passo } = {}) {
  for (let t = 0; t < limite; t += dt) {
    if (condicao()) return true;
    if (mundo.ui.conquista) fecharConquista();
    quadro(dt, t);
  }
  return condicao();
}
// O tempo passa, sem condição de saída
export const rodarPor = (segundos, opcoes) => rodarAte(() => false, segundos, opcoes);

// Construção pronta no mapa, no mesmo formato que a obra cria (ver novaEstrutura em obras.js)
export function colocarConstrucao(tipo, x, y, nivel = 1) {
  const c = CONSTRUCOES[tipo];
  const est = { tipo, x, y, raio: c.raio, nivel };
  if (c.area) {
    est.area = true;
    est.ocupa = c.raio * 1.42;
  }
  mundo.estruturas.push(est);
  return est;
}

// Forma no chão, igual à de espaco.js: área = quadrado (h), resto = círculo (r)
export function formaDe(tipo, x, y) {
  const c = CONSTRUCOES[tipo];
  return c.area ? { x, y, h: c.raio } : { x, y, r: c.raio };
}

// ===== Ilha povoada, montada pelas funções do próprio jogo =====
// As obras usam o modo dev só durante a montagem (ficam prontas quando o Jones chega, sem custo).
function construirPeloJogo(id, aleatorio) {
  mundo.dev = true;
  let p = null;
  for (let i = 0; i < 2000 && !p; i++) {
    const ang = aleatorio() * Math.PI * 2,
      d = aleatorio() * raioIlha(ang);
    const q = { x: ILHA.x + Math.cos(ang) * d, y: ILHA.y + Math.sin(ang) * d };
    if (podeConstruirEm(id, q)) p = q;
  }
  if (!p) throw new Error(`sem lugar para ${id}`);
  construirEm(id, p);
  rodarAte(() => estruturaDoTipo(id), 30);
  if (mundo.ui.conquista) fecharConquista();
  mundo.dev = false;
  if (!estruturaDoTipo(id)) throw new Error(`${id} não ficou pronta`);
}
function pedir(id, custo) {
  Object.assign(mundo.inventario, custo);
  realizarPedido(id);
}
// Filho já crescido, como nascerCrianca + virarAdolescente/virarAdulto (familia.js)
const FASES = { crianca: { raio: 7, velocidade: 100 }, adolescente: { raio: 9, velocidade: 140 }, adulto: { raio: 10, velocidade: 160 } };
function novoFilho(tipo) {
  mundo.contadorFilhos++;
  const totem = estruturaDoTipo('totem');
  const pos = lugarLivrePerto(totem.x, totem.y, 50);
  mundo.agentes.push(
    novoAgente(tipo, pos.x, pos.y, {
      ...FASES[tipo],
      nome: 'Filho ' + mundo.contadorFilhos,
      ordem: mundo.contadorFilhos,
      mae: mundo.esposa,
      pai: mundo.jogador,
      geracao: 1,
      espera: 1,
    }),
  );
}
export function povoarIlha(aleatorio) {
  for (const id of ['totem', 'cabana', 'fogueira', 'campoTrigo', 'curral', 'moinho', 'jangada']) construirPeloJogo(id, aleatorio);
  pedir('esposa', { madeira: 40, sementes: 4 });
  for (let i = 0; i < 6; i++) pedir('animal', { madeira: 30, sementes: 2 }); // os 3 casais
  for (const tipo of ['adulto', 'adulto', 'adolescente', 'crianca']) novoFilho(tipo);
  mundo.esposa.gravidez = 20; // nasce um bebê durante a partida e os filhos mudam de fase
  mundo.comida.conhece = true; // a família já pede comida
  Object.assign(mundo.inventario, { madeira: 100, sementes: 30, carne: 100, peixe: 30, trigo: 10, sementesTrigo: 3, tijolo: 10, pedra: 10 });
  expect(mundo.esposa?.nome).toBe(NOME_MAE);
  expect(mundo.animais).toHaveLength(6);
}

// O Jones joga sozinho: toca em lugares sorteados e, de tempos em tempos, cozinha,
// oferece o espeto, embarca/desembarca, chama para namorar e pede chuva
export function jogadorAleatorio(aleatorio) {
  let proxima = 0,
    chuva = false;
  return t => {
    if (!chuva && t >= 120) {
      chuva = true;
      if (PEDIDOS.chuva.disponivel()) {
        mundo.inventario.madeira = Math.max(mundo.inventario.madeira, 20);
        mundo.inventario.sementes = Math.max(mundo.inventario.sementes, 2);
        if (totalNoEstoque() <= capacidadeDoEstoque()) realizarPedido('chuva');
      }
    }
    if (t < proxima) return;
    proxima = t + 2 + aleatorio() * 3;
    const sorteio = aleatorio();
    if (sorteio < 0.08) teclaPressionada('e');
    else if (sorteio < 0.14) namorar();
    else if (sorteio < 0.2) {
      const prato = aleatorio() < 0.5 ? 'churrasco' : 'peixada';
      if (podeCozinhar(prato)) cozinhar(prato);
    } else if (sorteio < 0.24) {
      if (podeOferecer()) oferecerEspeto();
    } else if (sorteio < 0.4) clicar({ x: aleatorio() * MUNDO.w, y: aleatorio() * MUNDO.h });
    else {
      const ang = aleatorio() * Math.PI * 2,
        d = aleatorio() * raioIlha(ang);
      clicar({ x: ILHA.x + Math.cos(ang) * d, y: ILHA.y + Math.sin(ang) * d });
    }
  };
}

// ===== Viagens de jangada (plano 12, fase 2) =====
// Jangada na água, na frente da costa indicada
export function jangadaEm(ilha, ang, nivel = 2) {
  const p = pontoNaCosta(ilha, ang, -30);
  const est = { tipo: 'jangada', x: p.x, y: p.y, raio: 22, nivel, empurrar: 1 };
  prepararJangada(est);
  mundo.estruturas.push(est);
  return est;
}
export function filhoAdulto(ilha, perto) {
  const pos = lugarLivrePerto(perto.x, perto.y, 30, ilha);
  const f = novoAgente('adulto', pos.x, pos.y, { ilha: ilha.id, raio: 10, velocidade: 160, nome: 'Filho', espera: 0.5 });
  mundo.agentes.push(f);
  return f;
}
// Ilha principal com a jangada virada para o Fogo e dois filhos adultos ao lado dela.
// Barro e pedra pausados: senão a obrigação dos adultos (os montes) vem antes das viagens.
export function prontoParaViajar({ nivel = 2 } = {}) {
  const principal = ilhaPrincipal(),
    fogo = ilhaPorId('fogo');
  const est = jangadaEm(principal, anguloDe(principal, fogo.x, fogo.y), nivel);
  const praia = pontoNaCosta(principal, anguloDe(principal, fogo.x, fogo.y), 30);
  const filhos = [filhoAdulto(principal, praia), filhoAdulto(principal, praia)];
  Object.assign(mundo.pausas, { pedra: true, tijolo: true, carne: true, madeira: true });
  return { est, filhos };
}

// ===== Ponte de terra =====
const MAX_ATERROS = 12;

// O aterro não enterra a jangada: se ela estiver na praia, no rumo da ponte, o jogador a levaria
// para outro lugar. Aqui ela vai para a praia do outro lado da ilha (com a praia e a água de onde é
// empurrada, como em novaEstrutura de obras.js).
function tirarJangadaDoCaminho(ang) {
  const jangada = estruturaDoTipo('jangada'),
    principal = ilhaPrincipal();
  if (!jangada) return;
  const dif = anguloDe(principal, jangada.x, jangada.y) - ang;
  if (Math.abs(Math.atan2(Math.sin(dif), Math.cos(dif))) > 0.6) return;
  mundo.estruturas = mundo.estruturas.filter(s => s !== jangada);
  for (let i = 0; i < 40; i++) {
    const outro = ang + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.1;
    const p = pontoNaCosta(principal, outro, 26);
    if (!podeConstruirEm('jangada', p)) continue;
    const agua = pontoNaCosta(principal, outro, -(jangada.raio + 14));
    Object.assign(jangada, { x: p.x, y: p.y, praia: { ...p }, agua: { x: agua.x, y: agua.y }, empurrar: Math.min(jangada.empurrar ?? 1, 1) });
    if (jangada.empurrar >= 1) Object.assign(jangada, agua);
    break;
  }
  mundo.estruturas.push(jangada);
}

// Aterra em linha reta, da principal para a Concha, até as ilhas se ligarem, e devolve quantos
// aterros foram feitos. Cada aterro é concluído direto (concluirAterro, em expansao.js), sem o
// Jones andar até a praia: a regra aqui é o aterro e a ligação, não o caminho até lá.
export function aterrarAteAConcha() {
  const concha = ilhaPorId('concha'),
    principal = ilhaPrincipal();
  const ang = anguloDe(principal, concha.x, concha.y);
  tirarJangadaDoCaminho(ang);
  let aterros = 0;
  while (!concha.ligadaA && aterros < MAX_ATERROS) {
    const p = pontoNaCosta(principal, ang, -80);
    expect(expansaoPara(p)).not.toBeNull();
    mundo.inventario.madeira = CUSTO_EXPANSAO.madeira;
    const antes = mundo.expansoes.length;
    TAREFAS_DA_EXPANSAO.aterrar.concluir(mundo.jogador, tarefaAterrar(p));
    expect(mundo.expansoes.length).toBe(antes + 1);
    aterros++;
  }
  return aterros;
}

// O caminho da moça até virar nora, pelas funções do jogo: ponte, 3 pedidos, o pai aceita.
// A reforma da choupana fica pronta direto (reformada: false deixa no nível 0). Devolve o marido.
export function casarAMoca({ reformada = true } = {}) {
  aterrarAteAConcha();
  // a primeira visita: o Jones vai até ela, a pé, pela ponte
  if (mundo.moca.fase === 'sozinha')
    Object.assign(mundo.jogador, lugarLivrePerto(mundo.moca.agente.x, mundo.moca.agente.y, mundo.jogador.raio, ilhaPrincipal()));
  rodarAte(() => mundo.moca.fase === 'pedidos', 10 * DT); // a visita, a ponte e ela escolhe o filho
  for (const p of PEDIDOS_DA_MOCA) {
    Object.assign(mundo.inventario, p.custo);
    entregarPedido();
  }
  responderPedidoDeCasamento(true);
  if (reformada) estruturaDoTipo('choupana').nivel = 1;
  expect(mundo.moca.fase).toBe('casada');
  return mundo.moca.filho;
}

// ===== Retrato do mundo =====
// Resumo comparável do estado (posições arredondadas). Usado no teste de determinismo
// e no teste de caracterização (retrato.lento.test.js), que não pode mudar numa refatoração.
const r = v => Math.round(v * 100) / 100;
const lugar = o => [r(o.x), r(o.y)];

export function retrato() {
  return {
    inventario: { ...mundo.inventario },
    contagens: {
      agentes: mundo.agentes.length,
      animais: mundo.animais.length,
      arvores: mundo.arvores.length,
      estruturas: mundo.estruturas.length,
      cardumes: mundo.cardumes.length,
      montes: mundo.montes.length,
      expansoes: mundo.expansoes.length,
    },
    ilhas: mundo.ilhas.map(i => [i.id, ...lugar(i), i.raio, ...(i.pedras ? [r(i.pedras.abertura)] : [])]),
    agentes: mundo.agentes.map(a => [a.nome ?? a.tipo, a.tipo, a.ilha, ...lugar(a), a.tarefa?.tipo ?? null, !!a.acao, !!a.dentro, !!a.embarcado]),
    animais: mundo.animais.map(an => [an.especie, an.sexo, ...lugar(an)]),
    estruturas: mundo.estruturas.map(s => [s.tipo, s.nivel, ...lugar(s)]),
    montes: mundo.montes.map(m => [m.tipo, m.restante]),
    cardumes: mundo.cardumes.map(lugar),
    arvores: mundo.arvores.map(t => [t.tipo, ...lugar(t), r(t.idade)]),
    comida: { servido: mundo.comida.servido, pedidos: mundo.comida.pedidos.map(p => [p.quem.nome, p.prato]) },
    chuva: r(mundo.chuva),
    favor: r(mundo.favor),
    filhos: mundo.contadorFilhos,
  };
}

// Ilha povoada com o jogador aleatório por "duracao" segundos; devolve o retrato no fim
export function partida(semente, duracao) {
  const aleatorio = criarGerador(semente); // jogadas do teste, separadas dos sorteios do jogo
  criarMundo(semente);
  povoarIlha(aleatorio);
  const jogada = jogadorAleatorio(aleatorio);
  for (let i = 0; i < duracao / DT; i++) {
    jogada(i * DT);
    if (mundo.ui.conquista) fecharConquista();
    passo(DT);
  }
  return retrato();
}
