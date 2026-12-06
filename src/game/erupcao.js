import { TOM } from './efeitos.js';
import { estruturaDoTipo } from './estruturas.js';
import { ilhaDaJangada, irEmbarcar } from './jangada.js';
import { encherMonte } from './montes.js';
import { mundo } from './mundo.js';
import { atualizarVulcao, emErupcao, ilhaDoVulcao } from './vulcao.js';

// ===================== Erupção =====================
// O que a erupção faz no mundo. Sem dano: ninguém morre e nada se perde.
// - Durante a erupção ninguém fica na ilha: o Jones (e o filho que veio com ele) corre para
//   a jangada. A expedição de mineração dos filhos volta sozinha (ver viagens.js).
// - No fim, o monte de obsidiana volta cheio: é a lava que traz a obsidiana nova.

function encherObsidiana(ilha) {
  for (const m of mundo.montes) if (m.ilha === ilha.id && m.tipo === 'obsidiana') encherMonte(m, TOM.lava);
}

// O Jones na ilha do vulcão vai para a jangada; irEmbarcar já chama um filho adulto de lá
function tirarOJones(ilha) {
  const { jogador } = mundo;
  if (jogador.embarcado || jogador.ilha !== ilha.id || jogador.tarefa?.tipo === 'embarcar') return;
  const est = estruturaDoTipo('jangada');
  if (est && ilhaDaJangada(est) === ilha) irEmbarcar(est);
}

export function atualizarErupcao(dt) {
  const ilha = ilhaDoVulcao();
  if (!ilha) return;
  const fase = atualizarVulcao(dt);
  if (fase === 'calmo') encherObsidiana(ilha); // a erupção acabou
  if (emErupcao()) tirarOJones(ilha);
}
