# Plano 17 — Colisão visível no modo dev

> **Status:** **concluído** em 2026-12-06, no branch `plano-17-colisao-no-dev`, com as três recomendações. O retrato não mudou em nenhum commit. Falta só conferir o overlay no navegador (ver "Como ficou"). Vem do item 6 do [plano 1](01-refatoracao-fisica.md) (o overlay de depuração), que passa a fazer parte do modo dev.

## Problema

A colisão de quem anda é invisível. O [plano 1](01-refatoracao-fisica.md) separou a ocupação (o raio cheio, para construir e interagir) do miolo (`raio × FATOR_MIOLO`, o que bloqueia) e fez o personagem colidir pelo pé. Os números foram escolhidos pela regra de passagem em [config.js](../../src/game/config.js), sem ninguém olhar o modelo 3D. O item 6 (um overlay para calibrar olhando) ficou para depois.

Desde então entraram modelos que nunca foram conferidos: os montes de obsidiana, o vulcão (`vulcaoEm`), o baú, o coqueiro e a choupana da Coral (plano 12). Quando um personagem fica preso ou atravessa um modelo, hoje só dá para descobrir lendo o código.

O modo dev ([dev.js](../../src/game/dev.js), [Dev.jsx](../../src/components/Dev.jsx)) já é o lugar das ferramentas de teste: só existe no `npm run dev`, tem botão e painel próprios e continua ligado quando a partida reinicia. É ali que o overlay deve ficar.

## Levantamento

O que bloqueia quem anda está todo em `podeFicar` ([espaco.js](../../src/game/espaco.js)):

| Obstáculo | Bloqueia quando a distância ao centro é menor que | Observação |
|---|---|---|
| Construção (sem `area`) | `mioloDe(s) + pe(raio)` | `mioloDe` = `miolo` da construção ou `raio × 0,6` |
| Borda da construção | entre o miolo e `s.raio + pe(raio)` | não bloqueia: empurra para fora (`saidaDaBorda`, borda macia) |
| Árvore (sem `passavel`) | `t.raio × 0,35 + pe(raio)` | |
| Monte | `m.raio × 0,8 + raio × 0,5` | **não usa o pé**: usa metade do raio da pessoa (5, e não 4) |
| Vulcão | `vulcao.raio + pe(raio)` | |
| Fora da ilha | `dentroDe(ilha, x, y, raio)` | a costa; o overlay não precisa desenhar |

- `pe(raio)` = `min(raio, 10) × FATOR_PE` (0,4). As pessoas têm raio 10 (pé 4); os animais, o raio da espécie.
- `pe`, `colisaoArvore` e as contas dos montes e do vulcão são **privadas** de `espaco.js`. Hoje a interface não teria como desenhar a colisão sem copiar as contas.
- O modo dev é `mundo.dev` (um booleano) e `devAtivo()`. No build, `import.meta.env.DEV` é falso e nada disso existe.
- Os atalhos de teclado ficam em `ATALHOS` ([jogo.js](../../src/game/jogo.js)).
- A cena já desenha círculos translúcidos no chão nas prévias ([Previas.jsx](../../src/components/cena/Previas.jsx), `GEO.disco`).

## Solução

### 1. A engine diz quais são os círculos de colisão

Função nova em [espaco.js](../../src/game/espaco.js), ao lado de `podeFicar` e com as mesmas contas:

```js
// Para o modo dev: os círculos que bloqueiam quem anda, como podeFicar os vê
export function circulosDeColisao() → [{ x, y, r, tipo }]
// tipo: 'miolo' | 'borda' | 'arvore' | 'monte' | 'vulcao' | 'pe'
```

- **Obstáculos** voltam com o raio **sem** o pé de quem anda (o miolo, `t.raio × 0,35`...). **Quem anda** (agentes e animais) volta com o círculo do pé. Assim, dois círculos que se tocam no desenho são exatamente uma colisão em `podeFicar`.
- A borda (`s.raio`) volta à parte, para aparecer diferente do miolo.
- `podeFicar` e `circulosDeColisao` passam a usar as **mesmas** funções pequenas (uma por obstáculo). A conta fica num lugar só e o desenho não tem como divergir da regra.

