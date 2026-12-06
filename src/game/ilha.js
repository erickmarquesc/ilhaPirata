import { ANEL_AREIA, FIM_DO_MAR, ILHAS, MUNDO, ONDAS_ILHA, PEDRAS_DO_FOGO, RECUO_GRAMA, VULCAO } from './config.js';
import { entre, sortear } from './aleatorio.js';
import { mundo } from './mundo.js';

// ===================== Ilhas =====================
// Cada ilha é um contorno medido a partir do próprio centro: um raio ondulado (ilha.ondas)
// mais, só na principal, as expansões aterradas.
export function ilhaPrincipal() {
  return mundo.ilhas[0];
}
export function ilhaPorId(id) {
  return mundo.ilhas.find(i => i.id === id) ?? null;
}
// A ilha onde o agente (ou animal) está; sem ilha marcada, a principal
export function ilhaDe(a) {
  return (a.ilha && ilhaPorId(a.ilha)) || ilhaPrincipal();
}

// Cada expansão é uma "lombada" suave no raio da ilha, centrada no ângulo onde foi aterrada
function alturaExpansao(e, angulo) {
  const d = Math.atan2(Math.sin(angulo - e.ang), Math.cos(angulo - e.ang)) / e.larg;
  return e.alt * Math.exp(-d * d);
}
// extras: expansões ainda não feitas (para prever como a ilha vai ficar)
export function raioDe(ilha, angulo, extras = []) {
  let r = 1;
  for (const o of ilha.ondas) r += Math.sin(angulo * o.freq + o.fase) * o.amp;
  r *= ilha.raio;
  if (ilha !== ilhaPrincipal()) return r;
  for (const e of mundo.expansoes) r += alturaExpansao(e, angulo);
  for (const e of extras) r += alturaExpansao(e, angulo);
  return r;
}
export function dentroDe(ilha, x, y, margem = 0, extras = []) {
  const dx = x - ilha.x,
    dy = y - ilha.y;
  return Math.hypot(dx, dy) <= raioDe(ilha, Math.atan2(dy, dx), extras) - margem;
}
// A ilha em que o ponto está (a pelo menos "margem" da costa), ou null no mar
export function ilhaEm(x, y, margem = 0) {
  return mundo.ilhas.find(i => dentroDe(i, x, y, margem)) ?? null;
}
// Ponto da costa da ilha no ângulo dado, recuado "recuo" para dentro (negativo: para o mar)
export function pontoNaCosta(ilha, ang, recuo = 0, extras = []) {
  const r = raioDe(ilha, ang, extras) - recuo;
  return { x: ilha.x + Math.cos(ang) * r, y: ilha.y + Math.sin(ang) * r };
}
// Ângulo de um ponto visto do centro da ilha
export function anguloDe(ilha, x, y) {
  return Math.atan2(y - ilha.y, x - ilha.x);
}
// Quanto o ponto está fora da costa da ilha (negativo: em terra)
function distanciaDaCosta(ilha, x, y) {
  return Math.hypot(x - ilha.x, y - ilha.y) - raioDe(ilha, anguloDe(ilha, x, y));
}
// A ilha de costa mais perto do ponto (para quem desembarca da jangada)
export function ilhaMaisPerto(x, y) {
  let melhor = null,
    menor = Infinity;
  for (const ilha of mundo.ilhas) {
    const d = distanciaDaCosta(ilha, x, y);
    if (d < menor) {
      menor = d;
      melhor = ilha;
    }
  }
  return melhor;
}

// ===================== Arquipélago =====================
// As ilhas em volta da principal. Gerado em criarMundo depois de todo o resto,
// para não mudar os sorteios da ilha principal.
function novaIlha(id, ang, extra = {}) {
  const { distancia, raio } = ILHAS[id];
  const principal = ilhaPrincipal();
  return {
    id,
    tipo: id,
    x: principal.x + Math.cos(ang) * distancia,
    y: principal.y + Math.sin(ang) * distancia,
    raio,
    ondas: ONDAS_ILHA.map(o => ({ ...o, fase: sortear() * Math.PI * 2 })),
    ...extra,
  };
}
// O anel de pedras do Fogo: a abertura fica virada para a principal, com um desvio sorteado
function pedrasEmVolta(ilha, angParaPrincipal) {
  const { fora, espessura, largura, desvio } = PEDRAS_DO_FOGO;
  return { raio: ilha.raio + fora, espessura, largura, abertura: angParaPrincipal + entre(-desvio, desvio) };
}
export function gerarIlhas() {
  const angFogo = sortear() * Math.PI * 2;
  const fogo = novaIlha('fogo', angFogo);
  fogo.pedras = pedrasEmVolta(fogo, angFogo + Math.PI);
  fogo.vulcao = { raio: VULCAO.raio }; // o cone no meio da ilha
  const oposta = ILHAS.concha.oposta;
  const concha = novaIlha('concha', angFogo + Math.PI + entre(-oposta, oposta));
  mundo.ilhas.push(fogo, concha);
}

