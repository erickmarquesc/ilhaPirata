import { CONSTRUCOES } from './construcoes.js';
import { DISTANCIA_MIN_ARVORES, DISTANCIA_MIN_CONSTRUCAO, DISTANCIA_MIN_PLANTIO, FATOR_MIOLO, FATOR_PE } from './config.js';
import { anguloDe, dentroDaIlha, dentroDe, ilhaEm, ilhaPrincipal, naAreia, naGrama, pontoNaCosta } from './ilha.js';
import { mundo } from './mundo.js';

// ===================== Regras de espaço =====================
// Quem anda colide só pelo "pé"; árvores e construções bloqueiam só o miolo.
// Como árvores ficam a ~45 uma da outra e construções têm folga mínima (ver config.js),
// sempre sobra passagem entre elas.
function pe(raio) {
  return Math.min(raio, 10) * FATOR_PE;
}
export function mioloDe(s) {
  return CONSTRUCOES[s.tipo]?.miolo ?? s.raio * FATOR_MIOLO;
}

// Distância mínima entre o centro de cada obstáculo e o de quem anda (raio = o de quem anda).
// podeFicar e circulosDeColisao usam as mesmas contas: o desenho do modo dev é a regra.
function colisaoArvore(t, raio) {
  return t.raio * 0.35 + pe(raio);
}
function colisaoConstrucao(s, raio) {
  return mioloDe(s) + pe(raio);
}
function colisaoMonte(m, raio) {
  return m.raio * 0.8 + raio * 0.5;
}
function colisaoVulcao(ilha, raio) {
  return ilha.vulcao.raio + pe(raio);
}
// Árvores passáveis e áreas cercadas (abrigos) não bloqueiam
function bloqueia(o) {
  return !o.passavel && !o.area;
}
function encosta(o, x, y, distancia) {
  return Math.hypot(o.x - x, o.y - y) < distancia;
}

// ilha: onde quem está em pé tem de ficar (sem ela, a principal)
// (laços simples: roda muitas vezes por quadro)
export function podeFicar(x, y, raio, ilha = ilhaPrincipal()) {
  if (!dentroDe(ilha, x, y, raio)) return false;
  for (const t of mundo.arvores) if (bloqueia(t) && encosta(t, x, y, colisaoArvore(t, raio))) return false;
  for (const s of mundo.estruturas) if (bloqueia(s) && encosta(s, x, y, colisaoConstrucao(s, raio))) return false;
  for (const m of mundo.montes) if (encosta(m, x, y, colisaoMonte(m, raio))) return false;
  for (const i of mundo.ilhas) if (i.vulcao && encosta(i, x, y, colisaoVulcao(i, raio))) return false;
  return true;
}
// Modo dev: os círculos de colisão, como podeFicar os vê. Cada obstáculo vem sem o pé
// de quem anda, e quem anda vem com o círculo do pé: dois círculos que se tocam são uma
// colisão. Os obstáculos são medidos para uma pessoa adulta (o monte depende do raio de quem anda).
// tipo: 'borda' | 'miolo' | 'arvore' | 'monte' | 'vulcao' | 'pe'
const RAIO_ADULTO = 10;
export function circulosDeColisao() {
  const peAdulto = pe(RAIO_ADULTO);
  const obstaculo = (o, colisao, tipo) => ({ x: o.x, y: o.y, r: colisao(o, RAIO_ADULTO) - peAdulto, tipo });
  const circulos = [];
  for (const s of mundo.estruturas) {
    if (!bloqueia(s)) continue;
    circulos.push({ x: s.x, y: s.y, r: s.raio, tipo: 'borda' }, obstaculo(s, colisaoConstrucao, 'miolo'));
  }
  for (const t of mundo.arvores) if (bloqueia(t)) circulos.push(obstaculo(t, colisaoArvore, 'arvore'));
  for (const m of mundo.montes) circulos.push(obstaculo(m, colisaoMonte, 'monte'));
  for (const i of mundo.ilhas) if (i.vulcao) circulos.push(obstaculo(i, colisaoVulcao, 'vulcao'));
  // quem está dentro da cabana ou embarcado não anda no chão
  for (const a of [...mundo.agentes, ...mundo.animais]) {
    if (!a.dentro && !a.embarcado) circulos.push({ x: a.x, y: a.y, r: pe(a.raio), tipo: 'pe' });
  }
  return circulos;
}
// Borda macia: quanto e para onde sair das bordas das construções (entre o miolo e o raio cheio).
// Devolve a soma das saídas (cada uma do tamanho de quanto entrou) ou null fora de todas.
export function saidaDaBorda(x, y, raio) {
  let dx = 0,
    dy = 0;
  for (const s of mundo.estruturas) {
    if (s.area) continue;
    const d = Math.hypot(x - s.x, y - s.y),
      fim = s.raio + pe(raio);
    if (d >= fim || d < 1e-6) continue;
    const entrou = Math.min(fim - d, fim - mioloDe(s) - pe(raio)); // no máximo a largura da borda
    dx += ((x - s.x) / d) * entrou;
    dy += ((y - s.y) / d) * entrou;
  }
  return dx || dy ? { dx, dy } : null;
}
// ===================== Plantar =====================
// Devolve por que não dá para plantar no ponto, ou null se pode.
// O jogador e a família não impedem: quem estiver em cima da muda sai andando.
// especie: 'pinheiro' (semente, na grama) ou 'coqueiro' (coco, na areia)
const RAIO_MUDA = 10;
// Fora da principal (nas ilhas do arquipélago) não se planta nem se constrói
export function emOutraIlha(p) {
  const ilha = ilhaEm(p.x, p.y);
  return !!ilha && ilha !== ilhaPrincipal();
}
// O que se planta no ponto: coqueiro na areia, pinheiro no resto
export function especieDoLugar(p) {
  return naAreia(p.x, p.y) ? 'coqueiro' : 'pinheiro';
}
export function motivoNaoPlantar(p, especie = 'pinheiro') {
  if (emOutraIlha(p)) return 'Só dá para plantar na ilha principal';
  if (especie === 'coqueiro' && !naAreia(p.x, p.y)) return 'Só dá para plantar coqueiro na areia';
  if (especie === 'pinheiro' && !naGrama(p.x, p.y)) return 'Só dá para plantar na grama';
  if (mundo.arvores.some(t => Math.hypot(t.x - p.x, t.y - p.y) < DISTANCIA_MIN_ARVORES)) return 'Muito perto de outra árvore';
  const muda = { x: p.x, y: p.y, r: RAIO_MUDA };
  if (mundo.estruturas.some(s => folgaEntre(muda, formaDaEstrutura(s)) < DISTANCIA_MIN_PLANTIO)) return 'Muito perto de uma construção';
  if (mundo.montes.some(m => folgaEntre(muda, formaDoMonte(m)) < DISTANCIA_MIN_PLANTIO)) return 'Muito perto do monte';
  return null;
}
export function podePlantarEm(p, especie = 'pinheiro') {
  return !motivoNaoPlantar(p, especie);
}

