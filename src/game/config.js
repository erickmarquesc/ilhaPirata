// ===================== Configuração =====================
export const MUNDO = { w: 3600, h: 3600 };
export const ILHA = { x: 1800, y: 1800, raio: 330 }; // a ilha principal, no centro do mapa
// Contorno da costa: ondas somadas ao raio (freq. em voltas, amp. em fração do raio)
export const ONDAS_ILHA = [
  { freq: 3, amp: 0.08, fase: 0.7 },
  { freq: 5, amp: 0.05, fase: 2.1 },
  { freq: 7, amp: 0.03, fase: 4.0 },
];
export const VELOCIDADE = 180;
export const TEMPO_SERRAR = 5;
export const TEMPO_PLANTAR = 2;
export const TEMPO_PLANTAR_CRIANCA = 3;
export const TEMPO_CRESCER = 60;
export const TEMPO_NAMORAR = 3;
export const TEMPO_GRAVIDEZ = 30; // segundos até o bebê nascer
export const TEMPO_CUIDAR_BEBE = 60; // segundos até o bebê virar criança
export const TEMPO_DESCANSO = 60; // espera depois que o bebê vira criança para poder namorar de novo
export const MADEIRA_POR_ARVORE = 20;
export const SEMENTES_POR_ARVORE = 2;
export const DISTANCIA_MIN_ARVORES = 45; // entre os centros de duas árvores
export const DISTANCIA_MIN_PLANTIO = 6; // folga entre a muda e construções / montes
export const RECUO_GRAMA = 45; // a grama começa a essa distância da costa
export const DISTANCIA_MIN_CONSTRUCAO = 12; // folga mínima entre construções e entre construção e monte
// Colisão de quem anda: construções bloqueiam só o miolo (raio × FATOR_MIOLO) e as pessoas
// colidem pelo pé (min(raio, 10) × FATOR_PE). Para sempre sobrar passagem entre duas construções:
//   DISTANCIA_MIN_CONSTRUCAO + (1 − FATOR_MIOLO) × (rA + rB) ≥ 2 × pé + margem
// No par mais apertado (fogueira 14 + totem 16): 12 + 0,4 × 30 = 24 de folga contra 8 do pé.
export const FATOR_MIOLO = 0.6;
export const FATOR_PE = 0.4;
// Borda macia: entre o miolo e o raio cheio da construção dá para entrar, mas quem anda
// é empurrado para fora a essa velocidade (raspa na quina e escorrega em vez de parar)
export const EMPURRAO_BORDA = 70;
export const TEMPO_TRAVADO = 1.5; // quase parado tentando andar por esse tempo: atravessa por cima
export const RESERVA_SEMENTES = 4; // a família não planta se isso deixar você com menos que isso
export const TEMPO_CACAR = 3;
export const TEMPO_EMPURRAR = 3; // segundos empurrando a jangada para a água
export const VELOCIDADE_JANGADA = 120; // velocidade navegando no mar
export const ARVORES_INICIAIS = 12; // pinheiros adultos na ilha nova
export const CARDUMES_MAX = 4; // cardumes ao mesmo tempo no mar
export const PEIXES_POR_CARDUME = 5; // quantas pescas cada cardume aguenta
export const TEMPO_PESCAR = 4; // segundos por pesca
export const PEIXES_POR_PESCA = 2; // um peixe para cada adulto na jangada
export const TEMPO_NOVO_CARDUME = 20; // segundos para surgir um cardume novo
// Cardumes do mar profundo (só a jangada nível 4+ chega): 3x maiores, mais peixe e pesca mais rápida.
// A pesca de cada cardume: { pescas que ele aguenta, peixes por pesca, segundos por pesca }
export const CARDUMES_PROFUNDOS_MAX = 2;
export const PESCA_NO_MAR = { raio: 30, pescas: PEIXES_POR_CARDUME, peixes: PEIXES_POR_PESCA, tempo: TEMPO_PESCAR };
export const PESCA_NO_PROFUNDO = { raio: 90, pescas: 15, peixes: 4, tempo: 2 };
export const PESCAS_POR_VIAGEM = 3; // filhos voltam depois de pescar isso
export const DESCANSO_VIAGEM = 30; // segundos entre viagens dos filhos
export const RECARGA_CANHOES = 1.5; // segundos entre disparos do barco pirata
export const VELOCIDADE_BALA = 220; // bola de canhão: velocidade para o lado...
export const SUBIDA_BALA = 60; // ...e para cima, na saída do canhão
export const GRAVIDADE_BALA = 160;
// Canhões do barco pirata (nível 5) no referencial do barco: proa para +X, origem na linha d'água.
// xs: posição ao longo do casco | lateral: onde fica o canhão | boca: onde a bola sai
export const CANHOES = { xs: [-18, -2, 14], lateral: 15.4, boca: 19.9, altura: 7.4 };
export const TEMPO_CRIA_ANIMAL = 45; // segundos entre filhotes de um casal
export const TEMPO_CRESCER_ANIMAL = 60; // segundos para o filhote virar adulto
export const MAX_POR_ESPECIE = 6; // limite de animais de cada espécie na ilha
export const MAX_COM_ABRIGO = 10; // limite com galinheiro / curral / pasto
export const TEMPO_TRIGO_CRESCER = 45; // segundos para o trigo amadurecer
export const TEMPO_PLANTAR_TRIGO = 1.5;
export const TEMPO_COLHER_TRIGO = 2;
export const TRIGO_POR_COLHEITA = 5;
export const SEMENTES_TRIGO_INICIAIS = 1; // ganha ao construir o campo
export const SEMENTES_TRIGO_POR_COLHEITA = 2; // cada canteiro colhido devolve 2 sementes
// Estoque: a soma de todos os recursos não passa da capacidade.
// Sem moinho: 350. Cada nível do moinho soma +150.
export const ESTOQUE_BASE = 350;
export const ESTOQUE_POR_NIVEL_MOINHO = 150;

