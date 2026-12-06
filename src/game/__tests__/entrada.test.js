import { beforeEach, describe, expect, it } from 'vitest';
import { ILHA } from '../config.js';
import { mostrandoColisao } from '../dev.js';
import { clicar, criarMundo, teclaPressionada, teclaSolta } from '../jogo.js';
import { mundo } from '../mundo.js';
import { colocarConstrucao } from './ajudantes.js';

// ===================== Entrada: teclado e toque =====================
beforeEach(() => {
  criarMundo(1);
  mundo.arvores = [];
});

describe('atalhos do teclado', () => {
  it('P liga e desliga o modo plantar (com sementes)', () => {
    mundo.inventario.sementes = 1;
    teclaPressionada('P');
    expect(mundo.ui.modo.tipo).toBe('plantar');
    teclaPressionada('p');
    expect(mundo.ui.modo.tipo).toBe(null);
  });

  it('C recolhe e mostra as cartas', () => {
    teclaPressionada('c');
    expect(mundo.ui.cartasAbertas).toBe(false);
    teclaPressionada('c');
    expect(mundo.ui.cartasAbertas).toBe(true);
  });

  it('Esc desliga o modo e fecha o painel', () => {
    mundo.inventario.sementes = 1;
    teclaPressionada('p');
    teclaPressionada('Escape');
    expect(mundo.ui.modo.tipo).toBe(null);
    expect(mundo.ui.painel).toBe(null);
  });

  it('Espaço em terra volta a câmera para o Jones', () => {
    mundo.visao = { x: 10, y: 10 };
    teclaPressionada(' ');
    expect(mundo.visao).toBe(null);
  });

  it('as outras teclas ficam em mundo.teclas', () => {
    teclaPressionada('ArrowLeft');
    expect(mundo.teclas.arrowleft).toBe(true);
    teclaSolta('ArrowLeft');
    expect(mundo.teclas.arrowleft).toBe(false);
  });

  it('com o aviso de construção aberto, só Enter/Esc/Espaço fecham e nada mais acontece', () => {
    mundo.ui.conquista = { construcao: 'totem' };
    teclaPressionada('c');
    expect(mundo.ui.cartasAbertas).toBe(true);
    teclaPressionada('Enter');
    expect(mundo.ui.conquista).toBe(null);
  });
});

describe('modo dev: círculos de colisão', () => {
  beforeEach(() => {
    mundo.dev = false;
    mundo.devColisao = false;
  });

  it('K só liga com o modo dev ligado', () => {
    teclaPressionada('k');
    expect(mundo.devColisao).toBe(false);
    mundo.dev = true;
    teclaPressionada('K');
    expect(mostrandoColisao()).toBe(true);
    teclaPressionada('k');
    expect(mostrandoColisao()).toBe(false);
  });

  it('desligar o modo dev apaga os círculos, e religar traz de volta', () => {
    mundo.dev = true;
    teclaPressionada('k');
    mundo.dev = false;
    expect(mostrandoColisao()).toBe(false);
    mundo.dev = true;
    expect(mostrandoColisao()).toBe(true);
    mundo.dev = false;
  });
});

describe('toque', () => {
  it('na construção abre o painel dela (totem, fogueira) ou o genérico', () => {
    const totem = colocarConstrucao('totem', ILHA.x - 120, ILHA.y);
    clicar({ x: totem.x, y: totem.y });
    expect(mundo.ui.painel).toEqual({ tipo: 'totem', alvo: totem });
    const moinho = colocarConstrucao('moinho', ILHA.x + 120, ILHA.y);
    clicar({ x: moinho.x, y: moinho.y });
    expect(mundo.ui.painel).toEqual({ tipo: 'estrutura', alvo: moinho });
  });

  it('no chão fecha o painel e manda o Jones até lá', () => {
    const totem = colocarConstrucao('totem', ILHA.x - 120, ILHA.y);
    clicar({ x: totem.x, y: totem.y });
    const p = { x: ILHA.x + 60, y: ILHA.y + 60 };
    clicar(p);
    expect(mundo.ui.painel).toBe(null);
    expect(mundo.jogador.destino).toEqual(p);
  });

  it('no modo plantar inicia a tarefa de plantar no ponto', () => {
    mundo.inventario.sementes = 1;
    teclaPressionada('p');
    const p = { x: ILHA.x + 80, y: ILHA.y };
    clicar(p);
    expect(mundo.jogador.tarefa).toMatchObject({ tipo: 'plantar', x: p.x, y: p.y });
  });
});
