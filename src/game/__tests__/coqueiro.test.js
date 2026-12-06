import { beforeEach, describe, expect, it } from 'vitest';
import { COQUEIRO, DISTANCIA_MIN_ARVORES, ILHAS, RECUO_GRAMA } from '../config.js';
import { cancelar, novoAgente } from '../agentes.js';
import { adulta, cocosDe, madeiraDe, novaArvore, tarefaSerrar } from '../arvores.js';
import { especieDoLugar, podeFicar } from '../espaco.js';
import { PRATOS, pratosDoCardapio } from '../fogueira.js';
import { dentroDe, ilhaPorId, ilhaPrincipal, naAreia, naGrama, pontoNaCosta } from '../ilha.js';
import { clicar, criarMundo, passo } from '../jogo.js';
import { mover } from '../movimento.js';
import { mundo } from '../mundo.js';
import { iniciarTarefa } from '../tarefas.js';
import { definirModo } from '../ui.js';
import { criarGerador } from '../aleatorio.js';
import { DT, FOLGA, povoarIlha, rodarAte } from './ajudantes.js';

// ===================== Coqueiro e coco (plano 12, fase 4) =====================
const principal = () => ilhaPrincipal();
// Um ponto da areia da principal, no ângulo dado, e um da grama
const naAreiaEm = ang => pontoNaCosta(principal(), ang, RECUO_GRAMA / 2);
const naGramaEm = ang => pontoNaCosta(principal(), ang, RECUO_GRAMA + 40);
// O Jones ou o filho anda até o lugar (perto, na mesma ilha) antes de plantar ou serrar
const ANDAR = 15;
// Tira a família do caminho: só o Jones age
function soOJones() {
  mundo.agentes = [mundo.jogador];
}

beforeEach(() => criarMundo(42));

describe('Ilha das Sementes', () => {
  it('nasce com os coqueiros adultos, só dentro dela, e eles não barram quem anda', () => {
    const ilha = ilhaPorId('sementes');
    const coqueiros = mundo.arvores.filter(t => t.ilha === 'sementes');
    expect(coqueiros).toHaveLength(ILHAS.sementes.arvores);
    for (const t of coqueiros) {
      expect(t.tipo).toBe('coqueiro');
      expect(adulta(t)).toBe(true);
      expect(dentroDe(ilha, t.x, t.y)).toBe(true);
      expect(podeFicar(t.x, t.y, 10, ilha)).toBe(true);
    }
  });

  it('a primeira visita acha cocos na praia, e a família passa a conhecer a cocada', () => {
    soOJones();
    expect(pratosDoCardapio()).not.toContain('cocada');
    const ilha = ilhaPorId('sementes');
    Object.assign(mundo.jogador, { x: ilha.x, y: ilha.y });
    passo(DT);
    expect(mundo.inventario.coco).toBe(COQUEIRO.achado);
    expect(mundo.comida.conheceCoco).toBe(true);
    expect(pratosDoCardapio()).toContain('cocada');
  });
});

describe('plantar', () => {
  beforeEach(soOJones);

  it('na areia vira coqueiro e gasta coco; na grama, pinheiro e semente', () => {
    expect(especieDoLugar(naAreiaEm(0))).toBe('coqueiro');
    expect(especieDoLugar(naGramaEm(0))).toBe('pinheiro');
    Object.assign(mundo.inventario, { coco: 2, sementes: 2 });

    definirModo('plantar');
    clicar(naAreiaEm(0.3));
    expect(rodarAte(() => mundo.inventario.coco === 1, ANDAR + FOLGA)).toBe(true);
    const coqueiro = mundo.arvores.at(-1);
    expect(coqueiro.tipo).toBe('coqueiro');
    expect(naAreia(coqueiro.x, coqueiro.y)).toBe(true);

    definirModo('plantar');
    clicar(naGramaEm(0.3));
    expect(rodarAte(() => mundo.inventario.sementes === 1, ANDAR + FOLGA)).toBe(true);
    expect(mundo.arvores.at(-1).tipo).toBe('pinheiro');
    expect(naGrama(mundo.arvores.at(-1).x, mundo.arvores.at(-1).y)).toBe(true);
  });

  it('sem coco, avisa no toque da areia', () => {
    Object.assign(mundo.inventario, { coco: 0, sementes: 3 });
    definirModo('plantar');
    clicar(naAreiaEm(1));
    expect(mundo.textos.at(-1).msg).toBe('Sem cocos');
    expect(mundo.jogador.tarefa).toBeFalsy();
  });

  it('o modo plantar abre só com coco', () => {
    Object.assign(mundo.inventario, { coco: 1, sementes: 0 });
    definirModo('plantar');
    expect(mundo.ui.modo.tipo).toBe('plantar');
  });
});

