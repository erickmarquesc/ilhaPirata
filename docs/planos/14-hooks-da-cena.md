# Plano 14 — Hooks e funções da cena: geometria sem vazamento, zoom à parte e menos repetição

> **Status:** implementado em 2026-12-06, no branch `hooks-da-cena`. Depois do [plano 13](13-engine-em-camadas.md). Vem **antes** da fase 1 do [plano 12](12-arquipelago-vulcao-e-noras.md), que vai usar o `useGeometria` no Terreno de várias ilhas.

## Problema

Uma revisão de `src/components/` procurou lógica que deveria ser hook (ou função) e não é. Achou quatro pontos:

1. **Vazamento de memória de vídeo no Terreno.** [Terreno.jsx](../../src/components/cena/Terreno.jsx) cria 6 geometrias (areia, grama, espuma, raso, mar, transição) num `useMemo` que refaz tudo a cada aterro. As antigas nunca recebem `dispose()`. O three.js só libera os buffers da placa de vídeo no `dispose()`, então cada aterro deixa 6 geometrias para trás.
2. **`eslint-disable` para dados que mudam no próprio objeto.** O Terreno tem 3 `useMemo` com `// eslint-disable-line react-hooks/exhaustive-deps`: a engine muda `mundo.expansoes` e `mundo.estruturas` no próprio array, então o componente usa a **quantidade** como chave. A regra está certa em reclamar, e a exceção está repetida em vez de explicada num lugar só.
3. **Zoom misturado com a câmera.** [Camera.jsx:28-75](../../src/components/cena/Camera.jsx#L28-L75): ~50 linhas de `useEffect` com 5 `addEventListener` (roda do mouse e pinça com dois dedos) no meio do componente que segue o Jones e move o sol.
4. **Conta repetida.** `x - ILHA.x, h, y - ILHA.y` aparece ~15 vezes na cena, embora `paraCena` já exista em [coords.js](../../src/components/cena/coords.js), e [Previas.jsx](../../src/components/cena/Previas.jsx) tem o seu `posicionar`. O rumo do animal (`an.rumo ?? (an.dir > 0 ? 0 : Math.PI)`) está copiado em `AnimalAnimado` e `AnimaisSimples`.

## Levantamento

- **Outras geometrias e materiais criados na cena.** Os do topo dos arquivos (`Peca.jsx`, `Trigal.jsx`, `Disparos.jsx`...) são compartilhados e vivem o jogo todo: estão certos. A prévia de aterro ([Previas.jsx:96-111](../../src/components/cena/Previas.jsx#L96-L111)) troca a geometria dentro do `useFrame` e já descarta à mão: está certa, e não é um caso de hook (muda por quadro, não por render). O `Instancias.jsx` usa a geometria compartilhada. **Só o Terreno vaza.**
- **StrictMode** está ligado ([main.jsx](../../src/main.jsx)): no `npm run dev` o React monta, desmonta e monta de novo. O hook tem que aguentar o efeito de limpeza rodar sem o componente ter sumido. O `dispose()` do three.js aguenta: uma geometria descartada que volta a ser desenhada é enviada de novo para a placa.
- **Hooks já existentes** em [src/hooks/](../../src/hooks/): `useMundo`, `useTeclado`, `usePiscar`. Na cena: `useMiniatura`, `useFantasma`, `useMaterial`, `useBrilho`.

## Solução

### 1. `useMemoPorChave` e `useGeometria` ([src/hooks/useGeometria.js](../../src/hooks/useGeometria.js))
```js
// Refaz o valor só quando a chave muda. Para dados do mundo, que a engine muda no
// próprio objeto: a chave diz quando mudou (ex.: mundo.expansoes.length).
export function useMemoPorChave(calcular, chave) { ... }

// Geometria (ou objeto de geometrias) refeita quando a chave muda; a anterior
// recebe dispose() quando é trocada e quando o componente sai.
export function useGeometria(criar, chave) { ... }
```
- O `eslint-disable` fica **uma vez**, dentro do `useMemoPorChave`, com o porquê. O Terreno passa a ter zero.
- `Terreno`: `geo = useGeometria(() => ({ areia, grama, ... }), qtdExpansoes)`; `Tufos` e `Rochas` usam `useMemoPorChave` (são listas, não geometrias). A chave de `Tufos` junta as duas quantidades (`` `${qtdEstruturas}:${qtdExpansoes}` ``).

### 2. `useZoomPorGesto` ([src/hooks/useZoomPorGesto.js](../../src/hooks/useZoomPorGesto.js))
- `const distancia = useZoomPorGesto(gl.domElement, { min, max, inicial })` devolve a ref com a distância da câmera. Roda do mouse e pinça, com `gestos.pincando` como hoje.
- `Camera.jsx` fica só com seguir o Jones, a câmera livre e o sol.

### 3. Funções, não hooks
Estas são chamadas **dentro do `useFrame`**, a cada quadro, por isso são funções comuns:
- `posicionarNaCena(obj, x, y, h)` em [coords.js](../../src/components/cena/coords.js), no lugar de `obj.position.set(x - ILHA.x, h, y - ILHA.y)` e do `posicionar` de Previas. Só onde a conta é exatamente essa; onde há deslocamento a mais (o anel de peixes do Mar), fica `paraCena`.
- `rumoDoAnimal(an)` em [animais.js](../../src/game/animais.js) (é regra da engine: o rumo ou, sem ele, o lado para onde olha).

### 4. Padrão
Nova seção em [docs/padroes.md](../padroes.md): quando é hook, quando é função, e "geometria criada num componente usa `useGeometria`".

## Decisões tomadas (2026-12-06)

1. **`useMemoPorChave` com chave explícita**, e não um seletor sobre o `mundo`. A engine muda os objetos no lugar; um seletor que devolve o mesmo array nunca percebe a mudança. A chave já é o que o código faz hoje, só que com nome.
2. **Não mexer na prévia de aterro.** Ela troca a geometria por quadro, dentro do `useFrame`, e já descarta certo. Um hook por render não serve ali.
3. **Não juntar as animações curtas de `useFrame`** (chamas, orbe, tocha) num hook genérico: cada uma é diferente, e um hook só esconderia o que cada uma faz.
4. **`useMundo` continua sem seletor**, pelo mesmo motivo da decisão 1.

## Commits, nesta ordem

1. Este plano.
2. `useMemoPorChave`/`useGeometria` e o Terreno (corrige o vazamento).
3. `useZoomPorGesto` e a Camera.
4. `posicionarNaCena` e `rumoDoAnimal`.
5. Padrão em `padroes.md` e "Como ficou".

## Teste

- **Vazamento, medido no navegador**: `npm run dev` num Chromium sem tela (Playwright), contando os buffers WebGL vivos (`createBuffer` − `deleteBuffer`) depois de vários aterros. Antes: cresce a cada aterro. Depois: estável.
- A engine não muda (só `rumoDoAnimal`, que é a mesma conta): `npm test` com o retrato igual.
- `npm run lint`: 0 erros e 3 `eslint-disable` a menos.
- `npm run build`.
- No navegador: zoom com a roda, câmera seguindo o Jones, terreno depois de aterrar, animais virando para o lado certo.

## Como ficou

| | Antes | Depois |
|---|---|---|
| Buffers WebGL vivos depois de 8 aterros (início: 123) | 310 (+22 por aterro) | **134, estável** (um degrau só, quando muda a quantidade de rochas e tufos) |
| `eslint-disable` no Terreno | 3 | 0 (1 no `useMemoPorChave`, explicado) |
| Linhas de zoom dentro da `Camera.jsx` | ~50 | 1 (`useZoomPorGesto`) |
| `x - ILHA.x` à mão na cena (fora do `coords.js`) | 17 | 6: todos os `obj.position.set` viraram `posicionarNaCena`; sobram contas que não posicionam um objeto (vetor da câmera, centro da chuva, `project` dos Rótulos, listas do Terreno) e o anel de peixes do Mar, que tem deslocamento |

Commits: o plano, `useGeometria` + Terreno, `useZoomPorGesto` + Camera, `posicionarNaCena` + `rumoDoAnimal`, e este fechamento com a seção 7 do [padroes.md](../padroes.md).

**Como foi medido.** `npm run dev` aberto num Chromium sem tela (o `chrome-headless-shell` do cache do Playwright, com `playwright-core` numa pasta temporária, fora do projeto). Um script conta os buffers WebGL vivos (`createBuffer` − `deleteBuffer`) e, pela página, importa os módulos da engine (`/src/game/*.js`, a mesma instância que o jogo usa no Vite) para aterrar 8 vezes. No mesmo navegador: screenshots depois de aterrar e de dar zoom com a roda, e nenhum erro no console. Faltavam bibliotecas do sistema para o Chromium (`libnspr4`, `libnss3`, `libasound2`): foram baixadas com `apt-get download` para a pasta temporária, sem instalar nada no sistema.

- A engine só ganhou `rumoDoAnimal` (a mesma conta): 440 testes, retrato igual.
- A pinça com dois dedos não foi testada (o Chromium sem tela não simula toque); o código dela só mudou de arquivo.
