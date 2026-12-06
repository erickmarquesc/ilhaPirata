import { ESPECIES, TEMPO_CACAR, TEMPO_CRESCER_ANIMAL, TEMPO_CRIA_ANIMAL } from './config.js';
import { entre, escolher, sortear } from './aleatorio.js';
import { cancelar, liberarAlvo } from './agentes.js';
import { luzDivina, textoFlutuante } from './efeitos.js';
import { lugarLivrePerto, podeFicar } from './espaco.js';
import { abrigoDe, carneDe, estruturaDoTipo, limiteEspecie } from './estruturas.js';
import { ganhar, gastarRecursos, temRecursos } from './inventario.js';
import { mover } from './movimento.js';
import { mundo } from './mundo.js';
import { PEDIDOS } from './pedidos.js';
import { iniciarTarefa } from './tarefas.js';
import { atualizarInventario, fecharPainel } from './ui.js';

// ===================== Animais =====================
// reprodutor: animal enviado pelos deuses (o casal). Não pode ser caçado.
export function novoAnimal(especie, sexo, x, y, reprodutor) {
  const E = ESPECIES[especie];
  return {
    especie,
    sexo,
    x,
    y,
    reprodutor,
    raio: E.raio,
    velocidade: E.velocidade,
    idade: reprodutor ? TEMPO_CRESCER_ANIMAL : 0,
    destino: null,
    espera: entre(1, 3),
    cria: 0,
    dir: 1,
  };
}
export function nomeAnimal(an) {
  return ESPECIES[an.especie].nome[an.sexo];
}
export function iconeAnimal(an) {
  return ESPECIES[an.especie].icone[an.sexo];
}
export function animalAdulto(an) {
  return an.idade >= TEMPO_CRESCER_ANIMAL;
}
export function cacavel(an) {
  return !an.reprodutor && animalAdulto(an);
}
export function casal(especie) {
  const r = mundo.animais.filter(a => a.especie === especie && a.reprodutor);
  return { f: r.find(a => a.sexo === 'f'), m: r.find(a => a.sexo === 'm') };
}
export function qtdEspecie(especie) {
  return mundo.animais.filter(a => a.especie === especie).length;
}
// Espécies que ainda não têm o casal completo (1 fêmea + 1 macho)
export function especiesIncompletas() {
  return Object.keys(ESPECIES).filter(e => {
    const c = casal(e);
    return !(c.f && c.m);
  });
}

export function pedirAnimal(id) {
  const p = PEDIDOS[id];
  const totem = estruturaDoTipo('totem');
  const opcoes = especiesIncompletas();
  if (!totem || !opcoes.length || !temRecursos(p.custo)) return;
  gastarRecursos(p.custo);
  const especie = escolher(opcoes);
  const c = casal(especie);
  // Nunca duas fêmeas ou dois machos: vem o sexo que falta
  const sexo = c.f ? 'm' : c.m ? 'f' : escolher(['f', 'm']);
  const pos = lugarLivrePerto(totem.x, totem.y, 42);
  const an = novoAnimal(especie, sexo, pos.x, pos.y, true);
  mundo.animais.push(an);
  luzDivina(pos.x, pos.y);
  textoFlutuante(totem.x, totem.y - 90, `Os deuses enviaram ${sexo === 'f' ? 'uma' : 'um'} ${nomeAnimal(an).toLowerCase()}!`, '#fff3b0');
  atualizarInventario();
  fecharPainel();
}

export function animalEm(p) {
  return mundo.animais.find(a => Math.hypot(p.x - a.x, p.y - (a.y - a.raio * 0.6)) < a.raio + 8);
}
function sendoCacado(an) {
  return mundo.agentes.some(a => a.acao && a.acao.tarefa.alvo === an);
}

// O jogador vai caçar o animal (tira a presa de quem já estava indo)
export function cacar(an) {
  const { jogador } = mundo;
  liberarAlvo('alvo', an);
  cancelar(jogador);
  iniciarTarefa(jogador, tarefaCacar(an));
}