### 2. Estado e liga/desliga em `dev.js`

- `mundo.devColisao` (booleano), mantido ao reiniciar, como `mundo.dev`.
- `alternarColisao()` e `mostrandoColisao()` (= `devAtivo() && mundo.devColisao`). Com o modo dev desligado, o overlay some.

### 3. Desenho na cena

- Componente novo `components/cena/Colisao.jsx`, montado na [Cena.jsx](../../src/components/cena/Cena.jsx). Não desenha nada se `mostrandoColisao()` for falso.
- Anéis finos no chão (um `InstancedMesh` por tipo, um anel por instância), atualizados no `useFrame` com `posicionarNaCena` ([padroes.md §1](../padroes.md#1-duas-metades-engine-e-interface)). As cores ficam no topo do componente: miolo vermelho, borda amarela, árvore e monte laranja, pé branco.

### 4. Controles

- No painel do modo dev, uma linha "Colisão" com um botão liga/desliga.
- Tecla **K** (ver a decisão 2), em `ATALHOS`, que só funciona com o modo dev ligado.

## Onde

| Arquivo | Muda |
|---|---|
| `src/game/espaco.js` | `circulosDeColisao`; contas de cada obstáculo em funções pequenas usadas também por `podeFicar` |
| `src/game/dev.js` | `alternarColisao`, `mostrandoColisao` |
| `src/game/mundo.js` | `devColisao` no estado inicial e no reinício |
| `src/game/jogo.js` | tecla K em `ATALHOS` |
| `src/components/cena/Colisao.jsx` | novo |
| `src/components/cena/Cena.jsx` | monta `<Colisao />` |
| `src/components/Dev.jsx` | linha "Colisão" no painel |

Fica tudo nas camadas de hoje: `dev.js` e `espaco.js` estão na camada 2 e não importam nada novo de cima.

## Fora deste plano

- **Calibrar os modelos.** Este plano só deixa a colisão visível. Se algum modelo estiver errado, o ajuste (um `miolo` próprio em `construcoes.js` ou outro fator) vai num commit próprio, depois de olhar no jogo.
- **Atalhos dev do conteúdo novo** (pendência 6 do [plano 12](12-arquipelago-vulcao-e-noras.md#pendências-depois-da-aprovação): ligar a ponte, acordar o vulcão, ganhar obsidiana). Também é modo dev, mas é outro assunto. Fica como plano próprio, para manter o escopo contido. Feito depois, no [plano 18](18-pendencias-do-plano-12.md).

## Decisões tomadas (2026-12-06)

As três recomendações foram aprovadas.

1. **O monte continua como está.** Hoje ele usa `raio × 0,5` (5 numa pessoa), enquanto o resto usa o pé (4). Recomendo deixar como está: o overlay mostra a verdade (o círculo do monte já inclui a diferença de 1) e o retrato não muda. A alternativa é trocar para o pé, o que é uma mudança de regra que muda o retrato e precisa de um diff explicado.
2. **Tecla K além do botão.** Recomendo a **K**, que está livre (P, C, X, E, Espaço e WASD já estão em uso), e só com o dev ligado. A alternativa é deixar só o botão no painel.
3. **A borda macia é desenhada.** Recomendo que sim, num anel mais claro: é ela que explica por que o personagem "entra um pouco" na construção. A alternativa é só o miolo, que é o que bloqueia.

## Commits, nesta ordem

1. Plano 17 (este arquivo).
2. `espaco.js`: contas por obstáculo em funções pequenas, usadas por `podeFicar` (**refatoração: o retrato não muda**).
3. `circulosDeColisao` e o teste dela.
4. `dev.js` + `mundo.js`: estado e liga/desliga.
5. `Colisao.jsx` na cena, botão no painel e tecla K.
6. Plano 17: como ficou (com prints do overlay sobre os modelos do plano 12).

## Teste

- **Unidade (`circulosDeColisao`)**: para cada círculo de obstáculo, um ponto logo dentro de `r + pe` não passa em `podeFicar`, e um ponto logo fora passa (num mundo montado só com aquele obstáculo). Isso garante que o desenho e a regra são a mesma conta.
- **Unidade (`dev.js`)**: `mostrandoColisao()` é falso com o dev desligado, mesmo com `devColisao` ligado.
- **Retrato**: não muda em nenhum commit.
- **No jogo** (`npm run dev`): ligar o dev e a colisão, conferir os anéis sobre a cabana, a fogueira e o totem encostados (plano 1), e sobre o monte de obsidiana, o vulcão, o baú, o coqueiro e a choupana. Desligar o dev deve apagar o overlay.
- `npm run build`: o overlay não aparece no build.

## Como ficou

Commits, na ordem do plano:

1. `Plano 17`: este arquivo.
2. `espaco.js`: uma função por obstáculo (`colisaoConstrucao`, `colisaoArvore`, `colisaoMonte`, `colisaoVulcao`) e `bloqueia(o)` para árvores passáveis e abrigos. `podeFicar` usa essas funções com laços simples, sem criar arrays, porque roda muitas vezes por quadro. O vulcão deixou de passar pelo `vulcaoEm` do `ilha.js` e usa a mesma conta (`vulcao.raio + pé`). **O retrato não mudou.**
3. `circulosDeColisao()` em `espaco.js`, com 4 testes em [espaco.test.js](../../src/game/__tests__/espaco.test.js). Para cada tipo de obstáculo, um adulto logo dentro do círculo (+ pé) não passa em `podeFicar` e logo fora passa: o desenho e a regra são a mesma conta. Os obstáculos são medidos para uma pessoa adulta (raio 10). Só o monte depende do raio de quem anda (decisão 1): numa criança, o círculo dele fica 0,6 maior que o desenhado.
4. `mundo.devColisao`, que continua ligado ao reiniciar, como `mundo.dev`. Também `mostrandoColisao()`, `alternarColisao()` em [dev.js](../../src/game/dev.js) e a tecla K em `ATALHOS`, com 2 testes em [entrada.test.js](../../src/game/__tests__/entrada.test.js): a tecla K só liga com o dev ligado, e desligar o dev apaga os círculos.
5. [Colisao.jsx](../../src/components/cena/Colisao.jsx): um `InstancedMesh` por tipo (até 2000 círculos cada), atualizado no `useFrame` com `posicionarNaCena`. O overlay é desenhado por cima de tudo (`depthTest: false`), para o miolo aparecer dentro do modelo. As cores são estas: miolo e vulcão em vermelho, borda em amarelo claro, árvore e monte em laranja, e o pé num disco branco. No painel do modo dev entrou a linha "Colisão (K)", com o botão ligada/desligada. O README explica o overlay.

Verificação:

- `npm run lint`: 0 erros e os mesmos 25 avisos de antes (nenhum nos arquivos novos). `format:check` e `build` passam.
- `npm test`: 800 testes passam. A rodada mostrou um `Timeout calling "onTaskUpdate"`. O `main` sem este plano mostra o mesmo erro, e ainda com 1 teste estourando o tempo: é a pendência 1 do [plano 12](12-arquipelago-vulcao-e-noras.md#pendências-depois-da-aprovação), que o [plano 16](16-testes-rapidos-e-cobertura.md) ataca.
- **Não foi visto no navegador.** O Chromium headless desta máquina não abre (falta a `libnspr4`), então não há prints. Para conferir, rode `npm run dev`, ligue o **dev** e aperte **K**.

Continua fora deste plano, como combinado: calibrar os modelos e os atalhos dev do conteúdo do arquipélago.
