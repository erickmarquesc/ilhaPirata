import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mundo } from '../../game/mundo.js';
import { useMundo } from '../../hooks/useMundo.js';
import { ALTURA } from './coords.js';
import { paraCena } from './coords.js';
import { GEO } from './Peca.jsx';
import ModeloVulcao, { ALTURA_DO_VULCAO } from './modelos/Vulcao.jsx';

// ===================== Vulcão na cena =====================
// O modelo fica parado; o que muda com o relógio do vulcão (ver vulcao.js) é lido de
// mundo.vulcao a cada quadro, sem esperar o React: o brilho da cratera e da lava, a fumaça
// (um fiapo quando calmo, crescendo ao fumegar, escura na erupção) e as bombas de lava.
const FUMACAS = 16,
  BOMBAS = 10;

// Por fase: brilho da cratera e da lava, fumaças visíveis, cor e opacidade delas, luz
const FASES = {
  calmo: { cratera: 0.9, lava: 0.5, fumacas: 3, cor: '#cfcac4', opacidade: 0.35, luz: 0 },
  fumegando: { cratera: 1.6, lava: 0.9, fumacas: 10, cor: '#9c958f', opacidade: 0.55, luz: 0.6 },
  erupcao: { cratera: 3, lava: 2.2, fumacas: FUMACAS, cor: '#4a4448', opacidade: 0.75, luz: 2.2 },
};
// Número fixo por índice (sem Math.random: o mesmo vulcão a cada quadro)
const fixo = n => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};
const SUBIDA = 70; // até onde a fumaça sobe acima da cratera

function Fumaca({ refs }) {
  const mats = useMemo(
    () => Array.from({ length: FUMACAS }, () => new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, flatShading: true })),
    [],
  );
  return mats.map((mat, i) => (
    <mesh
      key={i}
      ref={el => {
        refs.current[i] = el;
      }}
      geometry={GEO.bola}
      material={mat}
      visible={false}
    />
  ));
}

function Bombas({ refs, material }) {
  return Array.from({ length: BOMBAS }, (_, i) => (
    <mesh
      key={i}
      ref={el => {
        refs.current[i] = el;
      }}
      geometry={GEO.rocha}
      material={material}
      visible={false}
    />
  ));
}

function VulcaoAnimado() {
  const fumacas = useRef([]);
  const bombas = useRef([]);
  const luz = useRef();
  const materiais = useMemo(
    () => ({
      cratera: new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff6a1a', flatShading: true }),
      lava: new THREE.MeshStandardMaterial({ color: '#e0501a', emissive: '#ff5a10', flatShading: true }),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const fase = FASES[mundo.vulcao?.fase ?? 'calmo'];
    const t = clock.elapsedTime;
    const pulso = 0.85 + 0.15 * Math.sin(t * 3);
    materiais.cratera.emissiveIntensity = fase.cratera * pulso;
    materiais.lava.emissiveIntensity = fase.lava * pulso;
    if (luz.current) luz.current.intensity = fase.luz * pulso * 4000;

    fumacas.current.forEach((m, i) => {
      if (!m) return;
      m.visible = i < fase.fumacas;
      if (!m.visible) return;
      // cada bola sobe, cresce e some; depois recomeça na cratera
      const vida = (t * 0.18 + fixo(i)) % 1;
      const desvio = (fixo(i + 40) - 0.5) * 16 * vida;
      m.position.set(desvio + Math.sin(t * 0.5 + i) * 3 * vida, ALTURA_DO_VULCAO + 4 + vida * SUBIDA, (fixo(i + 80) - 0.5) * 16 * vida);
      m.scale.setScalar(3 + vida * 11);
      m.material.color.set(fase.cor);
      m.material.opacity = fase.opacidade * (1 - vida);
    });

    const erupcao = mundo.vulcao?.fase === 'erupcao';
    bombas.current.forEach((m, i) => {
      if (!m) return;
      m.visible = erupcao;
      if (!erupcao) return;
      // arco: sai da cratera, sobe e cai na encosta
      const vida = (t * 0.7 + fixo(i + 7)) % 1;
      const ang = fixo(i + 13) * Math.PI * 2,
        longe = 18 + fixo(i + 19) * 22,
        alto = 30 + fixo(i + 23) * 25;
      m.position.set(Math.cos(ang) * longe * vida, ALTURA_DO_VULCAO + alto * 4 * vida * (1 - vida) - vida * 20, Math.sin(ang) * longe * vida);
      m.scale.setScalar(1.6 + fixo(i + 29) * 1.4);
    });
  });

  return (
    <>
      <ModeloVulcao brilhoCratera={materiais.cratera} brilhoLava={materiais.lava} />
      <pointLight ref={luz} color="#ff7a2a" position={[0, ALTURA_DO_VULCAO + 12, 0]} distance={260} intensity={0} />
      <Fumaca refs={fumacas} />
      <Bombas refs={bombas} material={materiais.cratera} />
    </>
  );
}

// Um vulcão no centro de cada ilha que tem um (a Ilha do Fogo)
export default function Vulcao() {
  const { ilhas } = useMundo();
  return ilhas
    .filter(i => i.vulcao)
    .map(ilha => (
      <group key={ilha.id} position={paraCena(ilha.x, ilha.y, ALTURA.grama)}>
        <VulcaoAnimado />
      </group>
    ));
}
