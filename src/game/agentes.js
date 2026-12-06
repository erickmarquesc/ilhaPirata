import { VELOCIDADE } from './config.js';
import { ilhaPrincipal } from './ilha.js';
import { mundo } from './mundo.js';

// ===================== Fases do personagem =====================
// O que cada tipo de personagem faz sozinho. A IA pergunta faz(a, 'serra') em vez de
// comparar tipos: um tipo novo é uma linha nesta tabela.
//   serra        corta árvores (e planta uma semente depois)
//   caca         caça animais adultos
//   coleta       coleta nos montes (barro, pedra, obsidiana)
//   navega       vai na jangada (com o pai ou com um irmão)
//   ajudaObra    ajuda o pai nas obras
//   obraPesada   ajuda também nas obras só de adultos (moinho)
//   cuidaDoCampo cuida do campo de trigo, quando ele existe
//   planta       planta sementes quando não tem outra coisa para fazer
//   plantaDevagar planta mais devagar (mãos pequenas)
//   mae          engravida, cuida do bebê e descansa
//   pedeComida   vem pedir comida na fogueira
// A moça (tipo 'moca') não faz nada disso: ela tem a IA dela (moca.js) até casar e virar 'nora'.
export const FASES_DO_PERSONAGEM = {
  jogador: {},
  esposa: { serra: true, mae: true, pedeComida: true },
  nora: { serra: true, mae: true, pedeComida: true },
  crianca: { cuidaDoCampo: true, planta: true, plantaDevagar: true, pedeComida: true },
  adolescente: { serra: true, caca: true, ajudaObra: true, pedeComida: true },
  adulto: { serra: true, caca: true, coleta: true, navega: true, ajudaObra: true, obraPesada: true, pedeComida: true },
  moca: {},
};
export function faz(a, capacidade) {
  return !!FASES_DO_PERSONAGEM[a.tipo]?.[capacidade];
}

// ===================== Personagens (agentes) =====================
// Todos compartilham: posição, ilha (id da ilha onde está), destino, tarefa (o que vão fazer)
// e ação (o que estão fazendo)
export function novoAgente(tipo, x, y, extra = {}) {
  return {
    tipo,
    x,
    y,
    ilha: ilhaPrincipal().id,
    raio: 10,
    velocidade: VELOCIDADE,
    destino: null,
    tarefa: null,
    acao: null,
    espera: 0,
    embarcado: null,
    ...extra,
  };
}
export function agenteEm(p) {
  return mundo.agentes.find(a => a !== mundo.jogador && !a.dentro && Math.hypot(p.x - a.x, p.y - (a.y - a.raio * 0.5)) < a.raio + 10);
}
export function pertoDe(a, x, y, raio) {
  return Math.hypot(x - a.x, y - a.y) <= raio + a.raio + 8;
}
export function cancelar(a) {
  a.destino = null;
  a.tarefa = null;
  a.acao = null;
  a.rota = null;
}
// Cancela a tarefa de outros agentes que miram o mesmo alvo (o jogador tem prioridade)
export function liberarAlvo(campo, alvo) {
  for (const o of mundo.agentes) if (o !== mundo.jogador && o.tarefa && o.tarefa[campo] === alvo) cancelar(o);
}
