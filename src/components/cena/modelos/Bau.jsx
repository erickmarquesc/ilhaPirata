import Peca from '../Peca.jsx';

// ===================== Baú do tesouro (Ilhota do Tesouro) =====================
// Arca de madeira com cintas e fechadura de ferro, meio enterrada na areia.
// Nível 0: fechado. Nível 1: aberto e vazio, com a tampa caída para trás.
// Raio 14; +Z é a frente (a fechadura).
const MADEIRA = '#7a4a24',
  MADEIRA_CLARA = '#946033',
  FERRO = '#3e3f44',
  OURO = '#e3ad45',
  AREIA = '#e2c487',
  FUNDO = '#2a1709';

// Tampa arredondada (cilindro deitado, a metade de baixo some dentro da caixa). Fica no
// referencial da dobradiça (atrás, no alto da caixa): o meio dela está 7 para a frente.
function Tampa() {
  return (
    <group position={[0, 0, 7]}>
      <Peca geo="cilindro" cor={MADEIRA_CLARA} s={[7, 22, 7]} r={[0, 0, Math.PI / 2]} />
      {[-7, 0, 7].map(x => (
        <Peca key={x} geo="cilindro" cor={FERRO} p={[x, 0, 0]} s={[7.4, 1.6, 7.4]} r={[0, 0, Math.PI / 2]} />
      ))}
    </group>
  );
}

export function Bau({ est }) {
  const aberto = est?.nivel >= 1;
  return (
    <group rotation={[0, 0.35, 0]}>
      {/* areia amontoada em volta */}
      <Peca geo="bolaLisa" cor={AREIA} p={[0, -1, 0]} s={[17, 4, 13]} sombra={false} />
      {/* caixa */}
      <Peca cor={MADEIRA} p={[0, 5, 0]} s={[22, 11, 14]} />
      {[-7, 0, 7].map(x => (
        <Peca key={x} cor={FERRO} p={[x, 5, 0]} s={[1.6, 11.4, 14.4]} />
      ))}
      {aberto ? (
        <>
          {/* por dentro, vazio */}
          <Peca cor={FUNDO} p={[0, 10.6, 0]} s={[19.5, 0.4, 11.5]} sombra={false} />
          {/* a tampa caída para trás, na dobradiça */}
          <group position={[0, 10.5, -7]} rotation={[-2.1, 0, 0]}>
            <Tampa />
          </group>
        </>
      ) : (
        <>
          <group position={[0, 10.5, -7]}>
            <Tampa />
          </group>
          {/* fechadura */}
          <Peca cor={OURO} p={[0, 9, 7.3]} s={[3, 3.6, 0.8]} />
        </>
      )}
    </group>
  );
}