// ===================== Tarefa: caçar =====================
export function tarefaCacar(an) {
  return { tipo: 'cacar', alvo: an, x: an.x, y: an.y, raio: an.raio };
}
export const TAREFAS_DOS_ANIMAIS = {
  cacar: {
    rotulo: 'Caçando',
    duracao: () => TEMPO_CACAR,
    rendimento: t => carneDe(t.alvo.especie),
    valida: (a, t) => mundo.animais.includes(t.alvo),
    concluir(a, t) {
      const an = t.alvo;
      const i = mundo.animais.indexOf(an);
      if (i < 0) return;
      mundo.animais.splice(i, 1);
      const carne = carneDe(an.especie);
      ganhar('carne', carne);
      textoFlutuante(an.x, an.y - 25, '+' + carne + ' 🍖');
    },
  },
};

// ===================== Locomoção =====================
// O animal tem um rumo que gira aos poucos (anda em curvas) e uma velocidade que
// acelera e freia suavemente: sai devagar, desacelera ao chegar e nas curvas fechadas.
const GIRO_POR_SEGUNDO = 3; // quanto o rumo pode virar por segundo (rad)
const DISTANCIA_DE_FREIO = 25; // começa a frear a essa distância do destino

function andar(an, dt) {
  const vx = an.destino.x - an.x,
    vy = an.destino.y - an.y;
  const dist = Math.hypot(vx, vy);
  if (dist < 3) {
    an.destino = null;
    an.vel = 0;
    return;
  }
  const alvo = Math.atan2(vy, vx);
  if (an.rumo === undefined) an.rumo = alvo;
  const dif = Math.atan2(Math.sin(alvo - an.rumo), Math.cos(alvo - an.rumo));
  const giro = GIRO_POR_SEGUNDO * dt;
  an.rumo += Math.max(-giro, Math.min(giro, dif));
  // mais devagar perto do destino e quando ainda está virando
  const alinhado = Math.max(0, Math.cos(dif));
  const desejada = an.velocidade * Math.min(1, dist / DISTANCIA_DE_FREIO) * (0.3 + 0.7 * alinhado);
  an.vel = (an.vel || 0) + (desejada - (an.vel || 0)) * Math.min(1, dt * 3);
  const dx = Math.cos(an.rumo),
    dy = Math.sin(an.rumo);
  if (Math.abs(dx) > 0.1) an.dir = Math.sign(dx);
  if (!mover(an, dx, dy, dt, an.vel)) {
    an.destino = null;
    an.vel = 0;
  }
}

export function atualizarAnimais(dt) {
  const { animais } = mundo;
  // Casais completos têm filhotes
  for (const e of Object.keys(ESPECIES)) {
    const c = casal(e);
    if (!c.f || !c.m) continue;
    if (qtdEspecie(e) >= limiteEspecie(e)) continue;
    c.f.cria += dt;
    if (c.f.cria >= TEMPO_CRIA_ANIMAL) {
      c.f.cria = 0;
      const pos = lugarLivrePerto(c.f.x, c.f.y, ESPECIES[e].raio + 8);
      const filhote = novoAnimal(e, escolher(['f', 'm']), pos.x, pos.y, false);
      filhote.mae = c.f;
      animais.push(filhote);
      textoFlutuante(c.f.x, c.f.y - 25, 'Nasceu um filhote!', '#ffe9b0');
      atualizarInventario();
    }
  }

  for (const an of animais) {
    const E = ESPECIES[an.especie];
    if (an.idade < TEMPO_CRESCER_ANIMAL) an.idade += dt;
    an.raio = E.raio * (animalAdulto(an) ? 1 : 0.6);
    if (sendoCacado(an)) continue; // fica parado

    if (!an.destino) {
      an.espera -= dt;
      if (an.espera <= 0) {
        const abrigo = abrigoDe(an.especie);
        let p;
        if (abrigo) {
          // com abrigo: passeia só dentro da cerca
          const m = abrigo.raio - an.raio - 4;
          p = { x: abrigo.x + entre(-m, m), y: abrigo.y + entre(-m, m) };
        } else {
          // filhote fica perto da mãe
          const base = !animalAdulto(an) && an.mae && animais.includes(an.mae) ? an.mae : an;
          const ang = sortear() * Math.PI * 2,
            d = entre(20, 70);
          p = { x: base.x + Math.cos(ang) * d, y: base.y + Math.sin(ang) * d };
        }
        if (podeFicar(p.x, p.y, an.raio)) an.destino = p;
        an.espera = entre(2, 5);
      }
      continue;
    }
    andar(an, dt);
  }
}
