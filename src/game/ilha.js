import { ANEL_AREIA, FIM_DO_MAR, ILHAS, LIGACAO, MUNDO, ONDAS_ILHA, PEDRAS_DO_FOGO, RECIFE, RECUO_GRAMA, VULCAO } from './config.js';
import { entre, sortear } from './aleatorio.js';
import { mundo } from './mundo.js';

// ===================== Ilhas =====================
// Cada ilha é um contorno medido a partir do próprio centro: um raio ondulado (ilha.ondas)
// mais, só na principal, as expansões aterradas.
export function ilhaPrincipal() {
  return mundo.ilhas[0];
}
export function ilhaPorId(id) {
  return mundo.ilhas.find(i => i.id === id) ?? null;
}
// A terra de uma ilha: ela mesma, ou a ilha a que foi ligada por uma ponte de terra
// (a Concha, depois da ponte, é parte da principal)
export function terraDe(ilha) {
  return ilha?.ligadaA ? ilhaPorId(ilha.ligadaA) : ilha;
}
// A ilha onde o agente (ou animal) está; sem ilha marcada, a principal
export function ilhaDe(a) {
  return terraDe(a.ilha && ilhaPorId(a.ilha)) || ilhaPrincipal();
}

// Cada expansão é uma "lombada" suave no raio da ilha, centrada no ângulo onde foi aterrada
function alturaExpansao(e, angulo) {
  const d = Math.atan2(Math.sin(angulo - e.ang), Math.cos(angulo - e.ang)) / e.larg;
  return e.alt * Math.exp(-d * d);
}
// extras: expansões ainda não feitas (para prever como a ilha vai ficar)
export function raioDe(ilha, angulo, extras = []) {
  let r = 1;
  for (const o of ilha.ondas) r += Math.sin(angulo * o.freq + o.fase) * o.amp;
  r *= ilha.raio;
  if (ilha !== ilhaPrincipal()) return r;
  for (const e of mundo.expansoes) r += alturaExpansao(e, angulo);
  for (const e of extras) r += alturaExpansao(e, angulo);
  return r;
}
// Limites do raio em qualquer ângulo, para responder sem calcular o contorno (plano 16): as ondas
// variam o raio de -Σ|amp| a +Σ|amp| (em fração do raio), e cada expansão soma entre 0 e a altura dela
const ONDULACAO = new WeakMap();
function ondulacao(ilha) {
  let v = ONDULACAO.get(ilha.ondas);
  if (v === undefined) {
    v = ilha.ondas.reduce((s, o) => s + Math.abs(o.amp), 0) * ilha.raio;
    ONDULACAO.set(ilha.ondas, v);
  }
  return v;
}
// Quanto as expansões podem somar (alto) ou tirar (baixo) do raio, no máximo
function alcanceDasExpansoes(ilha, extras) {
  let alto = 0,
    baixo = 0;
  if (ilha !== ilhaPrincipal()) return { alto, baixo };
  for (const lista of [mundo.expansoes, extras])
    for (const e of lista) {
      if (e.alt > 0) alto += e.alt;
      else baixo += e.alt;
    }
  return { alto, baixo };
}
const ARREDONDAMENTO = 1e-6; // os limites ficam um fio para fora: o resultado é o mesmo do contorno
// Dentro do contorno da própria ilha, sem contar as ilhas ligadas a ela
export function dentroDoContorno(ilha, x, y, margem = 0, extras = []) {
  const dx = x - ilha.x,
    dy = y - ilha.y;
  const d = Math.hypot(dx, dy),
    onda = ondulacao(ilha);
  // longe demais (além do maior raio possível): fora; perto do centro (aquém do menor): dentro
  if (d + margem > ilha.raio + onda + ARREDONDAMENTO) {
    if (d + margem > ilha.raio + onda + alcanceDasExpansoes(ilha, extras).alto + ARREDONDAMENTO) return false;
  } else if (d + margem < ilha.raio - onda - ARREDONDAMENTO) {
    if (d + margem < ilha.raio - onda + alcanceDasExpansoes(ilha, extras).baixo - ARREDONDAMENTO) return true;
  }
  return d <= raioDe(ilha, Math.atan2(dy, dx), extras) - margem;
}
// Dentro da terra da ilha: o contorno dela ou o de uma ilha ligada a ela
export function dentroDe(ilha, x, y, margem = 0, extras = []) {
  if (dentroDoContorno(ilha, x, y, margem, extras)) return true;
  return !!ilha.ligadas?.some(id => dentroDoContorno(ilhaPorId(id), x, y, margem));
}
// A ilha em que o ponto está (a pelo menos "margem" da costa), ou null no mar
export function ilhaEm(x, y, margem = 0) {
  return terraDe(mundo.ilhas.find(i => dentroDe(i, x, y, margem))) ?? null;
}
// O pedaço da terra onde o ponto está: a ilha ligada, se ele estiver nela, ou a própria ilha.
// As rotas pela areia contornam o pedaço certo (ver movimento.js).
export function parteDe(ilha, x, y) {
  const id = ilha.ligadas?.find(i => dentroDoContorno(ilhaPorId(i), x, y));
  return id ? ilhaPorId(id) : ilha;
}
// Ponto da costa da ilha no ângulo dado, recuado "recuo" para dentro (negativo: para o mar)
export function pontoNaCosta(ilha, ang, recuo = 0, extras = []) {
  const r = raioDe(ilha, ang, extras) - recuo;
  return { x: ilha.x + Math.cos(ang) * r, y: ilha.y + Math.sin(ang) * r };
}
// Ângulo de um ponto visto do centro da ilha
export function anguloDe(ilha, x, y) {
  return Math.atan2(y - ilha.y, x - ilha.x);
}
// Quanto o ponto está fora da costa da ilha (negativo: em terra)
function distanciaDaCosta(ilha, x, y) {
  return Math.hypot(x - ilha.x, y - ilha.y) - raioDe(ilha, anguloDe(ilha, x, y));
}
// A ilha de costa mais perto do ponto (para quem desembarca da jangada)
// (é a ilha de verdade, para a geometria da praia; a terra dela é terraDe)
export function ilhaMaisPerto(x, y) {
  let melhor = null,
    menor = Infinity;
  for (const ilha of mundo.ilhas) {
    const d = distanciaDaCosta(ilha, x, y);
    if (d < menor) {
      menor = d;
      melhor = ilha;
    }
  }
  return melhor;
}

