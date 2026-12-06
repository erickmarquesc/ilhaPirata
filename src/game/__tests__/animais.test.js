import { beforeEach, describe, expect, it } from 'vitest';
import { TEMPO_CRESCER_ANIMAL, TEMPO_CRIA_ANIMAL } from '../config.js';
import { TAREFAS_DOS_ANIMAIS, atualizarAnimais, cacavel, novoAnimal, qtdEspecie, tarefaCacar } from '../animais.js';
import { carneDe } from '../estruturas.js';
import { ilhaPrincipal } from '../ilha.js';
import { criarMundo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { FOLGA, rodarAte, rodarPor } from './ajudantes.js';

// ===================== Animais (plano 16) =====================
const ESPECIE = 'galinha';
beforeEach(() => {
  criarMundo(1);
  mundo.animais = [];
  mundo.inventario.carne = 0;
});
// Animal da espécie perto do centro da principal; reprodutor = enviado pelos deuses
function animal(sexo, reprodutor) {
  const p = ilhaPrincipal();
  const an = novoAnimal(ESPECIE, sexo, p.x + 20 * mundo.animais.length, p.y, reprodutor);
  mundo.animais.push(an);
  return an;
}
const viver = (segundos, ate = () => false) => rodarAte(ate, segundos, { dt: 0.5, quadro: atualizarAnimais });

describe('animais', () => {
  it('o casal enviado pelos deuses tem um filhote a cada TEMPO_CRIA_ANIMAL', () => {
    animal('f', true);
    animal('m', true);
    viver(TEMPO_CRIA_ANIMAL - FOLGA);
    expect(qtdEspecie(ESPECIE)).toBe(2);
    expect(viver(2 * FOLGA, () => qtdEspecie(ESPECIE) === 3)).toBe(true);
    expect(mundo.animais.at(-1).reprodutor).toBe(false);
  });

  it('sem o casal completo não nasce filhote', () => {
    animal('f', true);
    viver(TEMPO_CRIA_ANIMAL + FOLGA);
    expect(qtdEspecie(ESPECIE)).toBe(1);
  });

  it('o animal enviado pelos deuses nunca é caçável', () => {
    expect(cacavel(animal('f', true))).toBe(false);
  });

  it('o filhote só é caçável depois de adulto (TEMPO_CRESCER_ANIMAL)', () => {
    const filhote = animal('m', false);
    expect(cacavel(filhote)).toBe(false);
    rodarPor(TEMPO_CRESCER_ANIMAL + FOLGA, { dt: 0.5, quadro: atualizarAnimais });
    expect(cacavel(filhote)).toBe(true);
  });

  it('caçar dá a carne da espécie e o animal sai do mapa', () => {
    const an = animal('m', false);
    TAREFAS_DOS_ANIMAIS.cacar.concluir(mundo.jogador, tarefaCacar(an));
    expect(mundo.inventario.carne).toBe(carneDe(ESPECIE));
    expect(mundo.animais).not.toContain(an);
  });
});
