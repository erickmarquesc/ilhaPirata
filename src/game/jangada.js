import { NIVEL_MAR_PROFUNDO, RECIFE, TEMPO_EMPURRAR, VELOCIDADE_JANGADA } from './config.js';
import { cancelar, faz } from './agentes.js';
import { cardumeSob, pescaDe, removerCardume } from './cardumes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { emObra, estruturaDoTipo } from './estruturas.js';
import { podeConstruirEm, terraLivrePerto } from './espaco.js';
import {
  anguloDe,
  frenteDaAbertura,
  ilhaEm,
  ilhaMaisPerto,
  ilhaPrincipal,
  nasPedras,
  noMarProfundo,
  podeNavegar,
  pontoNaCosta,
  pontoTerraPerto,
  terraDe,
} from './ilha.js';
import { cabeNoEstoque, ganhar } from './inventario.js';
import { mundo } from './mundo.js';
import { iniciarTarefa } from './tarefas.js';
import { atualizarInventario, definirModo } from './ui.js';
import { interditada } from './vulcao.js';

// ===================== Jangada: tripulação, navegação e pesca =====================
// As viagens que os filhos fazem sozinhos ficam em viagens.js.
// A jangada só navega com DOIS adultos: o pai + um filho adulto, ou dois filhos adultos.
// est.tripulacao: quem está a bordo | est.reservadaPor: 'jogador' ou 'filhos'
export function jangadaNaAgua(est) {
  return !!est && est.empurrar !== undefined && est.empurrar >= 1;
}
export function prepararJangada(est) {
  if (!est.tripulacao) Object.assign(est, { tripulacao: [], reservadaPor: null, viagem: null, pesca: 0, moveu: false, descansoViagem: 0 });
}
// ----- Atalho do modo dev: a jangada sai do rumo da ponte -----
// Um aterro não enterra a jangada. Para a ponte de terra de uma vez (atalhos.js), a jangada vazia
// que está na praia no rumo dado vai para a praia do outro lado da principal, com a praia e a
// água de onde é empurrada (como em novaEstrutura, de obras.js). Quem está a bordo não muda.
const FAIXA_DO_RUMO = 0.6; // radianos, para cada lado do rumo
const PASSO_DA_PROCURA = 0.1;
export function tirarJangadaDoRumo(ang) {
  const jangada = estruturaDoTipo('jangada'),
    principal = ilhaPrincipal();
  if (!jangada) return;
  prepararJangada(jangada);
  if (jangada.tripulacao.length || jangada.viagem) return;
  const dif = anguloDe(principal, jangada.x, jangada.y) - ang;
  if (Math.abs(Math.atan2(Math.sin(dif), Math.cos(dif))) > FAIXA_DO_RUMO) return;
  mundo.estruturas = mundo.estruturas.filter(s => s !== jangada);
  for (let i = 0; i < 40; i++) {
    const outro = ang + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * PASSO_DA_PROCURA;
    const p = pontoNaCosta(principal, outro, 26);
    if (!podeConstruirEm('jangada', p)) continue;
    const agua = pontoNaCosta(principal, outro, -(jangada.raio + 14));
    Object.assign(jangada, { x: p.x, y: p.y, praia: { ...p }, agua: { x: agua.x, y: agua.y }, empurrar: Math.min(jangada.empurrar ?? 1, 1) });
    if (jangada.empurrar >= 1) Object.assign(jangada, agua);
    break;
  }
  mundo.estruturas.push(jangada);
}
export function jangadaLivre(est) {
  prepararJangada(est);
  return jangadaNaAgua(est) && !est.reservadaPor && !est.tripulacao.length && !emObra('jangada');
}
// O porto da jangada: a ilha de costa mais perto dela. Quem embarca sai dessa ilha e quem
// desembarca desce nela.
export function ilhaDaJangada(est) {
  return ilhaMaisPerto(est.x, est.y);
}
// O id da terra do porto (com a ponte, o porto na Concha é a terra da principal): quem está
// nessa terra chega à jangada a pé
export function terraDaJangada(est) {
  return terraDe(ilhaDaJangada(est)).id;
}
function pertoDaPraia(est, ilha) {
  const p = pontoTerraPerto(est.x, est.y, ilha);
  return Math.hypot(p.x - est.x, p.y - est.y) <= est.raio + 36;
}
export function podeDesembarcar(est) {
  if (!est) return false;
  const ilha = ilhaDaJangada(est);
  return pertoDaPraia(est, ilha) && !interditada(ilha) && !!terraLivrePerto(est.x, est.y, 0, ilha);
}
export function estaNoMar(est) {
  return !ilhaEm(est.x, est.y);
}

