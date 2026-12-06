import { describe, expect, it } from 'vitest';
import { FIM_DO_RASO, ILHAS, MUNDO } from '../config.js';
import { expansaoPara, motivoNaoAterrar } from '../expansao.js';
import { dentroDasPedras, dentroDe, ilhaPorId, ilhaPrincipal, noMarProfundo, pontoNaCosta, podeNavegar, raioDe } from '../ilha.js';
import { desembarcar, embarcar, ilhaDaJangada, podeDesembarcar, prepararJangada, rumoPara } from '../jangada.js';
import { clicar, criarMundo } from '../jogo.js';
import { mover } from '../movimento.js';
import { mundo } from '../mundo.js';
import { DT } from './ajudantes.js';

// ===================== Arquipélago (plano 12, fase 1b) =====================
const SEMENTES = [1, 42, 2026, 7, 99];
const RAIO_JANGADA = 22;

// Maior raio da costa (as ondas mudam o raio com o ângulo)
function raioMaximo(ilha) {
  let max = 0;
  for (let i = 0; i < 360; i++) max = Math.max(max, raioDe(ilha, (i / 360) * Math.PI * 2));
  return max;
}
// Até onde a ilha ocupa: a costa ou, se tiver, o anel de pedras
const alcance = ilha => Math.max(raioMaximo(ilha), ilha.pedras ? ilha.pedras.raio + ilha.pedras.espessura : 0);
const angulo = (de, para) => Math.atan2(para.y - de.y, para.x - de.x);
// Ponto do mar logo na frente da costa da ilha, na direção do ângulo
const naFrente = (ilha, ang, fora = 45) => pontoNaCosta(ilha, ang, -fora);

// Busca em largura numa grade: dá para ir de "de" até "para" sem sair do mar navegável?
// comProfundo: a jangada nível 4+ também entra no mar profundo; nivel: o da jangada (recifes)
const PASSO = 12;
function caminhoPeloMar(de, para, comProfundo = false, nivel = 0) {
  const livre = (x, y) => podeNavegar(x, y, RAIO_JANGADA, nivel) && (comProfundo || !noMarProfundo(x, y, RAIO_JANGADA));
  const cel = p => [Math.round(p.x / PASSO), Math.round(p.y / PASSO)];
  const [fx, fy] = cel(para);
  const n = Math.ceil(MUNDO.w / PASSO) + 1;
  const visto = new Uint8Array(n * n);
  const fila = [cel(de)];
  visto[fila[0][1] * n + fila[0][0]] = 1;
  while (fila.length) {
    const [cx, cy] = fila.pop();
    if (Math.abs(cx - fx) <= 1 && Math.abs(cy - fy) <= 1) return true;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = cx + dx,
        y = cy + dy;
      if (x < 0 || y < 0 || x >= n || y >= n || visto[y * n + x]) continue;
      visto[y * n + x] = 1;
      if (livre(x * PASSO, y * PASSO)) fila.push([x, y]);
    }
  }
  return false;
}
// Na praia do Fogo, por dentro do anel, na direção da abertura
function praiaDoFogo() {
  const fogo = ilhaPorId('fogo');
  return naFrente(fogo, fogo.pedras.abertura, 20);
}