// Fogueira: Jones faz churrasco (gasta carne) ou peixada (gasta peixe).
// Quanto gasta por prato vem da tabela de níveis dela (construcoes.js).
// Cada prato rende 5 pedaços e fica no espeto até acabar.
// Depois do 1º churrasco, de tempos em tempos alguém da família para o que está fazendo
// e vai até a fogueira pedir comida.
export const TEMPO_COZINHAR = 5; // segundos por prato
export const PEDACOS_POR_PRATO = 5; // quantos pedidos um prato atende
export const TEMPO_PRIMEIRO_PEDIDO = 15; // depois do 1º churrasco
export const TEMPO_ENTRE_PEDIDOS = [40, 80]; // sorteado entre esses segundos
// Se mais da metade da família está pedindo outro prato, o do espeto torra e se perde
export const TEMPO_TORRAR = 10; // segundos de aviso antes de torrar
// Chuva pedida no Totem da Vida: durante esse tempo árvores e trigo crescem mais rápido
export const TEMPO_CHUVA = 60; // segundos de chuva
export const CRESCIMENTO_NA_CHUVA = 3; // crescem 3x mais rápido
// Árvores da chuva: nascem quando começa a chover. Comparadas ao pinheiro,
// levam FATOR_ARVORE_CHUVA vezes mais para crescer e para serrar e dão isso vezes mais madeira e sementes.
export const ARVORES_POR_CHUVA = 5;
export const FATOR_ARVORE_CHUVA = 2;
// Troca com os deuses no Totem da Vida: dá TAXA_TROCA e recebe 1.
// Oferecer o espeto na fogueira dá o favor dos deuses: por TEMPO_FAVOR segundos a troca é 1 por 1
// (não acumula: com o favor ativo não dá para oferecer de novo)
export const TEMPO_FAVOR = 15;
export const TAXA_TROCA = 2;
export const LOTES_TROCA = [10, 50, 100];

