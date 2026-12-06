# Plano 15 — Posição na cena num lugar só

> **Status:** pronto (2026-12-06), no branch `posicao-na-cena`. Pendência do [plano 12](12-arquipelago-vulcao-e-noras.md) (fase 1b), resolvida agora para não ficar para depois.

## Problema

A cena 3D põe o centro da ilha principal na origem. A conversão "mundo do jogo (x, y) → cena (X, altura, Z)" já existe em [coords.js](../../src/components/cena/coords.js) (`paraCena` e `doMundo`), mas 11 componentes refazem a conta na mão, com `x - ILHA.x` e `y - ILHA.y`. A fase 1b do plano 12 anotou isso e deixou para depois.

O risco é o de sempre com conta copiada: se a origem da cena mudar (por exemplo, para o centro do arquipélago), é preciso achar 11 arquivos, e o que escapar fica no lugar errado sem erro nenhum.

Há um motivo para eles não usarem `paraCena`: a maioria das contas roda **a cada quadro** (`useFrame`), e `paraCena` devolve um array novo a cada chamada. Num laço por agente, por quadro, isso é lixo para o coletor de memória.

## Levantamento

| Arquivo | Onde | Como usa |
|---|---|---|
| `Mar.jsx` | cardumes e luz divina | `position.set(c.x - ILHA.x, ...)` por quadro |
| `Disparos.jsx` | balas e efeitos | `position.set` por quadro |
| `Estruturas.jsx` | jangada e ondinha | `position.set` por quadro |
| `Seres.jsx` | agentes | `position.set` por quadro |
| `AnimaisSimples.jsx`, `AnimalAnimado.jsx` | animais | `position.set` por quadro |
| `Previas.jsx` | prévia da construção | `position.set` |
| `Rotulos.jsx` | rótulos sobre a cena | `Vector3.set(...).project(camera)` por rótulo, por quadro |
| `Camera.jsx` | foco da câmera | `Vector3` novo e a volta (cena → mundo) |
| `Chuva.jsx` | centro da chuva | `cx`/`cz` por quadro |
| `Terreno.jsx` | tufos e rochas | volta de um ponto calculado em volta da principal |

## Solução

- [coords.js](../../src/components/cena/coords.js) ganha duas funções que **escrevem no objeto que já existe**, sem criar array:
  - `vetorNaCena(v, x, y, h)`: põe o `Vector3` no ponto do mundo e devolve o próprio vetor (para encadear `.project(camera)`).
  - `posicionarNaCena(obj, x, y, h)`: o mesmo para a `position` de um `Object3D`.
- `paraCena` (array, para a prop `position` do JSX) e `doMundo` (cena → mundo) continuam.
- Os 12 componentes passam a usar essas quatro funções. A `ILHA` só fica em `coords.js`.
- **Regra no ESLint**: nos componentes, fora do `coords.js`, importar `ILHA` do `config.js` é erro, com a mensagem apontando para `coords.js`. Assim a conta não volta a ser copiada.
- [padroes.md §1](../padroes.md#1-duas-metades-engine-e-interface) ganha a regra.

## Decisões

- **Funções que escrevem no objeto, e não um `paraCena` que devolve array**, porque a conta roda por quadro.
- **Tufos e rochas do Terreno**: o ponto é calculado em volta da principal e depois convertido. Passam a calcular direto em coordenada da cena (é o mesmo número), com o ponto do mundo só onde ele é preciso (para desviar das construções e conferir a terra).

## Teste

- Só a interface muda: a engine não é tocada, então o retrato do mundo não pode mudar e todos os testes da engine continuam passando.
- `npm run lint` sem erro (e a regra nova pega um `import { ILHA }` num componente).
- `npm run build` passa.
- No jogo: agentes, animais, jangada, cardumes, rótulos, chuva, prévia de construção e a câmera livre continuam no lugar.

## Como ficou (2026-12-06)

- [coords.js](../../src/components/cena/coords.js) ganhou `vetorNaCena` e `posicionarNaCena`. A `ILHA` agora aparece só nele, em toda a pasta `src/components/`.
- Os 11 componentes trocaram a conta pelas funções: `posicionarNaCena` nos `useFrame` de `Mar`, `Disparos`, `Estruturas`, `Seres`, `AnimaisSimples`, `AnimalAnimado` e `Previas`; `vetorNaCena` em `Rotulos` e `Camera`; `paraCena` na luz divina do `Mar` e no centro da `Chuva`; `doMundo` na `Camera` e no `Terreno`. Os tufos e as rochas do Terreno calculam direto em coordenada da cena.
- **ESLint:** a regra `ORIGEM_DA_CENA` (padrão com `importNames: ['ILHA']`) vale em `src/components/`, fora da `ui/` e do `coords.js`. Ela fica junto da regra do barrel da ui (`BARREL_DA_UI`), porque no flat config a configuração de baixo substitui a de cima nos mesmos arquivos. Conferido com um arquivo de teste: as duas regras dão erro.
- [padroes.md §1](../padroes.md#1-duas-metades-engine-e-interface) ganhou a regra.
- **Verificado:** lint sem erro (os mesmos 25 avisos de antes), Prettier, build e o retrato do mundo igual (a engine não foi tocada).
- **Não verificado:** o jogo no navegador. Vale abrir e conferir agentes, animais, jangada, cardumes, rótulos, chuva, prévia de construção e a câmera livre.
