import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ESPUMA, FIM_DO_MAR, FIM_DO_RASO } from '../../game/config.js';
import { clicar, moverPonteiro } from '../../game/jogo.js';
import { dentroDaIlha, ilhaPrincipal, raioIlha } from '../../game/ilha.js';
import { useMundo } from '../../hooks/useMundo.js';
import { ALTURA, RECUO_GRAMA, doMundo, formaIlha, idDe, paraCena } from './coords.js';
import { gestos } from './gestos.js';
import { material } from './materiais.jsx';
import Instancias from './Instancias.jsx';
import { GEO } from './Peca.jsx';

// Forma no plano XY → deitada no chão (Y do shape vira Z da cena; a extrusão desce).
// Formas planas ficam com a face para baixo, por isso usam material de dois lados.
const DEITAR = [Math.PI / 2, 0, 0];

// Cores do mar, da costa para fora. O mar profundo (só jangada nível 4+) é um pouco mais escuro.
const COR_MAR = { raso: '#3d9ad6', mar: '#2a7fc4', profundo: '#2068a6' };
// Chão de cada ilha pelo tipo: a Ilha do Fogo tem areia escura e cinza vulcânica no lugar da grama
const COR_CHAO = { padrao: { areia: '#ecd193', grama: '#78c454' }, fogo: { areia: '#a89a86', grama: '#6e665c' } };
const TRANSICAO_MAR = 14; // faixa de cor intermediária entre o mar e o profundo

function extrudar(forma, profundidade) {
  return new THREE.ExtrudeGeometry(forma, { depth: profundidade, bevelEnabled: false, curveSegments: 1 });
}

// Rochas decorativas no raso, em volta da ilha (sempre as mesmas)
const ROCHAS = Array.from({ length: 34 }, (_, i) => {
  const ang = i * 2.399 + Math.sin(i * 7.1) * 0.3;
  return { ang, fora: 14 + ((i * 37) % 23), tam: 4 + ((i * 53) % 7), giro: i * 1.3 };
});

// Tufos de capim e arbustos espalhados pela grama (só enfeite)
const aleatorio = n => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};
const TUFOS = Array.from({ length: 160 }, (_, i) => ({
  ang: aleatorio(i + 1) * Math.PI * 2,
  dist: Math.sqrt(aleatorio(i + 500)) * 0.95,
  tam: 2.5 + aleatorio(i + 900) * 4,
  arbusto: aleatorio(i + 1300) < 0.2,
  giro: i,
}));
// Tufos e arbustos instanciados: 2 chamadas de desenho para os 160
const Tufos = memo(function Tufos({ estruturas, qtdEstruturas, qtdExpansoes }) {
  const { capim, arbustos } = useMemo(() => {
    const capim = [],
      arbustos = [];
    TUFOS.forEach((t, i) => {
      const r = (raioIlha(t.ang) - RECUO_GRAMA - 10) * t.dist;
      // em volta da principal, que é a origem da cena
      const X = Math.cos(t.ang) * r,
        Z = Math.sin(t.ang) * r;
      const { x, y } = doMundo(X, Z);
      // não nasce dentro de construções
      if (estruturas.some(s => Math.abs(s.x - x) < s.raio + 6 && Math.abs(s.y - y) < s.raio + 6)) return;
      if (t.arbusto)
        arbustos.push({ p: [X, ALTURA.grama + t.tam * 0.5, Z], s: [t.tam * 1.4, t.tam, t.tam * 1.4], r: [0, t.giro, 0], cor: '#4f9e3a' });
      else
        capim.push({
          p: [X, ALTURA.grama + t.tam * 0.6, Z],
          s: [t.tam * 0.45, t.tam * 1.2, t.tam * 0.45],
          r: [0, t.giro, 0],
          cor: i % 2 ? '#62b345' : '#8fd45f',
        });
    });
    return { capim, arbustos };
  }, [qtdEstruturas, qtdExpansoes]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Instancias geometria={GEO.cone} itens={capim} />
      <Instancias geometria={GEO.bola} itens={arbustos} sombra />
    </>
  );
});