// Montes de barro e de pedra: filhos adultos coletam 1 unidade por vez, 1 filho por monte
export const QTD_POR_MONTE = 500;
export const TEMPO_COLETAR = 2; // segundos por unidade
export const TEMPO_RECARGA_MONTE = 60; // monte esgotado volta a ter 500 depois disso
export const MONTES = {
  barro: {
    nome: 'Monte de barro',
    icone: '🟫',
    recurso: 'tijolo',
    raio: 20,
    acabou: 'O monte de barro esgotou!',
    voltou: 'O monte de barro voltou!',
  },
  pedra: { nome: 'Monte de pedra', icone: '🪨', recurso: 'pedra', raio: 20, acabou: 'O monte de pedra esgotou!', voltou: 'O monte de pedra voltou!' },
  // Só na Ilha do Fogo, ao pé do vulcão. Não recarrega sozinho: quem enche é a erupção (erupcao.js).
  // Dois filhos coletam juntos (a expedição de mineração, ver viagens.js).
  obsidiana: {
    nome: 'Monte de obsidiana',
    icone: '🌑',
    recurso: 'obsidiana',
    raio: 16,
    ilha: 'fogo',
    quantidade: 200,
    recarrega: false,
    vagas: 2,
    acabou: 'A obsidiana acabou! Só a lava traz mais',
    voltou: 'A lava deixou obsidiana nova! 🌋',
  },
};
// Os campos opcionais dos montes, com o valor de barro e pedra:
//   ilha: tipo da ilha onde nasce ('principal') | quantidade: unidades cheio (QTD_POR_MONTE)
//   recarrega: volta sozinho depois de TEMPO_RECARGA_MONTE (true) | vagas: filhos coletando juntos (1)

// Vulcão da Ilha do Fogo: de tempos em tempos (intervalo sorteado, em segundos) ele fumega como
// aviso e depois entra em erupção. Ninguém fica na ilha durante a erupção; no fim, o monte de
// obsidiana volta cheio. raio: o cone no meio da ilha, onde ninguém anda.
export const VULCAO = { intervalo: [240, 360], fumaca: 20, erupcao: 30, raio: 24 };
// Expedição de mineração: dois filhos adultos vão de jangada (nível NIVEL_MINERACAO+) até o vulcão
// e coletam até OBSIDIANA_POR_MINEIRO cada
export const NIVEL_MINERACAO = 2;
export const OBSIDIANA_POR_MINEIRO = 15;
// Ferramentas de obsidiana (pedido do Totem): serrar e coletar ficam 25% mais rápidos
export const RITMO_FERRAMENTAS = 1.25;

// Expansão da ilha: aterrar um pedaço de mar perto da costa
export const CUSTO_EXPANSAO = { madeira: 50 };
export const TEMPO_ATERRAR = 4; // segundos aterrando
export const ALCANCE_EXPANSAO = 90; // distância máxima da costa até o ponto clicado
export const LARGURA_EXPANSAO = 0.18; // largura do pedaço de terra (em radianos)
// Faixas do mar em volta da costa: espuma até ESPUMA, mar raso (azul-claro) até FIM_DO_RASO,
// mar até FIM_DO_MAR e dali para fora o mar profundo (azul mais escuro).
// Os cardumes ficam sempre no mar, a pelo menos FOLGA_CARDUME_RASO do raso e do mar profundo.
export const ESPUMA = 7;
export const FIM_DO_RASO = 48;
export const FIM_DO_MAR = 230;
export const FOLGA_CARDUME_RASO = 5;
export const NIVEL_MAR_PROFUNDO = 4; // só a jangada desse nível para cima entra no mar profundo
export const ANEL_AREIA = 22; // distância da beira do mar até o meio da faixa de areia

// Espécies: f = fêmea, m = macho
export const ESPECIES = {
  ovelha: { nome: { f: 'Ovelha', m: 'Carneiro' }, icone: { f: '🐑', m: '🐏' }, raio: 9, carne: 15, velocidade: 40 },
  vaca: { nome: { f: 'Vaca', m: 'Touro' }, icone: { f: '🐄', m: '🐂' }, raio: 13, carne: 30, velocidade: 30 },
  galinha: { nome: { f: 'Galinha', m: 'Galo' }, icone: { f: '🐔', m: '🐓' }, raio: 5, carne: 5, velocidade: 55 },
};

