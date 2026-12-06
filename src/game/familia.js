import {
  COQUEIRO,
  DISTANCIA_MIN_ARVORES,
  NOME_MAE,
  RESERVA_SEMENTES,
  TEMPO_CUIDAR_BEBE,
  TEMPO_DESCANSO,
  TEMPO_GRAVIDEZ,
  TEMPO_NAMORAR,
  nomeDoFilho,
  nomeDoNeto,
} from './config.js';
import { entre, sortear } from './aleatorio.js';
import { cancelar, faz, novoAgente } from './agentes.js';
import { adulta, tarefaPlantar, tarefaSerrar } from './arvores.js';
import { cacavel, tarefaCacar } from './animais.js';
import { chovendo } from './chuva.js';
import { casaDe, entrarNaCabana, sairDaCabana, tarefaNaPorta } from './cabana.js';
import { TOM, luzDivina, textoFlutuante } from './efeitos.js';
import { lugarLivrePerto, podeFicar, podePlantarEm } from './espaco.js';
import { estruturaDoTipo } from './estruturas.js';
import { ilhaDe, ilhaPrincipal } from './ilha.js';
import { cabeNoEstoque } from './inventario.js';
import { monteLivreParaColetar, tarefaColetar } from './montes.js';
import { mundo } from './mundo.js';
import { algumaPausa, pausado } from './pausas.js';
import { executar, iniciarTarefa, rendimentoDe, rotuloDaTarefa } from './tarefas.js';
import { cuidarDoCampo } from './trigo.js';
import { atualizarInventario } from './ui.js';
import { tentarViagem } from './viagens.js';

// ===================== Família =====================
// Cada casal: o marido e a mulher se apontam em a.conjuge, e a mulher guarda o tipo da
// casa deles (a Syrena mora na cabana). Para namorar (e ter filhos) o casal precisa da casa pronta.
export function podeNamorar(marido = mundo.jogador) {
  const mulher = marido?.conjuge;
  return !!mulher && !!casaDe(mulher) && mulher.gravidez <= 0 && mulher.cuidado <= 0 && mulher.descanso <= 0;
}
// O marido vai até a porta da casa e a mulher vai encontrar com ele; quando os dois chegam, entram
export function namorar(marido = mundo.jogador) {
  if (!podeNamorar(marido)) return;
  cancelar(marido);
  iniciarTarefa(marido, tarefaNamorar(marido));
}
function tarefaNamorar(marido) {
  return { ...tarefaNaPorta('namorar', casaDe(marido)), par: marido.conjuge };
}
function tarefaEsperarNaCabana(mulher) {
  const { cabana } = mulher.conjuge.tarefa;
  return { ...tarefaNaPorta('esperarNaCabana', cabana), par: mulher.conjuge };
}
export function casar(marido, mulher) {
  marido.conjuge = mulher;
  mulher.conjuge = marido;
}

// Pedido do Totem da Vida (ver pedidos.js): a esposa aparece perto do totem
export function chegadaDaEsposa(totem) {
  const pos = lugarLivrePerto(totem.x, totem.y, 38);
  mundo.esposa = novoAgente('esposa', pos.x, pos.y, {
    nome: NOME_MAE,
    velocidade: 120,
    gravidez: 0,
    cuidado: 0,
    descanso: 0,
    plantarProximo: false,
    espera: 1.8,
    casa: 'cabana',
  });
  casar(mundo.jogador, mundo.esposa);
  mundo.agentes.push(mundo.esposa);
  luzDivina(pos.x, pos.y);
  textoFlutuante(totem.x, totem.y - 90, 'Os deuses atenderam!', TOM.deuses);
}

