import { forwardRef } from 'react';
import { material } from '../materiais.jsx';
import { GEO } from '../Peca.jsx';

// ===================== Pinheiro =====================
// Modelo feito para raio 16. As copas ficam acessíveis pelo ref para trocar a cor
// (muda nova, árvore alvo do jogador).
export const COR_COPA = { adulta: ['#2f7a2e', '#3f9a3a'], nova: ['#6fbf4a', '#86d15c'], alvo: ['#4aa83f', '#5cc24e'] };

export const Pinheiro = forwardRef(function Pinheiro(_, copasRef) {
  const [escura, clara] = COR_COPA.adulta;
  const camadas = [
    { r: 13, h: 15, y: 13, cor: escura },
    { r: 10, h: 13, y: 21, cor: clara },
    { r: 6.5, h: 11, y: 28, cor: escura },
  ];
  return (
    <group>
      <mesh geometry={GEO.cilindro} material={material('#6b4423')} position={[0, 4, 0]} scale={[2.2, 8, 2.2]} castShadow />
      {camadas.map((c, i) => (
        <mesh
          key={i}
          ref={el => {
            if (copasRef) copasRef.current[i] = el;
          }}
          geometry={GEO.cone}
          material={material(c.cor)}
          position={[0, c.y, 0]}
          scale={[c.r, c.h, c.r]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
});

// ===================== Árvore da chuva =====================
// Nasce quando chove: tronco alto e copa redonda em bolas azul-turquesa (bem diferente do pinheiro).
// Também feita para raio 16, com as copas no ref como o pinheiro.
export const COR_COPA_CHUVA = { adulta: ['#1f7f8a', '#3fb5b0'], nova: ['#7fd8d0', '#a3eade'], alvo: ['#2f9fa8', '#5ad3ca'] };

export const ArvoreDaChuva = forwardRef(function ArvoreDaChuva(_, copasRef) {
  const [escura, clara] = COR_COPA_CHUVA.adulta;
  const bolas = [
    { p: [0, 25, 0], r: 11, cor: escura },
    { p: [-8, 21, 3], r: 7.5, cor: clara },
    { p: [7, 22, -3], r: 8, cor: escura },
    { p: [1, 32, -1], r: 6.5, cor: clara },
  ];
  return (
    <group>
      <mesh geometry={GEO.tronco} material={material('#d8cfc0')} position={[0, 8, 0]} scale={[2.4, 16, 2.4]} castShadow />
      <mesh geometry={GEO.tronco} material={material('#d8cfc0')} position={[-4, 17, 1.5]} rotation={[0, 0, 0.7]} scale={[1, 9, 1]} castShadow />
      <mesh geometry={GEO.tronco} material={material('#d8cfc0')} position={[3.5, 17, -1.5]} rotation={[0, 0, -0.6]} scale={[1, 8, 1]} castShadow />
      {bolas.map((b, i) => (
        <mesh
          key={i}
          ref={el => {
            if (copasRef) copasRef.current[i] = el;
          }}
          geometry={GEO.bolaLisa}
          material={material(b.cor)}
          position={b.p}
          scale={b.r}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
});

// ===================== Coqueiro =====================
// Nasce na Ilha das Sementes e se planta na areia (plano 12, fase 4). Tronco fino em gomos, curvado
// para um lado, folhas compridas em leque caindo para fora e três cocos embaixo da copa.
// Feito para raio 16, com as folhas no ref (para trocar a cor), como o pinheiro.
export const COR_COPA_COQUEIRO = { adulta: ['#3f8f2f', '#5aad3c'], nova: ['#8fd16a', '#a6de7e'], alvo: ['#5cb346', '#74c95a'] };

const GOMOS = Array.from({ length: 6 }, (_, i) => {
  const y = 2.6 + i * 4.6;
  return { p: [0.018 * y * y, y, 0], inclinacao: -0.036 * y, largura: 1.7 - i * 0.12 };
});
const TOPO = [0.018 * 29 * 29 + 0.6, 29.5, 0];
const FOLHAS = Array.from({ length: 7 }, (_, i) => ({ giro: (i / 7) * Math.PI * 2 + 0.3, queda: -1.75 - (i % 2) * 0.35 }));
const COCOS = [
  [1.6, -1.6, 0.6],
  [-1, -1.8, 1.3],
  [0.2, -1.9, -1.5],
];

export const Coqueiro = forwardRef(function Coqueiro(_, copasRef) {
  const [escura, clara] = COR_COPA_COQUEIRO.adulta;
  return (
    <group>
      {GOMOS.map((g, i) => (
        <mesh
          key={i}
          geometry={GEO.tronco}
          material={material(i % 2 ? '#9a7448' : '#86613a')}
          position={g.p}
          rotation={[0, 0, g.inclinacao]}
          scale={[g.largura, 5, g.largura]}
          castShadow
        />
      ))}
      <group position={TOPO}>
        {FOLHAS.map((f, i) => (
          <group key={i} rotation={[0, f.giro, 0]}>
            <group rotation={[0, 0, f.queda]}>
              <mesh
                ref={el => {
                  if (copasRef) copasRef.current[i] = el;
                }}
                geometry={GEO.cone}
                material={material(i % 2 ? clara : escura)}
                position={[0, 8, 0]}
                scale={[3, 16, 0.7]}
                castShadow
                receiveShadow
              />
            </group>
          </group>
        ))}
        {COCOS.map((p, i) => (
          <mesh key={i} geometry={GEO.bola} material={material('#6b4423')} position={p} scale={1.5} castShadow />
        ))}
      </group>
    </group>
  );
});