describe('geração das ilhas', () => {
  it('a mesma semente gera as mesmas ilhas, e outra semente gera outras', () => {
    criarMundo(42);
    const antes = JSON.stringify(mundo.ilhas);
    criarMundo(42);
    expect(JSON.stringify(mundo.ilhas)).toBe(antes);
    criarMundo(43);
    expect(JSON.stringify(mundo.ilhas)).not.toBe(antes);
  });

  it.each(SEMENTES)('cinco ilhas, dentro do mapa e sem encostar uma na outra (semente %i)', semente => {
    criarMundo(semente);
    expect(mundo.ilhas.map(i => i.id)).toEqual(['principal', 'fogo', 'concha', 'sementes', 'tesouro']);
    for (const ilha of mundo.ilhas) {
      const r = alcance(ilha) + FIM_DO_RASO;
      expect(ilha.x - r).toBeGreaterThan(0);
      expect(ilha.y + r).toBeLessThan(MUNDO.h);
    }
    for (let i = 0; i < mundo.ilhas.length; i++)
      for (let j = i + 1; j < mundo.ilhas.length; j++) {
        const a = mundo.ilhas[i],
          b = mundo.ilhas[j];
        // nem o raso (ou o anel de pedras) de uma encosta no da outra
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(alcance(a) + alcance(b) + 2 * FIM_DO_RASO);
      }
  });

  it.each(SEMENTES)('as ilhas novas têm todas as árvores, e só dentro delas (semente %i)', semente => {
    criarMundo(semente);
    for (const id of ['fogo', 'concha']) {
      const arvores = mundo.arvores.filter(t => t.ilha === id);
      expect(arvores).toHaveLength(ILHAS[id].arvores);
      for (const t of arvores) expect(dentroDe(ilhaPorId(id), t.x, t.y)).toBe(true);
    }
  });

  it('nenhum cardume fica em cima de uma ilha ou das pedras', () => {
    for (const semente of SEMENTES) {
      criarMundo(semente);
      for (const c of mundo.cardumes) {
        expect(mundo.ilhas.some(i => dentroDe(i, c.x, c.y, -c.raio))).toBe(false);
        expect(dentroDasPedras(c.x, c.y)).toBe(false);
      }
    }
  });
});

describe('caminhos pelo mar', () => {
  it.each(SEMENTES)('da principal ao Fogo sem mar profundo, só pela abertura das pedras (semente %i)', semente => {
    criarMundo(semente);
    const fogo = ilhaPorId('fogo');
    const saida = naFrente(ilhaPrincipal(), angulo(ilhaPrincipal(), fogo));
    expect(caminhoPeloMar(saida, praiaDoFogo())).toBe(true);
    fogo.pedras.largura = 0; // anel fechado
    expect(caminhoPeloMar(saida, praiaDoFogo())).toBe(false);
  });

  it.each(SEMENTES)('até as Sementes sem mar profundo, e o Tesouro só passando o recife (semente %i)', semente => {
    criarMundo(semente);
    const principal = ilhaPrincipal();
    for (const id of ['sementes', 'tesouro']) {
      const ilha = ilhaPorId(id);
      const saida = naFrente(principal, angulo(principal, ilha));
      const chegada = naFrente(ilha, angulo(ilha, principal), 25);
      if (id === 'sementes') expect(caminhoPeloMar(saida, chegada)).toBe(true);
      else {
        expect(caminhoPeloMar(saida, chegada, false, 2)).toBe(false); // o recife fecha
        expect(caminhoPeloMar(saida, chegada, false, 3)).toBe(true); // o bote de tábuas passa
      }
    }
  });

  it.each(SEMENTES)('até a Concha, só pelo mar profundo (semente %i)', semente => {
    criarMundo(semente);
    const concha = ilhaPorId('concha');
    const saida = naFrente(ilhaPrincipal(), angulo(ilhaPrincipal(), concha));
    const chegada = naFrente(concha, angulo(concha, ilhaPrincipal()));
    expect(caminhoPeloMar(saida, chegada)).toBe(false);
    expect(caminhoPeloMar(saida, chegada, true)).toBe(true);
  });
});

describe('aterro', () => {
  it.each(SEMENTES)('não chega às pedras do Fogo (semente %i)', semente => {
    criarMundo(semente);
    const principal = ilhaPrincipal();
    const ang = angulo(principal, ilhaPorId('fogo'));
    let motivo = null;
    // aterra sempre no mesmo rumo, até não dar mais
    for (let i = 0; i < 30 && !motivo; i++) {
      const p = naFrente(principal, ang, 60);
      const nova = expansaoPara(p);
      if (!nova) motivo = motivoNaoAterrar(p);
      else mundo.expansoes.push(nova);
    }
    expect(motivo).toBe('Pedras grandes demais para aterrar aqui');
    for (let i = -20; i <= 20; i++) {
      const p = pontoNaCosta(principal, ang + i * 0.02);
      expect(dentroDasPedras(p.x, p.y)).toBe(false);
    }
  });
});