function virarAdulto(f) {
  Object.assign(f, { tipo: 'adulto', raio: 10, velocidade: 160, plantarProximo: false });
  cancelar(f);
  f.espera = 1;
  textoFlutuante(f.x, f.y - 35, f.nome + ' virou adulto!', TOM.adulto);
}
function virarAdolescente(f) {
  Object.assign(f, { tipo: 'adolescente', raio: 9, velocidade: 140, plantarProximo: false });
  cancelar(f);
  f.espera = 1;
  textoFlutuante(f.x, f.y - 35, f.nome + ' virou adolescente!', TOM.adolescente);
}
// Os filhos do Jones contam em mundo.contadorFilhos; os netos, no pai deles
const ORDEM_DOS_NETOS = 1000; // depois de todos os filhos (ver recursoPreferido em montes.js)
function nomeEOrdem(pai) {
  if (pai === mundo.jogador) {
    mundo.contadorFilhos++;
    return { nome: nomeDoFilho(mundo.contadorFilhos), ordem: mundo.contadorFilhos };
  }
  pai.filhosTidos = (pai.filhosTidos ?? 0) + 1;
  return { nome: nomeDoNeto(pai.nome, pai.filhosTidos), ordem: ORDEM_DOS_NETOS + (pai.ordem ?? 0) * 100 + pai.filhosTidos };
}
function nascerCrianca(mae) {
  const pai = mae.conjuge;
  const pos = lugarLivrePerto(mae.x, mae.y, 24, ilhaDe(mae));
  const c = novoAgente('crianca', pos.x, pos.y, {
    ilha: mae.ilha,
    raio: 7,
    velocidade: 100,
    ...nomeEOrdem(pai),
    mae,
    pai,
    geracao: (pai.geracao ?? 0) + 1,
    espera: 1,
  });
  mundo.agentes.push(c);
  textoFlutuante(mae.x, mae.y - 40, `${c.nome} virou criança!`, TOM.nascimento);
}

// Contagem para o HUD: os filhos do Jones por fase, os netos e o bebê
export function resumoFilhos() {
  const { agentes, esposa } = mundo;
  const filhos = agentes.filter(a => (a.geracao ?? 1) === 1);
  return {
    adultos: filhos.filter(a => a.tipo === 'adulto').length,
    adolescentes: filhos.filter(a => a.tipo === 'adolescente').length,
    criancas: filhos.filter(a => a.tipo === 'crianca').length,
    netos: agentes.filter(a => a.geracao === 2).length,
    bebe: !!esposa && esposa.cuidado > 0,
  };
}

// O que cada um está fazendo agora (para a árvore genealógica)
// Quem está dentro de uma casa: o lugar vem da casa (a Syrena na cabana, a nora na choupana)
const DENTRO_DE = { cabana: 'Na cabana', choupana: 'Na choupana' };
export function atividadeDe(a) {
  if (a.dentro) return faz(a, 'mae') && a.cuidado > 0 ? 'Cuidando do bebê' : DENTRO_DE[a.dentro.tipo];
  if (a.embarcado) return a.embarcado.pesca > 0 ? 'Pescando' : 'Navegando';
  if (faz(a, 'mae')) {
    if (a.cuidado > 0) return 'Cuidando do bebê';
    if (a.conjuge?.tarefa?.tipo === 'namorar') return 'Namorando';
  }
  if (a !== mundo.jogador && chovendo() && !a.tarefa) return 'Esperando a chuva passar';
  if (a.tarefa) return rotuloDaTarefa(a.tarefa) ?? 'Trabalhando';
  return a.destino && !a.semTrabalho ? 'Andando' : 'Descansando';
}

