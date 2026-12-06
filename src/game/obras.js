import { SEMENTES_TRIGO_INICIAIS } from './config.js';
import { CONSTRUCOES } from './construcoes.js';
import { cancelar } from './agentes.js';
import { removerArvores } from './arvores.js';
import { devAtivo } from './dev.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { arvoresAfetadas, podeConstruirEm } from './espaco.js';
import {
  custoEvolucao,
  estruturaDoTipo,
  filhosParaNivel,
  nivelAlvoDaObra,
  podeAjudarObra,
  requisitosDaConstrucao,
  requisitosOk,
  tempoDoNivel,
} from './estruturas.js';
import { anguloDe, ilhaPrincipal, pontoTerraPerto, raioIlha } from './ilha.js';
import { estaNoMar, prepararJangada } from './jangada.js';
import { ganhar, pagarObra, podePagarObra } from './inventario.js';
import { mundo } from './mundo.js';
import { iniciarTarefa } from './tarefas.js';
import { criarCanteiros } from './trigo.js';
import { abrirConquista, definirModo } from './ui.js';

// ===================== Obras: construir e evoluir =====================
// Ações disparadas pela interface (cartas de construção) e as tarefas da obra.

export function evoluir(id) {
  const { jogador } = mundo;
  const s = estruturaDoTipo(id);
  const custo = s && custoEvolucao(s);
  if (!custo || !podePagarObra(custo) || !requisitosOk(id)) return; // custo null: nível máximo
  definirModo(null);
  cancelar(jogador);
  if (jogador.embarcado) return;
  if (s.tipo === 'jangada') {
    prepararJangada(s);
    if (s.reservadaPor || s.tripulacao.length) return;
  }
  const noMar = estaNoMar(s);
  const pos = noMar ? pontoTerraPerto(s.x, s.y) : s; // jangada no mar: trabalha a partir da praia
  iniciarTarefa(jogador, { tipo: 'evoluir', construcao: id, estrutura: s, x: pos.x, y: pos.y, raio: noMar ? 6 : s.raio });
}

export function escolherConstrucao(id) {
  if (estruturaDoTipo(id)) evoluir(id);
  else definirModo('construir', id);
}

export function construirEm(id, p) {
  iniciarTarefa(mundo.jogador, { tipo: 'construir', construcao: id, x: p.x, y: p.y, raio: CONSTRUCOES[id].raio });
}

// ===== Filhos ajudando nas obras =====
// Algumas obras pedem 1 ou mais filhos (adolescentes ou adultos) ajudando.
// A obra só avança quando todos os ajudantes necessários estão trabalhando nela.
function ajudantesNecessarios(t) {
  if (t.tipo !== 'construir' && t.tipo !== 'evoluir') return 0;
  if (devAtivo()) return 0;
  return filhosParaNivel(t.construcao, nivelAlvoDaObra(t));
}
export function precisaAjuda(t) {
  return ajudantesNecessarios(t) > 0;
}
function ajudantesValidos(t) {
  return (t.ajudantes || []).filter(aj => mundo.agentes.includes(aj) && aj.tarefa && aj.tarefa.obra === t);
}
export function ajudantesTrabalhando(t) {
  return ajudantesValidos(t).filter(aj => aj.acao).length >= ajudantesNecessarios(t);
}
function ajudanteMaisProximo(t) {
  let melhor = null,
    dist = Infinity;
  for (const ag of mundo.agentes) {
    if (!podeAjudarObra(ag, t.construcao) || t.ajudantes.includes(ag) || (ag.tarefa && ag.tarefa.tipo === 'embarcar')) continue;
    const d = Math.hypot(ag.x - t.x, ag.y - t.y);
    if (d < dist) {
      dist = d;
      melhor = ag;
    }
  }
  return melhor;
}
// Cada ajudante fica num lado da obra: ângulo (rad) entre um e outro e distância do centro
const ANGULO_ENTRE_AJUDANTES = 2.1;
const DISTANCIA_DO_AJUDANTE = 6;
function chamarAjudante(t) {
  t.ajudantes = ajudantesValidos(t);
  let faltam = ajudantesNecessarios(t) - t.ajudantes.length;
  while (faltam > 0) {
    const ajudante = ajudanteMaisProximo(t);
    if (!ajudante) return;
    cancelar(ajudante);
    t.ajudantes.push(ajudante);
    const ang = t.ajudantes.length * ANGULO_ENTRE_AJUDANTES;
    iniciarTarefa(ajudante, {
      tipo: 'ajudar',
      obra: t,
      x: t.x + Math.cos(ang) * DISTANCIA_DO_AJUDANTE,
      y: t.y + Math.sin(ang) * DISTANCIA_DO_AJUDANTE,
      raio: t.raio,
    });
    faltam--;
  }
}

