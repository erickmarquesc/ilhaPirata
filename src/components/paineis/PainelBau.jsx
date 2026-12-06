import { ICONES, TESOURO } from '../../game/config.js';
import { abrirBau, bauAberto, motivoNaoAbrirBau } from '../../game/exploracao.js';
import { useMundo } from '../../hooks/useMundo.js';
import { Botao, Painel } from '../ui/index.js';

// Baú da Ilhota do Tesouro (plano 12, fase 4): fechado, o Jones abre uma vez só; aberto, fica vazio.
export default function PainelBau() {
  const { jogador } = useMundo();
  const aberto = bauAberto();
  const motivo = motivoNaoAbrirBau();
  const abrindo = jogador.tarefa?.tipo === 'abrirBau';
  const tesouro = Object.entries(TESOURO.recompensa)
    .map(([r, q]) => `${q} ${ICONES[r]}`)
    .join(' + ');
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>💰 Baú do tesouro</Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      <Painel.Texto>
        {aberto
          ? 'O baú está aberto e vazio. Só sobrou a lembrança.'
          : 'Um baú velho, meio enterrado na areia. Alguém deixou isso aqui há muito tempo.'}
      </Painel.Texto>
      {!aberto && (
        <Painel.Acoes>
          <Botao cor="obra" ativo={abrindo} disabled={!!motivo || abrindo} onClick={abrirBau}>
            <Botao.Nome>🗝️ {abrindo ? 'Abrindo...' : 'Abrir o baú'}</Botao.Nome>
            <Botao.Detalhe>Dentro: {tesouro}</Botao.Detalhe>
            {motivo && !abrindo && <Botao.Detalhe falta>{motivo}</Botao.Detalhe>}
          </Botao>
        </Painel.Acoes>
      )}
    </>
  );
}