// O cone do vulcão (no centro da ilha) em que o ponto encosta, com folga, ou null
export function vulcaoEm(x, y, folga = 0) {
  return mundo.ilhas.find(i => i.vulcao && Math.hypot(x - i.x, y - i.y) < i.vulcao.raio + folga) ?? null;
}

// ----- Pedras -----
function diferencaAngular(a, b) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}
// As duas pontas do anel, uma de cada lado da abertura
function pontasDaAbertura(ilha) {
  const p = ilha.pedras;
  return [-1, 1].map(lado => {
    const ang = p.abertura + lado * p.largura;
    return { x: ilha.x + Math.cos(ang) * p.raio, y: ilha.y + Math.sin(ang) * p.raio };
  });
}
// Um círculo de raio r encosta nas pedras de alguma ilha?
export function nasPedras(x, y, r = 0) {
  for (const ilha of mundo.ilhas) {
    const p = ilha.pedras;
    if (!p) continue;
    const d = Math.hypot(x - ilha.x, y - ilha.y);
    if (Math.abs(d - p.raio) >= p.espessura + r) continue;
    if (diferencaAngular(anguloDe(ilha, x, y), p.abertura) > p.largura) return true;
    if (pontasDaAbertura(ilha).some(q => Math.hypot(x - q.x, y - q.y) < p.espessura + r)) return true;
  }
  return false;
}
// O ponto está dentro do anel de pedras (ou em cima dele)? Usado para barrar o aterro
export function dentroDasPedras(x, y, folga = 0) {
  return mundo.ilhas.some(i => i.pedras && Math.hypot(x - i.x, y - i.y) < i.pedras.raio + i.pedras.espessura + folga);
}
// Ponto do mar logo na frente da abertura, por fora (para a jangada mirar)
export function frenteDaAbertura(ilha, fora = 60) {
  const p = ilha.pedras,
    d = p.raio + fora;
  return { x: ilha.x + Math.cos(p.abertura) * d, y: ilha.y + Math.sin(p.abertura) * d };
}

// Atalhos para a ilha principal
export function raioIlha(angulo, extras = []) {
  return raioDe(ilhaPrincipal(), angulo, extras);
}
export function dentroDaIlha(x, y, margem = 0, extras = []) {
  return dentroDe(ilhaPrincipal(), x, y, margem, extras);
}
// Um pouco para dentro da borda desenhada, para a copa não ficar sobre a areia
export function naGrama(x, y) {
  return dentroDaIlha(x, y, RECUO_GRAMA + 6);
}

export function pontoAreia(ang, ilha = ilhaPrincipal()) {
  return pontoNaCosta(ilha, ang, ANEL_AREIA);
}
export function pontoTerraPerto(x, y, ilha = ilhaPrincipal()) {
  return pontoNaCosta(ilha, anguloDe(ilha, x, y), 14);
}
// Algum pedaço (raio r) já passou do fim do mar, no mar profundo? O mar profundo é o que fica
// longe de toda terra: o mar de ilhas vizinhas se junta e forma corredores.
export function noMarProfundo(x, y, r = 0) {
  return !mundo.ilhas.some(i => dentroDe(i, x, y, -(FIM_DO_MAR - r)));
}
export function podeNavegar(x, y, r) {
  if (x < r || y < r || x > MUNDO.w - r || y > MUNDO.h - r) return false;
  if (mundo.ilhas.some(i => distanciaDaCosta(i, x, y) < r * 0.4)) return false;
  return !nasPedras(x, y, r);
}