describe('coqueiros na praia', () => {
  it('uma fileira de coqueiros na areia toda não prende quem contorna a ilha', () => {
    soOJones();
    for (let ang = 0; ang < Math.PI * 2; ang += 0.12) {
      const p = naAreiaEm(ang);
      if (mundo.arvores.some(t => Math.hypot(t.x - p.x, t.y - p.y) < DISTANCIA_MIN_ARVORES)) continue;
      mundo.arvores.push(novaArvore(p.x, p.y, true, 'coqueiro'));
    }
    const a = novoAgente('adulto', naAreiaEm(0).x, naAreiaEm(0).y, { raio: 10, velocidade: 160 });
    // anda pela areia, de ponto em ponto, até dar a volta
    for (let ang = 0.3; ang <= Math.PI * 2; ang += 0.3) {
      const alvo = naAreiaEm(ang);
      for (let t = 0; t < 4 && Math.hypot(alvo.x - a.x, alvo.y - a.y) > 6; t += DT) mover(a, alvo.x - a.x, alvo.y - a.y, DT);
      expect(Math.hypot(alvo.x - a.x, alvo.y - a.y), `preso perto do ângulo ${ang.toFixed(1)}`).toBeLessThanOrEqual(6);
    }
  });
});

describe('cortar o coqueiro', () => {
  it('dá madeira e cocos, e quem cortou replanta um coco na areia', () => {
    const filho = mundo.agentes.find(a => a.tipo === 'adulto') ?? novoAgente('adulto', 0, 0, { raio: 10, velocidade: 160, plantarProximo: false });
    if (!mundo.agentes.includes(filho)) mundo.agentes.push(filho);
    mundo.agentes = [mundo.jogador, filho];
    const p = naAreiaEm(2);
    const coqueiro = novaArvore(p.x, p.y, true, 'coqueiro');
    mundo.arvores.push(coqueiro);
    Object.assign(filho, { x: p.x + 20, y: p.y, ilha: 'principal' });
    mundo.inventario.coco = COQUEIRO.reserva + 2;
    // só o corte de árvores: senão o adulto vai primeiro coletar nos montes ou caçar
    Object.assign(mundo.pausas, { carne: true, peixe: true, pedra: true, tijolo: true, obsidiana: true });
    const antes = { madeira: mundo.inventario.madeira, coco: mundo.inventario.coco };

    iniciarTarefa(filho, tarefaSerrar(coqueiro));
    expect(rodarAte(() => !mundo.arvores.includes(coqueiro), ANDAR + COQUEIRO.serrar + FOLGA)).toBe(true);
    expect(mundo.inventario.madeira - antes.madeira).toBe(madeiraDe(coqueiro));
    expect(mundo.inventario.coco - antes.coco).toBe(cocosDe(coqueiro));
    expect(rodarAte(() => filho.tarefa?.tipo === 'plantar', FOLGA)).toBe(true);
    expect(filho.tarefa.especie).toBe('coqueiro');
    expect(naAreia(filho.tarefa.x, filho.tarefa.y)).toBe(true);
  });
});

describe('cocada', () => {
  it('a família pede cocada depois de conhecer o coco', () => {
    expect(PRATOS.cocada.recurso).toBe('coco');
    povoarIlha(criarGerador(1)); // com a fogueira e a família, que já conhece a comida
    mundo.comida.conheceCoco = true;
    const pedidos = [];
    // ninguém cozinha aqui: cada pedido é anotado e desfeito na hora, e o próximo vem logo
    for (let i = 0; i < 30 && !pedidos.includes('cocada'); i++) {
      mundo.comida.espera = 0;
      passo(DT);
      for (const p of mundo.comida.pedidos) {
        pedidos.push(p.prato);
        cancelar(p.quem);
      }
      mundo.comida.pedidos = [];
    }
    expect(pedidos).toContain('cocada');
    expect(pedidos.length).toBeGreaterThan(1);
  });
});
