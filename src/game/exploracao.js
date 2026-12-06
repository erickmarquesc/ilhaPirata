import { COQUEIRO, ICONES, NOMES_ILHAS, TESOURO } from './config.js';
import { CONSTRUCOES } from './construcoes.js';
import { cancelar } from './agentes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { estruturaDoTipo } from './estruturas.js';
import { dentroDoContorno, ilhaDe, ilhaPorId, ilhaPrincipal } from './ilha.js';
import { cabeNoEstoque, ganhar } from './inventario.js';
import { mundo } from './mundo.js';
import { iniciarTarefa } from './tarefas.js';
import { abrirConquistaDaExploracao, atualizarInventario, definirModo } from './ui.js';

// ===================== Explorar o arquipélago (plano 12, fase 4) =====================
// Cada ilha de fora nasce com visitada: false e um "?" em cima (Rotulos.jsx). Na primeira vez
// que alguém da família pisa nela, fora da jangada, ela é descoberta: aviso, e o achado da ilha
// (se tiver). Com todas descobertas, abre a conquista "Explorador do arquipélago".
// Medido pelo contorno da ilha (e não por a.ilha): depois da ponte, quem anda na Concha é da principal.

// O que se ganha na primeira visita de cada ilha: (ilha, quem) => void
export const ACHADOS = {
  // Cocos caídos na praia: já dá para plantar o primeiro coqueiro, e a família passa a conhecer o coco
  sementes(ilha, quem) {
    ganhar('coco', COQUEIRO.achado);
    mundo.comida.conheceCoco = true;
    textoFlutuante(quem.x, quem.y - 40, `+${COQUEIRO.achado} 🥥 caídos na praia!`, TOM.exploracao);
  },
};

export function ilhasDeFora() {
  return mundo.ilhas.filter(i => i !== ilhaPrincipal());
}
export function explorouTudo() {
  return ilhasDeFora().every(i => i.visitada);
}
// A moça vive na Concha desde o começo: ela não conta como visita
function daFamilia(a) {
  return a.tipo !== 'moca';
}
function quemPisou(ilha) {
  return mundo.agentes.find(a => daFamilia(a) && !a.embarcado && dentroDoContorno(ilha, a.x, a.y)) ?? null;
}

function descobrir(ilha, quem) {
  ilha.visitada = true;
  textoFlutuante(ilha.x, ilha.y - 50, `${NOMES_ILHAS[ilha.id] ?? 'Ilha'} descoberta!`, TOM.exploracao);
  ACHADOS[ilha.id]?.(ilha, quem);
  atualizarInventario();
  if (explorouTudo()) abrirConquistaDaExploracao();
}

export function atualizarExploracao() {
  for (const ilha of mundo.ilhas) {
    if (ilha.visitada) continue;
    const quem = quemPisou(ilha);
    if (quem) descobrir(ilha, quem);
  }
}

// ===================== O baú da Ilhota do Tesouro =====================
// Uma estrutura (tipo 'bau') no meio da ilhota: nível 0 fechado, 1 aberto. Só o Jones abre,
// pelo painel do baú, e o tesouro (só recursos, decisão 12) só cabe se houver espaço no estoque.
export function criarBau(ilha) {
  mundo.estruturas.push({ tipo: 'bau', x: ilha.x, y: ilha.y, raio: CONSTRUCOES.bau.raio, nivel: 0, ilha: ilha.id });
}
export function bau() {
  return estruturaDoTipo('bau');
}
export function bauAberto() {
  return (bau()?.nivel ?? 1) >= 1;
}
export function totalDoTesouro() {
  return Object.values(TESOURO.recompensa).reduce((soma, q) => soma + q, 0);
}
// Por que o Jones não pode abrir o baú agora, ou null
export function motivoNaoAbrirBau() {
  const b = bau(),
    { jogador } = mundo;
  if (!b || bauAberto()) return 'O baú já está vazio';
  if (jogador.embarcado) return 'Desembarque na ilhota para abrir o baú';
  if (ilhaDe(jogador) !== ilhaPorId(b.ilha)) return 'Vá até a ilhota para abrir o baú';
  if (!cabeNoEstoque(totalDoTesouro())) return 'Estoque cheio: abra espaço para o tesouro';
  return null;
}
// Ação do painel do baú: o Jones vai até ele e abre
export function abrirBau() {
  if (motivoNaoAbrirBau()) return;
  const { jogador } = mundo;
  definirModo(null);
  cancelar(jogador);
  iniciarTarefa(jogador, tarefaAbrirBau(bau()));
}
export function tarefaAbrirBau(b) {
  return { tipo: 'abrirBau', estrutura: b, x: b.x, y: b.y, raio: b.raio + 4 };
}

export const TAREFAS_DA_EXPLORACAO = {
  abrirBau: {
    rotulo: 'Abrindo o baú',
    duracao: () => TESOURO.tempo,
    rendimento: () => totalDoTesouro(),
    valida: (a, t) => mundo.estruturas.includes(t.estrutura) && t.estrutura.nivel === 0,
    concluir(a, t) {
      if (t.estrutura.nivel !== 0) return;
      t.estrutura.nivel = 1;
      for (const [recurso, qtd] of Object.entries(TESOURO.recompensa)) ganhar(recurso, qtd);
      const lista = Object.entries(TESOURO.recompensa).map(([r, q]) => `+${q} ${ICONES[r]}`);
      textoFlutuante(t.x, t.y - 50, 'Tesouro! 💰', TOM.tesouro);
      textoFlutuante(t.x, t.y - 30, lista.join('  '), TOM.tesouro);
      atualizarInventario();
    },
  },
};
