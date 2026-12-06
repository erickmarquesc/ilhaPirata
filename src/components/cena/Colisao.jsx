import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mostrandoColisao } from '../../game/dev.js';
import { circulosDeColisao } from '../../game/espaco.js';
import { useMundo } from '../../hooks/useMundo.js';
import { alturaDoChao, posicionarNaCena } from './coords.js';
import { GEO } from './Peca.jsx';

// ===================== Modo dev: círculos de colisão =====================
// Desenha no chão o que podeFicar vê (ver circulosDeColisao em espaco.js): dois círculos que
// se tocam são uma colisão. Por cima de tudo, para o miolo aparecer dentro do modelo.
const MAXIMO = 2000; // por tipo
const ANEL_FINO = new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2);

function translucido(cor, opacidade) {
  return new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthTest: false, depthWrite: false });
}
// Miolo e vulcão bloqueiam (vermelho); a borda só empurra (amarelo claro); quem anda é o pé (disco branco)
const ESTILOS = {
  borda: { geometria: ANEL_FINO, material: translucido('#ffe066', 0.5) },
  miolo: { geometria: ANEL_FINO, material: translucido('#ff3b30', 0.95) },
  vulcao: { geometria: ANEL_FINO, material: translucido('#ff3b30', 0.95) },
  arvore: { geometria: ANEL_FINO, material: translucido('#ff9f1c', 0.9) },
  monte: { geometria: ANEL_FINO, material: translucido('#ff9f1c', 0.9) },
  pe: { geometria: GEO.disco, material: translucido('#ffffff', 0.8) },
};
const ACIMA_DO_CHAO = 0.6;
const auxiliar = new THREE.Object3D();

function Circulos() {
  const camadas = useRef({});
  useFrame(() => {
    const quantos = Object.fromEntries(Object.keys(ESTILOS).map(tipo => [tipo, 0]));
    for (const c of circulosDeColisao()) {
      const i = quantos[c.tipo];
      if (i >= MAXIMO) continue;
      posicionarNaCena(auxiliar, c.x, c.y, alturaDoChao(c.x, c.y) + ACIMA_DO_CHAO);
      auxiliar.scale.setScalar(c.r);
      auxiliar.updateMatrix();
      camadas.current[c.tipo].setMatrixAt(i, auxiliar.matrix);
      quantos[c.tipo] = i + 1;
    }
    for (const [tipo, mesh] of Object.entries(camadas.current)) {
      mesh.count = quantos[tipo];
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return Object.entries(ESTILOS).map(([tipo, { geometria, material }]) => (
    <instancedMesh
      key={tipo}
      ref={el => {
        camadas.current[tipo] = el;
      }}
      args={[geometria, material, MAXIMO]}
      frustumCulled={false}
      renderOrder={10}
    />
  ));
}

export default function Colisao() {
  useMundo(); // liga e desliga com o modo dev
  return mostrandoColisao() ? <Circulos /> : null;
}
