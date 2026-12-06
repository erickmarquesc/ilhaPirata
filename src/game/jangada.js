import { DESCANSO_VIAGEM, NIVEL_MAR_PROFUNDO, PEIXES_POR_PESCA, PESCAS_POR_VIAGEM, TEMPO_EMPURRAR, VELOCIDADE_JANGADA } from './config.js';
import { cancelar } from './agentes.js';
import { chovendo } from './chuva.js';
import { cardumeMaisProximo, cardumeSob, pescaDe, removerCardume } from './cardumes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { emObra, estruturaDoTipo } from './estruturas.js';
import { terraLivrePerto } from './espaco.js';
import { anguloDe, dentroDaIlha, ilhaPrincipal, noMarProfundo, podeNavegar, pontoTerraPerto } from './ilha.js';
import { cabeNoEstoque, ganhar } from './inventario.js';
import { mundo } from './mundo.js';
import { pausado } from './pausas.js';
import { iniciarTarefa } from './tarefas.js';
import { atualizarInventario, definirModo } from './ui.js';

// ===================== Jangada: tripulação, navegação e pesca =====================
// A jangada só navega com DOIS adultos: o pai + um filho adulto, ou dois filhos adultos.
// est.tripulacao: quem está a bordo | est.reservadaPor: 'jogador' ou 'filhos'
export function jangadaNaAgua(est) {
  return !!est && est.empurrar !== undefined && est.empurrar >= 1;
}
export function prepararJangada(est) {
  if (!est.tripulacao) Object.assign(est, { tripulacao: [], reservadaPor: null, viagem: null, pesca: 0, moveu: false, descansoViagem: 0 });
}
export function jangadaLivre(est) {
  prepararJangada(est);
  return jangadaNaAgua(est) && !est.reservadaPor && !est.tripulacao.length && !emObra('jangada');
}
function pertoDaPraia(est) {
  const p = pontoTerraPerto(est.x, est.y);
  return Math.hypot(p.x - est.x, p.y - est.y) <= est.raio + 36;
}
export function podeDesembarcar(est) {
  return !!est && pertoDaPraia(est) && !!terraLivrePerto(est.x, est.y);
}
export function estaNoMar(est) {
  return !dentroDaIlha(est.x, est.y, 0);
}

// ----- Tripulação -----
export function adultosLivres(excluir = []) {
  return mundo.agentes.filter(
    a => a.tipo === 'adulto' && !a.embarcado && !excluir.includes(a) && !(a.tarefa && (a.tarefa.tipo === 'ajudar' || a.tarefa.tipo === 'embarcar')),
  );
}
function vindoEmbarcar(est) {
  return mundo.agentes.filter(a => a.tarefa && a.tarefa.tipo === 'embarcar' && a.tarefa.estrutura === est);
}
function mandarEmbarcar(a, est) {
  cancelar(a);
  const p = pontoTerraPerto(est.x, est.y);
  iniciarTarefa(a, { tipo: 'embarcar', estrutura: est, x: p.x, y: p.y, raio: 4 });
}
// Garante que alguém está a caminho para completar os dois adultos
function chamarTripulante(est) {
  if (est.tripulacao.length + vindoEmbarcar(est).length >= 2) return true;
  const livres = adultosLivres();
  if (!livres.length) return false;
  livres.sort((a, b) => Math.hypot(a.x - est.x, a.y - est.y) - Math.hypot(b.x - est.x, b.y - est.y));
  mandarEmbarcar(livres[0], est);
  return true;
}
export function embarcar(a, est) {
  cancelar(a);
  a.embarcado = est;
  a.x = est.x;
  a.y = est.y;
  est.tripulacao.push(a);
  if (est.tripulacao.length === 2) textoFlutuante(est.x, est.y - 60, 'Zarpando! ⛵', TOM.mar);
  if (a === mundo.jogador) definirModo(null);
}
function desembarcarTodos(est) {
  est.tripulacao.forEach((m, i) => {
    const p = terraLivrePerto(est.x, est.y, i * 0.06) || terraLivrePerto(est.x, est.y) || pontoTerraPerto(est.x, est.y);
    m.embarcado = null;
    cancelar(m);
    m.x = p.x;
    m.y = p.y;
    m.espera = 1;
  });
  for (const a of vindoEmbarcar(est)) cancelar(a);
  est.tripulacao = [];
  est.reservadaPor = null;
  est.viagem = null;
  est.pesca = 0;
  definirModo(null);
}

// ----- Jogador -----
export function irEmbarcar(est) {
  const { jogador } = mundo;
  if (!est || jogador.embarcado || !jangadaLivre(est) || !adultosLivres().length) return;
  definirModo(null);
  cancelar(jogador);
  est.reservadaPor = 'jogador';
  mandarEmbarcar(jogador, est);
  chamarTripulante(est);
}
export function desembarcar() {
  const { jogador } = mundo;
  const est = jogador.embarcado;
  if (!podeDesembarcar(est)) return;
  desembarcarTodos(est);
  textoFlutuante(jogador.x, jogador.y - 30, 'Terra firme!', TOM.alegria);
  atualizarInventario();
}
// Tecla E: embarca ou desembarca
export function alternarEmbarque() {
  if (mundo.jogador.embarcado) desembarcar();
  else {
    const j = estruturaDoTipo('jangada');
    if (j) irEmbarcar(j);
  }
}

