import { afterEach, describe, expect, it } from 'vitest';
import { dentroDe, ilhaDe } from '../ilha.js';
import { capacidadeDoEstoque, totalNoEstoque } from '../inventario.js';
import { criarGerador } from '../aleatorio.js';
import { criarMundo, passo } from '../jogo.js';
import { mundo } from '../mundo.js';
import { fecharConquista } from '../ui.js';
import { namorar } from '../familia.js';
import { DT, casarAMoca, jogadorAleatorio, plantadorDeCoqueiros, povoarIlha } from './ajudantes.js';

// ===================== Simulação headless =====================
// 5 minutos de jogo a 60 quadros por segundo, conferindo as invariantes a cada quadro.
// A partida usa a semente (criarMundo) e as jogadas do teste têm um gerador próprio com a
// mesma semente: a falha diz a semente e o segundo, para repetir.
const DURACAO = 5 * 60;
const SEMENTES = [1, 42, 2026];
// Cocos no começo da partida com a ponte, e de quanto em quanto tempo o Jones planta um coqueiro
const COCOS = 10;
const INTERVALO_COQUEIRO = 20;

afterEach(() => {
  mundo.dev = false;
});

// Devolve o primeiro problema encontrado no quadro, ou null
function violacao() {
  const pos = o => Number.isFinite(o.x) && Number.isFinite(o.y);
  for (const a of mundo.agentes) {
    if (!pos(a)) return `${a.nome ?? a.tipo} com posição inválida (${a.x}, ${a.y})`;
    if (!a.embarcado && !dentroDe(ilhaDe(a), a.x, a.y)) return `${a.nome ?? a.tipo} fora da ilha em (${a.x.toFixed(1)}, ${a.y.toFixed(1)})`;
  }
  for (const an of mundo.animais) {
    if (!pos(an)) return `animal ${an.especie} com posição inválida (${an.x}, ${an.y})`;
    if (!dentroDe(ilhaDe(an), an.x, an.y)) return `animal ${an.especie} fora da ilha em (${an.x.toFixed(1)}, ${an.y.toFixed(1)})`;
  }
  for (const s of mundo.estruturas) if (!pos(s)) return `construção ${s.tipo} com posição inválida (${s.x}, ${s.y})`;
  for (const c of mundo.cardumes) if (!pos(c)) return `cardume com posição inválida (${c.x}, ${c.y})`;
  for (const [r, q] of Object.entries(mundo.inventario)) {
    if (!Number.isFinite(q) || q < 0) return `inventário ${r} = ${q}`;
  }
  if (totalNoEstoque() > capacidadeDoEstoque()) return `estoque ${totalNoEstoque()} acima da capacidade ${capacidadeDoEstoque()}`;
  return null;
}

// Roda a partida; "jogada(t)" é chamada a cada quadro antes do passo
function simular(semente, jogada = () => {}) {
  for (let i = 0; i < DURACAO / DT; i++) {
    const t = i * DT;
    jogada(t);
    if (mundo.ui.conquista) fecharConquista(); // com o aviso aberto o jogo fica pausado
    passo(DT);
    const erro = violacao();
    if (erro) throw new Error(`semente ${semente}, ${t.toFixed(2)} s: ${erro}`);
  }
}

describe('simulação de 5 minutos', () => {
  // Sem família o Jones fica parado e só cardumes, árvores e vulcão se mexem: uma semente basta
  it('ilha nova, sem jogadas (semente 1)', () => {
    criarMundo(1);
    simular(1);
  }, 60000);

  // A ilha povoada sem a ponte é o cenário do retrato (retrato.lento.test.js); aqui ela vem com a ponte
  // Plano 12, fase 3: a Concha ligada pela ponte, a nora grávida e o filho casado chamando para
  // namorar de tempos em tempos (os netos nascem e crescem durante a partida)
  // Plano 18: com cocos, o Jones planta coqueiros na areia; eles crescem, a família corta e replanta
  it.each(SEMENTES)(
    'com a ponte, a nora, os netos e coqueiros, jogador aleatório (semente %i)',
    semente => {
      const aleatorio = criarGerador(semente); // jogadas do teste, separadas dos sorteios do jogo
      criarMundo(semente);
      povoarIlha(aleatorio);
      const marido = casarAMoca();
      marido.conjuge.gravidez = 10;
      mundo.inventario.coco = COCOS;
      mundo.comida.conheceCoco = true;
      expect(violacao()).toBeNull();
      const jogada = jogadorAleatorio(aleatorio);
      const plantar = plantadorDeCoqueiros(criarGerador(semente + 1), INTERVALO_COQUEIRO);
      let coqueirosNaPrincipal = 0;
      simular(semente, t => {
        // enquanto o Jones vai plantar, o jogador espera (um toque no meio cancelaria o plantio)
        if (mundo.jogador.tarefa?.tipo !== 'plantar') jogada(t);
        plantar(t);
        if (Math.round(t / DT) % 600 === 0) namorar(marido);
        coqueirosNaPrincipal = Math.max(coqueirosNaPrincipal, mundo.arvores.filter(a => a.tipo === 'coqueiro' && a.ilha === 'principal').length);
      });
      expect(mundo.agentes.filter(a => a.geracao === 2).length).toBeGreaterThan(0);
      expect(coqueirosNaPrincipal).toBeGreaterThan(0);
    },
    60000,
  );
});