// ===================== Ponte de terra =====================
// Os aterros da principal crescem até encostar numa ilha ligável (a Concha). A ponte liga quando
// um ponto fica, com folga, dentro das duas costas: aí dá para passar a pé.
// Devolve esse ponto (e o ângulo dele, visto do centro da principal), ou null.
export function pontoDeLigacao(outra, folga = LIGACAO.folga) {
  const ilha = ilhaPrincipal();
  const alvo = anguloDe(ilha, outra.x, outra.y);
  let melhor = null;
  for (let i = 0; i < LIGACAO.amostras; i++) {
    const ang = alvo + Math.PI * (2 * (i / LIGACAO.amostras) - 1);
    const p = pontoNaCosta(ilha, ang, folga);
    if (!dentroDoContorno(outra, p.x, p.y, folga)) continue;
    if (!melhor || diferencaAngular(ang, alvo) < diferencaAngular(melhor.ang, alvo)) melhor = { ang, x: p.x, y: p.y };
  }
  return melhor;
}
// A outra ilha vira parte da principal (plano 12, decisão 10): quem e o que estava nela passa a
// ser da principal (anda, coleta, planta e constrói como em casa)
export function ligarIlha(outra, ponte) {
  const ilha = ilhaPrincipal();
  outra.ligadaA = ilha.id;
  outra.ponte = ponte;
  ilha.ligadas = [...(ilha.ligadas ?? []), outra.id];
  for (const lista of [mundo.agentes, mundo.arvores, mundo.animais, mundo.montes]) for (const o of lista) if (o.ilha === outra.id) o.ilha = ilha.id;
}
// Liga as ilhas ligáveis que os aterros já alcançaram; devolve as que ligou agora
export function ligarIlhasAlcancadas() {
  const ligadas = [];
  for (const outra of mundo.ilhas) {
    if (!ILHAS[outra.id]?.ligavel || outra.ligadaA) continue;
    const ponte = pontoDeLigacao(outra);
    if (!ponte) continue;
    ligarIlha(outra, ponte);
    ligadas.push(outra);
  }
  return ligadas;
}
// Pontos para atravessar a ponte, da principal até a ilha ligada: pelo meio da ponte, do
// centro da principal para fora (todo ponto nesse raio, até a ligação, é terra)
export function caminhoDaPonte(outra) {
  const ilha = ilhaPrincipal(),
    { ang, x, y } = outra.ponte;
  const inicio = ilha.raio * LIGACAO.entrada,
    fim = Math.hypot(x - ilha.x, y - ilha.y);
  const passos = Math.max(1, Math.ceil((fim - inicio) / LIGACAO.passo));
  const pontos = [];
  for (let i = 0; i <= passos; i++) {
    const d = inicio + ((fim - inicio) * i) / passos;
    pontos.push({ x: ilha.x + Math.cos(ang) * d, y: ilha.y + Math.sin(ang) * d });
  }
  pontos.push({ x: outra.x + (x - outra.x) * 0.5, y: outra.y + (y - outra.y) * 0.5 }); // já dentro da outra
  return pontos;
}

