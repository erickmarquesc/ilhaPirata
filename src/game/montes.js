import { ICONES, MONTES, QTD_POR_MONTE, TEMPO_COLETAR, TEMPO_RECARGA_MONTE } from './config.js';
import { entre, sortear } from './aleatorio.js';
import { faz } from './agentes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { dentroDe, ilhaPrincipal } from './ilha.js';
import { ganhar, ritmoDasFerramentas } from './inventario.js';
import { mundo } from './mundo.js';
import { pausado } from './pausas.js';

// ===================== Montes de barro, de pedra e de obsidiana =====================
// Cada monte tem uma quantidade (500 no barro e na pedra). Um filho adulto por vez coleta
// 1 unidade a cada ação. Quando zera, o monte fica esgotado por 60s e depois volta cheio.
// A obsidiana é diferente (ver MONTES em config.js): fica na Ilha do Fogo, dois coletam juntos
// e ela só volta com a erupção do vulcão (encherMonte, chamada por erupcao.js).
const ilhaDoTipo = tipo => MONTES[tipo].ilha ?? 'principal';
export function quantidadeDoMonte(m) {
  return MONTES[m.tipo].quantidade ?? QTD_POR_MONTE;
}
const vagasDo = m => MONTES[m.tipo].vagas ?? 1;

function novoMonte(tipo, x, y, ilha) {
  const { raio } = MONTES[tipo];
  mundo.montes.push({ tipo, x, y, raio, ilha: ilha.id, restante: MONTES[tipo].quantidade ?? QTD_POR_MONTE, recarga: 0 });
  // tira as árvores que ficariam em cima do monte
  mundo.arvores = mundo.arvores.filter(t => Math.hypot(t.x - x, t.y - y) > raio + t.raio + 12);
}

// Barro e pedra, sorteados no meio da ilha principal
export function gerarMontes(ilha = ilhaPrincipal()) {
  for (const tipo of Object.keys(MONTES)) {
    if (ilhaDoTipo(tipo) !== ilha.tipo) continue;
    for (let i = 0; i < 300; i++) {
      const a = sortear() * Math.PI * 2,
        d = ilha.raio * entre(0.35, 0.65);
      const x = ilha.x + Math.cos(a) * d,
        y = ilha.y + Math.sin(a) * d;
      if (!dentroDe(ilha, x, y, 80)) continue;
      if (mundo.montes.some(m => Math.hypot(m.x - x, m.y - y) < 160)) continue;
      novoMonte(tipo, x, y, ilha);
      break;
    }
  }
}

// O monte de obsidiana fica ao pé do vulcão, ao lado do caminho que vem da praia da abertura
// das pedras (sem sorteio: o lugar sai da abertura, que já foi sorteada com a ilha)
const LADO_DO_CAMINHO = 0.9; // radianos ao lado da abertura
export function gerarMonteDeObsidiana(ilha) {
  const { raio } = MONTES.obsidiana;
  const d = ilha.vulcao.raio + raio + 8;
  for (let i = 0; i < 12; i++) {
    const ang = ilha.pedras.abertura + LADO_DO_CAMINHO + i * 0.4;
    const x = ilha.x + Math.cos(ang) * d,
      y = ilha.y + Math.sin(ang) * d;
    if (!dentroDe(ilha, x, y, raio + 6)) continue;
    novoMonte('obsidiana', x, y, ilha);
    return;
  }
}

export function monteEm(p) {
  return mundo.montes.find(m => Math.hypot(p.x - m.x, p.y - m.y) < m.raio + 6);
}
export function trabalhadoresDo(monte) {
  return mundo.agentes.filter(a => a.tarefa && a.tarefa.tipo === 'coletar' && a.tarefa.monte === monte);
}
export function tarefaColetar(monte) {
  return { tipo: 'coletar', monte, x: monte.x, y: monte.y, raio: monte.raio };
}

