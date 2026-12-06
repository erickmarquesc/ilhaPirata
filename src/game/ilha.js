import { MUNDO, ANEL_AREIA, FIM_DO_MAR, RECUO_GRAMA } from './config.js';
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
export function pontoNaCosta(ilha, ang, recuo = 0) {
  const r = raioDe(ilha, ang) - recuo;
  return { x: ilha.x + Math.cos(ang) * r, y: ilha.y + Math.sin(ang) * r };
}
// Ângulo de um ponto visto do centro da ilha
export function anguloDe(ilha, x, y) {
  return Math.atan2(y - ilha.y, x - ilha.x);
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
// Algum pedaço (raio r) já passou do fim do mar, no mar profundo?
export function noMarProfundo(x, y, r = 0) {
  return !dentroDaIlha(x, y, -(FIM_DO_MAR - r));
}
export function podeNavegar(x, y, r) {
  if (x < r || y < r || x > MUNDO.w - r || y > MUNDO.h - r) return false;
  const ilha = ilhaPrincipal();
  return Math.hypot(x - ilha.x, y - ilha.y) >= raioDe(ilha, anguloDe(ilha, x, y)) + r * 0.4;
}
