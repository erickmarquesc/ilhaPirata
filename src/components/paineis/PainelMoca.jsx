import { NIVEL_MAR_PROFUNDO, NOMES_ILHAS } from '../../game/config.js';
import {
  PEDIDOS_DA_MOCA,
  confianca,
  entregarPedido,
  faseDaMoca,
  pedidoAtual,
  podeEntregarPedido,
  responderPedidoDeCasamento,
} from '../../game/moca.js';
import { useMundo } from '../../hooks/useMundo.js';
import { Botao, Custo, Painel } from '../ui/index.js';

// O que a moça diz em cada fase (moca.js)
const FALAS = {
  sozinha: () => `Uma moça vive sozinha na ${NOMES_ILHAS.concha}. Só se chega lá pelo mar profundo, com a jangada nível ${NIVEL_MAR_PROFUNDO}.`,
  esperandoPonte: () => '"Sua ilha é longe demais. Traga a terra até aqui." Aterre uma ponte de terra da sua ilha até a dela.',
  escolhendo: () => '"Vou esperar alguém para mim." Ela escolhe um filho adulto solteiro.',
};

function BarraDeConfianca() {
  const porcento = Math.round(confianca() * 100);
  return (
    <div className="my-1.5 h-2 overflow-hidden rounded bg-white/15" title={`Confiança: ${porcento}%`}>
      <div className="h-full bg-amor" style={{ width: `${porcento}%` }} />
    </div>
  );
}

function Pedidos({ filho, entregues }) {
  const pedido = pedidoAtual();
  return (
    <>
      <Painel.Texto>
        💗 Pedidos para <strong>{filho.nome}</strong> ({entregues} de {PEDIDOS_DA_MOCA.length}):
      </Painel.Texto>
      <BarraDeConfianca />
      <Painel.Texto>"{pedido.fala}"</Painel.Texto>
      <Painel.Acoes>
        <Botao cor="amor" disabled={!podeEntregarPedido()} onClick={entregarPedido}>
          <Botao.Nome>
            {pedido.icone} Entregar: {pedido.nome}
          </Botao.Nome>
          <Botao.Detalhe>
            <Custo custo={pedido.custo} />
          </Botao.Detalhe>
        </Botao>
      </Painel.Acoes>
    </>
  );
}

function PedidoDeCasamento({ moca, filho }) {
  return (
    <>
      <BarraDeConfianca />
      <Painel.Texto>
        {moca.nome} quer casar com <strong>{filho.nome}</strong>. Você permite?
      </Painel.Texto>
      <Painel.Acoes>
        <Botao cor="amor" onClick={() => responderPedidoDeCasamento(true)}>
          💍 Permitir o casamento
        </Botao>
        <Botao cor="areia" onClick={() => responderPedidoDeCasamento(false)}>
          ✋ Recusar
          <Botao.Detalhe>Ela escolhe outro filho e recomeça os pedidos</Botao.Detalhe>
        </Botao>
      </Painel.Acoes>
    </>
  );
}

// A moça da Ilha da Concha, antes do casamento
export default function PainelMoca({ alvo: moca }) {
  const { moca: estado } = useMundo();
  const fase = faseDaMoca();
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>🐚 {moca.nome}</Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      {FALAS[fase] && <Painel.Texto>{FALAS[fase]()}</Painel.Texto>}
      {fase === 'pedidos' && <Pedidos filho={estado.filho} entregues={estado.pedido} />}
      {fase === 'aguardandoPai' && <PedidoDeCasamento moca={moca} filho={estado.filho} />}
    </>
  );
}
