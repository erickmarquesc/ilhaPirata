# Plano 13 — Engine em camadas: sem ciclos, tarefas num lugar só e avisos com nome

> **Status:** implementado em 2026-12-06, no branch `engine-em-camadas`. O retrato do mundo não mudou em nenhum commit. As regras que saem daqui ficam em [docs/padroes.md](../padroes.md).

## Problema

Uma revisão do código mostrou que a base é boa (engine separada do React, 428 testes, semente, CI), mas que ela não é robusta em quatro pontos:

1. **Ciclos de import.** `npm run lint` dá 57 avisos `import/no-cycle`. Quase todo módulo de `src/game/` alcança quase todos os outros: para entender ou testar um, carrega-se a engine inteira. O próprio [eslint.config.js](../../eslint.config.js) deixa a regra como aviso "até o plano que desfaz o ciclo".
2. **Uma tarefa espalhada em quatro lugares.** Cada tipo de tarefa (`serrar`, `colher`, `cozinhar`...) aparece em `duracaoDe`, `rendimentoDe`, `tarefaValida` e `CONCLUIR` de [tarefas.js](../../src/game/tarefas.js) (33 `case`), mais o rótulo em `ATIVIDADES` de [familia.js](../../src/game/familia.js), mais casos especiais em `executar`. Para criar uma tarefa, mexe-se em 6 lugares.
3. **Cores de aviso soltas.** A engine escreve as cores dos textos flutuantes em hexadecimal: `'#ffb0a0'` (erro) aparece 16 vezes, e há ~20 outras.
4. **Funções longas.** `clicar()` em [jogo.js](../../src/game/jogo.js) é uma cadeia de `if` por tipo de coisa tocada; `executar()` mistura andar, cabana, obra e jangada.

## Levantamento

### De onde vêm os ciclos
Medido no grafo de imports de `src/game/`. São poucas arestas "para cima" que fecham quase todos os ciclos:

| Aresta para cima | Por quê | Correção |
|---|---|---|
| `tarefas` → `familia`, `trigo`, `jangada`, `fogueira`, `montes`, `expansao`, `cabana`... | O motor conclui cada tarefa, e esses módulos chamam `iniciarTarefa` | **Registro de tarefas**: o motor não importa nenhum domínio; cada domínio define as suas tarefas e `jogo.js` registra |
| `chuva`, `animais`, `familia` → `pedidos` | `pedirChuva(id)` lê `PEDIDOS[id]` para cobrar, e `PEDIDOS` importa `pedirChuva` | `realizarPedido(id)` em `pedidos.js` confere e cobra; cada pedido só faz o efeito |
| `chuva` → `arvores` e `arvores` → `chuva` | A chuva faz brotar árvores; a árvore cresce no ritmo da chuva | `brotarArvoresDaChuva` vai para `arvores.js`; `chuva.js` fica só com o estado |
| `ilha` → `espaco` | `terraLivrePerto` usa `podeFicar` | `terraLivrePerto` vai para `espaco.js` |
| `dev` → `inventario` → `estruturas` → `dev` | `podePagarObra`/`pagarObra` estão no `dev.js` | Vão para `inventario.js`; `dev.js` só liga/desliga o modo e troca níveis |
| `acoes` ↔ `tarefas` | As ações de obra e as tarefas de obra estão separadas | `acoes.js` vira `obras.js`, com as tarefas `construir`, `evoluir` e `ajudar` |

### Rede de segurança
Os testes atuais conferem regras e invariantes, e o teste de determinismo só compara duas partidas **da mesma versão** do código. Nenhum deles percebe uma refatoração que muda o comportamento sem quebrar uma regra (por exemplo, trocar a ordem de dois sorteios).

## Solução

