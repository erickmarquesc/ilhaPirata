import { DESCANSO_VIAGEM, NIVEL_MINERACAO, OBSIDIANA_POR_MINEIRO, PEIXES_POR_PESCA, PESCAS_POR_VIAGEM } from './config.js';
import { chovendo } from './chuva.js';
import { cardumeMaisProximo, cardumeSob } from './cardumes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { estruturaDoTipo } from './estruturas.js';
import { ilhaPrincipal, pontoNaCosta, pontoTerraPerto } from './ilha.js';
import { cabeNoEstoque } from './inventario.js';
import {
  adultosLivres,
  chamarTripulante,
  desembarcarTodos,
  desembarcarTripulacao,
  ilhaDaJangada,
  terraDaJangada,
  jangadaLivre,
  mandarEmbarcar,
  podeDesembarcar,
  podeIrAoMarProfundo,
  rumoPara,
} from './jangada.js';
import { tarefaColetar } from './montes.js';
import { mundo } from './mundo.js';
import { pausado } from './pausas.js';
import { iniciarTarefa } from './tarefas.js';
import { ilhaDoVulcao, vulcaoAcordado } from './vulcao.js';

// ===================== Viagens dos filhos adultos =====================
// Dois filhos adultos pegam a jangada sozinhos para pescar ou para minerar obsidiana no vulcão.
// Quem escolhe a viagem é a IA da família (tentarViagem); quem pilota é atualizarViagem,
// chamada pela jangada a cada quadro (est.viagem: { tipo, fase, ... }).

// ----- Pesca -----
function podePescar() {
  return !pausado('peixe') && mundo.cardumes.some(c => c.peixes > 0) && cabeNoEstoque(PEIXES_POR_PESCA);
}

function pescaria(est, dt) {
  const v = est.viagem;
  if (v.pescas >= PESCAS_POR_VIAGEM || !cabeNoEstoque(PEIXES_POR_PESCA) || pausado('peixe') || chovendo()) v.fase = 'voltar';
  if (v.fase === 'ir') {
    const alvo = cardumeMaisProximo(est, podeIrAoMarProfundo(est));
    if (!alvo) v.fase = 'voltar';
    else if (Math.hypot(alvo.x - est.x, alvo.y - est.y) < 8)
      v.fase = 'pescar'; // chega no meio do cardume
    else rumoPara(est, alvo, dt);
  } else if (v.fase === 'pescar') {
    if (!cardumeSob(est)) v.fase = 'ir';
  } else if (v.fase === 'voltar') {
    voltarParaCasa(est, dt, 'Os filhos voltaram da pesca!');
  }
}

// ----- Mineração -----
// ir até o vulcão → desembarcar os dois → coletar (até OBSIDIANA_POR_MINEIRO cada) →
// reembarcar → voltar → descansar. Na ilha, cada um usa a tarefa coletar dos montes.
function monteDeObsidiana() {
  return mundo.montes.find(m => m.tipo === 'obsidiana') ?? null;
}
function podeMinerar(est) {
  const monte = monteDeObsidiana();
  return est.nivel >= NIVEL_MINERACAO && !!monte && monte.restante > 0 && !pausado('obsidiana') && !vulcaoAcordado() && cabeNoEstoque(1);
}
// A praia do vulcão: por dentro do anel de pedras, de frente para a abertura
const PRAIA = 20;
function praiaDoVulcao(ilha) {
  return pontoNaCosta(ilha, ilha.pedras.abertura, -PRAIA);
}
// Hora de voltar: já coletaram o bastante, o monte acabou, o estoque encheu, o jogador pausou,
// o vulcão acordou ou começou a chover
function mineracaoAcabou(v, monte) {
  const coletado = v.restanteAoChegar - monte.restante;
  return (
    coletado >= OBSIDIANA_POR_MINEIRO * v.mineiros.length ||
    monte.restante <= 0 ||
    !cabeNoEstoque(1) ||
    pausado('obsidiana') ||
    vulcaoAcordado() ||
    chovendo()
  );
}
function desceremParaMinerar(est, v) {
  v.mineiros = desembarcarTripulacao(est);
  v.restanteAoChegar = monteDeObsidiana().restante;
  v.fase = 'minerar';
}
const FASES_DA_MINERACAO = {
  ir(est, v, dt) {
    const vulcao = ilhaDoVulcao();
    if (!podeMinerar(est)) v.fase = 'voltar';
    else if (ilhaDaJangada(est) === vulcao && podeDesembarcar(est)) desceremParaMinerar(est, v);
    else rumoPara(est, praiaDoVulcao(vulcao), dt);
  },
  // a jangada espera vazia na praia; quem está parado volta para o monte
  minerar(est, v) {
    const monte = monteDeObsidiana();
    if (mineracaoAcabou(v, monte)) {
      v.fase = 'reembarcar';
      return;
    }
    for (const m of v.mineiros) if (!m.tarefa && !m.acao) iniciarTarefa(m, tarefaColetar(monte));
  },
  reembarcar(est, v) {
    if (est.tripulacao.length === 2) v.fase = 'voltar';
    else for (const m of v.mineiros) if (!m.embarcado && m.tarefa?.tipo !== 'embarcar') mandarEmbarcar(m, est);
  },
  voltar(est, v, dt) {
    voltarParaCasa(est, dt, 'Os filhos voltaram do vulcão com obsidiana! 🌑');
  },
};
// Fases em que a tripulação está em terra: a jangada não chama ninguém nem desfaz a viagem
const EM_TERRA = ['minerar', 'reembarcar'];
function mineracao(est, dt) {
  const v = est.viagem;
  FASES_DA_MINERACAO[v.fase](est, v, dt);
}