// ===== Conclusão =====
function novaEstrutura(id, p) {
  const c = CONSTRUCOES[id];
  const est = { tipo: id, x: p.x, y: p.y, raio: c.raio, nivel: 1 };
  if (c.area) {
    est.area = true;
    est.ocupa = c.raio * 1.42;
  }
  if (id === 'campoTrigo') {
    est.canteiros = criarCanteiros(est);
    ganhar('sementesTrigo', SEMENTES_TRIGO_INICIAIS);
    textoFlutuante(p.x, p.y + 14, '+' + SEMENTES_TRIGO_INICIAIS + ' semente de trigo', TOM.trigo);
  }
  if (c.vaiParaAgua) {
    // direção: do centro da ilha para fora, até sair da areia
    const ilha = ilhaPrincipal(); // só se constrói na principal
    const ang = anguloDe(ilha, p.x, p.y);
    const dist = raioIlha(ang) + c.raio + 14;
    est.praia = { x: p.x, y: p.y };
    est.agua = { x: ilha.x + Math.cos(ang) * dist, y: ilha.y + Math.sin(ang) * dist };
    est.empurrar = 0;
  }
  return est;
}

function concluirConstrucao(a, t) {
  const c = CONSTRUCOES[t.construcao];
  if (!podePagarObra(c.custo)) {
    textoFlutuante(t.x, t.y - 20, 'Recursos insuficientes', TOM.erro);
    return;
  }
  if (!podeConstruirEm(t.construcao, t)) {
    textoFlutuante(t.x, t.y - 20, 'Não dá para construir aqui', TOM.erro);
    return;
  }
  pagarObra(c.custo);
  // derruba as árvores do terreno, sem ganhar madeira nem sementes
  const derrubadas = arvoresAfetadas(t.construcao, t);
  if (derrubadas.length) {
    removerArvores(derrubadas);
    textoFlutuante(t.x, t.y + 10, derrubadas.length + (derrubadas.length > 1 ? ' árvores derrubadas' : ' árvore derrubada'), TOM.derrubada);
  }
  mundo.estruturas.push(novaEstrutura(t.construcao, t));
  textoFlutuante(t.x, t.y - c.altura - 20, c.concluido);
  abrirConquista(t.construcao);
}

function concluirEvolucao(a, t) {
  const est = t.estrutura,
    c = CONSTRUCOES[est.tipo];
  const custo = custoEvolucao(est);
  if (!custo) return; // já está no nível máximo
  if (!mundo.estruturas.includes(est) || !podePagarObra(custo)) {
    textoFlutuante(t.x, t.y - 20, 'Recursos insuficientes', TOM.erro);
    return;
  }
  const totem = requisitosDaConstrucao(est.tipo).find(r => r.chave === 'totem' && !r.ok);
  if (totem) {
    textoFlutuante(t.x, t.y - 20, totem.dica, TOM.erro);
    return;
  }
  pagarObra(custo);
  est.nivel += 1;
  textoFlutuante(t.x, t.y - c.altura - 20, c.evoluido ?? `${c.nome} evoluiu para o nível ${est.nivel}!`);
}

// ===== Tarefas =====
// Comum a construir e evoluir: no modo dev fica pronta na hora; o jogador chama os ajudantes
// ao começar, e a obra só anda com todos eles trabalhando
const OBRA = {
  duracao: (a, t) => (devAtivo() ? 0 : tempoDoNivel(t.construcao, nivelAlvoDaObra(t))),
  aoIniciar(a, t) {
    if (a === mundo.jogador && precisaAjuda(t)) chamarAjudante(t);
  },
  podeAvancar(a, t) {
    if (!precisaAjuda(t) || ajudantesTrabalhando(t)) return true;
    chamarAjudante(t); // garante que alguém está vindo
    return false;
  },
};

export const TAREFAS_DAS_OBRAS = {
  construir: { ...OBRA, rotulo: 'Construindo', concluir: concluirConstrucao },
  evoluir: {
    ...OBRA,
    rotulo: 'Evoluindo obra',
    valida: (a, t) => mundo.estruturas.includes(t.estrutura),
    concluir: concluirEvolucao,
  },
  ajudar: {
    rotulo: 'Ajudando na obra',
    duracao: () => Infinity, // fica ajudando até a obra acabar
    valida: (a, t) => mundo.jogador.tarefa === t.obra,
  },
};
