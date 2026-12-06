import { CRESCIMENTO_NA_CHUVA, TEMPO_CHUVA } from './config.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { mundo } from './mundo.js';

// ===================== Chuva =====================
// Pedida no Totem da Vida (ver pedidos.js): por TEMPO_CHUVA segundos árvores e trigo crescem
// mais rápido, a família se abriga na cabana (ver familia.js) e brotam mudas de árvores da chuva
// (ver arvores.js).
export function chovendo() {
  return mundo.chuva > 0;
}
// Quanto o crescimento das plantas anda por segundo (1 = normal)
export function ritmoDasPlantas() {
  return chovendo() ? CRESCIMENTO_NA_CHUVA : 1;
}
export function comecarChuva() {
  mundo.chuva = TEMPO_CHUVA;
}

export function atualizarChuva(dt) {
  if (!chovendo()) return;
  mundo.chuva = Math.max(mundo.chuva - dt, 0);
  if (!chovendo()) textoFlutuante(mundo.jogador.x, mundo.jogador.y - 40, 'A chuva parou', TOM.chuva);
}