describe('aterro e recife', () => {
  it.each(SEMENTES)('não chega ao recife do Tesouro (semente %i)', semente => {
    criarMundo(semente);
    const principal = ilhaPrincipal();
    const ang = angulo(principal, ilhaPorId('tesouro'));
    let motivo = null;
    for (let i = 0; i < 30 && !motivo; i++) {
      const p = naFrente(principal, ang, 60);
      const nova = expansaoPara(p);
      if (!nova) motivo = motivoNaoAterrar(p);
      else mundo.expansoes.push(nova);
    }
    expect(motivo).toBe('Pedras grandes demais para aterrar aqui');
  });
});

// Leva a jangada do nível dado da principal até a ilha, mirando na praia dela; devolve a jangada
function navegarAte(ilha, nivel, segundos = 60) {
  const principal = ilhaPrincipal();
  const largada = naFrente(principal, angulo(principal, ilha), 30);
  const est = { tipo: 'jangada', x: largada.x, y: largada.y, raio: RAIO_JANGADA, nivel, empurrar: 1 };
  prepararJangada(est);
  mundo.estruturas.push(est);
  embarcar(mundo.jogador, est);
  const alvo = naFrente(ilha, angulo(ilha, principal), 20);
  for (let t = 0; t < segundos && !(ilhaDaJangada(est) === ilha && podeDesembarcar(est)); t += DT) rumoPara(est, alvo, DT);
  return est;
}

describe('jangada e desembarque', () => {
  it('tocar numa árvore de outra ilha não serra: avisa para ir de jangada', () => {
    criarMundo(1);
    const arvore = mundo.arvores.find(t => t.ilha === 'fogo');
    clicar({ x: arvore.x, y: arvore.y });
    expect(mundo.jogador.tarefa).toBeNull();
    expect(mundo.textos.at(-1).msg).toBe('Vá de jangada até lá');
  });

  it.each(SEMENTES)('a jangada 2 para no recife do Tesouro; a 3 passa e o Jones desembarca (semente %i)', semente => {
    criarMundo(semente);
    const tesouro = ilhaPorId('tesouro');
    const barrada = navegarAte(tesouro, 2);
    expect(podeDesembarcar(barrada)).toBe(false);
    expect(Math.hypot(barrada.x - tesouro.x, barrada.y - tesouro.y)).toBeGreaterThan(tesouro.pedras.raio);

    criarMundo(semente);
    const est = navegarAte(ilhaPorId('tesouro'), 3);
    expect(ilhaDaJangada(est).id).toBe('tesouro');
    expect(podeDesembarcar(est)).toBe(true);
    desembarcar();
    expect(mundo.jogador.ilha).toBe('tesouro');
  });

  it.each(SEMENTES)('a jangada 1 chega às Sementes e o Jones desembarca (semente %i)', semente => {
    criarMundo(semente);
    const est = navegarAte(ilhaPorId('sementes'), 1);
    expect(ilhaDaJangada(est).id).toBe('sementes');
    expect(podeDesembarcar(est)).toBe(true);
    desembarcar();
    expect(mundo.jogador.ilha).toBe('sementes');
  });

  it.each(SEMENTES)('o Jones vai de jangada até o Fogo, desembarca e anda lá (semente %i)', semente => {
    criarMundo(semente);
    const principal = ilhaPrincipal(),
      fogo = ilhaPorId('fogo');
    const largada = naFrente(principal, angulo(principal, fogo), 30);
    const est = { tipo: 'jangada', x: largada.x, y: largada.y, raio: RAIO_JANGADA, nivel: 2, empurrar: 1 };
    prepararJangada(est);
    mundo.estruturas.push(est);
    const { jogador } = mundo;
    embarcar(jogador, est);
    const alvo = praiaDoFogo();
    for (let t = 0; t < 90 && !(ilhaDaJangada(est) === fogo && podeDesembarcar(est)); t += DT) rumoPara(est, alvo, DT);
    expect(ilhaDaJangada(est)).toBe(fogo);
    expect(podeDesembarcar(est)).toBe(true);
    desembarcar();
    expect(jogador.embarcado).toBeNull();
    expect(jogador.ilha).toBe('fogo');
    expect(dentroDe(fogo, jogador.x, jogador.y)).toBe(true);
    // anda até o outro lado da ilha sem sair dela
    for (let t = 0; t < 4; t += DT) mover(jogador, fogo.x - jogador.x + 0.01, fogo.y - jogador.y, DT);
    expect(dentroDe(fogo, jogador.x, jogador.y, jogador.raio)).toBe(true);
  });
});
