import { qtdEspecie } from '../../game/animais.js';
import { ESPECIES } from '../../game/config.js';
import { CONSTRUCOES } from '../../game/construcoes.js';
import { limiteDoAbrigo, noNivelMaximo, requisitosDaConstrucao, requisitosOk } from '../../game/estruturas.js';
import { capacidadeDoEstoque, podePagarObra, totalNoEstoque } from '../../game/inventario.js';
import { faseDaMoca } from '../../game/moca.js';
import { evoluir } from '../../game/obras.js';
import { useMundo } from '../../hooks/useMundo.js';
import { Botao, Custo, Painel } from '../ui/index.js';

// Abrigo de animais: quantos tem, o limite do nível atual e o do próximo
function InfoAbrigo({ estrutura }) {
  const { abrigo } = CONSTRUCOES[estrutura.tipo];
  const nome = ESPECIES[abrigo].nome.f.toLowerCase() + 's';
  const limite = limiteDoAbrigo(estrutura.tipo, estrutura.nivel);
  return (
    <>
      <Painel.Texto>
        {ESPECIES[abrigo].icone.f} {qtdEspecie(abrigo)} de {limite} {nome}.
      </Painel.Texto>
      <Painel.Texto>
        {noNivelMaximo(estrutura)
          ? 'Nível máximo.'
          : `No nível ${estrutura.nivel + 1}: até ${limiteDoAbrigo(estrutura.tipo, estrutura.nivel + 1)} ${nome}.`}
      </Painel.Texto>
    </>
  );
}

// Moinho: estoque atual e o do próximo nível
function InfoMoinho({ estrutura }) {
  return (
    <>
      <Painel.Texto>
        📦 Estoque: {totalNoEstoque()} de {capacidadeDoEstoque(estrutura.nivel)}.
      </Painel.Texto>
      <Painel.Texto>
        {noNivelMaximo(estrutura) ? 'Nível máximo.' : `No nível ${estrutura.nivel + 1}: até ${capacidadeDoEstoque(estrutura.nivel + 1)}.`}
      </Painel.Texto>
    </>
  );
}

// Choupana da moça: depois do casamento, a reforma a torna a casa do casal
function InfoChoupana({ estrutura }) {
  const { jogador } = useMundo();
  const c = CONSTRUCOES.choupana;
  if (estrutura.nivel >= 1) return <Painel.Texto>💕 A casa do casal. Os netos nascem aqui.</Painel.Texto>;
  if (faseDaMoca() !== 'casada') return <Painel.Texto>Pequena demais para uma família. Depois de um casamento, dá para reformar.</Painel.Texto>;
  const reformando = jogador.tarefa?.tipo === 'evoluir' && jogador.tarefa.estrutura === estrutura;
  const faltas = requisitosDaConstrucao('choupana').filter(r => !r.ok);
  return (
    <>
      <Painel.Texto>Do jeito que está, não serve de casa: o casal só tem filhos depois da reforma.</Painel.Texto>
      <Painel.Acoes>
        <Botao cor="obra" disabled={reformando || !podePagarObra(c.niveis[0].custo) || !requisitosOk('choupana')} onClick={() => evoluir('choupana')}>
          <Botao.Nome>🔨 Reformar a choupana</Botao.Nome>
          <Botao.Detalhe>
            <Custo custo={c.niveis[0].custo} /> · {c.niveis[0].tempo}s com o marido ajudando
          </Botao.Detalhe>
          {faltas.map(r => (
            <Botao.Detalhe key={r.chave} falta>
              {r.dica}
            </Botao.Detalhe>
          ))}
        </Botao>
      </Painel.Acoes>
    </>
  );
}

// Painel genérico para construções sem ações próprias (cabana, cercados...)
export default function PainelEstrutura({ alvo: estrutura }) {
  const c = CONSTRUCOES[estrutura.tipo];
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>
          {c.icone} {c.nome} · nível {estrutura.nivel}
        </Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      <Painel.Texto>{c.descricao || ''}</Painel.Texto>
      {c.abrigo && <InfoAbrigo estrutura={estrutura} />}
      {estrutura.tipo === 'moinho' && <InfoMoinho estrutura={estrutura} />}
      {estrutura.tipo === 'choupana' && <InfoChoupana estrutura={estrutura} />}
    </>
  );
}
