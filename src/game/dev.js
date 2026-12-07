import { CONSTRUCOES } from './construcoes.js';
import { mundo, notificar } from './mundo.js';

// ===================== Modo dev (só no npm run dev) =====================
// Para testes rápidos: com o modo ligado, as obras não gastam recursos, não pedem
// filhos ajudando nem o nível do totem, e ficam prontas assim que o Jones chega.
// O painel (components/Dev.jsx) também troca o nível das construções direto e mostra
// os círculos de colisão (tecla K). Os atalhos que usam regras do domínio (a ponte, o vulcão,
// os recursos do arquipélago) ficam em atalhos.js, na camada 5.
// No build (import.meta.env.DEV = false) nada disso existe.
export function devAtivo() {
  return import.meta.env.DEV && mundo.dev;
}

export function alternarDev() {
  if (!import.meta.env.DEV) return;
  mundo.dev = !mundo.dev;
  notificar();
}

// Círculos de colisão no chão (components/cena/Colisao.jsx); só aparecem com o modo dev ligado
export function mostrandoColisao() {
  return devAtivo() && mundo.devColisao;
}
export function alternarColisao() {
  if (!devAtivo()) return;
  mundo.devColisao = !mundo.devColisao;
  notificar();
}

// Troca o nível de uma construção já construída (sem obra nem custo)
export function definirNivel(id, nivel) {
  if (!devAtivo()) return;
  const est = mundo.estruturas.find(s => s.tipo === id);
  if (!est) return;
  est.nivel = Math.max(1, Math.min(nivel, CONSTRUCOES.totem.niveis.length));
  notificar();
}
export function definirNivelDeTodas(nivel) {
  for (const id of Object.keys(CONSTRUCOES)) if (!CONSTRUCOES[id].semCarta) definirNivel(id, nivel);
}
