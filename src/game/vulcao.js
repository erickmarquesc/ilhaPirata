import { VULCAO } from './config.js';
import { entre } from './aleatorio.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { mundo } from './mundo.js';

// ===================== Vulcão da Ilha do Fogo =====================
// Um relógio só (mundo.vulcao): calmo → fumegando (aviso) → erupção → calmo.
// Aqui ficam o relógio e as perguntas; o que a erupção faz no mundo fica em erupcao.js.
// tempo: segundos que faltam para a próxima fase.
export function ilhaDoVulcao() {
  return mundo.ilhas.find(i => i.vulcao) ?? null;
}
// Sorteia quando o vulcão acorda pela primeira vez (em criarMundo, depois de todo o resto)
export function iniciarVulcao() {
  mundo.vulcao = { fase: 'calmo', tempo: entre(...VULCAO.intervalo) };
}
export function emErupcao() {
  return mundo.vulcao?.fase === 'erupcao';
}
export function fumegando() {
  return mundo.vulcao?.fase === 'fumegando';
}
// O vulcão está acordado (fumegando ou em erupção): ninguém começa nada na ilha
export function vulcaoAcordado() {
  return emErupcao() || fumegando();
}
// Durante a erupção ninguém pisa na ilha do vulcão
export function interditada(ilha) {
  return !!ilha?.vulcao && emErupcao();
}

// O vulcão calmo acorda no próximo quadro (atalho do modo dev, ver atalhos.js). Devolve se acordou.
export function acordarVulcao() {
  if (mundo.vulcao?.fase !== 'calmo') return false;
  mundo.vulcao.tempo = 0;
  return true;
}

// Próxima fase do relógio: [fase, duração, aviso]
const PROXIMA = {
  calmo: () => ['fumegando', VULCAO.fumaca, 'O vulcão está fumegando! 🌋'],
  fumegando: () => ['erupcao', VULCAO.erupcao, 'Erupção! Todos para fora da ilha! 🌋'],
  erupcao: () => ['calmo', entre(...VULCAO.intervalo), null],
};
// Avança o relógio. Devolve a fase em que o vulcão acabou de entrar, ou null.
export function atualizarVulcao(dt) {
  const v = mundo.vulcao;
  if (!v) return null;
  v.tempo -= dt;
  if (v.tempo > 0) return null;
  const [fase, duracao, aviso] = PROXIMA[v.fase]();
  v.fase = fase;
  v.tempo = duracao;
  const ilha = ilhaDoVulcao();
  if (aviso && ilha) textoFlutuante(ilha.x, ilha.y - 70, aviso, TOM.lava);
  return fase;
}
