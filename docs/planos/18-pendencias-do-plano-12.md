# Plano 18 — As pendências que sobraram do plano 12

> **Status:** em execução (2026-12-06), no branch `plano-18-pendencias-do-plano-12`. O usuário pediu para fechar de uma vez tudo o que estava aberto no [plano 12](12-arquipelago-vulcao-e-noras.md#pendências-depois-da-aprovação). As decisões seguem as recomendações deste plano (ver "Decisões tomadas").

## Problema

A avaliação do plano 12 deixou sete pendências. A 1 foi resolvida no [plano 16](16-testes-rapidos-e-cobertura.md) e a 3 no [plano 15](15-posicao-na-cena.md). Sobraram cinco:

| # | Pendência |
|---|---|
| 2 | O HUD não separa filhos e netos |
| 4 | Os modelos da fase 4 (coqueiro, baú, recife e "?") só passaram pelo build |
| 5 | A simulação longa não planta coqueiros |
| 6 | O modo dev não cobre o conteúdo novo (aterro, ponte, vulcão, obsidiana) |
| 7 | Na árvore genealógica, quem está na choupana aparece como "Na cabana" |

## Levantamento

- **Pendência 7.** `atividadeDe` ([familia.js](../../src/game/familia.js)) devolve `'Na cabana'` sempre que `a.dentro` está preenchido. `a.dentro` é a própria construção ([cabana.js](../../src/game/cabana.js), `entrarNaCabana`), então o tipo dela (`cabana` ou `choupana`) já está à mão.
- **Pendência 2.** A árvore genealógica ([ArvoreFamilia.jsx](../../src/components/ArvoreFamilia.jsx)) já separa as gerações quando está aberta: os netos ficam pendurados embaixo do pai, e o bebê e a gravidez aparecem para as duas mães (`bebesDe`). O que falta:
  - `resumoFilhos` ([familia.js](../../src/game/familia.js)) não é usada por nenhum componente. O campo `bebe` dela só olha a Syrena.
  - Com a árvore **recolhida**, o HUD não mostra nada da família: nem quantos filhos, nem quantos netos.
- **Pendência 6.**
  - O aterro chama `temRecursos`/`gastarRecursos` direto ([expansao.js](../../src/game/expansao.js), `concluirAterro`). As obras usam `podePagarObra`/`pagarObra` ([inventario.js](../../src/game/inventario.js)), que já liberam o custo no modo dev. O botão "Expandir" ([Hud.jsx](../../src/components/Hud.jsx)) e `atualizarInventario` ([ui.js](../../src/game/ui.js)) também usam `temRecursos(CUSTO_EXPANSAO)`.
  - A ponte liga quando os aterros encostam na Concha (`ligarIlhasAlcancadas`, [ilha.js](../../src/game/ilha.js)). O ajudante de teste `aterrarAteAConcha` ([ajudantes.js](../../src/game/__tests__/ajudantes.js)) já faz isso em linha reta, mas tira a jangada do caminho com código de teste.
  - O vulcão é um relógio (`mundo.vulcao`, [vulcao.js](../../src/game/vulcao.js)). Acordar é zerar o `tempo` da fase `calmo`: no quadro seguinte `atualizarVulcao` passa para `fumegando`, com o aviso.
  - Ganhar um recurso é `ganhar(recurso, qtd)` ([inventario.js](../../src/game/inventario.js)), que respeita o estoque.
  - `dev.js` está na camada 2 e não pode importar `expansao.js` nem `vulcao.js` (camadas 5 e 3, ver [padrões §3](../padroes.md#3-camadas-da-engine)).
- **Pendência 5.** A família só planta coqueiro depois de cortar um (`plantarProximo`, [arvores.js](../../src/game/arvores.js)), e a principal começa sem coqueiros. O jogador aleatório (`jogadorAleatorio`) nunca entra no modo plantar, e a partida não tem cocos. Mudar o `jogadorAleatorio` mudaria o retrato (`partida` usa ele), o que este plano não quer.
- **Pendência 4.** As ilhotas, o coqueiro, o baú, o recife e o "?" estão no mapa desde o começo da partida: basta olhar com a câmera livre. O `node_modules` não tem navegador, mas há um Chromium headless no cache do Playwright da máquina.

## Solução

### Fase 1 — "Na choupana" (pendência 7)

`atividadeDe` passa a dizer o lugar pela construção em que a pessoa está, numa tabela:

```js
const DENTRO_DE = { cabana: 'Na cabana', choupana: 'Na choupana' };
```

### Fase 2 — Filhos e netos no HUD (pendência 2)

- `resumoFilhos` passa a contar o bebê das duas mães (`bebes: número`, no lugar do `bebe` que só olhava a Syrena).
- A árvore recolhida mostra o resumo numa linha: `👦 4 filhos · 👶 2 netos · 🍼 1 bebê`, só com o que existe. Assim o HUD separa as gerações também com a árvore fechada. Aberta, a árvore continua como está.

### Fase 3 — Atalhos do modo dev (pendência 6)

1. **O aterro segue a regra das obras**: `concluirAterro`, o botão Expandir e `atualizarInventario` passam a usar `podePagarObra`/`pagarObra`. No dev o aterro sai de graça e, fora dele, nada muda.
2. **Funções do jogo que os atalhos usam**, cada uma no módulo do assunto:
   - `acordarVulcao()` em [vulcao.js](../../src/game/vulcao.js): com o vulcão calmo, zera o relógio.
   - `aterrarAteLigar(outra)` em [expansao.js](../../src/game/expansao.js): aterros seguidos no rumo da ilha até ela se ligar, com a mesma regra do aterro (`aterroEm`). Se a jangada barrar o rumo direto, tenta rumos vizinhos. Devolve quantos aterros fez, ou `null` se não conseguiu. O ajudante `aterrarAteAConcha` dos testes passa a usar essa função.
3. **Módulo novo [atalhos.js](../../src/game/atalhos.js), na camada 5**, com as ações do painel dev. Cada uma só funciona com `devAtivo()`:
   - `ligarAPonte()`: chama `aterrarAteLigar` com a Concha.
   - `acordarOVulcao()`
   - `ganharDev(recurso)`: 100 do recurso (até onde o estoque deixa). O painel usa obsidiana e coco. O coco também liga `conheceCoco`, como a primeira visita à Ilha das Sementes.
4. **O painel dev** ([Dev.jsx](../../src/components/Dev.jsx)) ganha a seção "Atalhos" com quatro botões: Ligar a ponte, Acordar o vulcão, +100 🌑, +100 🥥. Cada botão aparece desabilitado quando não tem efeito (ponte já ligada, vulcão já acordado, estoque cheio).

### Fase 4 — Coqueiros na simulação longa (pendência 5)

Na simulação de 5 minutos com a ponte ([simulacao.lento.test.js](../../src/game/__tests__/simulacao.lento.test.js)), a partida ganha cocos, e de tempos em tempos o Jones planta um coqueiro na areia pela entrada do jogo (o modo plantar e um toque). No fim, o teste confere que a principal tem coqueiros plantados. As invariantes de cada quadro passam a valer também para coqueiros que crescem, são serrados e são replantados pela família. O `jogadorAleatorio` não muda, então o retrato também não.

### Fase 5 — Os modelos da fase 4 no navegador (pendência 4)

Abrir o jogo no `npm run dev` com um Chromium headless (Playwright fora do projeto, no diretório temporário: nenhuma dependência nova), levar a câmera até as ilhotas e tirar prints do coqueiro, do baú, do recife e do "?". O que aparecer errado vira correção no modelo. Os prints não entram no repositório: o que se viu fica descrito em "Como ficou".

## Onde

| Arquivo | Mudança |
|---|---|
| [familia.js](../../src/game/familia.js) | `DENTRO_DE` em `atividadeDe`; `resumoFilhos` com `bebes` |
| [ArvoreFamilia.jsx](../../src/components/ArvoreFamilia.jsx) | resumo na árvore recolhida |
| [expansao.js](../../src/game/expansao.js) | custo pelo `podePagarObra`; `aterrarAteLigar` |
| [vulcao.js](../../src/game/vulcao.js) | `acordarVulcao` |
| [atalhos.js](../../src/game/atalhos.js) (novo) | ações do painel dev |
| [ui.js](../../src/game/ui.js), [Hud.jsx](../../src/components/Hud.jsx) | modo e botão Expandir pelo `podePagarObra` |
| [Dev.jsx](../../src/components/Dev.jsx) | seção "Atalhos" |
| [padroes.md](../padroes.md) | `atalhos` na tabela das camadas (camada 5) |
| testes | `familia`, `ponte`, `vulcao`, novo `atalhos.test.js`, `simulacao.lento` |

## Fora deste plano

- Atalho para a jangada 4 e para as ilhotas: o painel dev já troca o nível das construções, inclusive o da jangada.
- Um atalho genérico de "todos os recursos": o pedido da pendência é o conteúdo novo (obsidiana e coco).

## Decisões tomadas (2026-12-06)

- **1.** **O resumo da família aparece só com a árvore recolhida.** Aberta, a árvore já mostra cada um; repetir os números seria ruído. Descartados: tirar `resumoFilhos` (sem uso, o HUD recolhido continuaria mudo) e mostrar o resumo sempre.
- **2.** **Os atalhos ficam num módulo da camada 5 (`atalhos.js`)**, e não em `dev.js`. `dev.js` é da camada 2 e não pode importar o aterro nem o vulcão. As regras (`acordarVulcao`, `aterrarAteLigar`) ficam no módulo do assunto; `atalhos.js` só junta a checagem do dev com elas.
- **3.** **A ponte do dev é feita com aterros de verdade**, e não ligando a ilha direto. Assim o que se vê no dev é a mesma terra que o jogador faria, e `ligarIlhasAlcancadas` continua sendo o único jeito de ligar.
- **4.** **Os coqueiros da simulação são plantados por um ajudante, não pelo `jogadorAleatorio`.** Mudar o jogador aleatório mudaria o retrato.

## Commits, nesta ordem

1. Plano 18: as pendências do plano 12
2. Fase 1: "Na choupana" na árvore genealógica
3. Fase 2: resumo de filhos e netos na árvore recolhida
4. Fase 3: o aterro segue a regra das obras no modo dev
5. Fase 3: `acordarVulcao` e `aterrarAteLigar`
6. Fase 3: atalhos do modo dev (engine e painel)
7. Fase 4: coqueiros na simulação longa
8. Fase 5 (se houver correção) e "Como ficou"; plano 12 fechado

## Teste

- Unidade: "Na choupana" e "Na cabana" (`familia.test.js`); `resumoFilhos` com filhos, netos e o bebê da nora; aterro grátis só no dev; `acordarVulcao` só com o vulcão calmo; `aterrarAteLigar` liga a Concha também com a jangada no rumo; cada atalho não faz nada com o dev desligado.
- Integração: a simulação longa com coqueiros plantados.
- O retrato (`retrato.lento.test.js`) não pode mudar.
- `npm run lint`, `npm run format:check`, `npm run test:tudo` e `npm run build`.
