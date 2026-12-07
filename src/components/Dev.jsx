import {
  GANHO_DEV,
  RECURSOS_DEV,
  acordarOVulcao,
  ganharDev,
  ligarAPonte,
  podeAcordarOVulcao,
  podeGanharDev,
  podeLigarAPonte,
} from '../game/atalhos.js';
import { ICONES } from '../game/config.js';
import { CONSTRUCOES } from '../game/construcoes.js';
import { alternarColisao, alternarDev, definirNivel, definirNivelDeTodas, mostrandoColisao } from '../game/dev.js';
import { estruturaDoTipo, nivelMaximo } from '../game/estruturas.js';
import { useMundo } from '../hooks/useMundo.js';
import { Painel } from './ui/index.js';

// Botão "dev" no canto inferior direito (só no npm run dev, ver game/dev.js).
// Ligado: obras e aterros liberados, sem custo e na hora; o painel troca o nível das construções,
// mostra os círculos de colisão no chão e tem atalhos para o arquipélago (game/atalhos.js).
function BotaoNivel({ ativo, desabilitado, onClick, children }) {
  return (
    <button
      type="button"
      disabled={desabilitado}
      onClick={onClick}
      className={[
        'h-6 w-6 cursor-pointer rounded border text-xs disabled:cursor-not-allowed disabled:opacity-30',
        ativo ? 'border-obra bg-obra font-semibold text-[#1b1b1b]' : 'border-white/40 bg-transparent text-white',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

function Niveis({ atual, onEscolher, desabilitado = false }) {
  return (
    <span className="flex gap-1">
      {Array.from({ length: nivelMaximo() }, (_, i) => i + 1).map(n => (
        <BotaoNivel key={n} ativo={atual === n} desabilitado={desabilitado} onClick={() => onEscolher(n)}>
          {n}
        </BotaoNivel>
      ))}
    </span>
  );
}

// Liga e desliga os círculos de colisão (também pela tecla K)
function LinhaColisao() {
  const ligado = mostrandoColisao();
  return (
    <div className="mt-2 flex items-center justify-between gap-2 border-b border-white/20 pb-2 text-[13px]">
      <span title="Vermelho bloqueia, amarelo só empurra, branco é o pé de quem anda">
        Colisão <span className="font-mono opacity-60">(K)</span>
      </span>
      <button
        type="button"
        onClick={alternarColisao}
        className={[
          'cursor-pointer rounded border px-2 py-0.5 text-xs',
          ligado ? 'border-obra bg-obra font-semibold text-[#1b1b1b]' : 'border-white/40 bg-transparent text-white',
        ].join(' ')}
      >
        {ligado ? 'ligada' : 'desligada'}
      </button>
    </div>
  );
}

function BotaoAtalho({ onClick, desabilitado, children }) {
  return (
    <button
      type="button"
      disabled={desabilitado}
      onClick={onClick}
      className="cursor-pointer rounded border border-white/40 bg-transparent px-2 py-0.5 text-xs text-white hover:border-obra disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}

// Atalhos para ver o conteúdo do arquipélago sem jogar até lá
function Atalhos() {
  return (
    <div className="mt-2 border-b border-white/20 pb-2 text-[13px]">
      <span className="font-semibold">Atalhos</span>
      <div className="mt-1 flex flex-wrap gap-1">
        <BotaoAtalho onClick={ligarAPonte} desabilitado={!podeLigarAPonte()}>
          🌉 Ligar a ponte
        </BotaoAtalho>
        <BotaoAtalho onClick={acordarOVulcao} desabilitado={!podeAcordarOVulcao()}>
          🌋 Acordar o vulcão
        </BotaoAtalho>
        {RECURSOS_DEV.map(r => (
          <BotaoAtalho key={r} onClick={() => ganharDev(r)} desabilitado={!podeGanharDev()}>
            +{GANHO_DEV} {ICONES[r]}
          </BotaoAtalho>
        ))}
      </div>
    </div>
  );
}

function PainelDev({ semente }) {
  return (
    <Painel className="mb-2 w-[290px]">
      <Painel.Cabecalho>
        <Painel.Titulo>🛠️ Modo dev</Painel.Titulo>
      </Painel.Cabecalho>
      <Painel.Texto>Obras liberadas: sem custo, sem filhos, sem totem e prontas na hora. O aterro também sai de graça.</Painel.Texto>
      <div className="mt-1 text-[13px]" title="Abra com ?semente=… para repetir este mapa">
        Semente: <span className="font-mono select-all">{semente}</span>
      </div>
      <LinhaColisao />
      <Atalhos />
      <div className="mt-2 flex items-center justify-between gap-2 border-b border-white/20 pb-2 text-[13px]">
        <span className="font-semibold">Todas</span>
        <Niveis atual={null} onEscolher={definirNivelDeTodas} />
      </div>
      {Object.entries(CONSTRUCOES)
        .filter(([, c]) => !c.semCarta)
        .map(([id, c]) => {
          const est = estruturaDoTipo(id);
          return (
            <div key={id} className="mt-1.5 flex items-center justify-between gap-2 text-[13px]">
              <span className={est ? '' : 'opacity-50'} title={est ? '' : 'Construa primeiro (pela carta)'}>
                {c.icone} {c.nome}
              </span>
              <Niveis atual={est?.nivel} desabilitado={!est} onEscolher={n => definirNivel(id, n)} />
            </div>
          );
        })}
    </Painel>
  );
}

export default function Dev() {
  const { dev, semente } = useMundo();
  if (!import.meta.env.DEV) return null;
  return (
    <div className="pointer-events-auto fixed right-3 bottom-[calc(12px_+_env(safe-area-inset-bottom,0px))] z-40 flex flex-col items-end">
      {dev && <PainelDev semente={semente} />}
      <button
        type="button"
        onClick={alternarDev}
        className={[
          'cursor-pointer rounded-md border-2 px-3 py-1 font-mono text-sm',
          dev ? 'border-obra bg-obra font-semibold text-[#1b1b1b]' : 'border-white/50 bg-black/65 text-white',
        ].join(' ')}
      >
        dev
      </button>
    </div>
  );
}
