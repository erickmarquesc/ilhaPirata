import { COQUEIRO, NOMES_ILHAS } from './config.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { dentroDoContorno, ilhaPrincipal } from './ilha.js';
import { ganhar } from './inventario.js';
import { mundo } from './mundo.js';
import { abrirConquistaDaExploracao, atualizarInventario } from './ui.js';

// ===================== Explorar o arquipélago (plano 12, fase 4) =====================
// Cada ilha de fora nasce com visitada: false e um "?" em cima (Rotulos.jsx). Na primeira vez
// que alguém da família pisa nela, fora da jangada, ela é descoberta: aviso, e o achado da ilha
// (se tiver). Com todas descobertas, abre a conquista "Explorador do arquipélago".
// Medido pelo contorno da ilha (e não por a.ilha): depois da ponte, quem anda na Concha é da principal.

// O que se ganha na primeira visita de cada ilha: (ilha, quem) => void
export const ACHADOS = {
  // Cocos caídos na praia: já dá para plantar o primeiro coqueiro, e a família passa a conhecer o coco
  sementes(ilha, quem) {
    ganhar('coco', COQUEIRO.achado);
    mundo.comida.conheceCoco = true;
    textoFlutuante(quem.x, quem.y - 40, `+${COQUEIRO.achado} 🥥 caídos na praia!`, TOM.exploracao);
  },
};

export function ilhasDeFora() {
  return mundo.ilhas.filter(i => i !== ilhaPrincipal());
}
export function explorouTudo() {
  return ilhasDeFora().every(i => i.visitada);
}
// A moça vive na Concha desde o começo: ela não conta como visita
function daFamilia(a) {
  return a.tipo !== 'moca';
}
function quemPisou(ilha) {
  return mundo.agentes.find(a => daFamilia(a) && !a.embarcado && dentroDoContorno(ilha, a.x, a.y)) ?? null;
}

function descobrir(ilha, quem) {
  ilha.visitada = true;
  textoFlutuante(ilha.x, ilha.y - 50, `${NOMES_ILHAS[ilha.id] ?? 'Ilha'} descoberta!`, TOM.exploracao);
  ACHADOS[ilha.id]?.(ilha, quem);
  atualizarInventario();
  if (explorouTudo()) abrirConquistaDaExploracao();
}

export function atualizarExploracao() {
  for (const ilha of mundo.ilhas) {
    if (ilha.visitada) continue;
    const quem = quemPisou(ilha);
    if (quem) descobrir(ilha, quem);
  }
}
