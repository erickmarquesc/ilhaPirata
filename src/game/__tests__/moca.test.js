import { beforeEach, describe, expect, it } from 'vitest';
import { criarGerador } from '../aleatorio.js';
import { NOME_MOCA, TEMPO_CUIDAR_BEBE, TEMPO_GRAVIDEZ } from '../config.js';
import { casaDe } from '../cabana.js';
import { estruturaDoTipo } from '../estruturas.js';
import { namorar, podeNamorar } from '../familia.js';
import { criarMundo, passo } from '../jogo.js';
import { PEDIDOS_DA_MOCA, entregarPedido, faseDaMoca, moca, pedidoAtual, responderPedidoDeCasamento } from '../moca.js';
import { mundo } from '../mundo.js';
import { evoluir } from '../obras.js';
import { fecharConquista } from '../ui.js';
import { DT, aterrarAteAConcha, povoarIlha } from './ajudantes.js';

// ===================== A moça da Ilha da Concha (plano 12, fase 3) =====================
function rodar(segundos, ate = () => false) {
  for (let t = 0; t < segundos; t += DT) {
    if (ate()) return true;
    if (mundo.ui.conquista) fecharConquista();
    passo(DT);
  }
  return ate();
}
const filhosAdultos = () => mundo.agentes.filter(a => a.tipo === 'adulto' && (a.geracao ?? 1) === 1);
// O Jones aparece ao lado dela (como se tivesse chegado de jangada) e volta para casa
function visitar() {
  const m = moca(),
    { x, y } = mundo.jogador;
  Object.assign(mundo.jogador, { x: m.x + 30, y: m.y });
  rodar(0.1);
  Object.assign(mundo.jogador, { x, y });
}
function entregarTudo() {
  for (const p of PEDIDOS_DA_MOCA) {
    Object.assign(mundo.inventario, p.custo);
    entregarPedido();
  }
}

// Ilha povoada (2 adultos, 1 adolescente, 1 criança), sem jangada (os filhos não saem viajando)
// e sem bebê a caminho
beforeEach(() => {
  criarMundo(42);
  povoarIlha(criarGerador(42));
  mundo.estruturas = mundo.estruturas.filter(s => s.tipo !== 'jangada');
  mundo.esposa.gravidez = 0;
});

describe('a moça', () => {
  it('nasce sozinha na Concha, ao lado da choupana sem reforma', () => {
    const m = moca();
    expect(m.nome).toBe(NOME_MOCA);
    expect(m.ilha).toBe('concha');
    expect(estruturaDoTipo('choupana').nivel).toBe(0);
    expect(faseDaMoca()).toBe('sozinha');
    rodar(10);
    expect(Math.hypot(m.x - estruturaDoTipo('choupana').x, m.y - estruturaDoTipo('choupana').y)).toBeLessThan(90);
  });

  it('antes da ponte, a visita só traz o pedido da ponte: nenhum pedido aparece', () => {
    visitar();
    expect(faseDaMoca()).toBe('esperandoPonte');
    expect(mundo.ui.painel?.tipo).toBe('moca');
    rodar(5);
    expect(pedidoAtual()).toBeNull();
  });

  it('com a ponte, escolhe o filho adulto mais velho e faz os 3 pedidos', () => {
    visitar();
    aterrarAteAConcha();
    rodar(0.1);
    expect(faseDaMoca()).toBe('pedidos');
    expect(mundo.moca.filho).toBe(filhosAdultos()[0]);
    expect(pedidoAtual()).toBe(PEDIDOS_DA_MOCA[0]);
    entregarTudo();
    expect(faseDaMoca()).toBe('aguardandoPai');
  });

  it('o pai recusa: ela escolhe outro filho (nunca um recusado) e os pedidos recomeçam', () => {
    visitar();
    aterrarAteAConcha();
    rodar(0.1);
    const [primeiro, segundo] = filhosAdultos();
    entregarTudo();
    responderPedidoDeCasamento(false);
    rodar(0.1);
    expect(faseDaMoca()).toBe('pedidos');
    expect(mundo.moca.filho).toBe(segundo);
    expect(mundo.moca.pedido).toBe(0);
    entregarTudo();
    responderPedidoDeCasamento(false);
    rodar(0.1);
    // sem mais solteiros que ela possa escolher: espera o próximo filho virar adulto
    expect(faseDaMoca()).toBe('escolhendo');
    expect(mundo.moca.recusados).toEqual([primeiro, segundo]);
  });
});

describe('o casal novo e os netos', () => {
  it('casamento → reforma da choupana → namoro → neto, sem fazer crescer os filhos do Jones', () => {
    visitar();
    aterrarAteAConcha();
    rodar(0.1);
    entregarTudo();
    responderPedidoDeCasamento(true);
    const nora = moca(),
      marido = filhosAdultos()[0];
    expect(nora.tipo).toBe('nora');
    expect(nora.conjuge).toBe(marido);
    expect(marido.conjuge).toBe(nora);

    // sem a reforma, o casal não namora
    expect(casaDe(nora)).toBeNull();
    expect(podeNamorar(marido)).toBe(false);
    namorar(marido);
    expect(marido.tarefa?.tipo).not.toBe('namorar');

    // a reforma: o Jones vai até a choupana e o marido ajuda
    Object.assign(mundo.inventario, { madeira: 250, obsidiana: 20 });
    evoluir('choupana');
    expect(mundo.jogador.tarefa?.tipo).toBe('evoluir');
    expect(rodar(150, () => estruturaDoTipo('choupana').nivel === 1)).toBe(true);
    expect(casaDe(nora)).toBe(estruturaDoTipo('choupana'));

    // o namoro e o neto
    const fasesAntes = mundo.agentes.filter(a => a.mae === mundo.esposa).map(a => a.tipo);
    expect(podeNamorar(marido)).toBe(true);
    namorar(marido);
    expect(rodar(60, () => nora.gravidez > 0)).toBe(true);
    expect(rodar(TEMPO_GRAVIDEZ + TEMPO_CUIDAR_BEBE + 5, () => mundo.agentes.some(a => a.pai === marido))).toBe(true);
    const neto = mundo.agentes.find(a => a.pai === marido);
    expect(neto.nome).toBe(`${marido.nome} Neto`);
    expect(neto.mae).toBe(nora);
    expect(neto.geracao).toBe(2);
    expect(mundo.agentes.filter(a => a.mae === mundo.esposa).map(a => a.tipo)).toEqual(fasesAntes);
  }, 60000);
});
