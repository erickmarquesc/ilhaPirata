import { ILHA, ONDAS_ILHA } from './config.js';

// A ilha principal é sempre a primeira de mundo.ilhas. Só ela tem expansões (aterros).
function novaIlhaPrincipal() {
  return { id: 'principal', tipo: 'principal', x: ILHA.x, y: ILHA.y, raio: ILHA.raio, ondas: ONDAS_ILHA, visitada: true };
}

// Ponteiro ainda sem posição: longe de tudo, para não destacar nada
const FORA_DA_TELA = { x: -999, y: -999 };

// ===================== Estado do mundo =====================
// Todo o estado mutável do jogo fica neste objeto. A engine altera direto
// e avisa a interface (React) chamando notificar().
export const mundo = {
  semente: 0, // semente dos sorteios desta partida (ver aleatorio.js)
  inventario: null,
  ilhas: [novaIlhaPrincipal()], // { id, tipo, x, y, raio, ondas, visitada }; a primeira é a principal
  arvores: [],
  estruturas: [],
  expansoes: [], // pedaços de terra aterrados: { ang, alt, larg }
  montes: [], // montes de barro, pedra e obsidiana: { tipo, x, y, raio, ilha, restante, recarga }
  agentes: [],
  jogador: null,
  esposa: null,
  contadorFilhos: 0,
  pausas: null, // produção da família pausada pelo jogador: { carne, peixe, madeira, pedra, tijolo, trigo, obsidiana }
  favor: 0, // favor dos deuses: segundos que faltam (oferenda na fogueira; enquanto isso a troca no totem é 1 → 1)
  chuva: 0, // segundos de chuva que faltam (pedida no totem, ver chuva.js)
  vulcao: null, // relógio do vulcão da Ilha do Fogo: { fase: 'calmo' | 'fumegando' | 'erupcao', tempo } (ver vulcao.js)
  moca: null, // a moça da Concha: { fase, agente, filho, pedido, recusados } (ver moca.js)
  ferramentas: false, // ferramentas de obsidiana (pedido do Totem): serrar e coletar mais rápidos
  comida: null, // fogueira: { conhece, conheceCoco, servido: { prato, pedacos }, pedidos: [{ quem, prato }], espera, torrando }
  animais: [],
  cardumes: [],
  relogioCardume: 0,
  textos: [],
  efeitos: [],
  balas: [], // bolas de canhão do barco pirata (ver canhoes.js)
  estouros: [], // clarão, fumaça e respingo dos disparos
  relogioUI: 0, // segundos desde a última atualização da interface (ver passo em jogo.js)
  teclas: {},
  visao: null, // câmera solta (setas / WASD): ponto do mapa onde ela olha; null = segue o jogador
  ponteiro: { ...FORA_DA_TELA },
  dev: false, // modo dev (só no npm run dev, ver dev.js)
  devColisao: false, // modo dev: desenha os círculos de colisão no chão
  ui: null,
};

export function limparMundo() {
  Object.assign(mundo, {
    semente: 0,
    inventario: { madeira: 0, sementes: 0, carne: 0, peixe: 0, trigo: 0, sementesTrigo: 0, tijolo: 0, pedra: 0, obsidiana: 0, coco: 0 },
    ilhas: [novaIlhaPrincipal()],
    arvores: [],
    estruturas: [],
    expansoes: [],
    montes: [],
    agentes: [],
    jogador: null,
    esposa: null,
    contadorFilhos: 0,
    favor: 0,
    chuva: 0,
    vulcao: null,
    moca: null,
    ferramentas: false,
    pausas: { carne: false, peixe: false, madeira: false, pedra: false, tijolo: false, trigo: false, obsidiana: false },
    comida: { conhece: false, conheceCoco: false, servido: null, pedidos: [], espera: 0, torrando: null },
    animais: [],
    cardumes: [],
    relogioCardume: 0,
    textos: [],
    efeitos: [],
    balas: [],
    estouros: [],
    relogioUI: 0,
    teclas: {},
    visao: null,
    ponteiro: { ...FORA_DA_TELA },
    dev: mundo.dev, // o modo dev continua ligado ao reiniciar
    devColisao: mundo.devColisao,
    ui: {
      modo: { tipo: null, construcao: null },
      cartasAbertas: true, // cartas de construção (tecla C recolhe/mostra)
      painel: null, // { tipo, alvo }
      conquista: null, // modal: { construcao } (recém-concluída) ou { exploracao: true } (todas as ilhas visitadas)
      piscar: {}, // recurso -> contador (cada ganho/gasto incrementa)
    },
  });
}

// ===================== Store (ponte com o React) =====================
let versao = 0;
const ouvintes = new Set();

export function notificar() {
  versao++;
  for (const f of ouvintes) f();
}
export function assinar(f) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}
export function obterVersao() {
  return versao;
}
