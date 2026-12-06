import { enviarAnimal, especiesIncompletas } from './animais.js';
import { brotarArvoresDaChuva } from './arvores.js';
import { chovendo, comecarChuva } from './chuva.js';
import { TOM, luzDivina, textoFlutuante } from './efeitos.js';
import { estruturaDoTipo } from './estruturas.js';
import { chegadaDaEsposa } from './familia.js';
import { gastarRecursos, temRecursos } from './inventario.js';
import { mundo } from './mundo.js';
import { atualizarInventario, fecharPainel } from './ui.js';

// ===================== Pedidos do Totem da Vida =====================
// realizarPedido confere e cobra; cada pedido só faz o efeito (realizar recebe o totem).
function mandarChuva(totem) {
  comecarChuva();
  brotarArvoresDaChuva();
  luzDivina(totem.x, totem.y);
  textoFlutuante(totem.x, totem.y - 90, 'Os deuses mandaram chuva! 🌧️', TOM.chuva);
}

// Ferramentas de obsidiana: serrar e coletar ficam mais rápidos para sempre (ver ritmoDasFerramentas)
function entregarFerramentas(totem) {
  mundo.ferramentas = true;
  luzDivina(totem.x, totem.y);
  textoFlutuante(totem.x, totem.y - 90, 'Ferramentas de obsidiana! Serrar e coletar ficaram mais rápidos ⛏️', TOM.deuses);
}

export const PEDIDOS = {
  esposa: {
    nome: 'Uma esposa',
    icone: '💍',
    custo: { madeira: 40, sementes: 4 },
    disponivel: () => !mundo.esposa,
    motivo: 'Você já tem uma esposa',
    realizar: chegadaDaEsposa,
  },
  animal: {
    nome: 'Um animal',
    icone: '🐾',
    custo: { madeira: 30, sementes: 2 },
    disponivel: () => especiesIncompletas().length > 0,
    motivo: 'Todos os casais já estão completos',
    realizar: enviarAnimal,
  },
  chuva: {
    nome: 'Chuva',
    icone: '🌧️',
    custo: { madeira: 20, sementes: 2 },
    disponivel: () => !chovendo(),
    motivo: 'Já está chovendo',
    realizar: mandarChuva,
  },
  ferramentas: {
    nome: 'Ferramentas',
    icone: '⛏️',
    custo: { obsidiana: 100 },
    disponivel: () => !mundo.ferramentas,
    motivo: 'Vocês já têm as ferramentas de obsidiana',
    realizar: entregarFerramentas,
  },
};

export function podeRealizarPedido(id) {
  const p = PEDIDOS[id];
  return !!estruturaDoTipo('totem') && p.disponivel() && temRecursos(p.custo);
}

export function realizarPedido(id) {
  if (!podeRealizarPedido(id)) return;
  const p = PEDIDOS[id];
  gastarRecursos(p.custo);
  p.realizar(estruturaDoTipo('totem'));
  atualizarInventario();
  fecharPainel();
}
