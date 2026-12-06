import {
  ARVORES_POR_CHUVA,
  COQUEIRO,
  FATOR_ARVORE_CHUVA,
  MADEIRA_POR_ARVORE,
  SEMENTES_POR_ARVORE,
  TEMPO_CRESCER,
  TEMPO_PLANTAR,
  TEMPO_PLANTAR_CRIANCA,
  TEMPO_SERRAR,
} from './config.js';
import { entre, sortear } from './aleatorio.js';
import { faz } from './agentes.js';
import { ritmoDasPlantas } from './chuva.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { motivoNaoPlantar, podePlantarEm } from './espaco.js';
import { dentroDe, ilhaPrincipal, raioIlha } from './ilha.js';
import { ganhar, ritmoDasFerramentas } from './inventario.js';
import { mundo } from './mundo.js';

// ===================== Árvores =====================
// Cada tipo: tempo para crescer e para serrar (s), e o que dá ao ser cortado.
//   pinheiro: o comum | chuva: nasce quando chove e vale FATOR_ARVORE_CHUVA vezes o pinheiro
//   coqueiro: na areia, dá cocos; passavel: não barra quem anda (as rotas contornam pela areia)
const F = FATOR_ARVORE_CHUVA;
export const TIPOS_DE_ARVORE = {
  pinheiro: { crescer: TEMPO_CRESCER, serrar: TEMPO_SERRAR, madeira: MADEIRA_POR_ARVORE, sementes: SEMENTES_POR_ARVORE },
  chuva: { crescer: TEMPO_CRESCER * F, serrar: TEMPO_SERRAR * F, madeira: MADEIRA_POR_ARVORE * F, sementes: SEMENTES_POR_ARVORE * F },
  coqueiro: { crescer: COQUEIRO.crescer, serrar: COQUEIRO.serrar, madeira: COQUEIRO.madeira, sementes: 0, cocos: COQUEIRO.cocos, passavel: true },
};
// O que se gasta para plantar cada espécie, e o aviso quando acaba
export const MUDA_DE = { pinheiro: 'sementes', coqueiro: 'coco' };
const SEM_MUDA = { pinheiro: 'Sem sementes', coqueiro: 'Sem cocos' };
// Por que não dá para plantar a espécie no ponto (contando a muda no estoque), ou null
export function motivoParaPlantar(p, especie = 'pinheiro') {
  return mundo.inventario[MUDA_DE[especie]] > 0 ? motivoNaoPlantar(p, especie) : SEM_MUDA[especie];
}
// ilha: id da ilha onde nasce (plantar e a chuva só acontecem na principal)
export function novaArvore(x, y, adulta, tipo = 'pinheiro', ilha = ilhaPrincipal().id) {
  const t = { x, y, tipo, ilha, raio: entre(14, 20), idade: 0 };
  if (TIPOS_DE_ARVORE[tipo].passavel) t.passavel = true;
  if (adulta) t.idade = tempoCrescer(t);
  return t;
}
const tipoDe = t => TIPOS_DE_ARVORE[t.tipo];
export function tempoCrescer(t) {
  return tipoDe(t).crescer;
}
export function tempoSerrar(t) {
  return tipoDe(t).serrar;
}
export function madeiraDe(t) {
  return tipoDe(t).madeira;
}
export function sementesDe(t) {
  return tipoDe(t).sementes;
}
export function cocosDe(t) {
  return tipoDe(t).cocos ?? 0;
}
export function adulta(t) {
  return t.idade >= tempoCrescer(t);
}
export function crescimento(t) {
  return Math.min(t.idade / tempoCrescer(t), 1);
}

// Árvores adultas (pinheiros, ou o tipo dado) sorteadas na ilha. margem: distância mínima da costa;
// centro: raio livre em volta do meio da ilha; afastamento: entre duas árvores (na principal, mais espaçadas)
const MARGENS_PRINCIPAL = { margem: 70, centro: 60, afastamento: 70 };
const FOLGA_MONTE = 32; // a copa inteira fora do monte (os montes da principal vêm depois das árvores)
export function gerarArvores(qtd, ilha = ilhaPrincipal(), { margem, centro, afastamento } = MARGENS_PRINCIPAL, tipo = 'pinheiro') {
  const { arvores } = mundo;
  let plantadas = 0,
    tentativas = 0;
  while (plantadas < qtd && tentativas < 2000) {
    tentativas++;
    const a = sortear() * Math.PI * 2,
      d = sortear() * ilha.raio * 0.75;
    const x = ilha.x + Math.cos(a) * d,
      y = ilha.y + Math.sin(a) * d;
    if (!dentroDe(ilha, x, y, margem)) continue;
    if (Math.hypot(x - ilha.x, y - ilha.y) < centro) continue;
    if (arvores.some(t => Math.hypot(t.x - x, t.y - y) < afastamento)) continue;
    if (mundo.montes.some(m => Math.hypot(m.x - x, m.y - y) < m.raio + FOLGA_MONTE)) continue;
    if (mundo.estruturas.some(s => Math.hypot(s.x - x, s.y - y) < s.raio + FOLGA_MONTE)) continue; // a choupana da Concha
    arvores.push(novaArvore(x, y, true, tipo, ilha.id));
    plantadas++;
  }
}

