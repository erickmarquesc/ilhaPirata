import { PEDACOS_POR_PRATO, TEMPO_COZINHAR, TEMPO_ENTRE_PEDIDOS, TEMPO_PRIMEIRO_PEDIDO, TEMPO_TORRAR } from './config.js';
import { entre, escolher, sortear } from './aleatorio.js';
import { CONSTRUCOES } from './construcoes.js';
import { cancelar, faz } from './agentes.js';
import { chovendo } from './chuva.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { estruturaDoTipo, linhaDoNivel } from './estruturas.js';
import { gastarRecursos, temRecursos } from './inventario.js';
import { mundo } from './mundo.js';
import { iniciarTarefa } from './tarefas.js';
import { atualizarInventario, definirModo } from './ui.js';

// ===================== Fogueira =====================
// Jones cozinha na fogueira: churrasco gasta carne, peixada gasta peixe.
// Cada prato rende 5 pedaços e fica no espeto até o último ser comido; enquanto
// tiver comida no espeto, Jones não cozinha outro prato.
// Depois do 1º churrasco a família passa a conhecer a comida: de tempos em tempos
// a esposa ou um filho para o que está fazendo, vai até a fogueira e pede um prato.
// Se o prato no espeto for o pedido, come um pedaço e volta ao trabalho; se for outro,
// fica esperando ele acabar para Jones fazer o que pediu.
// Se mais da metade da família está esperando outro prato, o do espeto torra
// depois de alguns segundos e se perde, para ninguém ficar travado esperando.
// conhecido: sem ele, o prato está sempre no cardápio; com ele, só depois que a família o conhece
export const PRATOS = {
  churrasco: { nome: 'Churrasco', icone: '🍖', recurso: 'carne', pronto: 'Churrasco pronto!' },
  peixada: { nome: 'Peixada', icone: '🐟', recurso: 'peixe', pronto: 'Peixada pronta!' },
  cocada: { nome: 'Cocada', icone: '🥥', recurso: 'coco', pronto: 'Cocada pronta!', conhecido: () => mundo.comida.conheceCoco },
};
// Os pratos que o Jones sabe fazer agora (o painel da fogueira mostra só estes)
export function pratosDoCardapio() {
  return Object.keys(PRATOS).filter(id => PRATOS[id].conhecido?.() ?? true);
}
// Chance de um pedido virar cocada, depois que a família conhece o coco
const CHANCE_COCADA = 1 / 3;

export function fogueira() {
  return estruturaDoTipo('fogueira');
}

// Quanto cada prato gasta no nível atual da fogueira
export function consumoDaFogueira(nivel = fogueira()?.nivel ?? 1) {
  return linhaDoNivel(CONSTRUCOES.fogueira, nivel).consumo;
}
export function custoDoPrato(prato, nivel) {
  return { [PRATOS[prato].recurso]: consumoDaFogueira(nivel) };
}
// Prato no espeto: { prato, pedacos } ou null
export function pratoServido() {
  return mundo.comida.servido;
}
export function podeCozinhar(prato) {
  const { jogador } = mundo;
  return !!fogueira() && !jogador.embarcado && !pratoServido() && temRecursos(custoDoPrato(prato));
}
export function pedidoDe(a) {
  return mundo.comida.pedidos.find(p => p.quem === a);
}

// Ação do painel da fogueira
export function cozinhar(prato) {
  const { jogador } = mundo;
  const s = fogueira();
  if (!podeCozinhar(prato)) return;
  definirModo(null);
  cancelar(jogador);
  iniciarTarefa(jogador, { tipo: 'cozinhar', construcao: 'fogueira', prato, estrutura: s, x: s.x, y: s.y, raio: s.raio });
}

// Conclusão da tarefa "cozinhar": o prato vai para o espeto
function concluirCozinhar(t) {
  const p = PRATOS[t.prato],
    custo = custoDoPrato(t.prato);
  const comida = mundo.comida;
  if (comida.servido) return;
  if (!temRecursos(custo)) {
    textoFlutuante(t.x, t.y - 20, `Falta ${p.icone} para ${p.nome.toLowerCase()}`, TOM.erro);
    return;
  }
  gastarRecursos(custo);
  comida.servido = { prato: t.prato, pedacos: PEDACOS_POR_PRATO };
  textoFlutuante(t.x, t.y - 40, `${p.pronto} ${p.icone} ×${PEDACOS_POR_PRATO}`);
  if (t.prato === 'churrasco' && !comida.conhece) {
    comida.conhece = true;
    comida.espera = TEMPO_PRIMEIRO_PEDIDO;
    textoFlutuante(t.x, t.y - 60, 'A família agora conhece o churrasco!', TOM.alerta);
  }
}

// ===================== Pedidos de comida =====================
// Quem pode parar o que está fazendo para pedir: a esposa (fora da cabana e sem bebê)
// e qualquer filho que não esteja na jangada, ajudando numa obra ou já pedindo comida.
function podePedir(a) {
  if (!faz(a, 'pedeComida') || a.embarcado || a.dentro || chovendo() || pedidoDe(a)) return false;
  if (a.tarefa && ['ajudar', 'embarcar', 'namorar', 'esperarNaCabana', 'cuidarNaCabana'].includes(a.tarefa.tipo)) return false;
  if (faz(a, 'mae')) return a.cuidado <= 0 && a.conjuge?.tarefa?.tipo !== 'namorar';
  return true;
}

