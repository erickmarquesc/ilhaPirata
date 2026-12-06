# Plano 16 — Testes mais enxutos, mais rápidos e onde faltam

> **Status:** pronto (2026-12-06), no branch `plano-16-execucao`. As decisões seguiram as recomendações (ver "Decisões tomadas"). O que mudou em relação ao plano está em "Como ficou", no fim. Este plano resolve a pendência 1 do [plano 12](12-arquipelago-vulcao-e-noras.md#pendências-depois-da-aprovação) (testes lentos e CI instável).

## Problema

A suíte da engine passa (794 testes, 18 arquivos), mas cresceu sem um padrão:

1. **Está lenta.** São cerca de 100 s no relógio e 200 s de CPU. Seis arquivos respondem por 95% do tempo, e alguns testes levam de 13 a 17 s cada. Na rodada com cobertura, o Vitest chegou a dar `Timeout calling "onTaskUpdate"`: um teste síncrono longo trava o processo de teste, e ele não consegue responder ao Vitest.
2. **Há testes que não acrescentam nada.** Alguns repetem o que outro teste já garante e outros conferem a montagem do próprio teste, não uma regra do jogo.
3. **Há regras sem teste.** A cobertura de linhas é de 94,5%, mas esse número engana: boa parte vem das simulações, que executam o código sem conferir a regra. Algumas regras centrais nem chegam a ser executadas.
4. **Não há um padrão escrito para testes.** O [docs/padroes.md §8](../padroes.md#8-testes) só diz "regra nova vem com teste". Por isso cada arquivo tem o próprio `rodar()` (são pelo menos cinco versões) e os próprios números mágicos de tempo.

## Levantamento (medido em 2026-12-06)

### Tempo por arquivo

| Arquivo | Testes | Tempo | Por que demora |
|---|---|---|---|
| [simulacao.test.js](../../src/game/__tests__/simulacao.test.js) | 9 | 85 s | 3 cenários × 3 sementes × 5 min de partida, a 60 quadros por segundo |
| [vulcao.test.js](../../src/game/__tests__/vulcao.test.js) | 14 | 24 s | "8 minutos de pesca, mineração e erupções" (15 s); "não recarrega sozinho" simula 120 s (3,5 s) |
| [retrato.test.js](../../src/game/__tests__/retrato.test.js) | 3 | 22 s | 3 min × 3 sementes (é de propósito) |
| [determinismo.test.js](../../src/game/__tests__/determinismo.test.js) | 3 | 20 s | 4 partidas de 2 min |
| [moca.test.js](../../src/game/__tests__/moca.test.js) | 5 | 20 s | um teste só vai do casamento ao neto e espera a reforma, a gravidez e o bebê crescer (13 s) |
| [ponte.test.js](../../src/game/__tests__/ponte.test.js) | 11 | 18 s | faz a ponte 10 vezes: 5 sementes no teste da ponte, e as mesmas 5 de novo no teste de andar até a Concha |
| os outros 12 arquivos | 749 | ~9 s | |

### Onde a engine gasta o tempo (perfil de CPU de uma partida de 2 min)

| Função | Tempo |
|---|---|
| `raioDe` ([ilha.js](../../src/game/ilha.js)) | 20% |
| `dentroDoContorno` ([ilha.js](../../src/game/ilha.js)) | 13% |
| `cabeNaFaixa` ([cardumes.js](../../src/game/cardumes.js)) | 7% |
| `podeFicar` ([espaco.js](../../src/game/espaco.js)) | 6% |

Um terço do tempo vai para saber se um ponto está dentro de uma ilha. Cada cardume, a cada quadro, testa 25 pontos contra **todas** as ilhas, inclusive as que estão a 1000 px de distância, e cada teste calcula o contorno ondulado (3 senos, mais as expansões). Isso é custo do jogo, não só dos testes.

### Cobertura (v8, só `src/game/`)

Média: 94,5% de linhas e 90,8% de ramos. O que importa é o que **nunca roda** ou **roda sem ninguém conferir**:

| Regra | Situação |
|---|---|
| Fogueira: quem pediu come o prato servido; o prato torra se mais da metade quer outro ([fogueira.js](../../src/game/fogueira.js)) | nunca roda, nem nas simulações |
| Canhões: só no nível 5 e na água, recarga, a bala cai na água ou na areia ([canhoes.js](../../src/game/canhoes.js)) | 52% das linhas, nenhum teste |
| Troca com os deuses: `podeTrocar` e `trocarComDeuses` ([oferenda.js](../../src/game/oferenda.js)) | nunca roda |
| `alternarPausa` ([pausas.js](../../src/game/pausas.js)), que o painel usa | nunca roda |
| Obra que falha: evoluir sem recursos ou sem o nível do totem ([obras.js](../../src/game/obras.js)); aterro sem recursos ou nas pedras ([expansao.js](../../src/game/expansao.js)) | nunca roda |
| Trigo (plantar, crescer, colher), caça e reprodução dos animais, chuva | roda nas simulações, mas nenhum teste confere a regra |

Os módulos de regra sem nenhum arquivo de teste que os importe são: `animais`, `cardumes`, `chuva`, `trigo`, `pausas`, `oferenda` e `canhoes`.

## Solução

Três fases, nesta ordem: primeiro **tirar** o que sobra, depois **definir o padrão** e otimizar seguindo ele, e por fim **acrescentar** os testes que faltam, já no padrão.

### Fase 1 — Mapear e tirar os testes que não precisamos mais

Um teste sai quando outro já garante a mesma regra ou quando ele confere a montagem do teste, não o jogo. Nenhuma regra do jogo pode ficar sem cobertura por causa da remoção. Para cada um, o PR diz qual teste continua garantindo a regra.

| # | Teste | Por que sai | Quem continua garantindo | Ganho |
|---|---|---|---|---|
| R1 | determinismo, "outra semente termina com um mundo diferente" | repete [ilhas.test.js](../../src/game/__tests__/ilhas.test.js) ("outra semente gera outras ilhas"), que leva milissegundos | ilhas.test.js | 8,6 s |
| R2 | simulação, "ilha povoada, jogador aleatório" × 3 sementes | o cenário "com a ponte, a nora e os netos" faz a mesma montagem (`povoarIlha` + jogador aleatório) e confere as mesmas regras que nunca podem ser quebradas, com mais coisas acontecendo. A ilha povoada sem ponte continua no retrato, com 3 sementes | simulação "com a ponte" e retrato | 19 s |
| R3 | simulação, "ilha nova, sem jogadas": de 3 sementes para 1 | sem família, o Jones fica parado e só cardumes, árvores e vulcão se mexem. A semente muda pouco o que é exercitado | a semente que fica | 14 s |
| R4 | passagem, "as formas ficam exatamente à folga mínima" (88 casos) | confere o `montarPar` do próprio teste. O `folgaEntre` já tem teste em [espaco.test.js](../../src/game/__tests__/espaco.test.js). Vira uma pré-condição (`expect`) dentro do `montarPar`: se a montagem errar, os outros testes do par falham com a mensagem certa | espaco.test.js e a pré-condição | 88 testes a menos na contagem |

Antes de apagar, cada teste candidato ainda passa por uma última conferência: tirá-lo não pode baixar a cobertura de linhas de nenhum módulo (medido com e sem ele).

### Fase 2 — O padrão dos testes, e a otimização seguindo ele

**2a. O padrão** (vai para o [docs/padroes.md §8](../padroes.md#8-testes) no primeiro commit da fase, e o resto da fase aplica):

1. **Um `it` por regra.** O nome é a regra em uma frase. Se o nome pede um "e", são dois testes. Vários `expect` no mesmo teste estão certos quando conferem a mesma regra.
2. **Montar, não jogar até chegar.** O teste começa no ponto que interessa, montado por ajudantes de [ajudantes.js](../../src/game/__tests__/ajudantes.js) (`colocarConstrucao`, `jonesNaIlhota`...). Só se simula a regra testada.
3. **A menor peça que mostra a regra.** Se a regra é de um personagem, chame `executar(a, dt)` ou a função da regra. `passo()` roda o mundo inteiro e fica para regras que dependem do mundo.
4. **Tempo com saída e com limite.** Um ajudante só, `rodarAte(condicao, limite)` em `ajudantes.js`, substitui os `rodar()` locais: ele para assim que a condição vale e devolve se ela valeu. O limite vem da config com uma folga com nome (`TEMPO_GRAVIDEZ + FOLGA`), nunca de um número solto.
5. **Pré-condição não é teste.** O que só garante que a montagem está certa vira `expect` dentro do teste ou do ajudante, não um `it` separado.
6. **Dois tipos de teste.** Os de **unidade** ficam em `*.test.js` e cada um leva menos de 1 s. Os de **integração**, que simulam partidas (simulação, retrato, determinismo e os "8 minutos" do vulcão), ficam em `*.lento.test.js`. `npm test` roda só os de unidade, para o dia a dia. `npm run test:tudo` roda tudo, e é o que o CI usa.
7. **Timeout não se aumenta para fazer passar.** Teste de unidade lento é sinal de que ele faz coisa demais. Timeout maior que o padrão só existe nos arquivos `*.lento.test.js`.
8. **Montagem cara compartilhada com cuidado.** `mundo` é um objeto só para o arquivo inteiro, então `beforeAll` que monta o mundo para vários testes cria dependência de ordem. Prefira montar de novo e mais barato, ou testar menos sementes, a compartilhar estado entre testes.

**2b. A engine: dentro ou fora da ilha, sem calcular o contorno à toa.** Em `dentroDoContorno`, antes de calcular o contorno ondulado, testar a distância contra dois limites da ilha:
- longe demais, além do maior raio possível (`raio × (1 + Σ|amp|)` mais a maior altura das expansões): fora;
- perto demais do centro, dentro do menor raio possível: dentro;
- só entre os dois se calcula `raioDe`.

Os limites são conservadores, então o resultado é **idêntico**. A prova é que o retrato não muda. O ganho esperado é de 25% a 30% em tudo que simula, e no jogo também. Esta é a única mudança em `src/game/` fora dos testes.

**2c. Os testes lentos, no padrão:**

| Teste | Mudança | Regra do padrão |
|---|---|---|
| moça, "casamento → reforma → namoro → neto" (13 s) | dividir em 4 testes: "casar faz a nora e o marido serem cônjuges"; "sem a reforma o casal não namora"; "a reforma da choupana dá casa ao casal"; "o neto nasce com o nome do pai e não faz os filhos do Jones crescerem". Cada um começa no ponto certo (choupana já no nível 1, `gravidez` perto do fim) | 1, 2, 4 |
| ponte, "um filho vai a pé até a Concha e volta" × 5 sementes | 2 sementes (a ponte em si continua com as 5 no outro teste). Usa `executar`, que já é a menor peça | 3, 8 |
| vulcão, "o monte de obsidiana não recarrega sozinho" (3,5 s) | `rodarAte` com um passo maior, porque a regra não depende de precisão de movimento | 3, 4 |
| bau, coqueiro, moça, vulcão, movimento | trocar os `rodar()` locais pelo `rodarAte` de `ajudantes.js` | 4 |
| simulação, retrato, determinismo, vulcão "8 minutos" | passam para `*.lento.test.js`; scripts `test` e `test:tudo`; CI com `test:tudo` | 6, 7 |
| determinismo, "a mesma semente termina com o mesmo mundo" | de 2 min para 1 min de partida: a divergência de sorteio aparece logo | 2 |

### Fase 3 — Testes novos onde faltam, já no padrão

Cada linha é um `it`. A ordem é a prioridade, do que nunca roda até o que só roda sem conferência.

**`fogueira.test.js`** (novo)
- quem pediu o prato servido come, e o pedido sai da lista
- o último pedaço acaba com o prato servido
- com mais da metade da família querendo outro prato, o prato servido torra depois de `TEMPO_TORRAR`
- se a vontade passa antes, o prato não torra

**`canhoes.test.js`** (novo)
- só dispara embarcado, com a jangada no nível 5 e na água
- dispara dos dois lados, uma bala por boca
- durante a recarga não dispara de novo
- a bala cai na água ou na areia, e some

**`oferenda.test.js`** (novo)
- o espeto oferecido liga o favor, que acaba com o tempo
- a troca com os deuses só acontece quando tem o recurso e cabe no estoque
- a troca gasta o que foi dado e entrega `recebidoNaTroca`

**`pausas.test.js`** (novo)
- `alternarPausa` liga e desliga, e `algumaPausa` acompanha

**Obras e aterro** (em [ilhas.test.js](../../src/game/__tests__/ilhas.test.js) ou num `obras.test.js` novo)
- evoluir sem recursos não muda o nível e avisa
- evoluir sem o nível do totem não muda o nível e avisa com a dica do totem
- aterrar sem madeira não cria expansão
- aterrar nas pedras do Fogo avisa `NAS_PEDRAS`

**`trigo.test.js`, `animais.test.js`, `chuva.test.js`** (novos)
- trigo: só se planta no canteiro vazio; cresce em `TEMPO_TRIGO_CRESCER` (mais rápido na chuva); colher dá `TRIGO_POR_COLHEITA` e `SEMENTES_TRIGO_POR_COLHEITA`
- animais: o casal da espécie tem filhote a cada `TEMPO_CRIA_ANIMAL`; o casal enviado pelos deuses nunca é caçável; o filhote só é caçável depois de adulto; caçar dá carne
- chuva: começa, para no tempo certo, e a família vai para a cabana

Ao fim da fase, os módulos de regra `animais`, `cardumes`, `chuva`, `trigo`, `pausas`, `oferenda` e `canhoes` têm, cada um, pelo menos um teste que confere a regra.

## Onde

| O quê | Arquivos |
|---|---|
| Padrão | [docs/padroes.md §8](../padroes.md#8-testes) |
| Engine (só 2b) | [src/game/ilha.js](../../src/game/ilha.js) |
| Ajudantes | [src/game/__tests__/ajudantes.js](../../src/game/__tests__/ajudantes.js) (`rodarAte`) |
| Testes | `src/game/__tests__/`: os existentes, os `*.lento.test.js` e os novos da fase 3 |
| Scripts e CI | [package.json](../../package.json) (`test`, `test:tudo`), [vite.config.js](../../vite.config.js) (include), `.github/workflows/` (CI com `test:tudo`) |

## Decisões tomadas

As quatro seguiram a recomendação (2026-12-06, ao pedir a execução do plano por completo).

1. **R2: tirar a "ilha povoada" da simulação?** Recomendo que sim. O cenário com a ponte cobre o mesmo e mais, e o retrato continua rodando a ilha povoada sem ponte. A alternativa é deixar 1 semente.
2. **Separar `npm test` (rápidos) de `npm run test:tudo`?** Recomendo que sim, com o CI rodando tudo. A alternativa é deixar `npm test` rodando tudo e só ganhar com as otimizações.
3. **Cobertura como script do projeto?** Proposta: `@vitest/coverage-v8` como devDependency e um script `test:cobertura`, só para consulta, sem meta mínima que barre o CI. Serve para conferir a fase 1 (nenhuma remoção baixa a cobertura) e a fase 3.
4. **Otimização da engine (2b) dentro deste plano?** Recomendo que sim: é pequena, o retrato prova que nada muda, e ela acelera os testes e o jogo. A alternativa é um plano próprio.

## Commits, nesta ordem

1. Plano 16 (este arquivo).
2. Fase 1: R1 a R4, um commit por item, cada um dizendo quem continua garantindo a regra.
3. Fase 2: o padrão no `padroes.md` → `rodarAte` → os limites em `dentroDoContorno` → moça dividida → ponte → vulcão → `*.lento.test.js`, scripts e CI.
4. Fase 3: um commit por arquivo de teste novo.
5. Plano 16: como ficou (tempos e cobertura medidos de novo).

## Teste

- `npm run test:tudo` passa em todos os commits, e o **retrato não muda** em nenhum deles (nem o 2b, nem a fase 3, que só acrescenta testes).
- Fase 1: a cobertura de linhas por módulo não cai (medida antes e depois).
- Fase 2: `npm test` (só os rápidos) abaixo de **15 s**; a suíte inteira com **metade** do tempo de hoje (de ~100 s para ≤ 50 s no relógio); nenhum teste de unidade acima de 1 s; nenhum `Timeout calling "onTaskUpdate"` na rodada com cobertura.
- Fase 3: cada linha da lista vira um `it` que passa. Os ramos nunca executados de `fogueira.js`, `canhoes.js`, `oferenda.js` e `pausas.js` passam a ser executados.

## Como ficou (2026-12-06)

### Números

| | Antes | Depois |
|---|---|---|
| Suíte inteira (`npm run test:tudo`) | 85 s no relógio, 800 testes | **43 s**, 754 testes |
| Só os de unidade (`npm test`) | — | **6 a 7 s**, 745 testes |
| Rodada com cobertura | `Timeout calling "onTaskUpdate"` e testes estourando 5 s | 55 s, sem erro |
| Cobertura de linhas (v8, `src/game/`) | 94,5% | **96,8%** |
| Cobertura de ramos | 91,0% | **93,0%** |

As metas de tempo foram batidas (unidade < 15 s; suíte ≤ 50 s). A contagem caiu porque os 88 casos de R4 viraram pré-condição. A fase 3 trouxe 42 testes novos, e a fase 1 e a 2 mais 6 (o aviso de árvore em outra ilha, a comparação do `dentroDoContorno` e a moça dividida).

Por arquivo, com cobertura de linhas: canhões 52% → 100%, oferenda 77% → 100%, pausas 71% → 100%, expansão 92% → 100%, fogueira 83% → 96%, obras 89% → 93%, trigo 94% → 98%, montes 93% → 97%. **Nenhum módulo perdeu cobertura.**

O ganho maior veio de onde o plano não esperava (ver abaixo): a otimização da engine (2b) cortou o tempo das partidas pela metade ou mais, e não os 25% a 30% previstos. O retrato caiu de 24 s para 9 s e o determinismo, de 11 s para 4 s (antes de reduzir a partida).

### Fase 1
- R1 a R4 como no plano. R2 e R3 ficaram num commit só (mesmo arquivo).
- **A conferência de cobertura pegou uma perda.** Sem a simulação "ilha povoada", ninguém mais tocava numa árvore de outra ilha: o aviso "Vá de jangada até lá" ([jogo.js](../../src/game/jogo.js)) só rodava por acaso, no jogador aleatório. Ganhou um teste de unidade em [ilhas.test.js](../../src/game/__tests__/ilhas.test.js).

### Fase 2
- **Padrão** no [padroes.md §8](../padroes.md#8-testes), como no plano.
- **`rodarAte(condicao, limite, { dt, quadro })`** em [ajudantes.js](../../src/game/__tests__/ajudantes.js), com `rodarPor` para só passar o tempo e `FOLGA` para os limites. As opções `dt` (passo maior) e `quadro` (rodar só uma função, como `atualizarMontes`, em vez do mundo) deixaram o mesmo ajudante servir para a regra 3 do padrão. A montagem (`construirPeloJogo`, `aterrarAteAConcha`) também usa ele, e o retrato não mudou. Em [movimento.test.js](../../src/game/__tests__/movimento.test.js) o `andarAte` local continua, mas por cima do `rodarAte`.
- **2b.** Como no plano. Um teste novo em [ilha.test.js](../../src/game/__tests__/ilha.test.js) compara `dentroDoContorno` com o raio da costa em 8 mil pontos (com expansões, extras e margem). Uma mutação no limite de fora faz ele falhar.
- **Moça.** O teste de 13 s virou **cinco**, e não quatro: "com a casa, o namoro do casal deixa a nora grávida" separado da reforma, porque o teste antigo também conferia isso. `casarAMoca` ganhou a opção `reformada: false`.
- **Diferente do plano: a ponte sem a caminhada.** `aterrarAteAConcha` conclui cada aterro direto (`concluirAterro`), sem simular o Jones andando até a praia. A regra é o aterro e a ligação, e andar já tem teste próprio. Foi o que mais rendeu nos testes de unidade: [ponte.test.js](../../src/game/__tests__/ponte.test.js) caiu de 18 s para 0,4 s e [moca.test.js](../../src/game/__tests__/moca.test.js), de 21 s para 2 s. Por isso **as 5 sementes ficaram** no teste de andar até a Concha (o plano previa cortar para 2).
- **Vulcão.** "Não recarrega sozinho" esvazia o monte pela coleta e chama só `atualizarMontes`, com o monte de barro ao lado mostrando que o tempo bastaria. O teste antigo zerava o monte à mão, e assim nenhum monte recarregaria. "Jangada nível 1" e "obsidiana pausada" perguntam a `escolherViagem`, a menor peça. O ciclo da erupção usa `rodarAte` com passo de 1/4 s.
- **Lentos.** [simulacao](../../src/game/__tests__/simulacao.lento.test.js), [retrato](../../src/game/__tests__/retrato.lento.test.js) (o snapshot foi junto, sem mudar), [determinismo](../../src/game/__tests__/determinismo.lento.test.js) (1 min) e [vulcao.lento](../../src/game/__tests__/vulcao.lento.test.js) (os 8 minutos). Os ajudantes das viagens (`jangadaEm`, `filhoAdulto`, `prontoParaViajar`) foram para `ajudantes.js`. "A semente fica em `mundo.semente`" foi para [aleatorio.test.js](../../src/game/__tests__/aleatorio.test.js). Scripts `test`, `test:tudo` e `test:cobertura`; CI com `test:tudo`; `coverage/` no `.gitignore`.

### Fase 3
Um arquivo por commit: [fogueira](../../src/game/__tests__/fogueira.test.js), [canhoes](../../src/game/__tests__/canhoes.test.js), [oferenda](../../src/game/__tests__/oferenda.test.js), [pausas](../../src/game/__tests__/pausas.test.js), [obras](../../src/game/__tests__/obras.test.js) (obra e aterro que falham), [trigo](../../src/game/__tests__/trigo.test.js), [animais](../../src/game/__tests__/animais.test.js), [chuva](../../src/game/__tests__/chuva.test.js) e [cardumes](../../src/game/__tests__/cardumes.test.js) (o plano pedia um teste de regra para `cardumes`, mas não listava qual). Cada um chama a função da regra (`atualizarPedidosDeComida`, `atualizarCanhoes`, `concluir` da tarefa...), não o mundo inteiro, e leva menos de 0,1 s.

Cada arquivo novo passou por mutações no código da regra (inverter uma condição, tirar uma checagem): todas fizeram algum teste falhar.

Diferenças em relação à lista do plano:
- **Oferenda:** o plano dizia que "a troca só acontece quando cabe no estoque", mas o código não confere isso, e nem precisa: dá-se sempre mais do que se recebe (ou o mesmo, com o favor). O teste confere o que existe: o Totem, o recurso dado e recursos diferentes.
- **Obras:** "evoluir sem recursos" tem dois lados: o botão nem começa a obra, e a conclusão confere de novo e avisa "Recursos insuficientes" (os recursos podem acabar no caminho). Um teste para cada.
- **Fogueira:** dois testes a mais: quem pediu outro prato continua esperando, e com metade ou menos da família querendo outro, nada torra.

### O que não foi atingido
- **"Nenhum teste de unidade acima de 1 s"** vale com cada arquivo rodando sozinho, mas não sempre na rodada paralela: lá, "a reforma da choupana" e "vão ao vulcão... e voltam" chegam a 1,2 a 1,5 s, disputando a CPU com os outros processos. Sozinhos, levam 0,6 s e 0,4 s.
- A simulação de 5 minutos com a ponte (3 sementes, ~13 s cada) é agora quase todo o tempo da suíte inteira. Ela fica como está: é a única que roda a nora e os netos numa partida longa.

### Achados
- `vulcaoEm` ([ilha.js](../../src/game/ilha.js)) não é usado por ninguém desde o plano 17. Fica para quem mexer em `ilha.js`.
- O risco de população do plano 12 continua sem medição. O perfil deste plano mostra que o custo das partidas era a geometria das ilhas, não o número de agentes.