// ----- Comum às viagens -----
// A viagem sempre volta para casa, a ilha principal
function voltarParaCasa(est, dt, aviso) {
  const casa = ilhaPrincipal();
  if (ilhaDaJangada(est) === casa && podeDesembarcar(est)) {
    textoFlutuante(est.x, est.y - 60, aviso, TOM.mar);
    desembarcarTodos(est);
    est.descansoViagem = DESCANSO_VIAGEM;
  } else {
    rumoPara(est, pontoTerraPerto(est.x, est.y, casa), dt);
  }
}

const VIAGENS = {
  pesca: { pode: podePescar, nova: () => ({ tipo: 'pesca', fase: 'ir', pescas: 0 }), pilotar: pescaria },
  mineracao: { pode: podeMinerar, nova: () => ({ tipo: 'mineracao', fase: 'ir', mineiros: [] }), pilotar: mineracao },
};
// Pescar ou minerar (plano 12, decisão 3): quando as duas dão, alternam, e a primeira é a pesca.
// Se a da vez não dá, fazem a outra, e ela conta como a última.
export function escolherViagem(est) {
  const vez = est.ultimaViagem === 'pesca' ? 'mineracao' : 'pesca';
  const outra = vez === 'pesca' ? 'mineracao' : 'pesca';
  return [vez, outra].find(tipo => VIAGENS[tipo].pode(est)) ?? null;
}

// Um filho adulto livre chama outro e os dois embarcam
export function tentarViagem(a) {
  const est = estruturaDoTipo('jangada');
  if (!est || !jangadaLivre(est) || est.descansoViagem > 0 || chovendo()) return false;
  if (a.ilha !== terraDaJangada(est)) return false; // a jangada está em outra ilha
  const tipo = escolherViagem(est);
  if (!tipo) return false;
  const outros = adultosLivres(est, [a]);
  if (!outros.length) return false; // precisa de dois adultos
  est.reservadaPor = 'filhos';
  est.viagem = VIAGENS[tipo].nova();
  est.ultimaViagem = tipo;
  mandarEmbarcar(a, est);
  mandarEmbarcar(outros[0], est);
  return true;
}

// ----- A cada quadro, com a jangada reservada pelos filhos -----
export function atualizarViagem(est, dt) {
  if (!est.viagem) est.viagem = VIAGENS.pesca.nova();
  const v = est.viagem;
  // falta tripulante: chama outro; sem ninguém para vir, a viagem é desfeita
  if (!EM_TERRA.includes(v.fase) && est.tripulacao.length < 2) {
    if (!chamarTripulante(est)) desembarcarTodos(est);
    return;
  }
  VIAGENS[v.tipo].pilotar(est, dt);
}
