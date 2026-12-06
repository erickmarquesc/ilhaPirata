import { beforeEach, describe, expect, it } from 'vitest';
import { criarGerador } from '../aleatorio.js';
import { NOME_MOCA, TEMPO_NAMORAR } from '../config.js';
import { CONSTRUCOES } from '../construcoes.js';
import { casaDe } from '../cabana.js';
import { estruturaDoTipo } from '../estruturas.js';
import { namorar, podeNamorar } from '../familia.js';
import { criarMundo } from '../jogo.js';
import { PEDIDOS_DA_MOCA, entregarPedido, faseDaMoca, moca, pedidoAtual, responderPedidoDeCasamento } from '../moca.js';
import { mundo } from '../mundo.js';
import { evoluir } from '../obras.js';
import { DT, FOLGA, aterrarAteAConcha, casarAMoca, povoarIlha, rodarAte, rodarPor } from './ajudantes.js';

// ===================== A moça da Ilha da Concha (plano 12, fase 3) =====================
// Quem anda até a choupana (o Jones ou o casal) chega nisso, com folga
const ANDAR = 20;
const filhosAdultos = () => mundo.agentes.filter(a => a.tipo === 'adulto' && (a.geracao ?? 1) === 1);
// O Jones aparece ao lado dela (como se tivesse chegado de jangada) e volta para casa
function visitar() {
  const m = moca(),
    { x, y } = mundo.jogador;
  Object.assign(mundo.jogador, { x: m.x + 30, y: m.y });
  rodarPor(0.1);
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
    rodarPor(10);
    expect(Math.hypot(m.x - estruturaDoTipo('choupana').x, m.y - estruturaDoTipo('choupana').y)).toBeLessThan(90);
  });

  it('antes da ponte, a visita só traz o pedido da ponte: nenhum pedido aparece', () => {
    visitar();
    expect(faseDaMoca()).toBe('esperandoPonte');
    expect(mundo.ui.painel?.tipo).toBe('moca');
    rodarPor(5);
    expect(pedidoAtual()).toBeNull();
  });

  it('com a ponte, escolhe o filho adulto mais velho e faz os 3 pedidos', () => {
    visitar();
    aterrarAteAConcha();
    rodarPor(0.1);
    expect(faseDaMoca()).toBe('pedidos');
    expect(mundo.moca.filho).toBe(filhosAdultos()[0]);
    expect(pedidoAtual()).toBe(PEDIDOS_DA_MOCA[0]);
    entregarTudo();
    expect(faseDaMoca()).toBe('aguardandoPai');
  });

  it('o pai recusa: ela escolhe outro filho (nunca um recusado) e os pedidos recomeçam', () => {
    visitar();
    aterrarAteAConcha();
    rodarPor(0.1);
    const [primeiro, segundo] = filhosAdultos();
    entregarTudo();
    responderPedidoDeCasamento(false);
    rodarPor(0.1);
    expect(faseDaMoca()).toBe('pedidos');
    expect(mundo.moca.filho).toBe(segundo);
    expect(mundo.moca.pedido).toBe(0);
    entregarTudo();
    responderPedidoDeCasamento(false);
    rodarPor(0.1);
    // sem mais solteiros que ela possa escolher: espera o próximo filho virar adulto
    expect(faseDaMoca()).toBe('escolhendo');
    expect(mundo.moca.recusados).toEqual([primeiro, segundo]);
  });
});

describe('o casal novo e os netos', () => {
  it('casar faz a nora e o marido serem cônjuges', () => {
    const marido = casarAMoca({ reformada: false });
    const nora = moca();
    expect(marido).toBe(filhosAdultos()[0]);
    expect(nora.tipo).toBe('nora');
    expect(nora.conjuge).toBe(marido);
    expect(marido.conjuge).toBe(nora);
  });

  it('sem a reforma da choupana o casal não namora', () => {
    const marido = casarAMoca({ reformada: false });
    expect(casaDe(moca())).toBeNull();
    expect(podeNamorar(marido)).toBe(false);
    namorar(marido);
    expect(marido.tarefa?.tipo).not.toBe('namorar');
  });

  it('a reforma da choupana, com o marido ajudando, dá casa ao casal', () => {
    const marido = casarAMoca({ reformada: false });
    const nora = moca();
    mundo.agentes = [mundo.jogador, marido, nora]; // só quem faz a obra: o resto da família não muda nada
    Object.assign(mundo.inventario, CONSTRUCOES.choupana.custo);
    evoluir('choupana');
    expect(mundo.jogador.tarefa?.tipo).toBe('evoluir');
    // a obra não depende da precisão do movimento: passo de 1/20 s
    const reformada = () => estruturaDoTipo('choupana').nivel === 1;
    expect(rodarAte(reformada, ANDAR + CONSTRUCOES.choupana.tempo + FOLGA, { dt: 1 / 20 })).toBe(true);
    expect(casaDe(nora)).toBe(estruturaDoTipo('choupana'));
    expect(podeNamorar(marido)).toBe(true);
  });

  it('com a casa, o namoro do casal deixa a nora grávida', () => {
    const marido = casarAMoca();
    const nora = moca();
    mundo.agentes = [mundo.jogador, marido, nora];
    namorar(marido);
    expect(rodarAte(() => nora.gravidez > 0, ANDAR + TEMPO_NAMORAR + FOLGA)).toBe(true);
  });

  it('o neto nasce com o nome do pai e não faz os filhos do Jones crescerem', () => {
    const marido = casarAMoca();
    const nora = moca();
    const fasesAntes = mundo.agentes.filter(a => a.mae === mundo.esposa).map(a => a.tipo);
    nora.gravidez = DT; // no fim da gravidez
    expect(rodarAte(() => nora.cuidado > 0, FOLGA)).toBe(true);
    expect(mundo.agentes.filter(a => a.mae === mundo.esposa).map(a => a.tipo)).toEqual(fasesAntes);
    nora.cuidado = DT; // no fim do cuidado com o bebê, ele vira criança
    expect(rodarAte(() => mundo.agentes.some(a => a.pai === marido), FOLGA)).toBe(true);
    const neto = mundo.agentes.find(a => a.pai === marido);
    expect(neto.nome).toBe(`${marido.nome} Neto`);
    expect(neto.mae).toBe(nora);
    expect(neto.geracao).toBe(2);
  });
});
