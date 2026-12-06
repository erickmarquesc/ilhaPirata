import { mundo } from './mundo.js';

// ===================== Efeitos visuais =====================
// Cores dos textos flutuantes, pelo sentido do aviso. Na engine não se escreve
// cor em hexadecimal: use (ou acrescente) um nome aqui (ver docs/padroes.md §5).
export const TOM = {
  padrao: '#ffe27a', // ganhos e obras concluídas
  erro: '#ffb0a0', // não deu, faltou ou se perdeu
  alerta: '#ffd0a0', // fome, algo acabou, produção pausada
  alegria: '#ffe9b0', // coisas boas da família e do mundo
  bom: '#c8f0b0', // plantas, retomadas e montes que voltaram
  deuses: '#fff3b0',
  chuva: '#cfe8ff',
  mar: '#c8e8ff',
  nascimento: '#c8e8ff',
  adolescente: '#b8f0e0',
  adulto: '#b8d8ff',
  amor: '#ffc0dd',
  trigo: '#f5e6a0',
  broto: '#9ff0e0',
  derrubada: '#e0c090',
  monte: '#f0d8c0',
  lava: '#ffa060', // o vulcão: fumaça, erupção e obsidiana nova
  moca: '#ffb8a8', // a moça da Ilha da Concha: a ponte, os pedidos e o casamento
  exploracao: '#a8f0ff', // ilha descoberta pela primeira vez
  tesouro: '#ffd75e', // o baú da Ilhota do Tesouro
};

export function textoFlutuante(x, y, msg, cor = TOM.padrao) {
  mundo.textos.push({ x, y, msg, cor, vida: 1.6 });
}
export function luzDivina(x, y) {
  mundo.efeitos.push({ x, y, vida: 1.8 });
}

export function atualizarEfeitos(dt) {
  const { textos, efeitos } = mundo;
  for (const t of textos) {
    t.vida -= dt;
    t.y -= 30 * dt;
  }
  for (let i = textos.length - 1; i >= 0; i--) if (textos[i].vida <= 0) textos.splice(i, 1);
  for (const f of efeitos) f.vida -= dt;
  for (let i = efeitos.length - 1; i >= 0; i--) if (efeitos[i].vida <= 0) efeitos.splice(i, 1);
}