// ===================== Inteligência da família =====================
function ocupadaPorOutro(a, arvore) {
  return mundo.agentes.some(o => o !== a && o.tarefa && o.tarefa.arvore === arvore);
}
function arvoreMaisProxima(a) {
  let melhor = null,
    dist = Infinity;
  for (const t of mundo.arvores) {
    if (t.ilha !== a.ilha || !adulta(t) || ocupadaPorOutro(a, t)) continue;
    const d = Math.hypot(t.x - a.x, t.y - a.y);
    if (d < dist) {
      dist = d;
      melhor = t;
    }
  }
  return melhor;
}
function acharLugarPlantio(a, especie) {
  for (let i = 0; i < 40; i++) {
    const ang = sortear() * Math.PI * 2,
      d = entre(40, 160);
    const p = { x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d };
    if (!podePlantarEm(p, especie)) continue;
    // evita dois plantando no mesmo lugar
    if (mundo.agentes.some(o => o.tarefa && o.tarefa.tipo === 'plantar' && Math.hypot(o.tarefa.x - p.x, o.tarefa.y - p.y) < DISTANCIA_MIN_ARVORES))
      continue;
    return p;
  }
  return null;
}
function passear(a) {
  const ang = sortear() * Math.PI * 2,
    d = entre(30, 80);
  const p = { x: a.x + Math.cos(ang) * d, y: a.y + Math.sin(ang) * d };
  if (podeFicar(p.x, p.y, a.raio, ilhaDe(a))) a.destino = p;
  a.espera = entre(1.5, 3);
}
// Quanto de cada muda a família deixa sobrando (não planta abaixo disso)
const RESERVA = { pinheiro: () => mundo.inventario.sementes - RESERVA_SEMENTES, coqueiro: () => mundo.inventario.coco - COQUEIRO.reserva };
function tentarPlantar(a, especie = 'pinheiro') {
  if (RESERVA[especie]() <= 0) return false;
  const p = acharLugarPlantio(a, especie);
  if (!p) return false;
  iniciarTarefa(a, tarefaPlantar(p, especie));
  return true;
}
function presaMaisProxima(a) {
  let melhor = null,
    dist = Infinity;
  for (const an of mundo.animais) {
    if (an.ilha !== a.ilha || !cacavel(an)) continue;
    if (mundo.agentes.some(o => o !== a && o.tarefa && o.tarefa.alvo === an)) continue;
    const d = Math.hypot(an.x - a.x, an.y - a.y);
    if (d < dist) {
      dist = d;
      melhor = an;
    }
  }
  return melhor;
}
function escolherTarefa(a) {
  // Obrigação do filho adulto: coletar barro/pedra num monte livre (um filho por monte;
  // o 1º adulto prefere a pedra e o 2º o barro, ver montes.js)
  // (com o estoque cheio, nada que rende recursos é escolhido; recurso pausado pelo jogador também não)
  a.semTrabalho = false;
  if (faz(a, 'coleta')) {
    const monte = monteLivreParaColetar(a);
    if (monte && cabeNoEstoque(1)) {
      iniciarTarefa(a, tarefaColetar(monte));
      return;
    }
  }
  // Filhos adultos: com outro irmão adulto, pegam a jangada para pescar
  if (faz(a, 'navega') && tentarViagem(a)) return;
  // Adolescente e adulto caçam (a criança só planta)
  if (faz(a, 'caca') && !pausado('carne')) {
    const presa = presaMaisProxima(a);
    const caca = presa && tarefaCacar(presa);
    if (caca && cabeNoEstoque(rendimentoDe(caca))) {
      iniciarTarefa(a, caca);
      return;
    }
  }
  if (faz(a, 'serra')) {
    // Depois de cortar uma árvore, planta uma semente
    if (a.plantarProximo) {
      const especie = a.plantarProximo;
      a.plantarProximo = false;
      if (tentarPlantar(a, especie)) return;
    }
    const t = !pausado('madeira') && arvoreMaisProxima(a);
    const serrar = t && tarefaSerrar(t);
    if (serrar && cabeNoEstoque(rendimentoDe(serrar))) {
      iniciarTarefa(a, serrar);
      return;
    }
  }
  // Com o campo de trigo pronto, a criança passa a cuidar só dele
  const campo = faz(a, 'cuidaDoCampo') && estruturaDoTipo('campoTrigo');
  if (campo) {
    cuidarDoCampo(a, campo);
    return;
  }
  if (faz(a, 'planta') && tentarPlantar(a)) return;
  // sem nada para fazer por causa de uma pausa: aparece como "Descansando"
  a.semTrabalho = algumaPausa();
  passear(a);
}

// Gravidez, bebê e descanso de uma mãe (a Syrena ou a nora). Devolve true se ela não deve
// fazer mais nada neste quadro.
function cicloDaMae(a, dt) {
  if (a.gravidez > 0) {
    a.gravidez -= dt;
    if (a.gravidez <= 0) {
      a.gravidez = 0;
      a.cuidado = TEMPO_CUIDAR_BEBE;
      cancelar(a);
      textoFlutuante(a.x, a.y - 40, 'Nasceu um bebê! 👶', TOM.nascimento);
      // Cada nascimento empurra os irmãos (só os filhos desta mãe): adolescente vira adulto,
      // criança vira adolescente
      const irmaos = mundo.agentes.filter(f => f.mae === a);
      const adols = irmaos.filter(f => f.tipo === 'adolescente');
      const cris = irmaos.filter(f => f.tipo === 'crianca');
      adols.forEach(virarAdulto);
      cris.forEach(virarAdolescente);
      atualizarInventario();
    }
  }
  if (a.cuidado > 0) {
    // cuida do bebê dentro da cabana; quando sai, o bebê já é criança
    a.cuidado -= dt;
    if (a.cuidado <= 0) {
      a.cuidado = 0;
      a.descanso = TEMPO_DESCANSO;
      cancelar(a);
      sairDaCabana(a);
      nascerCrianca(a);
      atualizarInventario();
      return true;
    }
    const cabana = casaDe(a);
    if (cabana && a.tarefa?.tipo !== 'cuidarNaCabana') {
      cancelar(a);
      iniciarTarefa(a, tarefaNaPorta('cuidarNaCabana', cabana));
    }
    if (a.tarefa) executar(a, dt);
    return true; // cuidando do bebê: não faz mais nada
  }
  if (a.descanso > 0) {
    a.descanso -= dt;
    if (a.descanso <= 0) {
      a.descanso = 0;
      textoFlutuante(a.x, a.y - 40, 'Pronta para outro filho 💕', TOM.amor);
    }
  }
  // O marido chamou para namorar: vai até a porta da casa e espera por ele
  if (a.conjuge?.tarefa?.tipo === 'namorar') {
    if (a.tarefa?.tipo !== 'esperarNaCabana') {
      cancelar(a);
      iniciarTarefa(a, tarefaEsperarNaCabana(a));
    }
    executar(a, dt);
    return true;
  }
  return false;
}

