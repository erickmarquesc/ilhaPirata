import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CORES_ACAO, ICONES, MONTES, NOMES_ACAO, TEMPO_PESCAR } from '../../game/config.js';
import { faz } from '../../game/agentes.js';
import { CONSTRUCOES } from '../../game/construcoes.js';
import { crescimento } from '../../game/arvores.js';
import { PEDACOS_POR_PRATO } from '../../game/config.js';
import { PRATOS } from '../../game/fogueira.js';
import { filhosParaNivel, filhosQuePodemAjudar, nivelAlvoDaObra } from '../../game/estruturas.js';
import { mundo } from '../../game/mundo.js';
import { ajudantesTrabalhando, precisaAjuda } from '../../game/obras.js';
import { emErupcao, ilhaDoVulcao, vulcaoAcordado } from '../../game/vulcao.js';
import { escalaDoMonte } from './Montes.jsx';
import { vetorNaCena } from './coords.js';
import { ALTURA_DO_VULCAO } from './modelos/Vulcao.jsx';

// Desenha num canvas 2D por cima da cena: rótulos, barras de progresso e textos flutuantes.
// Cada item tem uma posição no mundo (x, altura, y) que é projetada na tela a cada quadro.
const v = new THREE.Vector3();

function rotulo(ctx, x, y, msg, cor = '#fff') {
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(msg).width + 10;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 12, w, 16, 4);
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.fillText(msg, x, y);
}
// Balão de fala com um ícone grande (ex.: o prato que alguém da família quer)
function balao(ctx, x, y, icone, msg) {
  const sobe = Math.sin(performance.now() / 250) * 2;
  y += sobe;
  ctx.font = 'bold 11px system-ui, sans-serif';
  const w = Math.max(ctx.measureText(msg).width + 14, 40),
    h = 40;
  ctx.fillStyle = 'rgba(255,250,235,0.95)';
  ctx.strokeStyle = '#5a3a1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h, w, h, 8);
  ctx.moveTo(x - 5, y);
  ctx.lineTo(x, y + 7);
  ctx.lineTo(x + 5, y);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5a2e0c';
  ctx.fillText(msg, x, y - 5);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(icone, x, y - 19);
}
// "?" grande, balançando, em cima de uma ilha que ninguém da família visitou ainda
function interrogacao(ctx, x, y) {
  y += Math.sin(performance.now() / 400) * 4;
  ctx.fillStyle = 'rgba(20,40,60,0.6)';
  ctx.strokeStyle = '#a8f0ff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('?', x, y + 1);
  ctx.textBaseline = 'alphabetic';
}
function barra(ctx, cx, y, larg, alt, prog, cor) {
  const x = cx - larg / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 2, y - 2, larg + 4, alt + 4);
  ctx.fillStyle = cor;
  ctx.fillRect(x, y, larg * Math.min(prog, 1), alt);
}

// Altura (no 3D) de onde fica a barra de cada tarefa
function alturaDaBarra(t) {
  if (t.tipo === 'serrar') return 40 * (t.raio / 16) + 6;
  if (t.tipo === 'construir' || t.tipo === 'evoluir' || t.tipo === 'cozinhar') return CONSTRUCOES[t.construcao].altura + 6;
  return 34;
}

