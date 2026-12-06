import { beforeEach, describe, expect, it } from 'vitest';
import { ILHA, ONDAS_ILHA } from '../config.js';
import { novoAgente } from '../agentes.js';
import { terraLivrePerto, podeFicar } from '../espaco.js';
import { dentroDaIlha, dentroDe, dentroDoContorno, ilhaDe, ilhaEm, ilhaPrincipal, pontoAreia, raioDe, raioIlha } from '../ilha.js';
import { mover } from '../movimento.js';
import { limparMundo, mundo } from '../mundo.js';

// ===================== Funções que recebem a ilha (plano 12, fase 1a) =====================
// Uma segunda ilha de teste, longe da principal, para provar que as funções não dependem do centro fixo
const DT = 1 / 60;
const OUTRA = { id: 'outra', tipo: 'teste', x: 1450, y: 250, raio: 90, ondas: ONDAS_ILHA };

beforeEach(() => {
  limparMundo();
  mundo.ilhas.push({ ...OUTRA });
});

describe('mundo.ilhas', () => {
  it('começa só com a principal, igual à ILHA', () => {
    limparMundo();
    expect(mundo.ilhas).toHaveLength(1);
    expect(ilhaPrincipal()).toMatchObject({ id: 'principal', x: ILHA.x, y: ILHA.y, raio: ILHA.raio });
  });
});

describe('raioDe e dentroDe', () => {
  it('os atalhos da principal dão o mesmo que as funções com a ilha', () => {
    for (const ang of [0, 1, 2.5, -2]) expect(raioIlha(ang)).toBe(raioDe(ilhaPrincipal(), ang));
    expect(dentroDaIlha(ILHA.x + 100, ILHA.y)).toBe(dentroDe(ilhaPrincipal(), ILHA.x + 100, ILHA.y));
  });
  it('mede a outra ilha a partir do centro dela', () => {
    const outra = mundo.ilhas[1];
    expect(dentroDe(outra, outra.x, outra.y)).toBe(true);
    expect(dentroDe(outra, outra.x + 200, outra.y)).toBe(false);
    expect(dentroDaIlha(outra.x, outra.y)).toBe(false);
  });
  it('as expansões só mexem na principal', () => {
    const outra = mundo.ilhas[1];
    const antes = raioDe(outra, 0),
      principalAntes = raioIlha(0);
    mundo.expansoes.push({ ang: 0, alt: 100, larg: 0.3 });
    expect(raioDe(outra, 0)).toBe(antes);
    expect(raioIlha(0)).toBeCloseTo(principalAntes + 100);
  });
});

// Plano 16: dentroDoContorno responde pelos limites do raio antes de calcular o contorno,
// e tem que dar exatamente o que a costa (raioDe) dá, com e sem expansões e margem
describe('dentroDoContorno', () => {
  it('dá o mesmo que comparar com o raio da costa, perto e longe dela', () => {
    mundo.expansoes.push({ ang: 0.5, alt: 120, larg: 0.18 }, { ang: 0.5, alt: 110, larg: 0.18 }, { ang: 3, alt: 40, larg: 0.18 });
    const extras = [{ ang: -1, alt: 80, larg: 0.18 }];
    for (const ilha of mundo.ilhas)
      for (let i = 0; i < 4000; i++) {
        const ang = (i * 2.399963) % (Math.PI * 2),
          d = (i % 100) * ilha.raio * 0.025,
          margem = (i % 3) * 10,
          ext = i % 2 ? extras : [];
        const x = ilha.x + Math.cos(ang) * d,
          y = ilha.y + Math.sin(ang) * d;
        const pelaCosta = Math.hypot(x - ilha.x, y - ilha.y) <= raioDe(ilha, Math.atan2(y - ilha.y, x - ilha.x), ext) - margem;
        expect(dentroDoContorno(ilha, x, y, margem, ext)).toBe(pelaCosta);
      }
  });
});

describe('ilhaEm', () => {
  it('acha a ilha do ponto, ou null no mar', () => {
    expect(ilhaEm(ILHA.x, ILHA.y).id).toBe('principal');
    expect(ilhaEm(OUTRA.x, OUTRA.y).id).toBe('outra');
    expect(ilhaEm(ILHA.x, ILHA.y + 700)).toBeNull();
  });
});

describe('agente em outra ilha', () => {
  it('novo agente nasce na principal', () => {
    expect(novoAgente('adulto', 0, 0).ilha).toBe('principal');
    expect(ilhaDe({})).toBe(ilhaPrincipal());
  });
  it('podeFicar usa a ilha pedida', () => {
    const outra = mundo.ilhas[1];
    expect(podeFicar(outra.x, outra.y, 10)).toBe(false); // sem ilha: a principal
    expect(podeFicar(outra.x, outra.y, 10, outra)).toBe(true);
  });
  it('anda na ilha dele e não sai dela', () => {
    const outra = mundo.ilhas[1];
    const a = novoAgente('adulto', outra.x, outra.y, { ilha: 'outra' });
    for (let t = 0; t < 3; t += DT) mover(a, 1, 0, DT); // empurra para a costa leste
    expect(dentroDe(outra, a.x, a.y, a.raio)).toBe(true);
    expect(a.x).toBeGreaterThan(outra.x + 30); // andou
  });
  it('pontoAreia e terraLivrePerto contornam a ilha pedida', () => {
    const outra = mundo.ilhas[1];
    const p = pontoAreia(0, outra);
    expect(dentroDe(outra, p.x, p.y)).toBe(true);
    const t = terraLivrePerto(outra.x + 300, outra.y, 0, outra);
    expect(t && dentroDe(outra, t.x, t.y)).toBe(true);
  });
});
