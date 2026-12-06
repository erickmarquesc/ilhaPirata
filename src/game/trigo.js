import { SEMENTES_TRIGO_POR_COLHEITA, TEMPO_COLHER_TRIGO, TEMPO_PLANTAR_TRIGO, TEMPO_TRIGO_CRESCER, TRIGO_POR_COLHEITA } from './config.js';
import { entre } from './aleatorio.js';
import { cancelar } from './agentes.js';
import { ritmoDasPlantas } from './chuva.js';
import { TOM, textoFlutuante } from './efeitos.js';
import { mundo } from './mundo.js';
import { pausado } from './pausas.js';
import { iniciarTarefa, rendimentoDe } from './tarefas.js';
import { cabeNoEstoque, ganhar } from './inventario.js';
import { abrirPainel, fecharPainel } from './ui.js';

// ===================== Campo de trigo =====================
// O campo é uma grade de canteiros. Só ali dentro se planta trigo.
export function criarCanteiros(est) {
  const cols = 4,
    linhas = 4,
    passo = (est.raio * 2 - 12) / cols,
    lista = [];
  for (let l = 0; l < linhas; l++)
    for (let c = 0; c < cols; c++) {
      lista.push({
        x: est.x - est.raio + 6 + passo * (c + 0.5),
        y: est.y - est.raio + 6 + passo * (l + 0.5),
        tam: passo - 4,
        estado: 'vazio',
        idade: 0,
      });
    }
  return lista;
}
function canteiroEm(est, p) {
  return est.canteiros.find(k => Math.abs(p.x - k.x) < k.tam / 2 + 1 && Math.abs(p.y - k.y) < k.tam / 2 + 1);
}
export function contarCanteiros(est, estado) {
  return est.canteiros.filter(k => k.estado === estado).length;
}

export function atualizarCanteiros(dt) {
  const passo = dt * ritmoDasPlantas(); // na chuva cresce mais rápido
  for (const est of mundo.estruturas) {
    if (!est.canteiros) continue;
    for (const k of est.canteiros) {
      if (k.estado !== 'crescendo') continue;
      k.idade += passo;
      if (k.idade >= TEMPO_TRIGO_CRESCER) k.estado = 'maduro';
    }
  }
}
function sementesTrigoLivres(excluir = null) {
  const aCaminho = mundo.agentes.filter(o => o !== excluir && o.tarefa && o.tarefa.tipo === 'plantarTrigo').length;
  return mundo.inventario.sementesTrigo - aCaminho;
}
export function clicarCampo(est, p) {
  const { jogador } = mundo;
  const k = canteiroEm(est, p);
  if (!k) {
    abrirPainel('campo', est);
    return;
  }
  fecharPainel();
  cancelar(jogador);
  if (k.estado === 'vazio') {
    if (sementesTrigoLivres() <= 0) {
      textoFlutuante(k.x, k.y - 12, 'Sem sementes de trigo', TOM.erro);
      return;
    }
    iniciarTarefa(jogador, tarefaNoCanteiro('plantarTrigo', k));
  } else if (k.estado === 'maduro') iniciarTarefa(jogador, tarefaNoCanteiro('colher', k));
  else textoFlutuante(k.x, k.y - 12, 'Trigo crescendo (' + Math.ceil(TEMPO_TRIGO_CRESCER - k.idade) + 's)', TOM.trigo);
}
// Criança no campo: colhe o que está maduro, planta onde está vazio, senão espera no campo
export function cuidarDoCampo(a, campo) {
  a.semTrabalho = pausado('trigo'); // trigo pausado: só passeia pelo campo
  const livre = k => !mundo.agentes.some(o => o !== a && o.tarefa && o.tarefa.canteiro === k);
  const perto = lista => lista.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
  const maduro = perto(campo.canteiros.filter(k => k.estado === 'maduro' && livre(k)));
  const colher = maduro && tarefaNoCanteiro('colher', maduro);
  if (colher && !a.semTrabalho && cabeNoEstoque(rendimentoDe(colher))) {
    iniciarTarefa(a, colher);
    return;
  }
  const vazio = !a.semTrabalho && sementesTrigoLivres(a) > 0 ? perto(campo.canteiros.filter(k => k.estado === 'vazio' && livre(k))) : null;
  if (vazio) {
    iniciarTarefa(a, tarefaNoCanteiro('plantarTrigo', vazio));
    return;
  }
  const m = campo.raio - 12;
  a.destino = { x: campo.x + entre(-m, m), y: campo.y + entre(-m, m) };
  a.espera = entre(2, 4);
}

// ===================== Tarefas: plantar e colher trigo =====================
// tipo: 'plantarTrigo' ou 'colher'
export function tarefaNoCanteiro(tipo, canteiro) {
  return { tipo, canteiro, x: canteiro.x, y: canteiro.y, raio: 2 };
}

export const TAREFAS_DO_TRIGO = {
  plantarTrigo: {
    rotulo: 'Plantando trigo',
    duracao: () => TEMPO_PLANTAR_TRIGO,
    valida: (a, t) => t.canteiro.estado === 'vazio' && mundo.inventario.sementesTrigo > 0,
    concluir(a, t) {
      if (t.canteiro.estado !== 'vazio' || mundo.inventario.sementesTrigo <= 0) return;
      ganhar('sementesTrigo', -1);
      t.canteiro.estado = 'crescendo';
      t.canteiro.idade = 0;
    },
  },
  colher: {
    rotulo: 'Colhendo trigo',
    duracao: () => TEMPO_COLHER_TRIGO,
    rendimento: () => TRIGO_POR_COLHEITA + SEMENTES_TRIGO_POR_COLHEITA,
    valida: (a, t) => t.canteiro.estado === 'maduro',
    concluir(a, t) {
      if (t.canteiro.estado !== 'maduro') return;
      t.canteiro.estado = 'vazio';
      t.canteiro.idade = 0;
      ganhar('trigo', TRIGO_POR_COLHEITA);
      ganhar('sementesTrigo', SEMENTES_TRIGO_POR_COLHEITA);
      textoFlutuante(t.x, t.y - 15, '+' + TRIGO_POR_COLHEITA + ' 🌾  +' + SEMENTES_TRIGO_POR_COLHEITA + ' sementes');
    },
  },
};