// ----- Filhos adultos saem sozinhos para pescar -----
export function tentarViagemDePesca(a) {
  const est = estruturaDoTipo('jangada');
  if (!est || !jangadaLivre(est) || est.descansoViagem > 0 || pausado('peixe') || chovendo()) return false;
  if (!mundo.cardumes.some(c => c.peixes > 0)) return false;
  if (!cabeNoEstoque(PEIXES_POR_PESCA)) return false; // estoque cheio: nem saem
  const outros = adultosLivres([a]);
  if (!outros.length) return false; // precisa de dois adultos
  est.reservadaPor = 'filhos';
  est.viagem = null;
  mandarEmbarcar(a, est);
  mandarEmbarcar(outros[0], est);
  return true;
}

// ----- Movimento no mar -----
// Mar profundo: só a jangada do nível NIVEL_MAR_PROFUNDO para cima entra.
// (Se já estiver lá dentro, por ex. o nível baixou no modo dev, pode sair.)
export function podeIrAoMarProfundo(est) {
  return est.nivel >= NIVEL_MAR_PROFUNDO;
}
function barradaNoFundo(est, x, y) {
  return !podeIrAoMarProfundo(est) && noMarProfundo(x, y, est.raio) && !noMarProfundo(est.x, est.y, est.raio);
}
function podeIr(est, x, y) {
  return podeNavegar(x, y, est.raio) && !barradaNoFundo(est, x, y);
}

function moverJangada(est, dx, dy, dt) {
  const len = Math.hypot(dx, dy);
  if (!len) return false;
  const passo = VELOCIDADE_JANGADA * dt;
  const mx = (dx / len) * passo,
    my = (dy / len) * passo;
  let moveu = false;
  if (mx && podeIr(est, est.x + mx, est.y)) {
    est.x += mx;
    moveu = true;
  }
  if (my && podeIr(est, est.x, est.y + my)) {
    est.y += my;
    moveu = true;
  }
  if (!moveu && barradaNoFundo(est, est.x + mx, est.y + my)) est.barradaNoFundo = true;
  if (moveu) est.moveu = true;
  return moveu;
}
// Vai até um ponto; se a ilha estiver no caminho, contorna pela costa
function rumoPara(est, alvo, dt) {
  if (moverJangada(est, alvo.x - est.x, alvo.y - est.y, dt)) return;
  const ilha = ilhaPrincipal();
  const a1 = anguloDe(ilha, est.x, est.y),
    a2 = anguloDe(ilha, alvo.x, alvo.y);
  const dif = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
  const sentido = dif >= 0 ? 1 : -1;
  moverJangada(est, -Math.sin(a1) * sentido + Math.cos(a1) * 0.3, Math.cos(a1) * sentido + Math.sin(a1) * 0.3, dt);
}

export function navegar(dt) {
  const { jogador } = mundo;
  const est = jogador.embarcado;
  if (est.tripulacao.length < 2) {
    chamarTripulante(est);
    jogador.destino = null;
    return;
  } // espera o filho
  let dx = 0,
    dy = 0;
  if (jogador.destino) {
    const vx = jogador.destino.x - est.x,
      vy = jogador.destino.y - est.y;
    if (Math.hypot(vx, vy) < 4) jogador.destino = null;
    else {
      dx = vx;
      dy = vy;
    }
  }
  if ((dx || dy) && !moverJangada(est, dx, dy, dt)) {
    jogador.destino = null;
    if (est.barradaNoFundo) textoFlutuante(est.x, est.y - 50, `Mar profundo! Só a jangada nível ${NIVEL_MAR_PROFUNDO} navega aqui`, TOM.erro);
  }
  est.barradaNoFundo = false;
}

// ----- Atualização da jangada (a cada quadro) -----
function viagemDosFilhos(est, dt) {
  if (!est.viagem) est.viagem = { fase: 'ir', pescas: 0 };
  const v = est.viagem;
  if (v.pescas >= PESCAS_POR_VIAGEM || !cabeNoEstoque(PEIXES_POR_PESCA) || pausado('peixe') || chovendo()) v.fase = 'voltar';
  if (v.fase === 'ir') {
    const alvo = cardumeMaisProximo(est, podeIrAoMarProfundo(est));
    if (!alvo) v.fase = 'voltar';
    else if (Math.hypot(alvo.x - est.x, alvo.y - est.y) < 8)
      v.fase = 'pescar'; // chega no meio do cardume
    else rumoPara(est, alvo, dt);
  } else if (v.fase === 'pescar') {
    if (!cardumeSob(est)) v.fase = 'ir';
  } else if (v.fase === 'voltar') {
    if (podeDesembarcar(est)) {
      textoFlutuante(est.x, est.y - 60, 'Os filhos voltaram da pesca!', TOM.mar);
      desembarcarTodos(est);
      est.descansoViagem = DESCANSO_VIAGEM;
    } else {
      rumoPara(est, pontoTerraPerto(est.x, est.y), dt);
    }
  }
}

