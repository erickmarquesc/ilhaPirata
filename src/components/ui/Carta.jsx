import { createContext, useContext } from 'react';

// Carta de madeira com aro de ouro (construções, pedidos aos deuses, lotes de troca).
// Estados:
// - "apagada": indisponível (falta recurso), desbotada;
// - "pronta": madeira viva com aro de ouro, sem brilho (ex.: nível máximo);
// - "disponivel": aro de ouro brilhando, mostra a fita;
// - "ativa": vira uma placa de ouro (selecionada ou em andamento).
// Tamanho e espaçamento vêm do className de quem usa.
//
// <Carta estado="disponivel" onClick={...} disabled={...} className="w-[124px] px-1.5 py-1.5">
//   <Carta.Fita>Construir!</Carta.Fita>
//   ...ilustração...
//   <Carta.Nome>Cabana</Carta.Nome>
// </Carta>
const VISUAL = {
  apagada: 'carta-madeira border-[#9a7040] opacity-60 saturate-50',
  pronta: 'carta-madeira border-[#f0bd4e]',
  disponivel: 'carta-madeira border-[#f0bd4e] shadow-[0_0_14px_rgb(245_200_76/0.6)]',
  ativa: 'ouro border-[#8a5414] shadow-[0_0_16px_rgb(245_200_76/0.85)]',
};

const CartaContext = createContext(null);

function useCarta(parte) {
  const contexto = useContext(CartaContext);
  if (!contexto) throw new Error(`<Carta.${parte}> precisa ficar dentro de <Carta>`);
  return contexto;
}

function Carta({ estado = 'apagada', className = '', children, ...props }) {
  return (
    <CartaContext.Provider value={{ estado }}>
      <button
        type="button"
        className={[
          'relative flex cursor-pointer flex-col items-center rounded-lg border-2 text-center',
          'transition duration-200 enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
          estado === 'ativa' ? 'text-[#5a2e0c]' : 'text-[#f3dcae]',
          VISUAL[estado],
          className,
        ].join(' ')}
        {...props}
      >
        {children}
      </button>
    </CartaContext.Provider>
  );
}

// Fitinha vermelha com borda de ouro no alto da carta; só aparece na carta disponível
function Fita({ children }) {
  const { estado } = useCarta('Fita');
  if (estado !== 'disponivel') return null;
  return (
    <span className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 animate-pulse rounded-sm border border-[#f0bd4e] bg-gradient-to-b from-[#e8584a] to-[#9c2a22] px-2 text-[11px] whitespace-nowrap text-white shadow-[0_2px_0_#5a2e0c] [font-family:var(--font-jogo)]">
      {children}
    </span>
  );
}

// Nome dourado; na carta ativa (de ouro) fica gravado
function Nome({ children, className = '' }) {
  const { estado } = useCarta('Nome');
  return <span className={`text-[14px] leading-tight ${estado === 'ativa' ? 'texto-gravado' : 'texto-ouro'} ${className}`}>{children}</span>;
}

Carta.Fita = Fita;
Carta.Nome = Nome;

export default Carta;
