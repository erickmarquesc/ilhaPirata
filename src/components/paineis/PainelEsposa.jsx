import { casaDe } from '../../game/cabana.js';
import { CONSTRUCOES } from '../../game/construcoes.js';
import { namorar, podeNamorar } from '../../game/familia.js';
import { useMundo } from '../../hooks/useMundo.js';
import { Botao, Painel } from '../ui/index.js';

function statusDaMae(mae, namorando, casa) {
  if (namorando) return mae.dentro ? `💕 Namorando na ${casa}...` : `💕 Indo para a ${casa} namorar...`;
  if (mae.descanso > 0) return `⏳ Trabalhando. Pode ter outro filho em ${Math.ceil(mae.descanso)}s.`;
  if (mae.cuidado > 0) return `🍼 Cuidando do bebê na ${casa}. Sai com ele já criança em ${Math.ceil(mae.cuidado)}s.`;
  if (mae.gravidez > 0) return `🤰 Grávida. O bebê nasce em ${Math.ceil(mae.gravidez)}s. Ela continua trabalhando.`;
  return 'Trabalhando: corta árvores e planta sementes.';
}

// Uma mãe da família: a Syrena (cabana) ou a nora (choupana). O botão chama o marido para namorar.
export default function PainelEsposa({ alvo: mae }) {
  const { agentes } = useMundo();
  const marido = mae.conjuge;
  const namorando = marido?.tarefa?.tipo === 'namorar';
  const casa = CONSTRUCOES[mae.casa].nome.toLowerCase();
  const filhos = agentes.filter(a => a.mae === mae && (a.tipo === 'crianca' || a.tipo === 'adolescente')).length + (mae.cuidado > 0 ? 1 : 0);
  const semCasa = !casaDe(mae);
  const dicaDaCasa = mae.casa === 'choupana' ? 'Reformem a choupana para terem filhos.' : 'Construam a cabana para terem o primeiro filho.';
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>👩 {mae.nome}</Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      <Painel.Texto>{statusDaMae(mae, namorando, casa)}</Painel.Texto>
      {marido && mae.tipo === 'nora' && <Painel.Texto>💍 Casada com {marido.nome}.</Painel.Texto>}
      <Painel.Texto>Filhos: {filhos}</Painel.Texto>
      {semCasa && (
        <Painel.Texto>
          {CONSTRUCOES[mae.casa].icone} {dicaDaCasa}
        </Painel.Texto>
      )}
      <Painel.Acoes>
        <Botao cor="amor" disabled={!podeNamorar(marido) || namorando || !!marido?.embarcado} onClick={() => namorar(marido)}>
          💕 Namorar
          {semCasa && <Botao.Detalhe>Precisa da {casa}</Botao.Detalhe>}
        </Botao>
      </Painel.Acoes>
    </>
  );
}