// ===================== Construir =====================
// Formas no chão: áreas cercadas são quadrados (h = meio lado), o resto é círculo (r).
function formaDaConstrucao(id, x, y) {
  const c = CONSTRUCOES[id];
  return c.area ? { x, y, h: c.raio } : { x, y, r: c.raio };
}
function formaDaEstrutura(s) {
  return s.area ? { x: s.x, y: s.y, h: s.raio } : { x: s.x, y: s.y, r: s.raio };
}
function formaDoMonte(m) {
  return { x: m.x, y: m.y, r: m.raio };
}

// Distância entre as bordas de duas formas (negativa quando se sobrepõem)
export function folgaEntre(a, b) {
  if (a.h === undefined && b.h === undefined) return Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
  if (a.h !== undefined && b.h !== undefined) {
    const dx = Math.abs(a.x - b.x) - a.h - b.h,
      dy = Math.abs(a.y - b.y) - a.h - b.h;
    return dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy);
  }
  const [c, q] = a.h === undefined ? [a, b] : [b, a]; // círculo e quadrado
  const dx = Math.abs(c.x - q.x) - q.h,
    dy = Math.abs(c.y - q.y) - q.h;
  const fora = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  return (fora > 0 ? fora : Math.max(dx, dy)) - c.r;
}

// A forma inteira precisa estar em terra (borda e centro)
function formaEmTerra(f) {
  const pontos = [[0, 0]];
  if (f.h !== undefined) {
    for (const sx of [-1, 0, 1]) for (const sy of [-1, 0, 1]) pontos.push([sx * f.h, sy * f.h]);
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pontos.push([Math.cos(a) * f.r, Math.sin(a) * f.r]);
    }
  }
  return pontos.every(([dx, dy]) => dentroDaIlha(f.x + dx, f.y + dy, 2));
}

// Só outra construção ou um monte impedem (sempre com a folga mínima).
// Árvores embaixo são derrubadas; pessoas e animais saem andando.
export function podeConstruirEm(id, p) {
  const c = CONSTRUCOES[id];
  const forma = formaDaConstrucao(id, p.x, p.y);
  const lugarOk = c.local ? c.local(p) : formaEmTerra(forma);
  return (
    lugarOk &&
    mundo.estruturas.every(s => folgaEntre(forma, formaDaEstrutura(s)) >= DISTANCIA_MIN_CONSTRUCAO) &&
    mundo.montes.every(m => folgaEntre(forma, formaDoMonte(m)) >= DISTANCIA_MIN_CONSTRUCAO)
  );
}
// Árvores que ficam embaixo da construção
export function arvoresAfetadas(id, p) {
  const c = CONSTRUCOES[id];
  return mundo.arvores.filter(t =>
    c.area
      ? Math.abs(t.x - p.x) < c.raio + t.raio * 0.6 && Math.abs(t.y - p.y) < c.raio + t.raio * 0.6
      : Math.hypot(t.x - p.x, t.y - p.y) < c.raio + t.raio * 0.8,
  );
}
export function lugarLivrePerto(x, y, dist, ilha = ilhaPrincipal()) {
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const px = x + Math.cos(ang) * dist,
      py = y + Math.sin(ang) * dist;
    if (podeFicar(px, py, 10, ilha)) return { x: px, y: py };
  }
  return { x, y: y + dist };
}

// Ponto livre em terra, perto da costa na direção de (x, y) (para quem desembarca)
export function terraLivrePerto(x, y, deslocamento = 0, ilha = ilhaPrincipal()) {
  const ang0 = anguloDe(ilha, x, y) + deslocamento;
  for (const off of [0, 0.04, -0.04, 0.08, -0.08, 0.14, -0.14, 0.2, -0.2]) {
    for (const recuo of [14, 24, 36]) {
      const p = pontoNaCosta(ilha, ang0 + off, recuo);
      if (podeFicar(p.x, p.y, 10, ilha)) return p;
    }
  }
  return null;
}
