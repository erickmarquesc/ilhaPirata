import { ARVORES_INICIAIS, CARDUMES_MAX, DISTANCIA_MIN_ARVORES, CARDUMES_PROFUNDOS_MAX, ILHAS, NOME_PAI } from './config.js';
import { definirSemente, novaSemente } from './aleatorio.js';
import { agenteEm, cancelar, liberarAlvo, novoAgente } from './agentes.js';
import { TAREFAS_DOS_ANIMAIS, animalEm, atualizarAnimais } from './animais.js';
import {
  TAREFAS_DAS_ARVORES,
  adulta,
  arvoreEm,
  atualizarArvores,
  gerarArvores,
  motivoParaPlantar,
  tarefaPlantar,
  tarefaSerrar,
  tempoCrescer,
} from './arvores.js';
import { atualizarCanhoes, dispararCanhoes } from './canhoes.js';
import { atualizarChuva } from './chuva.js';
import { atualizarCardumes, cardumeNoLugar, novoCardume } from './cardumes.js';
import { alternarColisao } from './dev.js';
import { TOM, atualizarEfeitos, textoFlutuante } from './efeitos.js';
import { atualizarErupcao } from './erupcao.js';
import { TAREFAS_DA_EXPLORACAO, atualizarExploracao, criarBau } from './exploracao.js';
import { emOutraIlha, especieDoLugar, podeConstruirEm } from './espaco.js';
import { estruturaEm } from './estruturas.js';
import { gerarIlhas, ilhaPorId, ilhaPrincipal } from './ilha.js';
import { TAREFAS_DOS_MONTES, atualizarMontes, gerarMonteDeObsidiana, gerarMontes, monteEm } from './montes.js';
import { TAREFAS_DA_EXPANSAO, expansaoPara, motivoNaoAterrar, tarefaAterrar } from './expansao.js';
import { TAREFAS_DA_FAMILIA, atualizarFamiliar } from './familia.js';
import { TAREFAS_DA_FOGUEIRA, atualizarPedidosDeComida } from './fogueira.js';
import { TAREFAS_DA_JANGADA, alternarEmbarque, atualizarEstruturas, navegar } from './jangada.js';
import { atualizarFavor } from './oferenda.js';
import { atualizarViagem } from './viagens.js';
import { atualizarMoca, criarMoca } from './moca.js';
import { iniciarVulcao, ilhaDoVulcao } from './vulcao.js';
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
  TAREFAS_DA_EXPLORACAO,
);

