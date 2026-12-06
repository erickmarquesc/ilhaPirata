import { beforeEach, describe, expect, it } from 'vitest';
import { TEMPO_CHUVA } from '../config.js';
import { novoAgente } from '../agentes.js';
import { atualizarChuva, chovendo, comecarChuva } from '../chuva.js';
import { atualizarFamiliar } from '../familia.js';
import { ilhaPrincipal } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { FOLGA, colocarConstrucao, rodarAte, rodarPor } from './ajudantes.js';

// ===================== Chuva (plano 16) =====================
beforeEach(() => criarMundo(1));

describe('chuva', () => {
  it('pedida, a chuva dura TEMPO_CHUVA e para com um aviso', () => {
    comecarChuva();
    rodarPor(TEMPO_CHUVA - FOLGA, { dt: 1, quadro: atualizarChuva });
    expect(chovendo()).toBe(true);
    rodarPor(2 * FOLGA, { dt: 1, quadro: atualizarChuva });
    expect(chovendo()).toBe(false);
    expect(mundo.textos.at(-1).msg).toBe('A chuva parou');
  });

  it('na chuva, o filho larga o que faz e se abriga na cabana', () => {
    const p = ilhaPrincipal();
    const cabana = colocarConstrucao('cabana', p.x, p.y);
    const filho = novoAgente('adulto', p.x + 120, p.y, { nome: 'Filho', raio: 10, velocidade: 160 });
    mundo.agentes = [mundo.jogador, filho];
    filho.destino = { x: p.x + 200, y: p.y }; // ia para outro lado
    comecarChuva();
    const ANDAR = 5; // da posição dele até a porta da cabana
    expect(rodarAte(() => filho.dentro === cabana, ANDAR, { quadro: dt => atualizarFamiliar(filho, dt) })).toBe(true);
  });
});
