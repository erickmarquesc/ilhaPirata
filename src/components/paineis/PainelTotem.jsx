import { useState } from 'react';
import { ICONES, NOMES_RECURSOS, TAXA_TROCA } from '../../game/config.js';
import { LOTES_TROCA, RECURSOS_TROCA, podeTrocar, recebidoNaTroca, trocarComDeuses } from '../../game/oferenda.js';
import { PEDIDOS, podeRealizarPedido, realizarPedido } from '../../game/pedidos.js';
import { useMundo } from '../../hooks/useMundo.js';
import { Carta, ListaCusto, Medalhao, Painel } from '../ui/index.js';

// Totem da Vida numa moldura de madeira e ouro (como a Família e as Construções):
// os pedidos aos deuses em cartas e a troca de um recurso por outro em medalhões.
// Abre no Painel com a variante "moldura" (ver VARIANTES no PainelInteracao).
const icone = r => ICONES[r].split(' ')[0];

export default function PainelTotem({ alvo }) {
  const { favor } = useMundo();
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>🗿 Totem da Vida</Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      <Painel.Corpo>
        <p className="m-0 mt-1 text-center text-[12px] leading-snug text-[#f3dcae]">
          <span className="texto-ouro text-[13px]">Nível {alvo?.nivel ?? 1}</span> · Faça uma oferenda e peça algo aos deuses.
        </p>
        <Secao titulo="Pedidos">
          <div className="grid grid-cols-2 gap-2 pt-2">
            {Object.entries(PEDIDOS).map(([id, p]) => (
              <CartaPedido key={id} id={id} pedido={p} />
            ))}
          </div>
        </Secao>
        <Secao titulo="Troca com os deuses">
          <TrocaComDeuses favor={favor} />
        </Secao>
      </Painel.Corpo>
    </>
  );
}

// Título de seção entre dois filetes de ouro
function Secao({ titulo, children }) {
  return (
    <section className="mt-2.5">
      <h3 className="texto-ouro m-0 mb-1 flex items-center gap-2 text-[14px] font-normal">
        <span className="h-[2px] flex-1 rounded-full bg-[#d9a441]/70" />
        {titulo}
        <span className="h-[2px] flex-1 rounded-full bg-[#d9a441]/70" />
      </h3>
      {children}
    </section>
  );
}

// Pedido como carta de madeira: disponível brilha com a fita "Pedir!"; indisponível fica apagada
function CartaPedido({ id, pedido: p }) {
  useMundo();
  const disponivel = p.disponivel();
  const pode = podeRealizarPedido(id);
  return (
    <Carta estado={pode ? 'disponivel' : 'apagada'} disabled={!pode} onClick={() => realizarPedido(id)} className="flex-1 px-1.5 pt-1.5 pb-1.5">
      <Carta.Fita>Pedir!</Carta.Fita>
      <span className="text-[28px] leading-none drop-shadow-[0_2px_1px_rgb(0_0_0/0.45)]">{p.icone}</span>
      <Carta.Nome className="mt-1 mb-1">{p.nome}</Carta.Nome>
      {disponivel ? <ListaCusto custo={p.custo} /> : <span className="rounded-md bg-black/30 px-1 py-0.5 text-[11px] leading-tight">{p.motivo}</span>}
    </Carta>
  );
}

// Escambo com os deuses: escolhe o que dar e o que receber (medalhões) e o lote (cartas)
function TrocaComDeuses({ favor }) {
  const [dar, setDar] = useState('madeira');
  const [receber, setReceber] = useState('pedra');
  return (
    <>
      <p className="m-0 text-center text-[12px] leading-snug text-[#f3dcae]">
        {favor > 0 ? (
          <>
            <span className="texto-ouro text-[13px]">✨ Favor dos deuses</span> · troca 1 por 1 por mais {Math.ceil(favor)}s
          </>
        ) : (
          <>
            Taxa <span className="texto-ouro text-[13px]">{TAXA_TROCA} por 1</span> · ofereça o espeto na fogueira para ganhar ✨ favor
          </>
        )}
      </p>
      <EscolhaRecurso rotulo="Dar" valor={dar} onEscolher={setDar} />
      <EscolhaRecurso rotulo="Receber" valor={receber} onEscolher={setReceber} />
      {dar === receber ? (
        <p className="m-0 mt-2 text-center text-[12px] font-semibold text-[#ff8a7a]">Escolha recursos diferentes</p>
      ) : (
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {LOTES_TROCA.map(qtd => (
            <Lote key={qtd} dar={dar} receber={receber} qtd={qtd} />
          ))}
        </div>
      )}
    </>
  );
}

// Fileira de medalhões com o recurso e quanto se tem; o escolhido ganha aro de ouro brilhando
function EscolhaRecurso({ rotulo, valor, onEscolher }) {
  const { inventario } = useMundo();
  return (
    <div className="mt-1.5">
      <span className="texto-ouro text-[12px]">{rotulo}</span>
      <div className="flex justify-between gap-0.5">
        {RECURSOS_TROCA.map(r => {
          const escolhido = valor === r;
          return (
            <Medalhao
              key={r}
              onClick={() => onEscolher(r)}
              escolhido={escolhido}
              aria-pressed={escolhido}
              title={NOMES_RECURSOS[r]}
              className={`w-[34px] pt-0.5 ${escolhido ? '' : 'opacity-75'}`}
            >
              <Medalhao.Icone>{icone(r)}</Medalhao.Icone>
              <span className="texto-ouro text-[10px] leading-tight tabular-nums">{inventario[r]}</span>
            </Medalhao>
          );
        })}
      </div>
    </div>
  );
}

// Lote como cartinha: o que se dá em cima, o que se recebe embaixo
function Lote({ dar, receber, qtd }) {
  const pode = podeTrocar(dar, receber, qtd);
  return (
    <Carta estado={pode ? 'disponivel' : 'apagada'} disabled={!pode} onClick={() => trocarComDeuses(dar, receber, qtd)} className="px-1 py-1">
      <span className="text-[12px] leading-tight">
        Dá <span className="texto-ouro text-[14px]">{qtd}</span> {icone(dar)}
      </span>
      <span className="text-[10px] leading-none opacity-70">▼</span>
      <span className="text-[12px] leading-tight">
        Ganha <span className="texto-ouro text-[14px]">{recebidoNaTroca(qtd)}</span> {icone(receber)}
      </span>
    </Carta>
  );
}