// ===================== Arquipélago =====================
// As ilhas em volta da principal. Gerado em criarMundo depois de todo o resto,
// para não mudar os sorteios da ilha principal.
function novaIlha(id, ang, extra = {}) {
  const { distancia, raio } = ILHAS[id];
  const principal = ilhaPrincipal();
  return {
    id,
    tipo: id,
    x: principal.x + Math.cos(ang) * distancia,
    y: principal.y + Math.sin(ang) * distancia,
    raio,
    ondas: ONDAS_ILHA.map(o => ({ ...o, fase: sortear() * Math.PI * 2 })),
    visitada: false, // alguém da família já pisou nela? (exploracao.js)
    ...extra,
  };
}
// O anel de pedras do Fogo: a abertura fica virada para a principal, com um desvio sorteado
function pedrasEmVolta(ilha, angParaPrincipal) {
  const { fora, espessura, largura, desvio } = PEDRAS_DO_FOGO;
  return { raio: ilha.raio + fora, espessura, largura, abertura: angParaPrincipal + entre(-desvio, desvio) };
}
// O recife da Ilhota do Tesouro: um anel fechado (sem abertura) que só a jangada passaCom+ cruza
function recifeEmVolta(ilha) {
  const { fora, espessura, passaCom } = RECIFE;
  return { raio: ilha.raio + fora, espessura, largura: 0, abertura: 0, passaCom, recife: true };
}
export function gerarIlhas() {
  const angFogo = sortear() * Math.PI * 2;
  const fogo = novaIlha('fogo', angFogo);
  fogo.pedras = pedrasEmVolta(fogo, angFogo + Math.PI);
  fogo.vulcao = { raio: VULCAO.raio }; // o cone no meio da ilha
  const oposta = ILHAS.concha.oposta;
  const desvioConcha = entre(-oposta, oposta);
  const concha = novaIlha('concha', angFogo + Math.PI + desvioConcha);
  mundo.ilhas.push(fogo, concha);
  // Ilhotas (fase 4), depois das duas para não mudar os sorteios delas. A Concha fica a
  // 90° + |desvio| de um lado do Fogo e a 90° - |desvio| do outro: o Tesouro vai para o mais longe.
  const longe = desvioConcha >= 0 ? -1 : 1;
  const tesouro = novaIlha('tesouro', angFogo + (longe * Math.PI) / 2);
  tesouro.pedras = recifeEmVolta(tesouro);
  const sementes = novaIlha('sementes', angFogo - (longe * Math.PI) / 2);
  mundo.ilhas.push(sementes, tesouro);
}

