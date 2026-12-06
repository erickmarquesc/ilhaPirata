import { fecharPainel, painelValido } from '../game/ui.js';
import { useMundo } from '../hooks/useMundo.js';
import PainelAnimal from './paineis/PainelAnimal.jsx';
import PainelBau from './paineis/PainelBau.jsx';
import PainelCampo from './paineis/PainelCampo.jsx';
import PainelEsposa from './paineis/PainelEsposa.jsx';
import PainelEstrutura from './paineis/PainelEstrutura.jsx';
import PainelFogueira from './paineis/PainelFogueira.jsx';
import PainelFilho from './paineis/PainelFilho.jsx';
import PainelJangada from './paineis/PainelJangada.jsx';
import PainelMoca from './paineis/PainelMoca.jsx';
import PainelMonte from './paineis/PainelMonte.jsx';
import PainelTotem from './paineis/PainelTotem.jsx';
import { Painel } from './ui/index.js';

// Qual conteúdo mostrar para cada tipo de painel (mundo.ui.painel.tipo)
const PAINEIS = {
  totem: PainelTotem,
  esposa: PainelEsposa,
  nora: PainelEsposa,
  moca: PainelMoca,
  filho: PainelFilho,
  animal: PainelAnimal,
  monte: PainelMonte,
  campo: PainelCampo,
  jangada: PainelJangada,
  fogueira: PainelFogueira,
  bau: PainelBau,
  estrutura: PainelEstrutura,
};

// Painéis com a moldura de madeira e ouro; os outros usam a caixa escura
const VARIANTES = { totem: 'moldura' };
// Na moldura, a placa do título sobe acima da borda: o painel começa mais embaixo e é mais largo
const POSICOES = {
  escura: 'top-[calc(12px_+_env(safe-area-inset-top,0px))] w-[min(260px,calc(100%_-_226px))] min-w-[170px]',
  moldura: 'top-[calc(26px_+_env(safe-area-inset-top,0px))] w-[min(300px,calc(100%_-_226px))] min-w-[250px]',
};

// Painel à direita que aparece ao tocar em algo do mundo
export default function PainelInteracao() {
  const { ui } = useMundo();
  if (!painelValido(ui.painel)) return null;
  const Conteudo = PAINEIS[ui.painel.tipo];
  const variante = VARIANTES[ui.painel.tipo] ?? 'escura';
  return (
    <div className={`pointer-events-auto fixed right-3 ${POSICOES[variante]}`}>
      <Painel variante={variante} destaque onFechar={fecharPainel} className="w-full">
        <Conteudo alvo={ui.painel.alvo} />
      </Painel>
    </div>
  );
}