// Chuva: ninguém trabalha, a família toda corre para a cabana e só sai quando parar.
// Sem cabana, ou em outra ilha (a cabana fica na principal), cada um para onde está e espera
// a chuva passar; quem estava voltando para a jangada continua.
function abrigarDaChuva(a, dt) {
  const cabana = casaDe(a);
  const longe = a.ilha !== ilhaPrincipal().id;
  if (longe && a.tarefa?.tipo === 'embarcar') {
    executar(a, dt);
    return;
  }
  if (!cabana || longe) {
    if (a.tarefa || a.destino) cancelar(a);
    a.semTrabalho = true;
    return;
  }
  if (a.tarefa?.tipo !== 'abrigarNaCabana') {
    cancelar(a);
    iniciarTarefa(a, tarefaNaPorta('abrigarNaCabana', cabana));
  }
  executar(a, dt);
}

export function atualizarFamiliar(a, dt) {
  if (a.embarcado) return; // na jangada: quem manda é a jangada
  if (faz(a, 'mae') && cicloDaMae(a, dt)) return;
  if (chovendo()) {
    abrigarDaChuva(a, dt);
    return;
  }
  if (!a.tarefa && !a.acao && !a.destino) {
    a.espera -= dt;
    if (a.espera <= 0) escolherTarefa(a);
  }
  executar(a, dt);
}

// ===================== Tarefas na cabana =====================
// O casal namora lá dentro, a esposa cuida do bebê e a família se abriga da chuva.
// Quem chega na porta entra (a.dentro) e some do mapa até a tarefa acabar.
function entrarAoChegar(a, t) {
  if (!a.dentro) entrarNaCabana(a, t.cabana);
  return true;
}
// Os dois saem da casa e ela já sai grávida
function concluirNamoro(a, t) {
  const mulher = t.par;
  sairDaCabana(a, -8);
  cancelar(mulher);
  sairDaCabana(mulher, 8);
  mulher.gravidez = TEMPO_GRAVIDEZ;
  textoFlutuante(mulher.x, mulher.y - 40, `${mulher.nome} está grávida! 🤰`, TOM.amor);
}

export const TAREFAS_DA_FAMILIA = {
  namorar: {
    rotulo: 'Namorando',
    duracao: () => TEMPO_NAMORAR,
    valida: a => podeNamorar(a) || !!a.dentro, // depois de entrar, segue até o fim
    // só entram quando a mulher também chegou na porta
    podeAvancar(a, t) {
      if (a.dentro) return true;
      if (t.par.acao?.tarefa.tipo !== 'esperarNaCabana') return false;
      entrarNaCabana(a, t.cabana);
      entrarNaCabana(t.par, t.cabana);
      return true;
    },
    concluir: concluirNamoro,
  },
  esperarNaCabana: {
    duracao: () => Infinity, // até o namoro acabar
    valida: (a, t) => t.par.tarefa?.tipo === 'namorar',
  },
  cuidarNaCabana: {
    duracao: () => Infinity, // até o bebê virar criança
    valida: a => a.cuidado > 0,
    podeAvancar: entrarAoChegar,
  },
  abrigarNaCabana: {
    rotulo: 'Fugindo da chuva',
    duracao: () => Infinity, // até a chuva parar
    valida: () => chovendo(),
    podeAvancar: entrarAoChegar,
  },
};
