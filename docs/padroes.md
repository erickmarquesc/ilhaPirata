# Padrões do código

Regras que valem para todo o projeto. Um PR que foge delas precisa explicar o porquê.
Origem: [plano 13](planos/13-engine-em-camadas.md).

## 1. Duas metades: engine e interface

- **`src/game/` é a engine**: JavaScript puro, sem React, sem `window` e sem `document`. Roda inteira no Node (é assim que os testes rodam).
- **`src/components/` é a interface**: lê o estado com `useMundo()` e muda o jogo **só** chamando funções da engine. Nenhum componente altera `mundo` direto.
- A ponte é uma só: `notificar()`/`assinar()` em [mundo.js](../src/game/mundo.js) e o hook [useMundo.js](../src/hooks/useMundo.js).

## 2. Estado

- Todo o estado mutável do jogo fica em `mundo` ([mundo.js](../src/game/mundo.js)). `limparMundo()` zera tudo.
- **Nada de estado em variável de módulo** (`let` no topo do arquivo). Exceções: o store (`versao`, `ouvintes`) e o gerador de sorteios.
- Sorteios **só** por [aleatorio.js](../src/game/aleatorio.js) (`sortear`, `entre`, `escolher`). `Math.random` é proibido na engine: quebra a semente e o determinismo.

## 3. Camadas da engine

Cada módulo só importa da própria camada ou das camadas **abaixo**, nunca de cima, e nunca em círculo. A regra `import/no-cycle` do ESLint é **erro**: um ciclo derruba o CI.

| Camada | Módulos | Papel |
|---|---|---|
| 1. Base | `config`, `mundo`, `aleatorio` | Constantes, estado e sorteios. Não importam nada do jogo (só `config`). |
| 2. Geometria e efeitos | `efeitos`, `ilha`, `construcoes`, `espaco`, `movimento`, `agentes`, `dev` | Formas, espaço livre, andar, avisos na tela. |
| 3. Regras de consulta | `chuva`, `pausas`, `estruturas`, `inventario`, `ui`, `cardumes`, `cabana` | Perguntas sobre o estado ("está chovendo?", "cabe no estoque?") e estado da interface. |
| 4. Motor de tarefas | `tarefas` | Inicia, executa e conclui tarefas. Não conhece nenhuma tarefa específica. |
| 5. Domínio | `arvores`, `animais`, `trigo`, `montes`, `fogueira`, `jangada`, `expansao`, `obras`, `oferenda`, `canhoes`, `familia` | Cada assunto do jogo, com as **suas** tarefas. Podem importar uns aos outros, sem ciclo. |
| 6. Topo | `pedidos`, `jogo` | `jogo.js` é a **raiz de composição**: registra as tarefas, roda o loop e recebe a entrada. |

Precisa de algo de uma camada de cima? Quase sempre é sinal de que a função está no lugar errado: mova a **consulta** para baixo, ou receba a **ação** como parâmetro.

## 4. Tarefas

Tudo que um personagem faz (serrar, colher, cozinhar, ajudar na obra...) é uma tarefa. Cada tipo é definido **num lugar só**, no módulo do assunto:

```js
// arvores.js
export const TAREFAS_DAS_ARVORES = {
  serrar: {
    rotulo: 'Cortando árvore',               // texto da árvore genealógica
    duracao: (a, t) => tempoSerrar(t.arvore), // segundos (Infinity: até deixar de ser válida)
    rendimento: t => madeiraDe(t.arvore) + sementesDe(t.arvore), // só começa se couber no estoque
    valida: (a, t) => mundo.arvores.includes(t.arvore),         // falso: a tarefa é cancelada
    concluir: (a, t) => { ... },              // pode devolver a próxima tarefa do mesmo agente
  },
};
export function tarefaSerrar(arvore) { return { tipo: 'serrar', arvore, x: arvore.x, y: arvore.y, raio: arvore.raio }; }
```

