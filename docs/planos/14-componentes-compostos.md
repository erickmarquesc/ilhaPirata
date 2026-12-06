# Plano 14 — Componentes compostos padronizados e barrel da `ui/`

> **Status:** em andamento, no branch `componentes-compostos`. As regras que saem daqui ficam em [docs/padroes.md §6](../padroes.md#6-interface-componentes-compostos-e-a-pasta-ui).

## Problema

A interface já usa componentes compostos (compound components: um pai e suas partes, como `<Painel><Painel.Titulo>`), mas o padrão nunca foi escrito. O [README](../../README.md) só cita "Painel, Botao (compound components)". Uma revisão achou seis pontos:

1. **Nada documentado.** O [padroes.md](../padroes.md) não diz quando usar um compound, quando usar Context, como nomear as partes nem onde fica cada peça.
2. **Duas caixas e uma flag.** O [PainelTotem](../../src/components/paineis/PainelTotem.jsx) sai do `Painel` com `PainelTotem.moldura = true`, e o [PainelInteracao](../../src/components/PainelInteracao.jsx) tem um `if` para ele. O Totem refaz o fechar com `Moldura.Acao` e chama `fecharPainel` direto.
3. **Peças copiadas.** A "carta de madeira" (aro de ouro, brilho, fita vermelha, sobe no hover) está escrita três vezes: `Carta` em [CartasConstrucao](../../src/components/CartasConstrucao.jsx), `CartaPedido` e `Lote` no Totem. O "medalhão" que vira botão está duas vezes: `Inventario.Item` e a escolha de recurso do Totem.
4. **Encaixe por tipo.** O [Inventario](../../src/components/Inventario.jsx) separa o rodapé com `filho.type === Rodape`. Se o rodapé for embrulhado (`memo`, outro componente), ele cai dentro da moldura sem aviso. O mesmo trecho chama `useMundo()` duas vezes.
5. **Context com padrões diferentes.** O `PainelContext` tem um valor padrão, então `<Painel.Fechar />` fora do Painel some sem aviso. Já o `CartasContext` e o `ArvoreContext` começam em `null` e quebram com um erro sem sentido (`Cannot destructure ... of null`).
6. **Imports espalhados.** Cada arquivo importa as peças uma a uma (`../ui/Botao.jsx`, `../ui/Custo.jsx`, `../ui/Painel.jsx`). Não há um ponto que diga "estas são as peças públicas da interface". O `ListaCusto.jsx` ainda exporta `NOMES`, que é dado do jogo e não da interface.

## Levantamento

| Componente | Partes | Context | Consumidores |
|---|---|---|---|
| `ui/Painel` | Cabecalho, Titulo, Fechar, Texto, Acoes | sim, com valor padrão | `PainelInteracao`, 8 painéis, `Dev` |
| `ui/Moldura` | Placa, Acao, Corpo | não | `Inventario`, `ArvoreFamilia`, `CartasConstrucao`, `PainelTotem` |
| `ui/Botao` | Nome, Detalhe | não | 8 painéis |
| `Inventario` | Grade, Item, Estoque, Rodape | `null` sem conferência | `Hud` |
| `ArvoreFamilia` | Casal, Coracao, Filhos, Membro | `null` sem conferência | `FamiliaDoJogo` |
| `CartasConstrucao` | Carta | `null` sem conferência | `Hud` |
| `Hud` | Topo, Meio, Base, BotaoPlantar, BotaoExpandir | não | `HudPadrao` |

Peças sem partes (são props e continuam assim): `Custo`, `ListaCusto`, `Flamula`.

## Solução

### 1. O padrão escrito
Seção nova no [padroes.md](../padroes.md): **§6 Interface: componentes compostos e a pasta `ui/`**. Ela traz quando usar, um molde único, como nomear as partes, as regras do Context, a regra de encaixe e as regras do barrel. As seções seguintes passam a ser §7 a §9.

### 2. Barrel da `ui/`
- [src/components/ui/index.js](../../src/components/ui/index.js) só reexporta: `export { default as Painel } from './Painel.jsx';`.
- Fora da `ui/`, tudo importa pelo barrel: `import { Botao, Custo, Painel } from '../ui/index.js';`.
- Dentro da `ui/`, os arquivos importam uns dos outros pelo arquivo (`./Moldura.jsx`), nunca pelo `index.js`, para não abrir ciclo.
- O ESLint garante as duas regras com `no-restricted-imports`.
- `NOMES` sai de `ListaCusto.jsx` e vira `NOMES_RECURSOS` no [config.js](../../src/game/config.js), ao lado de `ICONES`.

### 3. Context igual em todos
- Todo Context de compound começa em `null`.
- Cada parte lê o Context por um gancho `usePai('Parte')`, que dá um erro claro: `<Painel.Fechar> precisa ficar dentro de <Painel>`.
- Vale para `Painel`, `Inventario`, `ArvoreFamilia`, `CartasConstrucao` e as peças novas.

### 4. Encaixe por parte no Inventario
O `Inventario` passa a ser só a coluna com o Context. A moldura vira a parte `Inventario.Corpo`:

```jsx
<Inventario titulo="Recursos">
  <Inventario.Corpo>
    <Inventario.Grade>...</Inventario.Grade>
    <Inventario.Estoque />
  </Inventario.Corpo>
  <Inventario.Rodape>...flâmulas...</Inventario.Rodape>
</Inventario>
```

### 5. Painel com variante, sem flag
- `<Painel variante="moldura">` desenha a `Moldura` de madeira e ouro. Nela, `Painel.Titulo` vira a placa de ouro, `Painel.Fechar` vira o botãozinho ✕ e `Painel.Corpo` (parte nova) vira o corpo da moldura. A variante padrão é `"escura"`, a caixa de sempre.
- O `PainelInteracao` escolhe a variante por uma tabela (`VARIANTES = { totem: 'moldura' }`) e a posição por outra (`POSICOES`). Sai o `PainelTotem.moldura` e sai o `if`.
- O Totem passa a usar `Painel.Cabecalho`, `Painel.Titulo`, `Painel.Fechar` e `Painel.Corpo`, como os outros painéis. Ele não chama mais `fecharPainel` por conta própria.

### 6. Peças novas na `ui/`: `Carta` e `Medalhao`

```jsx
<Carta estado="disponivel" onClick={...} disabled={...} className="w-[124px] px-1.5 py-1.5">
  <Carta.Fita>Construir!</Carta.Fita>   {/* só aparece na carta disponível */}
  ...ilustração...
  <Carta.Nome>Cabana</Carta.Nome>       {/* dourado; gravado na carta ativa */}
</Carta>

<Medalhao onClick={...} escolhido={...} piscando={...} title="Madeira">
  <Medalhao.Icone>🪵</Medalhao.Icone>
  ...valor...
</Medalhao>
```

- Estados da `Carta`: `apagada` (sem recursos), `pronta` (madeira com aro de ouro, sem brilho: nível máximo), `disponivel` (brilha, mostra a fita) e `ativa` (vira placa de ouro: selecionada ou em obra).
- O `Medalhao` vira `<button>` quando tem `onClick` e `<div>` quando não tem. Esse "botão ou não" estava repetido à mão.
- Usados em: `CartasConstrucao.Carta`, `CartaPedido` e `Lote` (Totem), `Inventario.Item` e a escolha de recurso do Totem.

## Decisões tomadas (2026-12-06)

1. **Barrel só na `ui/`.** Na `src/game/`, um barrel esconderia as camadas do [§3](../padroes.md#3-camadas-da-engine) e abriria ciclos, e o `import/no-cycle` é erro. Em `paineis/` e `cena/` cada pasta tem um consumidor só (`PainelInteracao`, `Cena`), então o barrel não economizaria nada.
2. **Import pelo caminho completo `../ui/index.js`, e não `../ui`.** O projeto sempre escreve a extensão nos imports, e `index.js` deixa claro que é o barrel.
3. **Parte fora do pai dá erro, não some.** Sumir esconde bug. O erro diz o nome da parte e do pai.
4. **Uma peça vai para a `ui/` quando aparece em dois lugares ou mais.** Por isso a moedinha de nível (só na carta de construção) e o `Membro` da árvore (tem o estado tracejado `pendente`, que nenhuma outra carta tem) continuam nos seus arquivos.
5. **O `Lote` do Totem adota o brilho padrão da carta.** Hoje ele brilha um pouco menos (sombra 10px a 50%, apagado a 50%) que as outras cartas (14px a 60%, apagado a 60%). Com a `Carta`, fica igual às outras. É a única mudança visual de propósito.
6. **`ArvoreFamilia` e `CartasConstrucao` continuam compound**, mesmo com um consumidor só. A estrutura em partes deixa a árvore legível, e as cartas aceitam uma lista escolhida (`<CartasConstrucao.Carta id="cabana" />`). Não se cria compound novo para algo de estrutura fixa e um uso só.
7. **Sem mudar regra do jogo.** A engine só ganha `NOMES_RECURSOS` no `config.js`. O retrato não pode mudar.
8. **Os avisos `react-refresh` ficam fora** (como no [plano 13](13-engine-em-camadas.md)), exceto o do `NOMES`, que some porque o dado sai do componente.

## Commits, nesta ordem

1. Documentação: este plano e o §6 do [padroes.md](../padroes.md).
2. Barrel da `ui/`, `NOMES_RECURSOS` no `config.js` e a regra do ESLint.
3. Context igual em todos e `Inventario.Corpo`.
4. `Painel` com variante `moldura` e o Totem dentro do Painel.
5. `Carta` e `Medalhao` na `ui/`.
6. Fechamento: "Como ficou" e README.

Cada commit: `npm run lint`, `npm run format:check`, `npm test` (retrato igual) e `npm run build`.

## Teste

- `npm run lint`: 0 erros. Um import direto de `../ui/Botao.jsx` fora da `ui/` dá erro, e um import do `./index.js` dentro da `ui/` também.
- O retrato não muda. Os 440 testes passam.
- O jogo abre no `npm run dev`. Painéis, Totem (pedidos, troca, fechar), cartas de construção, inventário (pausar produção, piscar) e árvore da família funcionam e têm a mesma aparência, salvo o brilho do `Lote` (decisão 5).
