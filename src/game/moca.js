import { CONSTRUCOES } from './construcoes.js';
import { MOCA, NOME_MOCA } from './config.js';
import { entre, sortear } from './aleatorio.js';
import { cancelar, novoAgente } from './agentes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { lugarLivrePerto, podeFicar } from './espaco.js';
import { estruturaDoTipo } from './estruturas.js';
import { casar } from './familia.js';
import { dentroDoContorno, ilhaDe, ilhaPorId } from './ilha.js';
import { gastarRecursos, temRecursos } from './inventario.js';
import { mundo } from './mundo.js';
import { executar } from './tarefas.js';
import { abrirPainel, atualizarInventario } from './ui.js';

// ===================== A moça da Ilha da Concha (plano 12, fase 3) =====================
// Uma moça só no jogo inteiro (decisão 1). O caminho até o casamento:
//   sozinha → (primeira visita) esperandoPonte → (ponte de terra) escolhendo → (ela escolhe um
//   filho adulto solteiro) pedidos → (3 pedidos entregues) aguardandoPai → (o pai aceita) casada
// Se o pai recusa, ela volta a escolher, nunca um filho já recusado.
// Estado: mundo.moca = { fase, agente, filho, pedido, recusados }; a moça é um agente (tipo 'moca').

// Os 3 pedidos, um de cada vez, no formato dos pedidos do Totem (pedidos.js)
export const PEDIDOS_DA_MOCA = [
  { nome: 'Peixe fresco', icone: '🐟', custo: { peixe: 30 }, fala: 'Sinto falta de peixe fresco.' },
  { nome: 'Um banquete', icone: '🍖', custo: { carne: 40 }, fala: 'Queria um banquete de carne.' },
  { nome: 'Uma faca de obsidiana', icone: '🌑', custo: { obsidiana: 20 }, fala: 'Uma faca de obsidiana, do vulcão.' },
];

// A moça (depois do casamento, a nora)
export function moca() {
  return mundo.moca?.agente ?? null;
}
export function ilhaDaMoca() {
  return ilhaPorId('concha');
}

// ----- Na criação do mundo -----
// A choupana (nível 0) no meio da Concha e a moça na frente dela. Antes das árvores da ilha,
// que desviam da choupana. Nada aqui é sorteado: os sorteios do resto do mapa não mudam.
export function criarMoca(ilha) {
  const c = CONSTRUCOES.choupana;
  const choupana = { tipo: 'choupana', x: ilha.x, y: ilha.y, raio: c.raio, nivel: 0 };
  mundo.estruturas.push(choupana);
  const pos = lugarLivrePerto(choupana.x, choupana.y + c.raio, 16, ilha);
  const agente = novoAgente('moca', pos.x, pos.y, { ilha: ilha.id, nome: NOME_MOCA, velocidade: MOCA.velocidade, espera: 1, casa: 'choupana' });
  mundo.agentes.push(agente);
  mundo.moca = { fase: 'sozinha', agente, filho: null, pedido: 0, recusados: [] };
}

// ----- Consultas para a interface -----
export function faseDaMoca() {
  return mundo.moca?.fase ?? null;
}
export function pedidoAtual() {
  const m = mundo.moca;
  return m?.fase === 'pedidos' ? PEDIDOS_DA_MOCA[m.pedido] : null;
}
// Confiança: a fração dos pedidos já entregues para o filho escolhido
export function confianca() {
  const m = mundo.moca;
  if (!m) return 0;
  if (m.fase === 'aguardandoPai' || m.fase === 'casada') return 1;
  return m.fase === 'pedidos' ? m.pedido / PEDIDOS_DA_MOCA.length : 0;
}
export function podeEntregarPedido() {
  const p = pedidoAtual();
  return !!p && temRecursos(p.custo);
}

