// Medalhão de madeira com aro de ouro (recursos do inventário, escolha de recurso na troca).
// Com onClick vira botão; sem, é só um quadro.
// "piscando": brilha quando o valor muda. "escolhido": aro de ouro aceso.
//
// <Medalhao onClick={...} escolhido={...} title="Madeira" className="px-1 pt-1">
//   <Medalhao.Icone>🪵</Medalhao.Icone>
//   <strong>12</strong>
// </Medalhao>
function Medalhao({ onClick, escolhido = false, piscando = false, className = '', children, ...props }) {
  const classe = [
    'medalhao relative flex flex-col items-center rounded-lg transition duration-300',
    piscando ? 'scale-105 shadow-[0_0_10px_rgb(255_215_94/0.9)]' : '',
    escolhido ? 'scale-105 !border-[#ffd75e] shadow-[0_0_0_2px_#ffd75e,0_0_10px_rgb(255_215_94/0.8)]' : '',
    onClick
      ? 'cursor-pointer text-white hover:brightness-115 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white'
      : '',
    className,
  ].join(' ');
  if (!onClick)
    return (
      <div className={classe} {...props}>
        {children}
      </div>
    );
  return (
    <button type="button" onClick={onClick} className={classe} {...props}>
      {children}
    </button>
  );
}

function Icone({ children }) {
  return <span className="text-base leading-none drop-shadow-[0_1px_0_rgb(0_0_0/0.5)]">{children}</span>;
}

Medalhao.Icone = Icone;

export default Medalhao;
