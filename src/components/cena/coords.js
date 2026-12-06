import * as THREE from 'three';
import { ILHA, RECUO_GRAMA } from '../../game/config.js';
import { dentroDe, ilhaEm, ilhaPrincipal, raioDe, raioIlha } from '../../game/ilha.js';

// Mundo do jogo (x, y) → cena 3D (X, altura, Z). O centro da ilha principal fica na origem.
export const ALTURA = { agua: 0, areia: 2, grama: 3.5 };
export { RECUO_GRAMA };

export function paraCena(x, y, h = 0) {
  return [x - ILHA.x, h, y - ILHA.y];
}
export function doMundo(X, Z) {
  return { x: X + ILHA.x, y: Z + ILHA.y };
}
// As duas abaixo escrevem no objeto que já existe, sem criar array: são para o useFrame,
// que roda a cada quadro (paraCena é para a prop position do JSX).
export function vetorNaCena(v, x, y, h = 0) {
  return v.set(x - ILHA.x, h, y - ILHA.y);
}
export function posicionarNaCena(obj, x, y, h = 0) {
  vetorNaCena(obj.position, x, y, h);
  return obj;
}

// Altura do chão num ponto do mundo (mar, areia ou grama), em qualquer ilha
export function alturaDoChao(x, y) {
  const ilha = ilhaEm(x, y);
  if (!ilha) return ALTURA.agua;
  return dentroDe(ilha, x, y, RECUO_GRAMA) ? ALTURA.grama : ALTURA.areia;
}

// Contorno da ilha como THREE.Shape (no plano X/Z, ver Terreno), em volta do centro dela
export function contornoIlha(recuo, extras = [], passos = 240, ilha = ilhaPrincipal()) {
  const pts = [];
  for (let i = 0; i < passos; i++) {
    const a = (i / passos) * Math.PI * 2,
      r = raioDe(ilha, a, extras) - recuo;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return pts;
}
export function formaIlha(recuo, buraco = null, extras = [], ilha = ilhaPrincipal()) {
  const passos = ilha === ilhaPrincipal() ? 240 : 120; // as ilhas pequenas precisam de menos pontos
  const forma = new THREE.Shape(contornoIlha(recuo, extras, passos, ilha));
  if (buraco !== null) forma.holes.push(new THREE.Path(contornoIlha(buraco, [], passos, ilha)));
  return forma;
}

// Só a faixa de terra que uma expansão acrescenta: costa nova por fora, costa atual por dentro
export function formaExpansao(nova, passos = 48) {
  const pts = [];
  const abertura = nova.larg * 3;
  for (let i = 0; i <= passos; i++) {
    const a = nova.ang - abertura + (2 * abertura * i) / passos,
      r = raioIlha(a, [nova]);
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  for (let i = passos; i >= 0; i--) {
    const a = nova.ang - abertura + (2 * abertura * i) / passos,
      r = raioIlha(a) - 1;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return new THREE.Shape(pts);
}

// Id estável para objetos do mundo (usado como key no React)
const ids = new WeakMap();
let proximoId = 0;
export function idDe(obj) {
  let id = ids.get(obj);
  if (!id) {
    id = ++proximoId;
    ids.set(obj, id);
  }
  return id;
}
