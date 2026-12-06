import { createContext, useContext } from 'react';
import { escolherConstrucao } from '../game/obras.js';
import { CONSTRUCOES } from '../game/construcoes.js';
import { custoEvolucao, emObra, estruturaDoTipo, noNivelMaximo, requisitosDaConstrucao, requisitosOk } from '../game/estruturas.js';
import { podePagarObra } from '../game/inventario.js';
import { alternarCartas, definirModo } from '../game/ui.js';
import { useMundo } from '../hooks/useMundo.js';
import { useMiniatura } from './cena/Miniaturas.jsx';
import { Carta, ListaCusto, Moldura } from './ui/index.js';

// Cartas de construção numa moldura de madeira e ouro (canto inferior esquerdo).
// Ordem da carta: ilustração (o próprio modelo 3D), nome, status e a lista de custos.
// Disponível: aro de ouro brilhando + fita "Construir!/Evoluir!".
// Selecionada ou em obra: a carta vira uma placa de ouro. Sem recursos: apagada.
//
// <CartasConstrucao>
//   <CartasConstrucao.Carta id="cabana" />
//   ...
// </CartasConstrucao>
// Sem filhos, mostra todas as construções.
const CartasContext = createContext(null);

function useCartas(parte) {
  const contexto = useContext(CartasContext);
  if (!contexto) throw new Error(`<CartasConstrucao.${parte}> precisa ficar dentro de <CartasConstrucao>`);
  return contexto;
}

function CartasConstrucao({ children }) {
  const { ui } = useMundo();
  const abertas = ui.cartasAbertas;
  return (
    <CartasContext.Provider value={{ modo: ui.modo }}>
      <div className="pointer-events-auto max-w-[calc(100vw_-_24px)] pt-3.5">
        <Moldura className={abertas ? '' : 'min-w-[220px] pb-1.5'}>
          <Moldura.Placa>Construções</Moldura.Placa>
          <Moldura.Acao onClick={() => alternarCartas()}>{abertas ? 'Recolher (C)' : 'Mostrar (C)'}</Moldura.Acao>
          <Moldura.Corpo>
            {abertas && (
              <div className="flex gap-2.5 overflow-x-auto px-0.5 pt-3 pb-1.5">
                {children ??
                  Object.keys(CONSTRUCOES)
                    .filter(id => !CONSTRUCOES[id].semCarta)
                    .map(id => <CartaDeConstrucao key={id} id={id} />)}
              </div>
            )}
          </Moldura.Corpo>
        </Moldura>
      </div>
    </CartasContext.Provider>
  );
}

// Estado de uma carta: o que mostrar e se está disponível
function estadoDaCarta(id, modo) {
  const c = CONSTRUCOES[id];
  const existente = estruturaDoTipo(id);
  const obra = emObra(id);
  const maximo = !!existente && noNivelMaximo(existente);
  const custo = existente ? custoEvolucao(existente) : c.custo;
  const temCusto = !!custo && podePagarObra(custo);
  const temAjuda = requisitosOk(id);
  const selecionada = !existente && modo.tipo === 'construir' && modo.construcao === id;
  return {
    c,
    existente,
    obra,
    custo,
    selecionada,
    maximo,
    requisitos: requisitosDaConstrucao(id),
    disponivel: !obra && !maximo && temCusto && temAjuda,
    acao: maximo ? 'Nível máximo ⭐' : existente ? `Evoluir p/ nível ${existente.nivel + 1}` : 'Construir',
  };
}

// Ilustração: o modelo 3D da construção no nível atual (emoji enquanto a imagem é gerada)
function Ilustracao({ id, nivel, icone }) {
  const url = useMiniatura(id, nivel);
  return (
    <span className="flex h-[78px] w-full items-center justify-center">
      {url ? (
        <img src={url} alt="" draggable={false} className="h-[78px] w-[78px] object-contain drop-shadow-[0_3px_2px_rgb(0_0_0/0.45)]" />
      ) : (
        <span className="text-[34px] leading-none">{icone}</span>
      )}
    </span>
  );
}

// Prioridade do visual: ativa (selecionada ou em obra) > disponível > completa (nível máximo) > apagada
function estadoVisual(e) {
  if (e.obra || e.selecionada) return 'ativa';
  if (e.disponivel) return 'disponivel';
  if (e.maximo) return 'pronta';
  return 'apagada';
}

function CartaDeConstrucao({ id }) {
  const { modo } = useCartas('Carta');
  const e = estadoDaCarta(id, modo);
  const estado = estadoVisual(e);
  return (
    <Carta
      estado={estado}
      disabled={!e.disponivel && !e.selecionada}
      onClick={() => (e.selecionada ? definirModo(null) : escolherConstrucao(id))}
      className="w-[124px] shrink-0 px-1.5 pt-1.5 pb-1.5"
    >
      <Carta.Fita>{e.existente ? 'Evoluir!' : 'Construir!'}</Carta.Fita>
      {e.existente && (
        // moedinha de ouro com o nível
        <span className="ouro texto-gravado absolute -top-2 -left-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] shadow-[0_2px_0_#5a2e0c]">
          {e.existente.nivel}
        </span>
      )}
      {/* 1. ilustração */}
      <Ilustracao id={id} nivel={e.existente?.nivel ?? 1} icone={e.c.icone} />
      {/* 2. nome */}
      <Carta.Nome>{e.c.nome}</Carta.Nome>
      {/* 3. status */}
      <span className="mt-0.5 mb-1 text-[11px] leading-tight font-semibold opacity-90">
        {e.obra ? (e.existente ? 'Evoluindo...' : 'Em construção...') : e.acao}
      </span>
      {/* 4. recursos (e gente) necessários, um embaixo do outro */}
      {!e.obra && !e.maximo && <ListaCusto custo={e.custo} requisitos={e.requisitos} escuro={estado === 'ativa'} />}
    </Carta>
  );
}

CartasConstrucao.Carta = CartaDeConstrucao;

export default CartasConstrucao;