function lugarDoPedido(s) {
  // em volta da frente da fogueira (lado da câmera)
  const ang = Math.PI * entre(0.15, 0.85);
  const d = s.raio + entre(12, 20);
  return { x: s.x + Math.cos(ang) * d, y: s.y + Math.sin(ang) * d };
}

function novoPedido(s) {
  const candidatos = mundo.agentes.filter(podePedir);
  if (!candidatos.length) return;
  const quem = escolher(candidatos);
  // só pede peixada se der para conseguir peixe (tem peixe ou já tem a jangada)
  const temPeixe = mundo.inventario.peixe > 0 || !!estruturaDoTipo('jangada');
  let prato = temPeixe && sortear() < 0.5 ? 'peixada' : 'churrasco';
  // o sorteio da cocada só acontece com o coco conhecido: sem ele, os sorteios são os de antes
  if (PRATOS.cocada.conhecido() && sortear() < CHANCE_COCADA) prato = 'cocada';
  const p = lugarDoPedido(s);
  cancelar(quem);
  iniciarTarefa(quem, { tipo: 'pedirComida', prato, x: p.x, y: p.y, raio: 4 });
  mundo.comida.pedidos.push({ quem, prato });
  textoFlutuante(quem.x, quem.y - 40, `${quem.nome} está com fome!`, TOM.alerta);
  atualizarInventario();
}

// Quem já chegou na fogueira e pediu o prato do espeto come um pedaço
function servirPedidos() {
  const comida = mundo.comida;
  for (const pedido of [...comida.pedidos]) {
    const servido = comida.servido;
    if (!servido) return;
    const { quem } = pedido;
    if (pedido.prato !== servido.prato || !quem.acao) continue;
    servido.pedacos--;
    const p = PRATOS[servido.prato];
    textoFlutuante(quem.x, quem.y - 40, `${quem.nome}: Que delícia! ${p.icone}`, TOM.alegria);
    comida.pedidos.splice(comida.pedidos.indexOf(pedido), 1);
    cancelar(quem);
    quem.espera = 1;
    if (servido.pedacos <= 0) {
      comida.servido = null;
      const s = fogueira();
      textoFlutuante(s.x, s.y - 50, `${p.nome} acabou!`, TOM.alerta);
    }
    atualizarInventario();
  }
}

// Mais da metade da família (esposa e filhos) na fogueira querendo outro prato:
// conta o tempo e, se continuar assim, o prato do espeto torra
function verificarTorra(dt, s) {
  const comida = mundo.comida,
    servido = comida.servido;
  const familia = mundo.agentes.filter(a => a !== mundo.jogador).length;
  const querOutro = servido ? comida.pedidos.filter(p => p.quem.acao && p.prato !== servido.prato).length : 0;
  if (!servido || querOutro <= familia / 2) {
    comida.torrando = null;
    return;
  }
  const p = PRATOS[servido.prato];
  if (comida.torrando === null) {
    comida.torrando = TEMPO_TORRAR;
    textoFlutuante(s.x, s.y - 50, `${p.nome} está torrando! 🔥`, TOM.erro);
  }
  comida.torrando -= dt;
  if (comida.torrando > 0) return;
  comida.servido = null;
  comida.torrando = null;
  textoFlutuante(s.x, s.y - 50, `${p.nome} torrou! Os pedaços se perderam`, TOM.erro);
  atualizarInventario();
}

export function atualizarPedidosDeComida(dt) {
  const comida = mundo.comida;
  const s = fogueira();
  if (!comida.conhece || !s) return;
  // quem pediu e foi chamado para outra coisa (obra, cabana, cresceu...) desiste do pedido
  comida.pedidos = comida.pedidos.filter(({ quem }) => mundo.agentes.includes(quem) && quem.tarefa?.tipo === 'pedirComida');
  servirPedidos();
  verificarTorra(dt, s);
  comida.espera -= dt;
  if (comida.espera <= 0) {
    const antes = comida.pedidos.length;
    novoPedido(s);
    // ninguém disponível agora: tenta de novo daqui a pouco
    comida.espera = comida.pedidos.length > antes ? entre(...TEMPO_ENTRE_PEDIDOS) : 5;
  }
}

// ===================== Tarefas: cozinhar e pedir comida =====================
export const TAREFAS_DA_FOGUEIRA = {
  cozinhar: {
    rotulo: 'Cozinhando',
    duracao: () => TEMPO_COZINHAR,
    valida: (a, t) => mundo.estruturas.includes(t.estrutura),
    concluir: (a, t) => concluirCozinhar(t),
  },
  pedirComida: {
    rotulo: t => `Pedindo ${PRATOS[t.prato].nome.toLowerCase()}`,
    duracao: () => Infinity, // espera na fogueira até ter o prato que pediu
    valida: a => !!fogueira() && !!pedidoDe(a),
  },
};
