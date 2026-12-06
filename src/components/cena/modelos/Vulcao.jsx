import * as THREE from 'three';
import Peca, { GEO } from '../Peca.jsx';

// ===================== Vulcão da Ilha do Fogo =====================
// Cone de pedra escura com a cratera brilhando e rios de lava descendo pelas encostas.
// No referencial do centro da ilha, com a base no chão. Os materiais que brilham chegam
// de quem usa (cena/Vulcao.jsx), que muda a intensidade conforme o vulcão acorda.
export const ALTURA_DO_VULCAO = 44;
const BASE = 27, // perto do raio em que ninguém anda (VULCAO.raio)
  TOPO = 9;

// Tronco de cone (o cone sem a ponta, onde fica a cratera)
const geoCorpo = new THREE.CylinderGeometry(TOPO, BASE, ALTURA_DO_VULCAO, 9);
const geoBorda = new THREE.CylinderGeometry(TOPO - 0.5, TOPO + 4, 4, 9, 1, true);
const geoCratera = new THREE.CircleGeometry(TOPO - 1.2, 9).rotateX(-Math.PI / 2);

// Encosta: inclinação a partir da vertical e comprimento de cima até a base
const INCLINACAO = Math.atan2(BASE - TOPO, ALTURA_DO_VULCAO);
const ENCOSTA = Math.hypot(BASE - TOPO, ALTURA_DO_VULCAO);
// Rios de lava: ângulo em volta do cone e quanto descem (fração da encosta)
const RIOS = [
  { ang: 0.4, desce: 0.95, larg: 2.6 },
  { ang: 2.3, desce: 0.7, larg: 2 },
  { ang: 3.9, desce: 0.85, larg: 2.3 },
  { ang: 5.2, desce: 0.55, larg: 1.8 },
];
// Rochas pretas em volta da base
const ROCHAS = Array.from({ length: 9 }, (_, i) => {
  const ang = i * 0.7 + Math.sin(i * 3.1);
  const d = BASE + 3 + ((i * 7) % 5);
  const tam = 3 + ((i * 5) % 4);
  return {
    p: [Math.cos(ang) * d, tam * 0.35, Math.sin(ang) * d],
    s: [tam, tam * 0.75, tam],
    r: [0.3, i * 1.9, 0.1],
    cor: i % 2 ? '#2b2730' : '#3b3640',
  };
});

function Rio({ ang, desce, larg, material }) {
  const comprimento = ENCOSTA * desce;
  // do topo para baixo, rente à encosta (um pouco para fora para não sumir dentro do cone)
  const meio = comprimento / 2; // do topo até o meio do rio, ao longo da encosta
  const r = TOPO + Math.sin(INCLINACAO) * meio + 0.6;
  const y = ALTURA_DO_VULCAO - Math.cos(INCLINACAO) * meio;
  return (
    <group rotation={[0, -ang, 0]}>
      <mesh geometry={GEO.caixa} material={material} position={[r, y, 0]} rotation={[0, 0, INCLINACAO]} scale={[0.8, comprimento, larg]} />
    </group>
  );
}

export default function Vulcao({ brilhoCratera, brilhoLava }) {
  return (
    <group>
      <Peca geo="bola" cor="#3f3840" p={[0, 1, 0]} s={[BASE + 6, 5, BASE + 6]} sombra={false} />
      <mesh geometry={geoCorpo} position={[0, ALTURA_DO_VULCAO / 2, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#4b4249" flatShading roughness={0.95} />
      </mesh>
      <mesh geometry={geoBorda} position={[0, ALTURA_DO_VULCAO, 0]} castShadow>
        <meshStandardMaterial color="#2f2a31" flatShading roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geoCratera} material={brilhoCratera} position={[0, ALTURA_DO_VULCAO - 0.6, 0]} />
      {RIOS.map((rio, i) => (
        <Rio key={i} {...rio} material={brilhoLava} />
      ))}
      {ROCHAS.map((r, i) => (
        <Peca key={i} geo="rocha" cor={r.cor} p={r.p} s={r.s} r={r.r} />
      ))}
    </group>
  );
}
