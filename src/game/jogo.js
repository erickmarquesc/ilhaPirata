import { CARDUMES_MAX, CARDUMES_PROFUNDOS_MAX, ILHA, NOME_PAI } from './config.js';
import { definirSemente, novaSemente } from './aleatorio.js';
import { agenteEm, cancelar, liberarAlvo, novoAgente } from './agentes.js';
import { TAREFAS_DOS_ANIMAIS, animalEm, atualizarAnimais } from './animais.js';
import { TAREFAS_DAS_ARVORES, adulta, arvoreEm, atualizarArvores, gerarArvores, tarefaPlantar, tarefaSerrar, tempoCrescer } from './arvores.js';
import { atualizarCanhoes, dispararCanhoes } from './canhoes.js';
import { atualizarChuva } from './chuva.js';
import { atualizarCardumes, novoCardume } from './cardumes.js';
import { TOM, atualizarEfeitos, textoFlutuante } from './efeitos.js';
import { motivoNaoPlantar, podeConstruirEm } from './espaco.js';
import { estruturaEm } from './estruturas.js';
import { TAREFAS_DOS_MONTES, atualizarMontes, gerarMontes, monteEm } from './montes.js';
import { TAREFAS_DA_EXPANSAO, expansaoPara, tarefaAterrar } from './expansao.js';
import { TAREFAS_DA_FAMILIA, atualizarFamiliar } from './familia.js';
import { TAREFAS_DA_FOGUEIRA, atualizarPedidosDeComida } from './fogueira.js';
import { TAREFAS_DA_JANGADA, alternarEmbarque, atualizarEstruturas, navegar } from './jangada.js';
import { atualizarFavor } from './oferenda.js';
import { limparMundo, mundo, notificar } from './mundo.js';
import { TAREFAS_DAS_OBRAS, construirEm } from './obras.js';
import { executar, iniciarTarefa, registrarTarefas } from './tarefas.js';
import { TAREFAS_DO_TRIGO, atualizarCanteiros, clicarCampo } from './trigo.js';
import {
  abrirPainel,
  alternarCartas,
  fecharConquista,
  alternarExpandir,
  alternarPlantar,
  atualizarInventario,
  cancelarTudo,
  definirModo,
  fecharPainel,
  validarPainel,
} from './ui.js';

// ===================== Tarefas =====================
// Raiz de composição: todas as tarefas que os personagens sabem fazer (ver docs/padroes.md §4)
registrarTarefas(
  TAREFAS_DAS_ARVORES,
  TAREFAS_DOS_ANIMAIS,
  TAREFAS_DO_TRIGO,
  TAREFAS_DOS_MONTES,
  TAREFAS_DA_FOGUEIRA,
  TAREFAS_DA_JANGADA,
  TAREFAS_DA_EXPANSAO,
  TAREFAS_DAS_OBRAS,
  TAREFAS_DA_FAMILIA,
);

// ===================== Início =====================
// A mesma semente gera o mesmo mapa (e, com dt fixo, a mesma partida)
export function criarMundo(semente = novaSemente()) {
  definirSemente(semente);
  limparMundo();
  mundo.semente = semente;
  relogioUI = 0;
  mundo.jogador = novoAgente('jogador', ILHA.x, ILHA.y, { nome: NOME_PAI });
  mundo.agentes.push(mundo.jogador);
  gerarArvores(12);
  gerarMontes();
  for (let i = 0; i < CARDUMES_MAX; i++) novoCardume();
  for (let i = 0; i < CARDUMES_PROFUNDOS_MAX; i++) novoCardume(true);
  atualizarInventario();
}

// ===================== Câmera =====================
// O personagem só anda pelo toque/clique. Setas / WASD soltam a câmera e a movem pelo
// mapa (ver Camera.jsx); ela fica onde parou até o Espaço ou um toque que faça o Jones
// se mover (no chão, numa árvore, no mar ou nos modos plantar/expandir/construir).
export function direcaoDoTeclado() {
  const { teclas } = mundo;
  let dx = 0,
    dy = 0;
  if (teclas['arrowleft'] || teclas['a']) dx -= 1;
  if (teclas['arrowright'] || teclas['d']) dx += 1;
  if (teclas['arrowup'] || teclas['w']) dy -= 1;
  if (teclas['arrowdown'] || teclas['s']) dy += 1;
  return { dx, dy };
}
export function centralizarCamera() {
  mundo.visao = null;
}

// ===================== Atualização =====================

export function atualizar(dt) {
  atualizarChuva(dt);
  atualizarArvores(dt);
  atualizarEstruturas(dt);

  const { jogador } = mundo;
  if (jogador.embarcado) navegar(dt);
  else executar(jogador, dt);

  for (const a of mundo.agentes) if (a !== jogador) atualizarFamiliar(a, dt);
  atualizarAnimais(dt);
  atualizarCardumes(dt);
  atualizarCanteiros(dt);
  atualizarMontes(dt);
  atualizarPedidosDeComida(dt);
  atualizarFavor(dt);
  atualizarCanhoes(dt);
  atualizarEfeitos(dt);
}

