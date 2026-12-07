import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GANHO_DEV, acordarOVulcao, ganharDev, ligarAPonte } from '../atalhos.js';
import { anguloDe, ilhaEm, ilhaPorId, ilhaPrincipal } from '../ilha.js';
import { capacidadeDoEstoque } from '../inventario.js';
import { criarMundo, passo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { DT, jangadaEm } from './ajudantes.js';

// ===================== Atalhos do modo dev (plano 18) =====================
const vazio = () => Object.keys(mundo.inventario).forEach(r => (mundo.inventario[r] = 0));
const concha = () => ilhaPorId('concha');

beforeEach(() => {
  criarMundo(42);
  vazio();
  mundo.dev = true;
});
afterEach(() => {
  mundo.dev = false; // o modo dev sobrevive a criarMundo
});

describe('com o modo dev desligado', () => {
  beforeEach(() => {
    mundo.dev = false;
  });

  it('nenhum atalho muda o mundo', () => {
    ligarAPonte();
    acordarOVulcao();
    ganharDev('obsidiana');
    ganharDev('coco');
    passo(DT);
    expect(concha().ligadaA).toBeFalsy();
    expect(mundo.expansoes).toHaveLength(0);
    expect(mundo.vulcao.fase).toBe('calmo');
    expect(mundo.inventario.obsidiana).toBe(0);
    expect(mundo.inventario.coco).toBe(0);
    expect(mundo.comida.conheceCoco).toBeFalsy();
  });
});

describe('ligar a ponte', () => {
  it('aterra até a Concha virar parte da principal, sem gastar madeira', () => {
    ligarAPonte();
    expect(concha().ligadaA).toBe('principal');
    expect(mundo.expansoes.length).toBeGreaterThan(0);
    expect(mundo.inventario.madeira).toBe(0);
  });

  it('com a jangada no rumo, ela vai para o outro lado e a ponte liga', () => {
    const principal = ilhaPrincipal();
    const jangada = jangadaEm(principal, anguloDe(principal, concha().x, concha().y));
    ligarAPonte();
    expect(concha().ligadaA).toBe('principal');
    expect(ilhaEm(jangada.x, jangada.y)).toBeNull();
  });
});

describe('acordar o vulcão', () => {
  it('o vulcão calmo começa a fumegar no quadro seguinte', () => {
    acordarOVulcao();
    passo(DT);
    expect(mundo.vulcao.fase).toBe('fumegando');
  });
});

describe('ganhar recursos', () => {
  it('a obsidiana vem de 100 em 100', () => {
    ganharDev('obsidiana');
    expect(mundo.inventario.obsidiana).toBe(GANHO_DEV);
  });

  it('o coco também faz a família conhecer o coco', () => {
    ganharDev('coco');
    expect(mundo.inventario.coco).toBe(GANHO_DEV);
    expect(mundo.comida.conheceCoco).toBe(true);
  });

  it('não passa da capacidade do estoque', () => {
    mundo.inventario.madeira = capacidadeDoEstoque() - 10;
    ganharDev('obsidiana');
    expect(mundo.inventario.obsidiana).toBe(10);
  });
});
