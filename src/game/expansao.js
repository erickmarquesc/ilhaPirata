import { ALCANCE_EXPANSAO, ANEL_AREIA, CUSTO_EXPANSAO, LARGURA_EXPANSAO, MUNDO, NOMES_ILHAS, TEMPO_ATERRAR } from './config.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { cardumeNoLugar } from './cardumes.js';
import {
  anguloDe,
  dentroDaIlha,
  dentroDasPedras,
  ilhaEm,
  ilhaPrincipal,
  ligarIlhasAlcancadas,
  pontoNaCosta,
  pontoTerraPerto,
  raioIlha,
} from './ilha.js';
import { pagarObra, podePagarObra } from './inventario.js';
import { mundo } from './mundo.js';

// ===================== Expansão da ilha =====================
// Tocar no mar perto da costa aterra um pedaço de terra ali. Só a ilha principal recebe aterros.
// Aterros seguidos no mesmo rumo formam uma ponte de terra até a Ilha da Concha (ver ilha.js).
const FORA_DO_ALCANCE = 'Toque no mar, perto da praia';
const NAS_PEDRAS = 'Pedras grandes demais para aterrar aqui';

// A costa nova (só o trecho que a lombada muda) encosta no anel de pedras de alguma ilha?
function bateNasPedras(ilha, nova) {
  const abertura = nova.larg * 3;
  for (let i = 0; i <= 24; i++) {
    const p = pontoNaCosta(ilha, nova.ang - abertura + (2 * abertura * i) / 24, 0, [nova]);
    if (dentroDasPedras(p.x, p.y, ANEL_AREIA)) return true;
  }
  return false;
}
// A expansão que seria feita no ponto p ({ nova }), ou por que não dá ({ motivo })
function aterroEm(p) {
  const ilha = ilhaPrincipal();
  const dx = p.x - ilha.x,
    dy = p.y - ilha.y;
  const ang = Math.atan2(dy, dx),
    dist = Math.hypot(dx, dy);
  const costa = raioIlha(ang);
  if (dist <= costa || dist - costa > ALCANCE_EXPANSAO) return { motivo: FORA_DO_ALCANCE }; // já é terra ou longe demais
  const nova = { ang, alt: dist - costa + 30, larg: LARGURA_EXPANSAO };
  // a costa nova não pode sair do mapa
  const r = raioIlha(ang, [nova]);
  const px = ilha.x + Math.cos(ang) * r,
    py = ilha.y + Math.sin(ang) * r;
  if (px < 30 || py < 30 || px > MUNDO.w - 30 || py > MUNDO.h - 30) return { motivo: FORA_DO_ALCANCE };
  // nem encostar nas pedras do vulcão (lá só se chega de jangada)
  if (bateNasPedras(ilha, nova)) return { motivo: NAS_PEDRAS };
  // não pode enterrar a jangada que está no mar (a choupana da Concha está em terra: não conta)
  for (const s of mundo.estruturas) {
    if (!s.area && !ilhaEm(s.x, s.y) && dentroDaIlha(s.x, s.y, -s.raio, [nova])) return { motivo: FORA_DO_ALCANCE };
  }
  return { nova };
}
export function expansaoPara(p) {
  return aterroEm(p).nova ?? null;
}
export function motivoNaoAterrar(p) {
  return aterroEm(p).motivo ?? null;
}

// Onde o jogador fica trabalhando: na praia, de frente para o ponto
export function tarefaAterrar(p) {
  const pos = pontoTerraPerto(p.x, p.y);
  return { tipo: 'aterrar', ponto: { x: p.x, y: p.y }, x: pos.x, y: pos.y, raio: 6 };
}

// A terra nova entra no mapa e, se ela alcançou uma ilha ligável, a ponte liga
function aplicarAterro(nova) {
  mundo.expansoes.push(nova);
  // as faixas do mar avançaram junto com a costa: cardumes que ficaram fora da faixa deles somem
  // (outros aparecem com o tempo)
  mundo.cardumes = mundo.cardumes.filter(cardumeNoLugar);
  for (const ilha of ligarIlhasAlcancadas())
    textoFlutuante(ilha.ponte.x, ilha.ponte.y - 30, `A ${NOMES_ILHAS[ilha.id]} agora faz parte da sua!`, TOM.moca);
}

// O aterro custa como uma obra: no modo dev sai de graça (ver podePagarObra)
function concluirAterro(t) {
  const nova = expansaoPara(t.ponto);
  if (!podePagarObra(CUSTO_EXPANSAO)) {
    textoFlutuante(t.x, t.y - 20, 'Recursos insuficientes', TOM.erro);
    return;
  }
  if (!nova) {
    textoFlutuante(t.x, t.y - 20, motivoNaoAterrar(t.ponto) === NAS_PEDRAS ? NAS_PEDRAS : 'Não dá para aterrar aqui', TOM.erro);
    return;
  }
  pagarObra(CUSTO_EXPANSAO);
  textoFlutuante(t.ponto.x, t.ponto.y - 10, 'Terra nova! 🏝️', TOM.trigo);
  aplicarAterro(nova);
}

// ----- Ponte de terra de uma vez (atalho do modo dev, ver atalhos.js) -----
// Aterros seguidos, com a mesma regra do aterro do jogador, em linha reta no rumo da ilha até ela
// se ligar. Cada aterro começa a essa distância fora da costa atual.
const ATERRO_A_FRENTE = 80;
const MAX_ATERROS_NA_PONTE = 20;
// Devolve quantos aterros fez, ou null se algo barrou o rumo (a jangada na praia, por exemplo)
export function aterrarAteLigar(outra) {
  const ilha = ilhaPrincipal(),
    rumo = anguloDe(ilha, outra.x, outra.y);
  for (let feitos = 0; feitos < MAX_ATERROS_NA_PONTE; feitos++) {
    if (outra.ligadaA) return feitos;
    const nova = expansaoPara(pontoNaCosta(ilha, rumo, -ATERRO_A_FRENTE));
    if (!nova) return null;
    aplicarAterro(nova);
  }
  return outra.ligadaA ? MAX_ATERROS_NA_PONTE : null;
}

export const TAREFAS_DA_EXPANSAO = {
  aterrar: { rotulo: 'Aterrando', duracao: () => TEMPO_ATERRAR, concluir: (a, t) => concluirAterro(t) },
};