// A interface é atualizada 4x por segundo (contadores, painéis)
let relogioUI = 0;
export function passo(dt) {
  if (!mundo.ui.conquista) atualizar(dt); // pausado enquanto o aviso de construção está aberto
  relogioUI += dt;
  if (relogioUI > 0.25) {
    relogioUI = 0;
    validarPainel();
    notificar();
  }
}

// ===================== Entrada =====================
export function teclaPressionada(tecla) {
  const k = tecla.toLowerCase();
  // com o aviso de construção aberto, só fechar
  if (mundo.ui.conquista) {
    if (['enter', 'escape', ' '].includes(k)) fecharConquista();
    return;
  }
  if (k === 'p') {
    alternarPlantar();
    return;
  }
  if (k === 'c') {
    alternarCartas();
    return;
  }
  if (k === 'x') {
    alternarExpandir();
    return;
  }
  if (k === 'e') {
    alternarEmbarque();
    return;
  }
  if (k === 'escape') {
    cancelarTudo();
    return;
  }
  if (k === ' ') {
    if (!dispararCanhoes()) centralizarCamera();
    return;
  } // no barco pirata, Espaço atira
  mundo.teclas[k] = true;
}
export function teclaSolta(tecla) {
  mundo.teclas[tecla.toLowerCase()] = false;
}

export function moverPonteiro(p) {
  Object.assign(mundo.ponteiro, p);
}

export function clicar(p) {
  const { jogador, ui } = mundo;
  moverPonteiro(p);

  // Navegando: toque na jangada abre o painel, qualquer outro lugar é destino no mar
  if (jogador.embarcado) {
    if (estruturaEm(p) === jogador.embarcado) abrirPainel('jangada', jogador.embarcado);
    else {
      fecharPainel();
      centralizarCamera();
      jogador.destino = p;
    }
    return;
  }

  // Nos modos, o toque manda o Jones até o lugar: a câmera volta a segui-lo
  if (ui.modo.tipo) centralizarCamera();
  if (ui.modo.tipo === 'plantar') {
    cancelar(jogador);
    const motivo = motivoNaoPlantar(p);
    if (!motivo) iniciarTarefa(jogador, tarefaPlantar(p));
    else textoFlutuante(p.x, p.y - 10, motivo, TOM.erro);
    return;
  }
  if (ui.modo.tipo === 'expandir') {
    cancelar(jogador);
    if (expansaoPara(p)) iniciarTarefa(jogador, tarefaAterrar(p));
    else textoFlutuante(p.x, p.y - 10, 'Toque no mar, perto da praia', TOM.erro);
    return;
  }
  if (ui.modo.tipo === 'construir') {
    cancelar(jogador);
    const id = ui.modo.construcao;
    if (podeConstruirEm(id, p)) {
      construirEm(id, p);
      definirModo(null);
    } else textoFlutuante(p.x, p.y - 10, 'Não dá para construir aqui', TOM.erro);
    return;
  }

  // Família
  const ag = agenteEm(p);
  if (ag) {
    ag === mundo.esposa ? abrirPainel('esposa') : abrirPainel('filho', ag);
    return;
  }
  // Animais
  const an = animalEm(p);
  if (an) {
    abrirPainel('animal', an);
    return;
  }
  // Montes de barro / pedra
  const monte = monteEm(p);
  if (monte) {
    abrirPainel('monte', monte);
    return;
  }
  // Construções
  const s = estruturaEm(p);
  if (s) {
    if (s.tipo === 'totem') abrirPainel('totem', s);
    else if (s.tipo === 'campoTrigo') clicarCampo(s, p);
    else if (s.tipo === 'jangada') abrirPainel('jangada', s);
    else if (s.tipo === 'fogueira') abrirPainel('fogueira', s);
    else abrirPainel('estrutura', s);
    return;
  }

  // Toque no chão ou numa árvore: o Jones vai até lá e a câmera volta a segui-lo
  fecharPainel();
  cancelar(jogador);
  centralizarCamera();
  const t = arvoreEm(p);
  if (t) {
    if (!adulta(t)) {
      textoFlutuante(t.x, t.y - 30, 'Ainda crescendo (' + Math.ceil(tempoCrescer(t) - t.idade) + 's)', TOM.bom);
      return;
    }
    // Se alguém da família ia cortar essa, deixa para o jogador
    liberarAlvo('arvore', t);
    iniciarTarefa(jogador, tarefaSerrar(t));
  } else {
    jogador.destino = p;
    jogador.rota = null;
  }
}