// Preferência pela ordem de nascimento entre os filhos adultos:
// o 1º adulto prefere pedra, o 2º prefere barro (tijolo); os demais pegam o mais perto
const PREFERENCIA = ['pedra', 'barro'];
export function recursoPreferido(a) {
  const adultos = mundo.agentes.filter(f => faz(f, 'coleta')).sort((x, y) => (x.ordem ?? Infinity) - (y.ordem ?? Infinity));
  return PREFERENCIA[adultos.indexOf(a)] ?? null;
}
function outrosNoMonte(m, a) {
  return mundo.agentes.filter(f => f !== a && f.tarefa && f.tarefa.tipo === 'coletar' && f.tarefa.monte === m);
}
function recursoPausado(m) {
  return pausado(MONTES[m.tipo].recurso);
}
function livrePara(m, a) {
  return m.ilha === a.ilha && m.restante > 0 && !recursoPausado(m) && outrosNoMonte(m, a).length < vagasDo(m);
}
// O monte preferido só conta como ocupado se quem está nele também o prefere;
// quem está lá "de favor" cede o lugar na próxima unidade (ver coletarUma)
function monteLivrePreferido(a) {
  const tipo = recursoPreferido(a);
  return tipo
    ? mundo.montes.find(
        m =>
          m.tipo === tipo &&
          m.ilha === a.ilha &&
          m.restante > 0 &&
          !recursoPausado(m) &&
          !outrosNoMonte(m, a).some(f => recursoPreferido(f) === tipo),
      )
    : null;
}

// Obrigação do filho adulto: pega o monte livre do tipo preferido; se não tiver
// (esgotado ou ocupado), o monte livre mais perto, para não ficar parado
export function monteLivreParaColetar(a) {
  const preferido = monteLivrePreferido(a);
  if (preferido) return preferido;
  let melhor = null,
    dist = Infinity;
  for (const m of mundo.montes) {
    if (!livrePara(m, a)) continue;
    const d = Math.hypot(m.x - a.x, m.y - a.y);
    if (d < dist) {
      dist = d;
      melhor = m;
    }
  }
  return melhor;
}

// Coleta 1 unidade. Devolve a próxima tarefa (continua no mesmo monte, ou vai para o
// monte preferido se ele ficou livre) ou null.
export function coletarUma(monte, a) {
  if (monte.restante <= 0) return null;
  const { recurso, acabou } = MONTES[monte.tipo];
  monte.restante -= 1;
  ganhar(recurso, 1);
  textoFlutuante(monte.x, monte.y - 20, '+1 ' + ICONES[recurso], TOM.monte);
  if (monte.restante <= 0) {
    monte.recarga = MONTES[monte.tipo].recarrega === false ? 0 : TEMPO_RECARGA_MONTE;
    textoFlutuante(monte.x, monte.y - 40, acabou, TOM.alegria);
    return null;
  }
  const preferido = monteLivrePreferido(a);
  if (preferido && preferido !== monte) return tarefaColetar(preferido);
  // o jogador pausou este recurso: para depois desta unidade
  if (recursoPausado(monte)) return null;
  // está aqui de favor e o dono chegou: cede o lugar e procura outro monte livre
  if (outrosNoMonte(monte, a).length >= vagasDo(monte)) {
    const outro = monteLivreParaColetar(a);
    return outro ? tarefaColetar(outro) : null;
  }
  return tarefaColetar(monte);
}

export function esgotado(monte) {
  return monte.restante <= 0;
}

// O monte volta cheio
export function encherMonte(m, tom = TOM.bom) {
  m.recarga = 0;
  m.restante = quantidadeDoMonte(m);
  textoFlutuante(m.x, m.y - 40, MONTES[m.tipo].voltou, tom);
}
// Montes esgotados se recompõem com o tempo (menos os que não recarregam sozinhos)
export function atualizarMontes(dt) {
  for (const m of mundo.montes) {
    if (m.restante > 0 || MONTES[m.tipo].recarrega === false) continue;
    m.recarga -= dt;
    if (m.recarga <= 0) encherMonte(m);
  }
}

// ===================== Tarefa: coletar =====================
const ROTULOS_COLETAR = { barro: 'Coletando barro', pedra: 'Coletando pedra', obsidiana: 'Coletando obsidiana' };
export const TAREFAS_DOS_MONTES = {
  coletar: {
    rotulo: t => ROTULOS_COLETAR[t.monte.tipo],
    duracao: () => TEMPO_COLETAR / ritmoDasFerramentas(),
    rendimento: () => 1,
    valida: (a, t) => t.monte.restante > 0,
    concluir: (a, t) => coletarUma(t.monte, a),
  },
};