export const ICONES = {
  madeira: '🪵',
  sementes: '🌱',
  carne: '🍖',
  peixe: '🐟',
  trigo: '🌾',
  sementesTrigo: '🌾 sem.',
  tijolo: '🧱',
  pedra: '🪨',
  obsidiana: '🌑',
  coco: '🥥',
};
// Nome curto de cada recurso, para listas de custo e dicas
export const NOMES_RECURSOS = {
  madeira: 'Madeira',
  sementes: 'Sementes',
  carne: 'Carne',
  peixe: 'Peixe',
  trigo: 'Trigo',
  sementesTrigo: 'Sem. trigo',
  tijolo: 'Tijolo',
  pedra: 'Pedra',
  obsidiana: 'Obsidiana',
  coco: 'Coco',
};

export const DICAS = {
  normal:
    'Toque no mapa para andar. Setas / WASD movem a câmera; tocar no chão ou Espaço volta para o Jones. Toque em árvores, construções, família ou animais.',
  plantar: 'Toque na grama para plantar um pinheiro (🌱) ou na areia para plantar um coqueiro (🥥). P ou Esc para sair.',
  construir: 'Toque num lugar da ilha para construir. Esc para cancelar.',
  expandir: 'Toque no mar, perto da praia, para aterrar um pedaço de terra. X ou Esc para sair.',
  navegando: 'Navegando: toque no mar para ir até lá. Pare em cima de um cardume para pescar. Perto da praia, E desembarca.',
  navegandoPirata:
    'Navegando: toque no mar para ir até lá. Espaço dispara os canhões. Pare em cima de um cardume para pescar. Perto da praia, E desembarca.',
};

// Arquipélago (plano 12): ilhas em volta da principal, só de barco.
// O ângulo de cada uma é sorteado com a semente; a distância (do centro da principal) é fixa,
// para que a progressão seja sempre a mesma. A Concha fica do lado oposto ao Fogo, ± oposta.
//   arvores: quantas nascem | margem: distância mínima da costa | centro: livre em volta do meio
//   cardumes: os cardumes do mar também nascem em volta dela (só nas que se alcançam sem o mar profundo)
export const ILHAS = {
  fogo: { distancia: 700, raio: 85, arvores: 3, margem: 28, centro: 30, cardumes: true },
  // ligavel: os aterros da principal podem chegar até ela (ver LIGACAO)
  concha: { distancia: 1300, raio: 110, arvores: 6, margem: 30, centro: 20, oposta: Math.PI / 3, ligavel: true },
  // Ilhotas de exploração (fase 4): de lado, a ~90° do Fogo. O Tesouro vai para o lado mais
  // longe da Concha (e do caminho da ponte de terra); as Sementes, para o outro.
  //   tipoArvore: o tipo das árvores que nascem nela | afastamento: entre duas delas (sem ele, DISTANCIA_MIN_ARVORES)
  sementes: { distancia: 640, raio: 75, arvores: 6, tipoArvore: 'coqueiro', margem: 18, centro: 0, afastamento: 30 },
  tesouro: { distancia: 700, raio: 48, arvores: 0, margem: 16, centro: 0 },
};
// Ponte de terra até uma ilha ligável: liga quando um ponto fica a "folga" para dentro das duas
// costas (largura para passar a pé). amostras: ângulos testados na costa da principal.
// A travessia vai pelo meio da ponte, de entrada × raio da principal até a ligação, em passos.
export const LIGACAO = { folga: 24, amostras: 720, entrada: 0.6, passo: 70 };
// Anel de pedras grandes no raso em volta da Ilha do Fogo, com uma só abertura (virada para a
// principal, com um desvio sorteado). Barra a jangada e o aterro.
//   fora: distância da costa média ao anel | largura: meia abertura (rad) | desvio: até quanto a abertura gira
export const PEDRAS_DO_FOGO = { fora: 70, espessura: 12, largura: 0.42, desvio: 0.5 };
// Recife de coral em volta da Ilhota do Tesouro: um anel sem abertura. A jangada de troncos
// (níveis 1 e 2) não passa; do bote de tábuas (passaCom) para cima, passa por cima dele.
export const RECIFE = { fora: 70, espessura: 10, passaCom: 3 };
// Coqueiro (fase 4): nasce na Ilha das Sementes e se planta na areia, com um coco.
//   crescer/serrar: segundos | madeira e cocos: o que dá cortado | achado: cocos caídos na praia
//   (primeira visita à ilha) | reserva: a família não replanta se isso deixar menos cocos que isso
// Baú da Ilhota do Tesouro (fase 4): só o Jones abre, uma vez só. tempo: segundos abrindo
export const TESOURO = { tempo: 4, recompensa: { madeira: 150, pedra: 40, tijolo: 40, obsidiana: 20 } };
export const COQUEIRO = { crescer: 80, serrar: 4, madeira: 10, cocos: 3, achado: 6, reserva: 2 };
// Nomes que aparecem no jogo (os ids do código continuam descritivos)
export const NOMES_ILHAS = { fogo: 'Ilha do Fogo', concha: 'Ilha da Concha', sementes: 'Ilha das Sementes', tesouro: 'Ilhota do Tesouro' };