function desenhar(ctx, proj) {
  const { estruturas, agentes, arvores, textos, jogador } = mundo;

  // Árvores crescendo
  for (const t of arvores) {
    const c = crescimento(t);
    if (c >= 1) continue;
    const p = proj(t.x, 0, t.y);
    if (p) barra(ctx, p.x, p.y + 8, 30, 4, c, '#8fd16a');
  }

  // Montes: quanto ainda resta
  for (const m of mundo.montes) {
    const p = proj(m.x, 22 * escalaDoMonte(m) + 4, m.y);
    if (!p) continue;
    if (m.restante > 0) rotulo(ctx, p.x, p.y, ICONES[MONTES[m.tipo].recurso] + ' ' + m.restante, '#f0d8c0');
    else if (MONTES[m.tipo].recarrega === false) rotulo(ctx, p.x, p.y, '🌋 espera a erupção', '#e8e8e8');
    else rotulo(ctx, p.x, p.y, '⏳ volta em ' + Math.ceil(m.recarga) + 's', '#e8e8e8');
  }

  // Ilhas ainda não exploradas (plano 12, fase 4)
  for (const ilha of mundo.ilhas) {
    if (ilha.visitada) continue;
    const p = proj(ilha.x, ilha.vulcao ? ALTURA_DO_VULCAO + 40 : 70, ilha.y);
    if (p) interrogacao(ctx, p.x, p.y);
  }

  // Vulcão acordado: quanto falta (fumegando: para a erupção; em erupção: para acabar)
  const vulcao = ilhaDoVulcao();
  if (vulcao && vulcaoAcordado()) {
    const topo = proj(vulcao.x, ALTURA_DO_VULCAO + 10, vulcao.y);
    const msg = emErupcao() ? `🌋 Erupção! ${Math.ceil(mundo.vulcao.tempo)}s` : `💨 Erupção em ${Math.ceil(mundo.vulcao.tempo)}s`;
    if (topo) rotulo(ctx, topo.x, topo.y, msg, '#ffb080');
  }

  // Construções: nível e avisos da jangada
  for (const s of estruturas) {
    const base = proj(s.x, 0, s.area ? s.y + s.raio : s.y);
    if (base && !CONSTRUCOES[s.tipo].semNivel) rotulo(ctx, base.x, base.y + 18, 'Nv ' + s.nivel, '#ffe9b0');
    if (s.tipo === 'fogueira' && mundo.comida.servido) {
      // prato no espeto: quantos pedaços ainda restam
      const { prato, pedacos } = mundo.comida.servido;
      const topo = proj(s.x, 26, s.y);
      if (topo) rotulo(ctx, topo.x, topo.y, `${PRATOS[prato].icone} ${pedacos}/${PEDACOS_POR_PRATO}`, '#ffe9b0');
      if (topo && mundo.comida.torrando !== null) rotulo(ctx, topo.x, topo.y - 20, `🔥 torrando em ${Math.ceil(mundo.comida.torrando)}s`, '#ffb0a0');
    }
    if (s.tipo !== 'jangada') continue;
    const topo = proj(s.x, 60, s.y);
    if (!topo) continue;
    if (s.empurrar !== undefined && s.empurrar < 1) rotulo(ctx, topo.x, topo.y, 'Empurrando para a água...', '#c8e8ff');
    else if (s.pesca > 0) {
      barra(ctx, topo.x, topo.y, 44, 5, s.pesca / (s.tempoPesca || TEMPO_PESCAR), '#7ec8f0');
      rotulo(ctx, topo.x, topo.y - 8, '🎣 Pescando...', '#c8e8ff');
    } else if (s.estoqueCheio) {
      rotulo(ctx, topo.x, topo.y, 'Estoque cheio! Não dá para pescar', '#ffb0a0');
    } else if (s.tripulacao && s.tripulacao.length === 1) {
      rotulo(ctx, topo.x, topo.y, 'Esperando o segundo adulto...', '#ffe9b0');
    }
  }

  // Mães (a Syrena e a nora): gravidez, bebê, descanso
  for (const mae of agentes.filter(a => faz(a, 'mae'))) {
    const p = proj(mae.x, 30, mae.y);
    if (!p) continue;
    if (mae.gravidez > 0) rotulo(ctx, p.x, p.y, '🤰 ' + Math.ceil(mae.gravidez) + 's', '#ffc0dd');
    if (mae.cuidado > 0) rotulo(ctx, p.x, p.y, '🍼 ' + Math.ceil(mae.cuidado) + 's', '#c8e8ff');
    if (mae.descanso > 0) rotulo(ctx, p.x, p.y, '⏳ ' + Math.ceil(mae.descanso) + 's', '#e8e8e8');
  }

  // Barras de ação
  for (const a of agentes) {
    if (!a.acao) continue;
    const t = a.acao.tarefa;
    if (t.tipo === 'esperarNaCabana' || t.tipo === 'cuidarNaCabana') continue; // sem barra: o tempo aparece no rótulo da mãe
    if (t.tipo === 'pedirComida') {
      // chegou na fogueira: mostra o que quer comer
      const p = proj(a.x, 30, a.y),
        prato = PRATOS[t.prato],
        servido = mundo.comida.servido;
      if (!p) continue;
      balao(ctx, p.x, p.y - 4, prato.icone, `Quero ${prato.nome.toLowerCase()}!`);
      if (servido && servido.prato !== t.prato)
        rotulo(ctx, p.x, p.y + 22, `esperando o ${PRATOS[servido.prato].nome.toLowerCase()} acabar`, '#e8e8e8');
      continue;
    }
    if (t.tipo === 'ajudar') {
      const p = proj(a.x, 30, a.y);
      if (p) rotulo(ctx, p.x, p.y, '🔨 ajudando', '#ffe9b0');
      continue;
    }
    if (precisaAjuda(t) && !ajudantesTrabalhando(t)) {
      const p = proj(t.x, alturaDaBarra(t), t.y);
      const n = filhosParaNivel(t.construcao, nivelAlvoDaObra(t));
      const { soAdultos: adultos, ajudante } = CONSTRUCOES[t.construcao];
      const quem = adultos
        ? n > 1
          ? `${n} filhos adultos`
          : 'um filho adulto'
        : n > 1
          ? `${n} filhos adolescentes ou adultos`
          : 'um filho adolescente ou adulto';
      const msg =
        filhosQuePodemAjudar(t.construcao) >= n
          ? n > 1
            ? `Esperando os ${n} filhos chegarem para ajudar...`
            : 'Esperando o filho chegar para ajudar...'
          : (ajudante?.dica ?? `Precisa de ${quem}`);
      if (p) rotulo(ctx, p.x, p.y, msg, '#ffe9b0');
      continue;
    }
    const namorar = t.tipo === 'namorar';
    const p = namorar ? proj((a.x + t.x) / 2, 36, (a.y + t.y) / 2) : proj(t.x, alturaDaBarra(t), t.y);
    if (!p) continue;
    const pequeno = a !== jogador;
    barra(ctx, p.x, p.y, pequeno ? 40 : 60, pequeno ? 5 : 8, a.acao.tempo / a.acao.duracao, CORES_ACAO[t.tipo]);
    if (!pequeno) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(NOMES_ACAO[t.tipo] + '... ' + Math.ceil(a.acao.duracao - a.acao.tempo) + 's', p.x, p.y - 6);
    }
    if (namorar) {
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText('💕', p.x, p.y - 24 + Math.sin(performance.now() / 200) * 4);
    }
  }

  // Textos flutuantes (+20 madeira, avisos...)
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (const t of textos) {
    const p = proj(t.x, 24, t.y);
    if (!p) continue;
    ctx.globalAlpha = Math.max(t.vida / 1.6, 0);
    ctx.strokeText(t.msg, p.x, p.y);
    ctx.fillStyle = t.cor;
    ctx.fillText(t.msg, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

export default function Rotulos({ canvasRef }) {
  useFrame(({ camera, size, viewport }) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = viewport.dpr;
    const w = Math.round(size.width * dpr),
      h = Math.round(size.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const proj = (x, altura, y) => {
      vetorNaCena(v, x, y, altura).project(camera);
      if (v.z > 1) return null; // atrás da câmera
      return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height };
    };
    desenhar(ctx, proj);
  });
  return null;
}