// O cone do vulcão (no centro da ilha) em que o ponto encosta, com folga, ou null
export function vulcaoEm(x, y, folga = 0) {
  return mundo.ilhas.find(i => i.vulcao && Math.hypot(x - i.x, y - i.y) < i.vulcao.raio + folga) ?? null;
}

// ----- Pedras -----
function diferencaAngular(a, b) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}
// As duas pontas do anel, uma de cada lado da abertura
function pontasDaAbertura(ilha) {
  const p = ilha.pedras;
  return [-1, 1].map(lado => {
    const ang = p.abertura + lado * p.largura;
    return { x: ilha.x + Math.cos(ang) * p.raio, y: ilha.y + Math.sin(ang) * p.raio };
  });
}
// Um círculo de raio r encosta nas pedras de alguma ilha? Devolve essa ilha, ou null.
// nivel: o da jangada; um recife (pedras.passaCom) não barra a jangada desse nível para cima.
export function nasPedras(x, y, r = 0, nivel = 0) {
  for (const ilha of mundo.ilhas) {
    const p = ilha.pedras;
    if (!p || (p.passaCom && nivel >= p.passaCom)) continue;
    const d = Math.hypot(x - ilha.x, y - ilha.y);
    if (Math.abs(d - p.raio) >= p.espessura + r) continue;
    if (diferencaAngular(anguloDe(ilha, x, y), p.abertura) > p.largura) return ilha;
    if (pontasDaAbertura(ilha).some(q => Math.hypot(x - q.x, y - q.y) < p.espessura + r)) return ilha;
  }
  return null;
}
// O ponto está dentro do anel de pedras (ou em cima dele)? Usado para barrar o aterro
export function dentroDasPedras(x, y, folga = 0) {
  return mundo.ilhas.some(i => i.pedras && Math.hypot(x - i.x, y - i.y) < i.pedras.raio + i.pedras.espessura + folga);
}
// Ponto do mar logo na frente da abertura, por fora (para a jangada mirar)
export function frenteDaAbertura(ilha, fora = 60) {
  const p = ilha.pedras,
    d = p.raio + fora;
  return { x: ilha.x + Math.cos(p.abertura) * d, y: ilha.y + Math.sin(p.abertura) * d };
}

// Atalhos para a ilha principal
export function raioIlha(angulo, extras = []) {
  return raioDe(ilhaPrincipal(), angulo, extras);
}
export function dentroDaIlha(x, y, margem = 0, extras = []) {
  return dentroDe(ilhaPrincipal(), x, y, margem, extras);
}
// Um pouco para dentro da borda desenhada, para a copa não ficar sobre a areia
export function naGrama(x, y) {
  return dentroDaIlha(x, y, RECUO_GRAMA + 6);
}
// Na faixa de areia da principal, entre a beira do mar e a grama (onde se planta o coqueiro)
export function naAreia(x, y) {
  return dentroDaIlha(x, y, 8) && !dentroDaIlha(x, y, RECUO_GRAMA - 4);
}

export function pontoAreia(ang, ilha = ilhaPrincipal()) {
  return pontoNaCosta(ilha, ang, ANEL_AREIA);
}
export function pontoTerraPerto(x, y, ilha = ilhaPrincipal()) {
  return pontoNaCosta(ilha, anguloDe(ilha, x, y), 14);
}
// Algum pedaço (raio r) já passou do fim do mar, no mar profundo? O mar profundo é o que fica
// longe de toda terra: o mar de ilhas vizinhas se junta e forma corredores.
export function noMarProfundo(x, y, r = 0) {
  return !mundo.ilhas.some(i => dentroDe(i, x, y, -(FIM_DO_MAR - r)));
}
// nivel: o da jangada (passa por cima dos recifes desse nível para baixo)
export function podeNavegar(x, y, r, nivel = 0) {
  if (x < r || y < r || x > MUNDO.w - r || y > MUNDO.h - r) return false;
  if (mundo.ilhas.some(i => distanciaDaCosta(i, x, y) < r * 0.4)) return false;
  return !nasPedras(x, y, r, nivel);
}
