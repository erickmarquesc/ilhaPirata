import * as THREE from 'three';
import Peca from '../Peca.jsx';

// ===================== Montes de recursos =====================
// Modelos feitos para raio 20; quem chama escala conforme o que resta no monte.

// Monte de barro com uns tijolos já moldados ao lado
export function MonteBarro() {
  return (
    <group>
      <Peca geo="bola" cor="#9c5530" p={[0, 3, 0]} s={[20, 9, 17]} />
      <Peca geo="bola" cor="#b0663a" p={[-6, 8, -2]} s={[11, 8, 10]} r={[0, 0.6, 0]} />
      <Peca geo="bola" cor="#8a4a28" p={[7, 7, 3]} s={[9, 6, 8]} r={[0, 1.2, 0]} />
      <Peca geo="bola" cor="#c27a48" p={[1, 12, 0]} s={[6, 5, 6]} />
      {/* tijolos empilhados */}
      <group position={[16, 0, 12]} rotation={[0, -0.4, 0]}>
        {[
          [-3, 1.2, 0],
          [3, 1.2, 0],
          [0, 3.6, 0],
        ].map((p, i) => (
          <Peca key={i} cor={i === 2 ? '#c4553a' : '#b84a2e'} p={p} s={[5.6, 2.4, 3]} />
        ))}
      </group>
    </group>
  );
}

// Pilha de pedras de vários tamanhos
const PEDRAS = [
  [0, 6, 0, 13, '#9aa0a6', 0.3],
  [-10, 4, 4, 8, '#b8bec4', 1.1],
  [10, 4, -3, 9, '#7d848b', 2],
  [4, 3.5, 11, 6, '#aab0b6', 0.7],
  [-7, 3, -10, 7, '#8c9298', 2.6],
  [2, 13, -2, 7, '#c3c9ce', 1.7],
];
export function MontePedra() {
  return (
    <group>
      {PEDRAS.map(([x, y, z, t, cor, giro], i) => (
        <Peca key={i} geo="rocha" cor={cor} p={[x, y, z]} s={[t, t * 0.8, t]} r={[0.2, giro, 0.1]} />
      ))}
    </group>
  );
}

// Monte de obsidiana: blocos pretos e vidrados, com lascas pontudas de aresta cortante.
// O vidro reflete (pouca rugosidade, um pouco de metal) e tem um fio de brilho roxo.
const vidro = cor => new THREE.MeshStandardMaterial({ color: cor, roughness: 0.15, metalness: 0.45, flatShading: true });
const VIDRO = { preto: vidro('#15121b'), roxo: vidro('#2c2140'), fio: vidro('#4a3a66') };
// [x, y, z, largura, altura, giro, inclinação, vidro]
const LASCAS = [
  [0, 9, 0, 6, 18, 0.2, 0.08, 'preto'],
  [-7, 6, 4, 4.5, 12, 1.4, -0.35, 'roxo'],
  [8, 6, -2, 5, 13, 2.6, 0.4, 'preto'],
  [3, 5, 8, 3.5, 10, 0.9, 0.5, 'fio'],
  [-5, 4.5, -8, 4, 9, 2.1, -0.45, 'preto'],
  [10, 3.5, 8, 3, 7, 0.4, 0.6, 'roxo'],
];
const BLOCOS = [
  [-9, 3, -1, 7, 'preto', 0.4],
  [6, 3, 6, 6, 'roxo', 1.3],
  [1, 3, -7, 6.5, 'preto', 2.2],
  [-3, 2.5, 9, 5, 'fio', 0.8],
];
export function MonteObsidiana() {
  return (
    <group>
      {BLOCOS.map(([x, y, z, t, v, giro], i) => (
        <Peca key={`b${i}`} geo="rocha" cor="#15121b" material={VIDRO[v]} p={[x, y, z]} s={[t, t * 0.7, t]} r={[0.3, giro, 0.2]} />
      ))}
      {LASCAS.map(([x, y, z, larg, alt, giro, incl, v], i) => (
        <Peca key={`l${i}`} geo="cone" cor="#15121b" material={VIDRO[v]} p={[x, y, z]} s={[larg, alt, larg]} r={[incl, giro, incl * 0.5]} />
      ))}
    </group>
  );
}

export const MODELOS_MONTE = { barro: MonteBarro, pedra: MontePedra, obsidiana: MonteObsidiana };
