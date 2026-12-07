import { devAtivo } from './dev.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { aterrarAteLigar } from './expansao.js';
import { anguloDe, ilhaPorId, ilhaPrincipal } from './ilha.js';
import { espacoNoEstoque, ganhar } from './inventario.js';
import { tirarJangadaDoRumo } from './jangada.js';
import { mundo, notificar } from './mundo.js';
import { atualizarInventario } from './ui.js';
import { acordarVulcao } from './vulcao.js';

// ===================== Atalhos do modo dev (plano 18) =====================
// Para ver o conteúdo do arquipélago sem jogar até lá. Ficam aqui, e não em dev.js (camada 2),
// porque usam regras do domínio: o aterro, a jangada e o vulcão. Cada atalho só funciona com o
// modo dev ligado e chama a mesma regra do jogo; nenhum liga nada "por fora".

// ----- Perguntas para o painel (o botão fica apagado quando não teria efeito) -----
export function podeLigarAPonte() {
  return devAtivo() && !ilhaPorId('concha')?.ligadaA;
}
export function podeAcordarOVulcao() {
  return devAtivo() && mundo.vulcao?.fase === 'calmo';
}
export function podeGanharDev() {
  return devAtivo() && espacoNoEstoque() > 0;
}

// ----- Ações -----
// A ponte de terra até a Concha, com aterros de verdade (a jangada no rumo vai para o outro lado)
export function ligarAPonte() {
  if (!podeLigarAPonte()) return;
  const concha = ilhaPorId('concha'),
    principal = ilhaPrincipal();
  tirarJangadaDoRumo(anguloDe(principal, concha.x, concha.y));
  if (aterrarAteLigar(concha) === null) textoFlutuante(concha.x, concha.y - 60, 'Algo barrou a ponte', TOM.erro);
  notificar();
}

export function acordarOVulcao() {
  if (!podeAcordarOVulcao()) return;
  acordarVulcao();
  notificar();
}

export const GANHO_DEV = 100;
// Cada recurso que o painel dá e o que mais muda junto (o coco: a família passa a conhecer,
// como na primeira visita à Ilha das Sementes)
const AO_GANHAR = {
  obsidiana: () => {},
  coco: () => {
    mundo.comida.conheceCoco = true;
  },
};
export const RECURSOS_DEV = Object.keys(AO_GANHAR);
export function ganharDev(recurso) {
  if (!podeGanharDev() || !AO_GANHAR[recurso]) return;
  ganhar(recurso, GANHO_DEV);
  AO_GANHAR[recurso]();
  atualizarInventario();
}