Campos opcionais: `rotulo`, `rendimento`, `valida`, `concluir`, `aoIniciar(a, t)` (logo depois de iniciar) e `podeAvancar(a, t)` (a cada quadro da ação; falso segura o tempo, como na obra que espera os ajudantes). Só `duracao` é obrigatório.

**Para criar uma tarefa nova:** escreva a definição e a fábrica (`tarefaX(...)`) no módulo do assunto e registre a tabela em `registrarTarefas(...)`, no [jogo.js](../src/game/jogo.js). Mais nada: o motor não muda. Tarefa sem definição dá erro na hora em que é iniciada.

Crie tarefas sempre pela fábrica, nunca com o objeto escrito à mão em outro arquivo.

## 5. Avisos na tela

- Texto flutuante: `textoFlutuante(x, y, msg, TOM.erro)`. As cores ficam em `TOM` ([efeitos.js](../src/game/efeitos.js)), pelo **sentido** (`erro`, `deuses`, `agua`, `planta`...). Código hexadecimal na engine é proibido.
- Cor nova? Acrescente um nome em `TOM`, não um hexadecimal solto.

## 6. Escrita do código

- **Nomes em português**, com as palavras do jogo (`serrar`, `jangada`, `oferenda`). Ações são verbos (`cozinhar`, `realizarPedido`). Perguntas começam com `pode`, `tem`, `esta`/`está` ou são adjetivos (`adulta`, `chovendo`).
- **Números com sentido viram constante** com nome: em [config.js](../src/game/config.js) se forem regra do jogo (tempo, custo, quantidade), ou no topo do módulo se forem só daquele arquivo.
- **Tabela em vez de `if`/`switch` longo sobre um tipo** (`PAINEIS`, tarefas, `INTERACOES`): acrescentar um tipo é acrescentar uma linha.
- **Funções curtas, que fazem uma coisa.** Se o comentário diz "primeiro... depois... por fim...", são três funções.
- Comentário explica o **porquê** e a regra do jogo, não o que a linha faz.
- Formatação é do Prettier (`npm run format`); não se discute no PR.

## 7. Interface: hooks e funções

- **Hook** (`useAlgo`, em [src/hooks/](../src/hooks/)) quando a lógica usa estado ou efeito do React: `useState`, `useEffect` com limpeza, `useMemo`. Exemplos: `useMundo`, `useTeclado`, `useZoomPorGesto`, `useGeometria`.
- **Função comum** quando é só conta, principalmente dentro do `useFrame` (roda a cada quadro, onde hook não pode ser chamado). Exemplos: `posicionarNaCena` ([coords.js](../src/components/cena/coords.js)), `rumoDoAnimal`.
- **Geometria criada num componente usa `useGeometria`**: ela descarta a anterior (`dispose()`). `useMemo` direto com `new THREE.*Geometry` vaza memória de vídeo. Geometria e material fixos ficam no topo do arquivo, compartilhados.
- **Dado do mundo como dependência**: a engine muda os arrays no próprio objeto, então use `useMemoPorChave(calcular, chave)` com uma chave que muda junto (ex.: `mundo.expansoes.length`), não `eslint-disable` solto.
- Posição na cena sempre por `posicionarNaCena`/`paraCena`, nunca `x - ILHA.x` à mão.

## 8. Testes

- `npm test` roda tudo no Node.
- **Retrato** ([retrato.test.js](../src/game/__tests__/retrato.test.js)): grava como o mundo termina depois de 3 minutos de partida, com 3 sementes. **Uma refatoração não pode mudar o retrato.** Se uma mudança de regra mudar, confira o diff, atualize com `npx vitest run -u` e explique no PR o que mudou e por quê.
- Regra nova do jogo vem com teste de unidade da regra.

## 9. Processo

1. **Plano primeiro**: toda mudança maior começa em `docs/planos/NN-nome.md` (problema, levantamento, solução, decisões, teste). Depois de pronto, o plano ganha a seção "Como ficou".
2. Um branch por plano, commits pequenos que passam sozinhos, PR com merge commit.
3. O CI (lint, formatação, testes, build) tem que passar.
