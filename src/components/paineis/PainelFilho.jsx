import { FASES } from '../../game/config.js';
import { estruturaDoTipo } from '../../game/estruturas.js';
import { namorar, podeNamorar } from '../../game/familia.js';
import { PAUSAVEIS } from '../../game/pausas.js';
import { useMundo } from '../../hooks/useMundo.js';
import { Botao, Painel } from '../ui/index.js';

// O filho casado chama a mulher para namorar, como o Jones faz com a Syrena
function Casamento({ filho }) {
  const mulher = filho.conjuge;
  const namorando = filho.tarefa?.tipo === 'namorar';
  return (
    <>
      <Painel.Texto>💍 Casado com {mulher.nome}.</Painel.Texto>
      <Painel.Acoes>
        <Botao cor="amor" disabled={!podeNamorar(filho) || namorando || !!filho.embarcado} onClick={() => namorar(filho)}>
          💕 Chamar para namorar
          {namorando && <Botao.Detalhe>Indo para a choupana...</Botao.Detalhe>}
          {!namorando && !podeNamorar(filho) && mulher.gravidez <= 0 && mulher.cuidado <= 0 && mulher.descanso <= 0 && (
            <Botao.Detalhe falta>Precisa reformar a choupana</Botao.Detalhe>
          )}
        </Botao>
      </Painel.Acoes>
    </>
  );
}

export default function PainelFilho({ alvo: filho }) {
  const { pausas } = useMundo();
  const pausados = Object.keys(PAUSAVEIS).filter(r => pausas[r]);
  const fase = FASES[filho.tipo];
  const texto =
    filho.tipo === 'crianca' && estruturaDoTipo('campoTrigo')
      ? 'Criança. Cuida do campo de trigo: planta e colhe. Vira adolescente quando nascer o próximo irmão.'
      : fase.texto;
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>
          {fase.icone} {filho.nome}
        </Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      {filho.geracao > 1 && <Painel.Texto>👴 Neto do Jones, filho de {filho.pai.nome}.</Painel.Texto>}
      <Painel.Texto>{texto}</Painel.Texto>
      {filho.conjuge && <Casamento filho={filho} />}
      {pausados.length > 0 && <Painel.Texto>⏸ Produção pausada: {pausados.map(r => PAUSAVEIS[r].icone).join(' ')}</Painel.Texto>}
    </>
  );
}
