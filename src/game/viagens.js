import { DESCANSO_VIAGEM, PEIXES_POR_PESCA, PESCAS_POR_VIAGEM } from './config.js';
import { chovendo } from './chuva.js';
import { cardumeMaisProximo, cardumeSob } from './cardumes.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { estruturaDoTipo } from './estruturas.js';
import { ilhaPrincipal, pontoTerraPerto } from './ilha.js';
import { cabeNoEstoque } from './inventario.js';
import {
  adultosLivres,
  chamarTripulante,
  desembarcarTodos,
  ilhaDaJangada,
  jangadaLivre,
  mandarEmbarcar,
  podeDesembarcar,
  podeIrAoMarProfundo,
  rumoPara,
} from './jangada.js';
import { mundo } from './mundo.js';
import { pausado } from './pausas.js';

// ===================== Viagens dos filhos adultos =====================
// Dois filhos adultos pegam a jangada sozinhos para pescar. Quem escolhe a viagem é a IA
// da família (tentarViagem); quem pilota é atualizarViagem, chamada pela jangada a cada quadro.

// ----- Pesca -----
function podePescar() {
  return !pausado('peixe') && mundo.cardumes.some(c => c.peixes > 0) && cabeNoEstoque(PEIXES_POR_PESCA);
}

// Um filho adulto livre chama outro e os dois embarcam
export function tentarViagem(a) {
  const est = estruturaDoTipo('jangada');
  if (!est || !jangadaLivre(est) || est.descansoViagem > 0 || chovendo()) return false;
  if (!podePescar()) return false;
  if (a.ilha !== ilhaDaJangada(est).id) return false; // a jangada está em outra ilha
  const outros = adultosLivres(est, [a]);
  if (!outros.length) return false; // precisa de dois adultos
  est.reservadaPor = 'filhos';
  est.viagem = null;
  mandarEmbarcar(a, est);
  mandarEmbarcar(outros[0], est);
  return true;
}

function pescaria(est, dt) {
  if (!est.viagem) est.viagem = { fase: 'ir', pescas: 0 };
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
    // a viagem sempre volta para casa, a ilha principal
    const casa = ilhaPrincipal();
    if (ilhaDaJangada(est) === casa && podeDesembarcar(est)) {
      textoFlutuante(est.x, est.y - 60, 'Os filhos voltaram da pesca!', TOM.mar);
      desembarcarTodos(est);
      est.descansoViagem = DESCANSO_VIAGEM;
    } else {
      rumoPara(est, pontoTerraPerto(est.x, est.y, casa), dt);
    }
  }
}

// ----- A cada quadro, com a jangada reservada pelos filhos -----
export function atualizarViagem(est, dt) {
  // falta tripulante: chama outro; sem ninguém para vir, a viagem é desfeita
  if (est.tripulacao.length < 2) {
    if (!chamarTripulante(est)) desembarcarTodos(est);
    return;
  }
  pescaria(est, dt);
}