// Mudas de árvore da chuva em lugares sorteados da grama
export function brotarArvoresDaChuva() {
  let brotaram = 0;
  for (let i = 0; i < 400 && brotaram < ARVORES_POR_CHUVA; i++) {
    const ang = sortear() * Math.PI * 2,
      d = Math.sqrt(sortear()) * raioIlha(ang);
    const { x, y } = ilhaPrincipal();
    const p = { x: x + Math.cos(ang) * d, y: y + Math.sin(ang) * d };
    if (!podePlantarEm(p)) continue;
    mundo.arvores.push(novaArvore(p.x, p.y, false, 'chuva'));
    textoFlutuante(p.x, p.y - 20, '🌱', TOM.broto);
    brotaram++;
  }
}

export function arvoreEm(p) {
  return mundo.arvores.find(t => {
    const c = 0.3 + 0.7 * crescimento(t);
    return Math.hypot(p.x - t.x, p.y - t.y) < t.raio + 6 || Math.hypot(p.x - t.x, p.y - (t.y - t.raio * 0.9 * c)) < t.raio * 1.6 * c;
  });
}

export function removerArvores(lista) {
  mundo.arvores = mundo.arvores.filter(t => !lista.includes(t));
}

export function atualizarArvores(dt) {
  const passo = dt * ritmoDasPlantas(); // na chuva crescem mais rápido
  for (const t of mundo.arvores) if (!adulta(t)) t.idade += passo;
}

// ===================== Tarefas: serrar e plantar =====================
// Quem planta fica a essa distância da muda
const RAIO_PLANTAR = 18;

export function tarefaSerrar(arvore) {
  return { tipo: 'serrar', x: arvore.x, y: arvore.y, raio: arvore.raio, arvore };
}
// especie: 'pinheiro' (gasta uma semente, na grama) ou 'coqueiro' (gasta um coco, na areia)
export function tarefaPlantar(p, especie = 'pinheiro') {
  return { tipo: 'plantar', x: p.x, y: p.y, raio: RAIO_PLANTAR, especie };
}

export const TAREFAS_DAS_ARVORES = {
  serrar: {
    rotulo: 'Cortando árvore',
    duracao: (a, t) => tempoSerrar(t.arvore) / ritmoDasFerramentas(),
    rendimento: t => madeiraDe(t.arvore) + sementesDe(t.arvore) + cocosDe(t.arvore),
    valida: (a, t) => mundo.arvores.includes(t.arvore),
    concluir(a, t) {
      if (!mundo.arvores.includes(t.arvore)) return;
      const madeira = madeiraDe(t.arvore),
        sementes = sementesDe(t.arvore),
        cocos = cocosDe(t.arvore);
      removerArvores([t.arvore]);
      ganhar('madeira', madeira);
      ganhar('sementes', sementes);
      ganhar('coco', cocos);
      textoFlutuante(t.x, t.y - 30, '+' + madeira + ' 🪵  ' + (cocos ? '+' + cocos + ' 🥥' : '+' + sementes + ' 🌱'));
      // a família replanta a mesma espécie depois de cortar
      if (faz(a, 'serra')) a.plantarProximo = t.arvore.tipo === 'coqueiro' ? 'coqueiro' : 'pinheiro';
    },
  },
  plantar: {
    rotulo: 'Plantando',
    duracao: a => (faz(a, 'plantaDevagar') ? TEMPO_PLANTAR_CRIANCA : TEMPO_PLANTAR),
    concluir(a, t) {
      const especie = t.especie ?? 'pinheiro';
      const motivo = motivoParaPlantar(t, especie);
      if (!motivo) {
        mundo.arvores.push(novaArvore(t.x, t.y, false, especie));
        ganhar(MUDA_DE[especie], -1);
        textoFlutuante(t.x, t.y - 20, `-1 ${especie === 'coqueiro' ? '🥥' : '🌱'}`, TOM.bom);
      } else if (a === mundo.jogador) {
        textoFlutuante(t.x, t.y - 20, motivo, TOM.erro);
      }
    },
  },
};