// ----- Ações do jogador (painel da moça) -----
export function entregarPedido() {
  if (!podeEntregarPedido()) return;
  const m = mundo.moca,
    a = moca();
  gastarRecursos(pedidoAtual().custo);
  m.pedido++;
  if (m.pedido >= PEDIDOS_DA_MOCA.length) {
    m.fase = 'aguardandoPai';
    textoFlutuante(a.x, a.y - 40, `${a.nome} quer casar com ${m.filho.nome}!`, TOM.moca);
  } else {
    textoFlutuante(a.x, a.y - 40, `${a.nome} gostou! 💗`, TOM.moca);
  }
  atualizarInventario();
}
// A permissão do pai (decisão 8): aceita e eles casam; recusa e ela escolhe outro filho
export function responderPedidoDeCasamento(aceita) {
  const m = mundo.moca;
  if (m?.fase !== 'aguardandoPai') return;
  if (aceita) casarComMoca();
  else {
    m.recusados.push(m.filho);
    textoFlutuante(moca().x, moca().y - 40, 'Então vou escolher outro...', TOM.moca);
    voltarAEscolher();
  }
  atualizarInventario();
}
function voltarAEscolher() {
  Object.assign(mundo.moca, { fase: 'escolhendo', filho: null, pedido: 0 });
}
// Ela vira a nora: trabalha como a Syrena, tem filhos e mora na choupana (depois da reforma)
function casarComMoca() {
  const m = mundo.moca,
    a = moca();
  cancelar(a);
  Object.assign(a, { tipo: 'nora', gravidez: 0, cuidado: 0, descanso: 0, plantarProximo: false, espera: 1 });
  casar(m.filho, a);
  m.fase = 'casada';
  textoFlutuante(a.x, a.y - 40, `${a.nome} e ${m.filho.nome} se casaram! 💍`, TOM.amor);
}

// ----- A cada quadro -----
// Filhos adultos solteiros que ela ainda pode escolher; ela escolhe o mais velho
function candidatos() {
  const { recusados } = mundo.moca;
  return mundo.agentes
    .filter(a => a.tipo === 'adulto' && !a.conjuge && !recusados.includes(a))
    .sort((x, y) => (x.ordem ?? Infinity) - (y.ordem ?? Infinity));
}
function alguemDaFamiliaPerto(a) {
  return mundo.agentes.some(o => o !== a && o.tipo !== 'moca' && !o.embarcado && Math.hypot(o.x - a.x, o.y - a.y) < MOCA.raioVisita);
}

const FASES = {
  sozinha(a) {
    if (!alguemDaFamiliaPerto(a)) return;
    mundo.moca.fase = 'esperandoPonte';
    textoFlutuante(a.x, a.y - 40, 'Quem é você? 🐚', TOM.moca);
    abrirPainel('moca', a);
  },
  esperandoPonte() {
    if (ilhaDaMoca().ligadaA) mundo.moca.fase = 'escolhendo';
  },
  escolhendo(a) {
    const [filho] = candidatos();
    if (!filho) return; // espera o próximo filho virar adulto
    Object.assign(mundo.moca, { fase: 'pedidos', filho, pedido: 0 });
    textoFlutuante(a.x, a.y - 40, `${a.nome} escolheu ${filho.nome}! 💗`, TOM.moca);
  },
  pedidos() {},
  aguardandoPai() {},
  casada() {},
};

// Ela passeia em volta da choupana, sem sair da ilha dela
function passearPerto(a) {
  const casa = estruturaDoTipo('choupana');
  const ang = sortear() * Math.PI * 2,
    d = entre(casa.raio + 12, MOCA.passeio);
  const p = { x: casa.x + Math.cos(ang) * d, y: casa.y + Math.sin(ang) * d };
  if (dentroDoContorno(ilhaDaMoca(), p.x, p.y, a.raio) && podeFicar(p.x, p.y, a.raio, ilhaDe(a))) a.destino = p;
  a.espera = entre(2, 4);
}
export function atualizarMoca(a, dt) {
  FASES[mundo.moca.fase](a);
  if (!a.destino) {
    a.espera -= dt;
    if (a.espera <= 0) passearPerto(a);
  }
  executar(a, dt);
}