function pescar(est, dt) {
  // Pesca: dois adultos a bordo, jangada parada em cima de um cardume
  // (cardume do mar profundo: mais peixe por pesca e mais rápido, ver pescaDe)
  const c = est.tripulacao.length === 2 && !est.moveu ? cardumeSob(est) : null;
  const pesca = c && pescaDe(c);
  est.estoqueCheio = !!c && !cabeNoEstoque(pesca.peixes);
  if (!c || est.estoqueCheio) {
    est.pesca = 0;
    return;
  }
  c.parado = 0.3; // cardume fica parado enquanto estão pescando nele
  est.tempoPesca = pesca.tempo; // para a barra de progresso
  est.pesca += dt;
  if (est.pesca < pesca.tempo) return;
  est.pesca = 0;
  c.peixes -= 1;
  ganhar('peixe', pesca.peixes);
  textoFlutuante(est.x, est.y - 55, '+' + pesca.peixes + ' 🐟', TOM.mar);
  if (est.viagem) est.viagem.pescas += 1;
  if (c.peixes <= 0) removerCardume(c);
  atualizarInventario();
}

function atualizarJangada(est, dt) {
  const { jogador } = mundo;
  prepararJangada(est);
  if (est.descansoViagem > 0) est.descansoViagem -= dt;

  // Reserva abandonada: libera a jangada
  if (est.reservadaPor === 'jogador' && !jogador.embarcado && !(jogador.tarefa && jogador.tarefa.estrutura === est)) {
    desembarcarTodos(est);
  }
  if (est.reservadaPor === 'filhos' && est.tripulacao.length < 2 && !chamarTripulante(est)) {
    desembarcarTodos(est);
  }

  // Viagem automática dos filhos
  if (est.reservadaPor === 'filhos' && est.tripulacao.length === 2) viagemDosFilhos(est, dt);

  pescar(est, dt);
  est.moveu = false;

  // Tripulação acompanha a jangada
  for (const m of est.tripulacao) {
    m.x = est.x;
    m.y = est.y;
  }
}

// Depois de pronta, a jangada é empurrada da praia até a água
function empurrarParaAgua(est, dt) {
  est.empurrar = Math.min(est.empurrar + dt / TEMPO_EMPURRAR, 1);
  const e = est.empurrar < 0.5 ? 2 * est.empurrar ** 2 : 1 - (-2 * est.empurrar + 2) ** 2 / 2; // suave
  est.x = est.praia.x + (est.agua.x - est.praia.x) * e;
  est.y = est.praia.y + (est.agua.y - est.praia.y) * e;
  if (est.empurrar >= 1) textoFlutuante(est.x, est.y - 60, 'A jangada está na água! 🌊', TOM.mar);
}

// O barco vira (suave) para o rumo em que se move. A cena, a tripulação e os canhões usam est.rumoVisual
// (ângulo da proa: aponta para (cos, −sin) no mapa).
function atualizarRumo(est) {
  const ant = est.posAnterior ?? est;
  const dx = est.x - ant.x,
    dy = est.y - ant.y;
  est.posAnterior = { x: est.x, y: est.y };
  if (est.rumoVisual === undefined) est.rumoVisual = 0;
  if (Math.hypot(dx, dy) > 0.05) {
    const alvo = -Math.atan2(dy, dx);
    est.rumoVisual += Math.atan2(Math.sin(alvo - est.rumoVisual), Math.cos(alvo - est.rumoVisual)) * 0.08;
  }
}

export function atualizarEstruturas(dt) {
  for (const est of mundo.estruturas) {
    if (est.tipo === 'jangada') atualizarRumo(est);
    if (est.tipo === 'jangada' && jangadaNaAgua(est)) atualizarJangada(est, dt);
    if (est.empurrar !== undefined && est.empurrar < 1) empurrarParaAgua(est, dt);
  }
}

// ===================== Tarefa: embarcar =====================
const TEMPO_EMBARCAR = 0.3;
export const TAREFAS_DA_JANGADA = {
  embarcar: {
    rotulo: 'Indo à jangada',
    duracao: () => TEMPO_EMBARCAR,
    valida: (a, t) =>
      mundo.estruturas.includes(t.estrutura) && jangadaNaAgua(t.estrutura) && !!t.estrutura.reservadaPor && t.estrutura.tripulacao.length < 2,
    concluir: (a, t) => embarcar(a, t.estrutura),
  },
};
