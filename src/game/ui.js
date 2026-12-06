import { CUSTO_EXPANSAO } from './config.js';
import { CONSTRUCOES } from './construcoes.js';
import { requisitosOk } from './estruturas.js';
import { podePagarObra, temRecursos } from './inventario.js';
import { mundo, notificar } from './mundo.js';

// ===================== Estado da interface =====================
// Modos (plantar / construir / expandir), cartas de construção e painel de interação.
// O React só lê mundo.ui; quem muda é sempre a engine, por estas funções.

// Dá para plantar alguma coisa: uma semente de pinheiro ou um coco
export function temMudas(inventario) {
  return inventario.sementes > 0 || inventario.coco > 0;
}
export function definirModo(tipo, construcao = null) {
  const { ui, jogador, inventario } = mundo;
  if (tipo && jogador.embarcado) return; // navegando não planta nem constrói
  if (tipo === 'plantar' && !temMudas(inventario)) return;
  if (tipo === 'expandir' && !temRecursos(CUSTO_EXPANSAO)) return;
  if (tipo === 'construir' && (!podePagarObra(CONSTRUCOES[construcao].custo) || !requisitosOk(construcao))) return;
  ui.modo = { tipo, construcao };
  if (tipo) fecharPainel();
  notificar();
}
export function alternarPlantar() {
  definirModo(mundo.ui.modo.tipo === 'plantar' ? null : 'plantar');
}
export function alternarExpandir() {
  definirModo(mundo.ui.modo.tipo === 'expandir' ? null : 'expandir');
}

export function alternarCartas(abrir = !mundo.ui.cartasAbertas) {
  mundo.ui.cartasAbertas = abrir;
  notificar();
}

// tipo: 'totem' | 'esposa' | 'nora' | 'moca' | 'filho' | 'animal' | 'monte' | 'campo' | 'jangada' | 'fogueira' | 'bau' | 'estrutura'
export function abrirPainel(tipo, alvo = null) {
  mundo.ui.painel = { tipo, alvo };
  notificar();
}
export function fecharPainel() {
  mundo.ui.painel = null;
  notificar();
}
// Aviso de construção concluída (modal). Enquanto aberto, o jogo fica pausado.
export function abrirConquista(construcao) {
  mundo.ui.conquista = { construcao };
  notificar();
}
// O mesmo modal, para o arquipélago todo explorado (plano 12, fase 4)
export function abrirConquistaDaExploracao() {
  mundo.ui.conquista = { exploracao: true };
  notificar();
}
export function fecharConquista() {
  mundo.ui.conquista = null;
  notificar();
}

export function cancelarTudo() {
  definirModo(null);
  fecharPainel();
}

// O painel continua válido enquanto o alvo existir no mundo (pode ter sido caçado, por exemplo)
export function painelValido(p) {
  if (!p) return false;
  switch (p.tipo) {
    case 'totem':
      return true;
    case 'esposa':
      return !!mundo.esposa;
    case 'filho':
      return mundo.agentes.includes(p.alvo);
    case 'nora':
      return p.alvo.tipo === 'nora';
    case 'moca':
      return p.alvo.tipo === 'moca';
    case 'animal':
      return mundo.animais.includes(p.alvo);
    case 'monte':
      return mundo.montes.includes(p.alvo);
    default:
      return mundo.estruturas.includes(p.alvo);
  }
}
export function validarPainel() {
  if (mundo.ui.painel && !painelValido(mundo.ui.painel)) fecharPainel();
}

// Chamado depois de qualquer mudança no inventário / família
export function atualizarInventario() {
  const { modo } = mundo.ui;
  if (modo.tipo === 'plantar' && !temMudas(mundo.inventario)) definirModo(null);
  if (modo.tipo === 'construir' && !podePagarObra(CONSTRUCOES[modo.construcao].custo)) definirModo(null);
  if (modo.tipo === 'expandir' && !temRecursos(CUSTO_EXPANSAO)) definirModo(null);
  notificar();
}