// ----- Tripulação -----
// Adultos livres na ilha onde a jangada está (os de outra ilha não chegam até ela a pé)
export function adultosLivres(est, excluir = []) {
  const ilha = terraDaJangada(est);
  return mundo.agentes.filter(
    a =>
      faz(a, 'navega') &&
      a.ilha === ilha &&
      !a.embarcado &&
      !excluir.includes(a) &&
      !(a.tarefa && (a.tarefa.tipo === 'ajudar' || a.tarefa.tipo === 'embarcar')),
  );
}
function vindoEmbarcar(est) {
  return mundo.agentes.filter(a => a.tarefa && a.tarefa.tipo === 'embarcar' && a.tarefa.estrutura === est);
}
export function mandarEmbarcar(a, est) {
  cancelar(a);
  const p = pontoTerraPerto(est.x, est.y, ilhaDaJangada(est));
  iniciarTarefa(a, { tipo: 'embarcar', estrutura: est, x: p.x, y: p.y, raio: 4 });
}
// Garante que alguém está a caminho para completar os dois adultos
export function chamarTripulante(est) {
  if (est.tripulacao.length + vindoEmbarcar(est).length >= 2) return true;
  const livres = adultosLivres(est);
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
// Quem está a bordo desce na praia; a jangada continua reservada (a expedição dos filhos
// desce para minerar e volta, ver viagens.js). Devolve quem desceu.
export function desembarcarTripulacao(est) {
  const ilha = ilhaDaJangada(est);
  const desceram = est.tripulacao;
  desceram.forEach((m, i) => {
    const p = terraLivrePerto(est.x, est.y, i * 0.06, ilha) || terraLivrePerto(est.x, est.y, 0, ilha) || pontoTerraPerto(est.x, est.y, ilha);
    m.embarcado = null;
    cancelar(m);
    m.ilha = terraDe(ilha).id;
    m.x = p.x;
    m.y = p.y;
    m.espera = 1;
  });
  est.tripulacao = [];
  return desceram;
}
export function desembarcarTodos(est) {
  desembarcarTripulacao(est);
  for (const a of vindoEmbarcar(est)) cancelar(a);
  est.reservadaPor = null;
  est.viagem = null;
  est.pesca = 0;
  definirModo(null);
}

// ----- Jogador -----
export function irEmbarcar(est) {
  const { jogador } = mundo;
  if (!est || jogador.embarcado || !jangadaLivre(est) || jogador.ilha !== terraDaJangada(est) || !adultosLivres(est).length) return;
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
  return podeNavegar(x, y, est.raio, est.nivel) && !barradaNoFundo(est, x, y);
}
// Bateu num recife que uma jangada de nível maior passaria?
function barradaNoRecife(est, x, y) {
  return !!nasPedras(x, y, est.raio, est.nivel)?.pedras.passaCom;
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
  if (!moveu && barradaNoRecife(est, est.x + mx, est.y + my)) est.barradaNoRecife = true;
  if (moveu) est.moveu = true;
  return moveu;
}
// Entrar ou sair de um anel de pedras só pela abertura: devolve para onde mirar antes do alvo
// (de fora, a frente da abertura e depois o vão; de dentro, o vão e depois a frente), ou o próprio alvo.
// Recife (sem abertura): ou a jangada passa por cima, ou ele só barra.
const DENTRO_DO_VAO = 30;
function passagemPelasPedras(est, alvo) {
  for (const ilha of mundo.ilhas) {
    const p = ilha.pedras;
    if (!p || p.recife) continue;
    const dentro = q => Math.hypot(q.x - ilha.x, q.y - ilha.y) < p.raio;
    if (dentro(est) === dentro(alvo)) continue;
    const dif = Math.abs(Math.atan2(Math.sin(anguloDe(ilha, est.x, est.y) - p.abertura), Math.cos(anguloDe(ilha, est.x, est.y) - p.abertura)));
    const alinhada = dif < p.largura * 0.6;
    const vao = { x: ilha.x + Math.cos(p.abertura) * (p.raio - DENTRO_DO_VAO), y: ilha.y + Math.sin(p.abertura) * (p.raio - DENTRO_DO_VAO) };
    const frente = frenteDaAbertura(ilha);
    if (dentro(est)) return alinhada ? frente : vao;
    return alinhada ? vao : frente;
  }
  return alvo;
}
// Vai até um ponto; se uma ilha estiver no caminho, contorna pela costa dela
export function rumoPara(est, alvo, dt) {
  const destino = passagemPelasPedras(est, alvo);
  if (moverJangada(est, destino.x - est.x, destino.y - est.y, dt)) return;
  const ilha = ilhaMaisPerto(est.x, est.y);
  const a1 = anguloDe(ilha, est.x, est.y),
    a2 = anguloDe(ilha, destino.x, destino.y);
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
    else if (est.barradaNoRecife) textoFlutuante(est.x, est.y - 50, `Recife! Só o bote de tábuas (nível ${RECIFE.passaCom}) passa`, TOM.erro);
  }
  est.barradaNoFundo = false;
  est.barradaNoRecife = false;
}

// ----- Atualização da jangada (a cada quadro) -----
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

function atualizarJangada(est, dt, pilotarViagem) {
  const { jogador } = mundo;
  prepararJangada(est);
  if (est.descansoViagem > 0) est.descansoViagem -= dt;

  // Reserva abandonada: libera a jangada
  if (est.reservadaPor === 'jogador' && !jogador.embarcado && !(jogador.tarefa && jogador.tarefa.estrutura === est)) {
    desembarcarTodos(est);
  }
  // Viagem automática dos filhos: quem pilota é viagens.js (recebido do jogo.js, ver atualizarEstruturas)
  if (est.reservadaPor === 'filhos') pilotarViagem(est, dt);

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

// pilotarViagem(est, dt): a viagem dos filhos (viagens.js). Chega por parâmetro porque as viagens
// ficam acima da jangada nas camadas, e precisa rodar aqui, entre as reservas e a pesca.
export function atualizarEstruturas(dt, pilotarViagem = () => {}) {
  for (const est of mundo.estruturas) {
    if (est.tipo === 'jangada') atualizarRumo(est);
    if (est.tipo === 'jangada' && jangadaNaAgua(est)) atualizarJangada(est, dt, pilotarViagem);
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
