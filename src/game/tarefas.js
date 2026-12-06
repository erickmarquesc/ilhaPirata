import { cancelar, pertoDe } from './agentes.js';
import { sairSemMotivo } from './cabana.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { cabeNoEstoque } from './inventario.js';
import { mover, proximoPonto } from './movimento.js';
import { mundo } from './mundo.js';
import { atualizarInventario } from './ui.js';

// ===================== Motor de tarefas =====================
// Tarefa: o que o personagem vai fazer ({ tipo, x, y, raio, ... }). Ação: a tarefa em andamento,
// depois que ele chegou ao lugar ({ tarefa, tempo, duracao }).
// O motor não conhece nenhuma tarefa: cada módulo do jogo define as suas (ver docs/padroes.md §4)
// e jogo.js registra todas com registrarTarefas.
//
// Definição de uma tarefa:
//   duracao(a, t)     segundos da ação (Infinity: até deixar de ser válida). Obrigatório.
//   rotulo            texto da árvore genealógica (string ou função da tarefa)
//   rendimento(t)     quanto vai render no estoque: só começa (e continua) se couber
//   valida(a, t)      falso: a tarefa é cancelada
//   aoIniciar(a, t)   logo depois de iniciar
//   podeAvancar(a, t) a cada quadro da ação; falso segura o tempo
//   concluir(a, t)    no fim da ação; pode devolver a próxima tarefa do mesmo agente
const DEFINICOES = {};

export function registrarTarefas(...tabelas) {
  for (const tabela of tabelas) Object.assign(DEFINICOES, tabela);
}
function definicaoDe(t) {
  const def = DEFINICOES[t.tipo];
  if (!def) throw new Error(`Tarefa sem definição: ${t.tipo} (registre em jogo.js)`);
  return def;
}

export function iniciarTarefa(a, tarefa) {
  const def = definicaoDe(tarefa);
  a.tarefa = tarefa;
  if (pertoDe(a, tarefa.x, tarefa.y, tarefa.raio)) comecarAcao(a);
  else a.destino = { x: tarefa.x, y: tarefa.y };
  def.aoIniciar?.(a, tarefa);
}

function comecarAcao(a) {
  a.destino = null;
  a.acao = { tarefa: a.tarefa, tempo: 0, duracao: definicaoDe(a.tarefa).duracao(a, a.tarefa) };
}

// Quanto uma tarefa vai render no estoque (para só começar se couber tudo)
export function rendimentoDe(t) {
  return definicaoDe(t).rendimento?.(t) ?? 0;
}
function semEspaco(t) {
  const r = rendimentoDe(t);
  return r > 0 && !cabeNoEstoque(r);
}

// Texto do que o personagem está fazendo (null: a tarefa não tem rótulo)
export function rotuloDaTarefa(t) {
  const { rotulo } = definicaoDe(t);
  return typeof rotulo === 'function' ? rotulo(t) : (rotulo ?? null);
}

function tarefaValida(a) {
  const t = a.tarefa;
  if (!t) return true;
  if (semEspaco(t)) return false; // estoque cheio: a coleta fica bloqueada
  return definicaoDe(t).valida?.(a, t) ?? true;
}

function concluirAcao(a) {
  const t = a.acao.tarefa;
  const proxima = definicaoDe(t).concluir?.(a, t);
  cancelar(a);
  if (proxima) iniciarTarefa(a, proxima);
  atualizarInventario();
}

// Ação em andamento: o tempo corre (se a tarefa deixar) até concluir
function avancarAcao(a, dt) {
  const t = a.acao.tarefa;
  if (definicaoDe(t).podeAvancar?.(a, t) === false) return;
  a.acao.tempo += dt;
  if (a.acao.tempo >= a.acao.duracao) concluirAcao(a);
}

// Sem ação: segue o alvo (se ele se move), começa a ação ao chegar ou anda até o destino
function irAteATarefa(a, dt) {
  const t = a.tarefa;
  if (t && t.alvo) {
    t.x = t.alvo.x;
    t.y = t.alvo.y;
    a.destino = { x: t.x, y: t.y };
  }
  if (t && pertoDe(a, t.x, t.y, t.raio)) {
    comecarAcao(a);
    return;
  }
  andar(a, dt);
}

// Distância em que o destino conta como alcançado
const CHEGOU = 4;
// Quem trombou e não conseguiu andar espera um pouco antes de escolher outra coisa
const ESPERA_SE_TRAVOU = 0.8;

function andar(a, dt) {
  let dx = 0,
    dy = 0;
  if (a.destino) {
    const alvo = proximoPonto(a);
    const vx = alvo.x - a.x,
      vy = alvo.y - a.y;
    if (alvo === a.destino && Math.hypot(vx, vy) < CHEGOU) {
      a.destino = null;
      a.rota = null;
    } else {
      dx = vx;
      dy = vy;
    }
  }
  if ((dx || dy) && !mover(a, dx, dy, dt)) {
    cancelar(a);
    a.espera = ESPERA_SE_TRAVOU;
  }
}

// Executa tarefa/ação/movimento de qualquer personagem em terra
// (embarcado, quem manda é a jangada: ver jangada.js)
export function executar(a, dt) {
  if (a.embarcado) return;
  if (!tarefaValida(a)) {
    if (a === mundo.jogador && a.tarefa && semEspaco(a.tarefa)) {
      textoFlutuante(a.x, a.y - 30, 'Estoque cheio! Gaste recursos ou melhore o moinho', TOM.erro);
    }
    cancelar(a);
  }
  sairSemMotivo(a);
  if (a.acao) avancarAcao(a, dt);
  else irAteATarefa(a, dt);
}