// Rochas do raso, instanciadas (somem as que ficam embaixo de terra aterrada)
const Rochas = memo(function Rochas({ qtdExpansoes }) {
  const itens = useMemo(
    () =>
      ROCHAS.flatMap((r, i) => {
        const dist = raioIlha(r.ang) + r.fora;
        const X = Math.cos(r.ang) * dist,
          Z = Math.sin(r.ang) * dist;
        const { x, y } = doMundo(X, Z);
        if (dentroDaIlha(x, y, -r.tam)) return [];
        return [{ p: [X, r.tam * 0.25, Z], s: [r.tam, r.tam * 0.7, r.tam], r: [0, r.giro, 0], cor: i % 3 ? '#e4e8ec' : '#c9d0d6' }];
      }),
    [qtdExpansoes], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <Instancias geometria={GEO.rocha} itens={itens} sombra />;
});

// Faixas do mar, areia e grama de uma ilha, no referencial do centro dela.
// O mar de ilhas vizinhas se sobrepõe: cada faixa fica numa altura (profundo < transição < mar < raso
// < espuma), então onde duas se cruzam aparece a mais rasa, como deve ser.
function geometriasDaIlha(ilha) {
  const forma = (recuo, buraco = null) => formaIlha(recuo, buraco, [], ilha);
  return {
    areia: extrudar(forma(0), 14),
    grama: extrudar(forma(RECUO_GRAMA), 1.5),
    espuma: new THREE.ShapeGeometry(forma(-ESPUMA, 0)),
    raso: new THREE.ShapeGeometry(forma(-FIM_DO_RASO, -ESPUMA)),
    mar: new THREE.ShapeGeometry(forma(-FIM_DO_MAR, -FIM_DO_RASO)),
    transicao: new THREE.ShapeGeometry(forma(-(FIM_DO_MAR + TRANSICAO_MAR), -FIM_DO_MAR)),
  };
}

// versao: muda quando a ilha muda de forma (as expansões da principal). As geometrias velhas
// são descartadas, senão cada aterro deixaria uma cópia da ilha na memória da placa de vídeo.
function TerrenoDaIlha({ ilha, versao }) {
  const geo = useMemo(() => geometriasDaIlha(ilha), [ilha, versao]); // eslint-disable-line react-hooks/exhaustive-deps
  const chao = COR_CHAO[ilha.tipo] ?? COR_CHAO.padrao;
  useEffect(() => () => Object.values(geo).forEach(g => g.dispose()), [geo]);
  return (
    <group position={paraCena(ilha.x, ilha.y)}>
      <mesh geometry={geo.transicao} material={material('#2574b6', false, true)} rotation={DEITAR} position={[0, -0.12, 0]} receiveShadow />
      <mesh geometry={geo.mar} material={material(COR_MAR.mar, false, true)} rotation={DEITAR} position={[0, -0.05, 0]} receiveShadow />
      <mesh geometry={geo.raso} material={material(COR_MAR.raso, false, true)} rotation={DEITAR} position={[0, 0.05, 0]} receiveShadow />
      <mesh geometry={geo.espuma} material={material('#f4fbff', false, true)} rotation={DEITAR} position={[0, 0.3, 0]} />
      <mesh geometry={geo.areia} material={material(chao.areia)} rotation={DEITAR} position={[0, ALTURA.areia, 0]} receiveShadow />
      <mesh geometry={geo.grama} material={material(chao.grama)} rotation={DEITAR} position={[0, ALTURA.grama, 0]} receiveShadow />
      {ilha.pedras && <AnelDePedras ilha={ilha} />}
    </group>
  );
}

// Anel de pedras grandes em volta da ilha (Ilha do Fogo), com a abertura sem pedras.
// O recife da Ilhota do Tesouro é um anel fechado de corais baixos, quase à flor d'água.
// No referencial do centro da ilha.
const PASSO_PEDRAS = 13; // distância entre as pedras ao longo do anel
const CORES_CORAL = ['#e9785f', '#f2a65a', '#d4608a', '#f0c4a0'];
const AnelDePedras = memo(function AnelDePedras({ ilha }) {
  const itens = useMemo(() => {
    const p = ilha.pedras;
    const qtd = Math.round((2 * Math.PI * p.raio) / (p.recife ? PASSO_PEDRAS * 0.7 : PASSO_PEDRAS));
    const lista = [];
    for (let i = 0; i < qtd; i++) {
      const ang = (i / qtd) * Math.PI * 2;
      if (p.largura && Math.abs(Math.atan2(Math.sin(ang - p.abertura), Math.cos(ang - p.abertura))) <= p.largura) continue;
      const tam = p.espessura * (0.8 + aleatorio(i + 7) * 0.6),
        r = p.raio + (aleatorio(i + 31) - 0.5) * p.espessura * 0.6;
      if (p.recife) {
        lista.push({
          p: [Math.cos(ang) * r, -tam * 0.15, Math.sin(ang) * r],
          s: [tam * 0.8, tam * (0.4 + aleatorio(i + 63) * 0.4), tam * 0.8],
          r: [0, i * 1.7, 0],
          cor: CORES_CORAL[i % CORES_CORAL.length],
        });
        continue;
      }
      lista.push({
        p: [Math.cos(ang) * r, tam * 0.3, Math.sin(ang) * r],
        s: [tam, tam * (0.8 + aleatorio(i + 63) * 0.5), tam],
        r: [0, i * 1.7, 0],
        cor: i % 3 ? '#6f7178' : '#585a61',
      });
    }
    return lista;
  }, [ilha]);
  return <Instancias geometria={GEO.rocha} itens={itens} sombra />;
});

export default function Terreno() {
  const { expansoes, estruturas, ilhas } = useMundo();
  const qtdExpansoes = expansoes.length;

  const pontoDoEvento = e => doMundo(e.point.x, e.point.z);

  return (
    <group>
      {/* mar profundo: o resto do mapa */}
      <mesh geometry={GEO.quadrado} material={material(COR_MAR.profundo)} scale={[8000, 1, 8000]} position={[0, -0.2, 0]} receiveShadow />
      {ilhas.map(ilha => (
        <TerrenoDaIlha key={idDe(ilha)} ilha={ilha} versao={ilha === ilhaPrincipal() ? qtdExpansoes : 0} />
      ))}
      <Tufos estruturas={estruturas} qtdEstruturas={estruturas.length} qtdExpansoes={qtdExpansoes} />
      <Rochas qtdExpansoes={qtdExpansoes} />
      {/* plano invisível que recebe os toques no chão e no mar */}
      <mesh
        geometry={GEO.quadrado}
        scale={[8000, 1, 8000]}
        position={[0, ALTURA.grama, 0]}
        onPointerDown={e => {
          if (e.nativeEvent.button > 0 || gestos.pincando) return;
          clicar(pontoDoEvento(e));
        }}
        onPointerMove={e => moverPonteiro(pontoDoEvento(e))}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
