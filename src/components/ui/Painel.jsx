import { createContext, useContext } from 'react';
import Moldura from './Moldura.jsx';

// Caixa dos painéis do jogo, em duas variantes:
// - "escura" (padrão): caixa preta semitransparente, usada no HUD e no painel de interação;
// - "moldura": moldura de madeira e ouro; o título vira a placa de ouro e o fechar, o ✕ do canto.
// O Corpo só faz diferença na moldura (deixa o conteúdo acima das cantoneiras).
//
// <Painel variante="escura" onFechar={...} destaque>
//   <Painel.Cabecalho>
//     <Painel.Titulo>Título</Painel.Titulo>
//     <Painel.Fechar />
//   </Painel.Cabecalho>
//   <Painel.Corpo>
//     <Painel.Texto>...</Painel.Texto>
//     <Painel.Acoes>...</Painel.Acoes>
//   </Painel.Corpo>
// </Painel>
const PainelContext = createContext(null);

function usePainel(parte) {
  const contexto = useContext(PainelContext);
  if (!contexto) throw new Error(`<Painel.${parte}> precisa ficar dentro de <Painel>`);
  return contexto;
}

function Painel({ children, variante = 'escura', onFechar = null, destaque = false, className = '', ...props }) {
  return (
    <PainelContext.Provider value={{ variante, onFechar, destaque }}>
      {variante === 'moldura' ? (
        <Moldura className={className} {...props}>
          {children}
        </Moldura>
      ) : (
        <section className={`rounded-md bg-black/65 px-3 py-2 ${className}`} {...props}>
          {children}
        </section>
      )}
    </PainelContext.Provider>
  );
}

// Na moldura, título e fechar se posicionam sozinhos na borda: o cabeçalho não ocupa espaço
function Cabecalho({ children }) {
  const { variante } = usePainel('Cabecalho');
  if (variante === 'moldura') return children;
  return <header className="mb-1 flex items-center justify-between gap-2">{children}</header>;
}

function Titulo({ children }) {
  const { variante, destaque } = usePainel('Titulo');
  if (variante === 'moldura') return <Moldura.Placa>{children}</Moldura.Placa>;
  return <h2 className={`m-0 font-semibold ${destaque ? 'text-base' : 'text-[13px] opacity-80'}`}>{children}</h2>;
}

function Fechar() {
  const { variante, onFechar } = usePainel('Fechar');
  if (!onFechar) return null;
  if (variante === 'moldura')
    return (
      <Moldura.Acao onClick={onFechar} aria-label="Fechar">
        ✕
      </Moldura.Acao>
    );
  return (
    <button
      type="button"
      aria-label="Fechar"
      onClick={onFechar}
      className="cursor-pointer border-0 bg-transparent px-1 text-lg leading-none text-white"
    >
      ×
    </button>
  );
}

function Corpo({ children }) {
  const { variante } = usePainel('Corpo');
  if (variante === 'moldura') return <Moldura.Corpo>{children}</Moldura.Corpo>;
  return children;
}

function Texto({ children }) {
  return <p className="my-1 text-sm leading-snug">{children}</p>;
}

function Acoes({ children }) {
  return <div>{children}</div>;
}

Painel.Cabecalho = Cabecalho;
Painel.Titulo = Titulo;
Painel.Fechar = Fechar;
Painel.Corpo = Corpo;
Painel.Texto = Texto;
Painel.Acoes = Acoes;

export default Painel;