### 0. Retrato do mundo (teste de caracterização), antes de mexer em qualquer coisa
- [retrato.test.js](../../src/game/__tests__/retrato.test.js): ilha povoada, jogador aleatório, 3 minutos, sementes 1, 42 e 2026. Grava em snapshot o inventário, a posição, o tipo e a tarefa de cada personagem, os animais, as construções, os montes, os cardumes, as árvores, a comida, a chuva e o favor.
- Gravado **no código de hoje**. Todo commit deste plano tem que deixar o retrato igual, sem `-u`.
- O `resumo()` do teste de determinismo vira o `retrato()` em [ajudantes.js](../../src/game/__tests__/ajudantes.js), usado pelos dois.

### 1. Registro de tarefas
- **Motor** ([tarefas.js](../../src/game/tarefas.js)): `registrarTarefas(...tabelas)`, `iniciarTarefa`, `executar`, `rendimentoDe`, `rotuloDaTarefa`. Não importa nenhum módulo de domínio.
- **Contrato de uma tarefa** (ver [padroes.md §4](../padroes.md#4-tarefas)): `duracao` (obrigatório), `rotulo`, `rendimento`, `valida`, `concluir`, `aoIniciar`, `podeAvancar`.
- **Onde fica cada tarefa:**

| Módulo | Tarefas |
|---|---|
| `arvores.js` | `serrar`, `plantar` |
| `animais.js` | `cacar` |
| `trigo.js` | `plantarTrigo`, `colher` |
| `montes.js` | `coletar` |
| `fogueira.js` | `cozinhar`, `pedirComida` |
| `jangada.js` | `embarcar` |
| `expansao.js` | `aterrar` |
| `obras.js` (era `acoes.js`) | `construir`, `evoluir`, `ajudar` |
| `familia.js` | `namorar`, `esperarNaCabana`, `cuidarNaCabana`, `abrigarNaCabana` |

- Casos especiais que saem do `executar`: entrar na cabana (namoro, bebê, chuva) e esperar os ajudantes da obra viram `podeAvancar`; chamar os ajudantes ao iniciar a obra vira `aoIniciar`. A jangada do jogador (`navegar`) passa a ser chamada pelo `jogo.js`, no mesmo ponto do quadro.
- Fábricas (`tarefaSerrar`, `tarefaCacar`, `tarefaColher`...) no lugar dos objetos escritos à mão em `jogo.js`, `familia.js` e `trigo.js`.
- O rótulo da árvore genealógica (`ATIVIDADES`) passa para a definição (`rotulo`).

### 2. Desfazer os ciclos restantes
As outras linhas da tabela do levantamento. No fim, `import/no-cycle` vira **erro** no [eslint.config.js](../../eslint.config.js).

### 3. Avisos com nome
- `TOM` em [efeitos.js](../../src/game/efeitos.js): `padrao`, `erro`, `alerta`, `alegria`, `bom`, `deuses`, `chuva`, `mar`, `nascimento`, `amor`, `trigo`... Cada hexadecimal da engine vira um nome. As cores não mudam.

### 4. Funções menores
- `clicar()`: a ordem de prioridade do toque (família → animal → monte → construção) vira uma lista `INTERACOES`, e o que cada construção abre vira uma tabela.
- `executar()`: separado em `avancarAcao` e `andar`.
- Números soltos com sentido viram constantes com nome (`RAIO_PLANTAR`, `FORA_DA_TELA`...).

## Decisões tomadas (2026-12-06)

Pedido: "faça o que você acha que devemos fazer". Decidi assim:

1. **Registro explícito em `jogo.js`, e não cada módulo se registrar sozinho ao ser importado.** Registro por efeito colateral de import depende da ordem dos imports e falha em silêncio. Em `jogo.js` (raiz de composição) fica visível quais tarefas o jogo tem; tarefa sem registro dá erro alto.
2. **Sem mudar nenhuma regra do jogo.** É só refatoração: o retrato prova. Bugs encontrados no caminho ficam anotados em "Como ficou", para um plano próprio.
3. **Sem pastas novas em `src/game/`.** As camadas ficam documentadas em [padroes.md](../padroes.md) e o lint garante a parte mais importante (sem ciclos). Pastas por camada mexeriam em todos os imports do projeto sem ganho proporcional.
4. **Os 25 avisos `react-refresh/only-export-components`** ficam fora deste plano: são de `src/components/` e só afetam o recarregamento rápido no `npm run dev`.
5. **O [plano 12](12-arquipelago-vulcao-e-noras.md)** (arquipélago, então ainda em proposta; feito e aprovado depois, em 2026-12-06) não é tocado. Ele mexe em `ilha.js`, `jangada.js` e `movimento.js`; com as camadas e as tarefas num lugar só, a ilha do vulcão e a moça ficam mais fáceis de encaixar.

## Commits, nesta ordem

1. Documentação: este plano e [docs/padroes.md](../padroes.md).
2. Retrato (teste de caracterização), no código de hoje.
3. Registro de tarefas.
4. Ciclos restantes e `import/no-cycle` como erro.
5. `TOM` nos avisos.
6. `clicar`, `executar` e números com nome.
7. Fechamento: "Como ficou", README.

Cada commit: `npm run lint`, `npm run format:check`, `npm test` (retrato igual) e `npm run build`.

## Teste

- O retrato não muda em nenhum commit.
- `npm run lint`: 0 erros e nenhum aviso `import/no-cycle`.
- Os 431 testes passam.
- O jogo abre no `npm run dev`, e as tarefas, painéis e avisos funcionam como antes.

## Como ficou

| | Antes | Depois |
|---|---|---|
| Avisos `import/no-cycle` | 57 | **0**, e a regra agora é erro |
| Lugares para criar uma tarefa | 6 (4 `switch`/tabelas no motor + rótulo + `executar`) | **1** (a definição no módulo do assunto) + 1 linha no registro, se for de um módulo novo |
| `case` no motor de tarefas | 33 | 0 |
| Hexadecimais de aviso na engine | 51 | 0 (paleta `TOM`) |
| Estado em variável de módulo | `relogioUI` em `jogo.js` | Em `mundo.relogioUI` |
| Testes | 431 | 440 (retrato com 3 sementes + 9 de entrada) |

Commits:
1. `df4be9e` Padrões do código e este plano.
2. `9cb344e` Retrato (teste de caracterização), gravado no código antigo.
3. `1484b5d` Registro de tarefas. `acoes.js` virou `obras.js`. O motor ([tarefas.js](../../src/game/tarefas.js)) caiu de 383 para 139 linhas e não importa nenhum módulo de domínio. A jangada do jogador (`navegar`) passou a ser chamada pelo `jogo.js`.
4. `cd6ecdb` Ciclos restantes (as 4 arestas da tabela do levantamento) e `import/no-cycle: error`. O PainelTotem passou a usar `podeRealizarPedido`, a mesma conferência da engine.
5. `9f0f6b5` Paleta `TOM`.
6. `640e745` `clicar` e `teclaPressionada` em tabelas (`MODOS`, `INTERACOES`, `ATALHOS`), `ARVORES_INICIAIS` e `FORA_DA_TELA`. O teste novo de entrada passa no código antigo e no novo.

Observações:
- Duas mudanças de lugar que não estavam na tabela do levantamento: `cabana.js` fica na camada 3 (ele usa `estruturaDoTipo`) e as cores das barras de ação (`config.js`, por tarefa) continuam lá: são configuração, não avisos.
- Nenhum bug de regra apareceu. O retrato pegaria qualquer mudança de ordem nos sorteios ou nas tarefas.
- O jogo não foi aberto no navegador neste plano. A interface só mudou imports (`CartasConstrucao`, `Rotulos`, `PainelTotem`), e o `npm run build` acusaria um import quebrado. Vale uma rodada rápida no `npm run dev` antes do merge.
- Ficam para depois: os 25 avisos `react-refresh` da interface e as verificações `a.tipo === 'esposa' || ...` espalhadas na IA da família (candidatas a uma tabela de fases do personagem).