// ===================== Início =====================
// A mesma semente gera o mesmo mapa (e, com dt fixo, a mesma partida)
export function criarMundo(semente = novaSemente()) {
  definirSemente(semente);
  limparMundo();
  mundo.semente = semente;
  const { x, y } = ilhaPrincipal();
  mundo.jogador = novoAgente('jogador', x, y, { nome: NOME_PAI });
  mundo.agentes.push(mundo.jogador);
  gerarArvores(ARVORES_INICIAIS);
  gerarMontes();
  for (let i = 0; i < CARDUMES_MAX; i++) novoCardume();
  for (let i = 0; i < CARDUMES_PROFUNDOS_MAX; i++) novoCardume(true);
  criarArquipelago();
  atualizarInventario();
}
// Depois de tudo da ilha principal, para não mudar os sorteios dela
function criarArquipelago() {
  gerarIlhas();
  gerarMonteDeObsidiana(ilhaDoVulcao()); // antes das árvores, que desviam dele
  criarMoca(ilhaPorId('concha')); // a choupana também vem antes das árvores
  criarBau(ilhaPorId('tesouro'));
  for (const [id, { arvores, margem, centro, afastamento = DISTANCIA_MIN_ARVORES, tipoArvore }] of Object.entries(ILHAS))
    gerarArvores(arvores, ilhaPorId(id), { margem, centro, afastamento }, tipoArvore);
  mundo.cardumes = mundo.cardumes.filter(cardumeNoLugar); // os que ficaram em cima das ilhas novas somem (outros aparecem)
  iniciarVulcao();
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

// Quem não segue a IA da família (familia.js)
const IA_PROPRIA = { moca: atualizarMoca };

export function atualizar(dt) {
  atualizarChuva(dt);
  atualizarArvores(dt);
  atualizarEstruturas(dt, atualizarViagem);

  const { jogador } = mundo;
  if (jogador.embarcado) navegar(dt);
  else executar(jogador, dt);

  for (const a of mundo.agentes) if (a !== jogador) (IA_PROPRIA[a.tipo] ?? atualizarFamiliar)(a, dt);
  atualizarAnimais(dt);
  atualizarCardumes(dt);
  atualizarCanteiros(dt);
  atualizarMontes(dt);
  atualizarErupcao(dt);
  atualizarExploracao();
  atualizarPedidosDeComida(dt);
  atualizarFavor(dt);
  atualizarCanhoes(dt);
  atualizarEfeitos(dt);
}

// A interface é atualizada 4x por segundo (contadores, painéis)
const INTERVALO_UI = 0.25;
export function passo(dt) {
  if (!mundo.ui.conquista) atualizar(dt); // pausado enquanto o aviso de conquista está aberto
  mundo.relogioUI += dt;
  if (mundo.relogioUI > INTERVALO_UI) {
    mundo.relogioUI = 0;
    validarPainel();
    notificar();
  }
}

// ===================== Entrada: teclado =====================
// Atalhos; as outras teclas ficam em mundo.teclas (setas / WASD movem a câmera, ver direcaoDoTeclado)
const ATALHOS = {
  p: alternarPlantar,
  c: () => alternarCartas(),
  x: alternarExpandir,
  e: alternarEmbarque,
  k: alternarColisao, // modo dev: círculos de colisão (sem o dev ligado, não faz nada)
  escape: cancelarTudo,
  // no barco pirata, Espaço atira; em terra, a câmera volta para o Jones
  ' ': () => {
    if (!dispararCanhoes()) centralizarCamera();
  },
};
// Com o aviso de construção aberto, só estas teclas fazem algo: fechar o aviso
const FECHAM_CONQUISTA = ['enter', 'escape', ' '];

export function teclaPressionada(tecla) {
  const k = tecla.toLowerCase();
  if (mundo.ui.conquista) {
    if (FECHAM_CONQUISTA.includes(k)) fecharConquista();
    return;
  }
  if (Object.hasOwn(ATALHOS, k)) ATALHOS[k]();
  else mundo.teclas[k] = true;
}
export function teclaSolta(tecla) {
  mundo.teclas[tecla.toLowerCase()] = false;
}

export function moverPonteiro(p) {
  Object.assign(mundo.ponteiro, p);
}

// ===================== Entrada: toque / clique =====================
// O aviso de "não dá" aparece um pouco acima do ponto tocado
function avisarNoToque(p, msg) {
  textoFlutuante(p.x, p.y - 10, msg, TOM.erro);
}

// Toque com um modo ligado: o Jones vai até o lugar (ver definirModo em ui.js)
const MODOS = {
  // na grama, um pinheiro; na areia, um coqueiro
  plantar(p) {
    const especie = especieDoLugar(p);
    const motivo = motivoParaPlantar(p, especie);
    if (!motivo) iniciarTarefa(mundo.jogador, tarefaPlantar(p, especie));
    else avisarNoToque(p, motivo);
  },
  expandir(p) {
    if (expansaoPara(p)) iniciarTarefa(mundo.jogador, tarefaAterrar(p));
    else avisarNoToque(p, motivoNaoAterrar(p));
  },
  construir(p) {
    const id = mundo.ui.modo.construcao;
    if (!podeConstruirEm(id, p)) {
      avisarNoToque(p, emOutraIlha(p) ? 'Só dá para construir na ilha principal' : 'Não dá para construir aqui');
      return;
    }
    construirEm(id, p);
    definirModo(null);
  },
};

// O que o toque em cada coisa do mundo faz, em ordem de prioridade (quem está na frente primeiro)
const PAINEL_DA_CONSTRUCAO = { totem: 'totem', jangada: 'jangada', fogueira: 'fogueira', bau: 'bau' }; // as outras: 'estrutura'
function tocarConstrucao(s, p) {
  if (s.tipo === 'campoTrigo')
    clicarCampo(s, p); // no campo, o toque é no canteiro
  else abrirPainel(PAINEL_DA_CONSTRUCAO[s.tipo] ?? 'estrutura', s);
}
const PAINEL_DO_AGENTE = { esposa: 'esposa', nora: 'nora', moca: 'moca' }; // os outros: 'filho'
const INTERACOES = [
  [agenteEm, ag => abrirPainel(PAINEL_DO_AGENTE[ag.tipo] ?? 'filho', ag)],
  [animalEm, an => abrirPainel('animal', an)],
  [monteEm, monte => abrirPainel('monte', monte)],
  [estruturaEm, tocarConstrucao],
];

// Navegando: toque na jangada abre o painel, qualquer outro lugar é destino no mar
function tocarNavegando(p) {
  const { jogador } = mundo;
  if (estruturaEm(p) === jogador.embarcado) {
    abrirPainel('jangada', jogador.embarcado);
    return;
  }
  fecharPainel();
  centralizarCamera();
  jogador.destino = p;
}

// Toque no chão ou numa árvore: o Jones vai até lá e a câmera volta a segui-lo
function tocarChao(p) {
  const { jogador } = mundo;
  fecharPainel();
  cancelar(jogador);
  centralizarCamera();
  const t = arvoreEm(p);
  if (!t) {
    jogador.destino = p;
    jogador.rota = null;
    return;
  }
  if (t.ilha !== jogador.ilha) {
    textoFlutuante(t.x, t.y - 30, 'Vá de jangada até lá', TOM.erro);
    return;
  }
  if (!adulta(t)) {
    textoFlutuante(t.x, t.y - 30, 'Ainda crescendo (' + Math.ceil(tempoCrescer(t) - t.idade) + 's)', TOM.bom);
    return;
  }
  liberarAlvo('arvore', t); // se alguém da família ia cortar essa, deixa para o jogador
  iniciarTarefa(jogador, tarefaSerrar(t));
}

export function clicar(p) {
  moverPonteiro(p);
  if (mundo.jogador.embarcado) {
    tocarNavegando(p);
    return;
  }
  const { modo } = mundo.ui;
  if (modo.tipo) {
    centralizarCamera();
    cancelar(mundo.jogador);
    MODOS[modo.tipo](p);
    return;
  }
  for (const [achar, tocar] of INTERACOES) {
    const alvo = achar(p);
    if (alvo) {
      tocar(alvo, p);
      return;
    }
  }
  tocarChao(p);
}