// Nomes da família
export const NOME_PAI = 'Jones';
export const NOME_MAE = 'Syrena';
// A moça da Ilha da Concha (plano 12, fase 3)
export const NOME_MOCA = 'Coral';
// raioVisita: quem chega a essa distância dela conta como a primeira visita.
// passeio: até onde ela anda em volta da choupana.
export const MOCA = { raioVisita: 150, passeio: 70, velocidade: 90 };
// Filhos em ordem de nascimento; passando da lista, recomeça com "II", "III"...
export const NOMES_FILHOS = ['Jack', 'Will', 'Salazar', 'Murtogg', 'Gibbs', 'Barbossa', 'Pintel', 'Ragetti', 'Mullroy', 'Cotton', 'Teague', 'Hector'];
export function nomeDoFilho(n) {
  const nome = NOMES_FILHOS[(n - 1) % NOMES_FILHOS.length];
  const volta = Math.floor((n - 1) / NOMES_FILHOS.length);
  return volta ? `${nome} ${romano(volta + 1)}` : nome;
}
// Netos (plano 12, decisão 5): o nome do pai com "Neto" e, do segundo em diante, um número.
// O 1º filho do Will é "Will Neto", o 2º "Will Neto II"; o pai com número fica com ele ("Jack II Neto").
export function nomeDoNeto(nomeDoPai, n) {
  return n > 1 ? `${nomeDoPai} Neto ${romano(n)}` : `${nomeDoPai} Neto`;
}
const ROMANOS = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];
export function romano(n) {
  let texto = '';
  for (const [valor, letras] of ROMANOS) {
    while (n >= valor) {
      texto += letras;
      n -= valor;
    }
  }
  return texto;
}

export const FASES = {
  crianca: { icone: '🧒', texto: 'Criança. Ajuda a mãe plantando sementes. Vira adolescente quando nascer o próximo irmão.' },
  adolescente: {
    icone: '🧑',
    texto:
      'Adolescente. Caça animais adultos e, quando não há caça, corta árvores e planta sementes. Ajuda o pai a construir a jangada. Vira adulto quando nascer o próximo irmão.',
  },
  adulto: {
    icone: '🧔',
    texto:
      'Filho adulto. Sua obrigação é coletar barro e pedra nos montes (um filho por monte). Sem monte livre, caça, corta árvores e planta. Vai junto com o pai na jangada e, com outro irmão adulto, sai sozinho para pescar ou minerar obsidiana no vulcão.',
  },
};

export const CORES_ACAO = {
  serrar: '#ffd34d',
  plantar: '#8fd16a',
  construir: '#e0a95a',
  namorar: '#f08bbd',
  cacar: '#e06a4a',
  evoluir: '#e0a95a',
  plantarTrigo: '#d8c060',
  colher: '#f0d050',
  aterrar: '#e8d08a',
  coletar: '#c8794a',
  cozinhar: '#ff8a3a',
};
export const NOMES_ACAO = {
  serrar: 'Serrando',
  plantar: 'Plantando',
  construir: 'Construindo',
  namorar: 'Namorando',
  cacar: 'Caçando',
  evoluir: 'Evoluindo',
  plantarTrigo: 'Plantando trigo',
  colher: 'Colhendo',
  aterrar: 'Aterrando',
  coletar: 'Coletando',
  cozinhar: 'Cozinhando',
};
