import { ICONES, MONTES } from '../../game/config.js';
import { quantidadeDoMonte, trabalhadoresDo } from '../../game/montes.js';
import { Painel } from '../ui/index.js';

export default function PainelMonte({ alvo: monte }) {
  const { nome, icone, recurso, recarrega, vagas = 1 } = MONTES[monte.tipo];
  const trabalhadores = trabalhadoresDo(monte);
  const cheio = quantidadeDoMonte(monte);
  const porcento = Math.round((monte.restante / cheio) * 100);
  return (
    <>
      <Painel.Cabecalho>
        <Painel.Titulo>
          {icone} {nome}
        </Painel.Titulo>
        <Painel.Fechar />
      </Painel.Cabecalho>
      <Painel.Texto>
        {monte.restante > 0 ? (
          <>
            Restam <strong>{monte.restante}</strong> {ICONES[recurso]} ({porcento}%).
          </>
        ) : recarrega === false ? (
          <>
            Esgotado. A próxima erupção do vulcão traz {cheio} {ICONES[recurso]} novas.
          </>
        ) : (
          <>
            Esgotado. Volta a ter {cheio} {ICONES[recurso]} em <strong>{Math.ceil(monte.recarga)}s</strong>.
          </>
        )}
      </Painel.Texto>
      <div className="my-1.5 h-2 overflow-hidden rounded bg-white/15">
        <div className="h-full bg-obra" style={{ width: `${porcento}%` }} />
      </div>
      <Painel.Texto>
        {trabalhadores.length
          ? `⛏️ ${trabalhadores.map(a => a.nome).join(' e ')} ${trabalhadores.length > 1 ? 'estão' : 'está'} coletando, 1 por vez.`
          : monte.restante > 0
            ? `Ninguém trabalhando. Um filho adulto livre ${monte.ilha === 'principal' ? 'vem coletar' : 'que esteja nesta ilha coleta'} (${vagas > 1 ? `até ${vagas}` : 'só 1'} por monte).`
            : 'Enquanto se recompõe, ninguém coleta aqui.'}
      </Painel.Texto>
    </>
  );
}
