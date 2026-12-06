import Peca from '../Peca.jsx';

// ===================== Choupana da moça (Ilha da Concha) =====================
// Nível 0: choupana redonda de palha, torta, com uma fogueirinha e conchas na entrada.
// Nível 1 (reformada, a casa do casal): paredes de tábuas, porta de madeira, telhado novo
// com uma concha grande no topo e uma guirlanda de conchas.
// Raio 22; +Z é a frente (a porta).
const PALHA = '#c9a35a',
  PALHA_ESCURA = '#a8843f',
  BARRO = '#b08a62',
  TABUA = '#8b6a45',
  CONCHA = '#f4d7c8',
  CORAL = '#e8735a';

function Conchas({ y, raio, qtd }) {
  return Array.from({ length: qtd }, (_, i) => {
    const ang = (i / qtd) * Math.PI * 2;
    return <Peca key={i} geo="bola" cor={i % 2 ? CONCHA : CORAL} p={[Math.cos(ang) * raio, y, Math.sin(ang) * raio]} s={[1.6, 1.2, 1.6]} />;
  });
}

function Fogueirinha() {
  return (
    <group position={[17, 0, 14]}>
      {[0, 1, 2, 3, 4].map(i => {
        const ang = (i / 5) * Math.PI * 2;
        return <Peca key={i} geo="rocha" cor="#7d7468" p={[Math.cos(ang) * 3.4, 0.8, Math.sin(ang) * 3.4]} s={1.3} />;
      })}
      <Peca geo="cone" cor="#ff9a3a" p={[0, 2.8, 0]} s={[1.8, 4, 1.8]} sombra={false} />
      <Peca geo="cone" cor="#ffd060" p={[0, 2.4, 0]} s={[1, 2.6, 1]} sombra={false} />
    </group>
  );
}

function Simples() {
  return (
    <group>
      <Peca geo="cilindro" cor={BARRO} p={[0, 8, 0]} s={[15, 16, 15]} r={[0.03, 0, -0.02]} />
      <Peca geo="cone" cor={PALHA} p={[0, 24, 0]} s={[21, 18, 21]} r={[0.04, 0.3, 0]} />
      <Peca geo="cone" cor={PALHA_ESCURA} p={[1, 32, 0]} s={[6, 6, 6]} r={[0.1, 0, 0.12]} />
      <Peca cor="#3a2618" p={[0, 6, 14.6]} s={[7, 12, 1]} />
      <Conchas y={1} raio={18} qtd={5} />
      <Fogueirinha />
    </group>
  );
}

function Reformada() {
  return (
    <group>
      <Peca geo="octogono" cor={TABUA} p={[0, 9, 0]} s={[17, 18, 17]} />
      <Peca geo="octogono" cor="#6e5236" p={[0, 1, 0]} s={[19, 2, 19]} />
      <Peca geo="cone" cor={PALHA} p={[0, 27, 0]} s={[23, 17, 23]} />
      <Peca geo="bola" cor={CONCHA} p={[0, 37, 0]} s={[3.6, 2.6, 3.6]} />
      <Peca cor="#5a3a22" p={[0, 7.5, 16.4]} s={[8, 15, 1.2]} />
      <Peca geo="bola" cor="#e6c56a" p={[2.6, 7.5, 17.2]} s={0.8} />
      <Peca cor="#3a4a52" p={[-10, 11, 13.5]} s={[4, 4, 1]} r={[0, -0.4, 0]} />
      <Conchas y={19} raio={17.5} qtd={10} />
      <Fogueirinha />
    </group>
  );
}

export function Choupana({ est }) {
  return est?.nivel >= 1 ? <Reformada /> : <Simples />;
}
