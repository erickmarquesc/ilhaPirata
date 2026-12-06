# Plano 12 — Arquipélago: Ilha do Fogo (obsidiana) e Ilha da Concha (a Coral, a nora e os netos)

> **Status:** **concluído** em 2026-12-06. As fases 1a, 1b, 2, 3 e 4 estão prontas, cada uma com o seu "Como ficou". As ilhas novas aparecem no mapa e foram aprovadas no jogo, e o ícone 🌑 da obsidiana também. As pendências da avaliação estão todas resolvidas (planos 15, 16 e 18, ver "Pendências depois da aprovação", no fim). As decisões estão no fim (a fase 4 trouxe as decisões 11 a 14); o texto abaixo é o plano como foi aprovado (ver "O que mudou nesta revisão").

## Ideia

Em volta da ilha principal surgem ilhas menores, que só se alcançam de barco. Elas existem para **explorar**, e cada uma traz uma coisa que a ilha principal não tem:

| Ilha | O que tem | Como chegar |
|---|---|---|
| **Ilha do Fogo** (o vulcão) | Monte de obsidiana (recurso novo **obsidiana**) e erupções | Jangada nível 2+, pelo mar (sem passar pelo mar profundo) |
| **Ilha da Concha** (a moça) | A **Coral**, uma moça que vive sozinha. Ela pode casar com um filho adulto, e o casal tem os **netos** do Jones | Primeira visita com a jangada nível 4+ (atravessa o mar profundo). Depois, uma ponte de terra feita com aterros liga a ilha dela à principal |
| Ilhotas de exploração (opcional, fase 4) | Baú de tesouro e coisas que só se ganham uma vez | Varia |

A progressão fica assim: a obsidiana do vulcão entra no custo da jangada 4 e 5. A jangada 4 atravessa o mar profundo e chega à moça. Ela só aceita fazer parte da família se a terra chegar até ela, então o jogador aterra uma ponte até a ilha dela. Com as ilhas ligadas, ela escolhe um filho, faz os pedidos e, com a permissão do pai, casa e traz a segunda geração.

Do print só pegamos a ideia de ilhas pequenas e temáticas em volta da principal. Os modelos e nomes são nossos, no low-poly que o jogo já usa.

## O que mudou nesta revisão

| Antes (rascunho) | Agora |
|---|---|
| Tarefas novas iam para o `tarefas.js` | O motor não muda. Cada tarefa nova é definida no módulo do assunto (`vulcao.js`, `moca.js`...) e registrada em `registrarTarefas` no [jogo.js](../../src/game/jogo.js) ([padroes.md §4](../padroes.md#4-tarefas)) |
| `terraLivrePerto` em `ilha.js` | Está em [espaco.js](../../src/game/espaco.js) desde o plano 13 |
| A expedição de mineração ia para dentro de `jangada.js` | A IA das viagens sai da jangada para um módulo próprio, `viagens.js`: a jangada fica só com o barco (tripulação, navegar, pescar). Senão `jangada.js` teria de importar o vulcão e os montes, e o vulcão importa a jangada: ciclo, que agora derruba o CI |
| O vulcão era um módulo só | Dividido como a chuva: `vulcao.js` só com o estado e as consultas (`emErupcao()`, camada 3) e o resto no domínio. Assim a jangada, a família e as viagens podem perguntar "está em erupção?" sem ciclo |
| Fase 1 numa tacada | Fase 1 em duas: **1a** muda as funções para receber a ilha, **sem mudar o jogo** (o retrato prova); **1b** cresce o mapa e cria as ilhas (o retrato muda, de propósito) |
| Cores dos avisos em hexadecimal | Nomes novos em `TOM` ([efeitos.js](../../src/game/efeitos.js)): `lava`, `obsidiana`, `moca` |
| Namoro do casal novo "igual ao do Jones" | As tarefas `namorar`/`esperarNaCabana` ([familia.js](../../src/game/familia.js)) hoje têm o Jones e a Syrena fixos (`mundo.jogador`, `mundo.esposa`). Na fase 3 elas passam a levar o par na própria tarefa (`t.par`) |
| — | A fase 3 traz um tipo de agente novo (`nora`). É a hora de trocar os `a.tipo === 'esposa' \|\| ...` da IA por uma tabela de fases do personagem (pendência anotada no plano 13) |
| — | A geometria das várias ilhas é criada e descartada pela própria fase 1b (ver Cena). Uma versão anterior mandava fazer antes um plano 14 de "hooks da cena", mas o plano 14 virou [componentes compostos](14-componentes-compostos.md) e esse hook nunca foi feito |

## O problema de base: a engine só conhece uma ilha

- `ILHA = { x: 800, y: 800, raio: 330 }`, e `raioIlha`, `dentroDaIlha`, `pontoAreia` e `pontoTerraPerto` ([ilha.js](../../src/game/ilha.js)) medem tudo a partir desse centro. `terraLivrePerto` ([espaco.js](../../src/game/espaco.js)) também.
- `podeFicar` ([espaco.js](../../src/game/espaco.js)) usa `dentroDaIlha`: ninguém consegue ficar em pé fora da ilha principal.
- As rotas ([movimento.js](../../src/game/movimento.js)) contornam pela areia **em volta do centro da ilha**. O mesmo vale para `rumoPara` da jangada ([jangada.js](../../src/game/jangada.js)).
- O mar profundo é "estar a mais de `FIM_DO_MAR` da costa da ilha principal" (`noMarProfundo`).
- `MUNDO = 1600 × 1600`: a costa chega a ~380 do centro e o mar acaba em ~610. Sobram uns 190 até a borda, e nenhuma outra ilha cabe aí.
- 10 módulos da engine (além do `config.js`) e 12 componentes usam o centro `ILHA` direto (terreno, câmera, cardumes, montes, árvores, obras, expansão...).

Por isso a **fase 1** não acrescenta conteúdo nenhum. Ela só ensina a engine a lidar com várias ilhas.

---

## Fase 1a — Funções que recebem a ilha (sem mudar o jogo)

Refatoração pura. **O retrato do mundo ([retrato.test.js](../../src/game/__tests__/retrato.test.js)) não pode mudar.**

- `mundo.ilhas`: lista de `{ id, tipo, x, y, raio, ondas }`, com uma ilha só, a principal (`id: 'principal'`), igual à `ILHA` de hoje. Só ela tem expansões (aterrar).
- [ilha.js](../../src/game/ilha.js) (camada 2): `raioDe(ilha, angulo, extras)`, `dentroDe(ilha, x, y, margem)` e `ilhaEm(x, y, margem)` (a ilha em que o ponto está, ou null). `raioIlha` e `dentroDaIlha` continuam como atalhos para a principal, para a troca ser aos poucos.
- `pontoAreia`, `pontoTerraPerto` ([ilha.js](../../src/game/ilha.js)) e `terraLivrePerto` ([espaco.js](../../src/game/espaco.js)) recebem a ilha. Sem ela, usam a principal.
- `a.ilha` (id) em todo agente e animal, sempre `'principal'` por enquanto. `podeFicar(x, y, raio, ilha)` e `planejarRota` usam a ilha do agente.
- Quem hoje soma `ILHA.x`/`ILHA.y` passa a usar o centro da ilha certa (ou da principal).

**Pronto quando:** retrato igual, `npm run lint` sem erro e todos os testes passando.

**Como ficou (2026-12-06):** pronta, retrato igual nas 3 sementes.
- `mundo.ilhas` nasce em `limparMundo` com a principal (`{ id: 'principal', tipo, x, y, raio, ondas }`), feita da `ILHA` e de `ONDAS_ILHA` (as ondas da costa saíram de `ilha.js` para o [config.js](../../src/game/config.js)). A principal é sempre `mundo.ilhas[0]`.
- [ilha.js](../../src/game/ilha.js): `ilhaPrincipal()`, `ilhaPorId(id)`, `ilhaDe(a)` (a ilha do agente, ou a principal), `raioDe`, `dentroDe`, `ilhaEm`, `pontoNaCosta(ilha, ang, recuo)` e `anguloDe(ilha, x, y)`. As expansões só entram no raio da principal. `noMarProfundo` e `podeNavegar` continuam só com a principal: mudam na 1b.
- `podeFicar`, `lugarLivrePerto` e `terraLivrePerto` recebem a ilha por último, com a principal de padrão. `mover` e `planejarRota` usam `ilhaDe(a)`.
- `a.ilha` em todo agente e animal; a criança nasce na ilha da mãe e o filhote na da mãe dele.
- `gerarArvores(qtd, ilha)` e `gerarMontes(ilha)` já recebem a ilha, para a 1b gerar as árvores das ilhas novas.
- Os componentes não mudaram: continuam com a `ILHA` como origem da cena.
- Teste novo: [ilha.test.js](../../src/game/__tests__/ilha.test.js), com uma segunda ilha de teste.

## Fase 1b — Mundo com várias ilhas

### 1. Mapa e ilhas
- `config.js`: `MUNDO` cresce para **3600 × 3600**. A ilha principal vai para o centro `{ x: 1800, y: 1800 }`.
- As ilhas novas são geradas em `criarMundo` com a semente, **depois** de tudo que já é gerado hoje (para não embaralhar os sorteios da ilha principal). O **ângulo** em volta da principal é sorteado e a **distância** é fixa por tipo, para que a progressão seja sempre a mesma. Valores iniciais, para ajustar no jogo:

| Ilha | Distância do centro | Raio |
|---|---|---|
| Fogo (vulcão) | ~700 | ~85 |
| Concha (moça) | ~1300, do lado oposto ao vulcão (±60°) | ~110 |

- **Pedras em volta do vulcão** (decisão 9): um anel de pedras grandes no raso em volta da ilha do vulcão, com **uma só abertura** virada para a ilha principal, onde fica a praia de desembarque. As pedras bloqueiam a jangada (`podeNavegar` as trata como terra) e o aterro: `expansaoPara` recusa uma costa nova que encoste no anel, com aviso em `TOM.erro` ("Pedras grandes demais para aterrar aqui"). Assim o vulcão só se alcança de jangada, e `rumoPara` mira na abertura. A posição da abertura sai da semente, junto com a ilha. Ficam em `mundo.ilhas` como parte da ilha do vulcão (`pedras: { raio, abertura, largura }`), e na cena são rochas low-poly instanciadas.

- **Mar profundo = longe de toda terra.** `noMarProfundo(x, y)` passa a ser verdade quando o ponto está a mais de `FIM_DO_MAR` de **todas** as ilhas. Com isso o anel de mar do vulcão encosta no da principal e forma um corredor que a jangada baixa consegue navegar. A moça fica isolada pelo mar profundo. A regra continua sendo uma só e o portão da progressão aparece sozinho.

### 2. Andar entre ilhas
- `desembarcar` e `desembarcarTodos` ([jangada.js](../../src/game/jangada.js)): a tripulação desce na ilha mais perto da jangada e troca `a.ilha`. Hoje só dá para desembarcar na principal.
- `rumoPara` (jangada): contorna a ilha que está no caminho, e não mais só a principal.
- A IA da família só procura árvores, animais e montes **da mesma ilha**. Um filtro em `arvoreMaisProxima`, `presaMaisProxima` ([familia.js](../../src/game/familia.js)) e `monteLivreParaColetar` ([montes.js](../../src/game/montes.js)) resolve.
- Construir, plantar e aterrar continuam **só na principal** nesta fase: `podeConstruirEm`, `motivoNaoPlantar` e `expansaoPara` recusam outras ilhas, com aviso em `TOM.erro`.

### 3. Cena
- `Terreno.jsx`: desenha areia, grama, raso e espuma de cada ilha, uma geometria por ilha num `useMemo`, com `dispose` das velhas na limpeza de um `useEffect`. Hoje o `useMemo` do Terreno refaz a geometria a cada expansão e não descarta a anterior; com várias ilhas, isso passa a pesar. Se mais de um componente precisar do mesmo cuidado, vira um hook `useGeometria` em `src/components/cena/`. O mar e o mar profundo passam a ser um plano só, com as faixas de cor calculadas pela distância até a terra mais perto (shader simples ou textura de distância gerada uma vez).
- `Camera.jsx`: a câmera livre vai até os limites do `MUNDO` novo.
- `coords.js`: `paraCena` e `doMundo` continuam com a origem no centro da ilha principal (`ILHA`, que vai para `{ x: 1800, y: 1800 }`). Os componentes que subtraem `ILHA.x`/`ILHA.y` direto (`Mar.jsx`, `Seres.jsx`, `Disparos.jsx`...) continuam certos, mas é a hora de trocá-los por `paraCena`.
- Cardumes ([cardumes.js](../../src/game/cardumes.js)): `cabeNaFaixa` evita todas as ilhas. Os cardumes do mar podem nascer no anel de qualquer ilha.

### 4. Testes
- **O retrato muda, de propósito** (mapa maior, ilhas novas, sorteios a mais). O PR mostra o diff do snapshot e explica (ver [padroes.md §8](../padroes.md#8-testes)). O `retrato()` passa a incluir `mundo.ilhas` e `a.ilha`.
- `ilhas.test.js` (novo): a mesma semente gera as mesmas ilhas; as ilhas não se sobrepõem; existe um caminho por mar (sem mar profundo) entre a principal e o vulcão, e ele passa pela abertura das pedras; até a moça, não; nenhum aterro encosta nas pedras do vulcão.
- `movimento.test.js` e `passagem.test.js`: continuam passando, e ganham um caso de agente na ilha do vulcão.

**Pronto quando:** dá para navegar de jangada até as duas ilhas novas (a da moça só com nível 4), desembarcar, andar nelas e voltar. As ilhas ainda estão vazias, só com árvores.

**Como ficou (2026-12-06):** pronta. O retrato mudou, como previsto.
- **Mapa e ilhas.** `MUNDO` 3600 × 3600, principal em `{ 1800, 1800 }`. `gerarIlhas()` ([ilha.js](../../src/game/ilha.js)) sorteia o ângulo do Fogo e o da Concha (oposta ± 60°) e as fases das ondas de cada costa. Os valores ficam em `ILHAS`, `PEDRAS_DO_FOGO` e `NOMES_ILHAS` no [config.js](../../src/game/config.js). `criarMundo` chama `criarArquipelago()` depois de tudo da principal, planta as árvores das ilhas novas (3 no Fogo, 6 na Concha) e tira os cardumes que ficaram em cima delas.
- **Pedras.** Anel com raio igual ao da ilha + 70, espessura 12 e abertura de ± 0,42 rad (uns 130 de vão; a jangada tem raio 22), virada para a principal com desvio de até ± 0,5 rad. `nasPedras` barra a jangada em `podeNavegar`; `dentroDasPedras` barra o aterro (`motivoNaoAterrar`: "Pedras grandes demais para aterrar aqui").
- **Mar.** `noMarProfundo` olha todas as ilhas; `podeNavegar` também, e as pedras. `ilhaMaisPerto` dá o "porto" da jangada (`ilhaDaJangada`): quem desembarca desce nela e troca `a.ilha`. `adultosLivres(est)` só chama adultos dessa ilha, e o Jones só embarca se estiver nela (o painel avisa "A jangada está em outra ilha").
- **`rumoPara`** (agora exportado) contorna a ilha de costa mais perto e, para entrar ou sair do anel, mira primeiro a frente da abertura e depois o vão. A pesca dos filhos sempre volta para a principal.
- **Família.** Árvores (`t.ilha`), animais e montes (`m.ilha`) só entram nas buscas de quem está na mesma ilha. Tocar numa árvore de outra ilha avisa "Vá de jangada até lá".
- **Só na principal.** Plantar ("Só dá para plantar na ilha principal"), construir ("Só dá para construir na ilha principal") e aterrar.
- **Cardumes.** `cabeNaFaixa` vale para o mar de todas as ilhas e evita as pedras. **Diferente do plano:** os cardumes do mar nascem em volta da principal e do Fogo (`ILHAS.fogo.cardumes`), sorteados pelo tamanho da ilha, e não em volta da Concha: lá só se chega pelo mar profundo, e a pesca dos filhos com a jangada baixa ficaria presa tentando ir até eles.
- **Cena.** **Diferente do plano:** o mar não virou um shader. Cada ilha desenha as próprias faixas (`TerrenoDaIlha` no [Terreno.jsx](../../src/components/cena/Terreno.jsx)), em alturas diferentes (profundo < transição < mar < raso < espuma); onde os mares de duas ilhas se cruzam, aparece o mais raso, que é a união certa. São 6 malhas por ilha, descartadas com `dispose` quando a ilha muda. O anel de pedras é um `Instancias` só. `alturaDoChao` serve para qualquer ilha. Não foi preciso um hook `useGeometria`: só o Terreno usa isso.
- **Componentes que subtraem `ILHA.x`/`ILHA.y`** continuam certos (a `ILHA` mudou junto) e não foram trocados por `paraCena` nesta fase. **Resolvido depois, no [plano 15](15-posicao-na-cena.md):** a `ILHA` só fica no `coords.js`, e o ESLint barra a conta copiada.
- **Testes.** [ilhas.test.js](../../src/game/__tests__/ilhas.test.js), com 5 sementes: mesma semente e mesmas ilhas; sem sobreposição e dentro do mapa; árvores; cardumes fora das ilhas e das pedras; caminho pelo mar até o Fogo (e nenhum com o anel fechado); até a Concha só pelo mar profundo; aterro barrado pelas pedras; o Jones vai de jangada ao Fogo, desembarca e anda lá. O caso de "agente no Fogo" ficou nesse arquivo, e não no `movimento.test.js`. A simulação longa confere cada agente na ilha dele. O retrato inclui `mundo.ilhas` e `a.ilha`.

---

## Fase 2 — Ilha do Fogo e a obsidiana

### Recurso novo: obsidiana 🌑
A obsidiana é o vidro preto que a lava deixa ao esfriar: por isso ela só existe ao pé do vulcão e é a erupção que traz mais. O ícone é o 🌑 (o 🪨 já é a pedra), aprovado em 2026-12-06.
- `inventario`, `ICONES`, `PAUSAVEIS` ([pausas.js](../../src/game/pausas.js)) e o medalhão do inventário ganham `obsidiana`. Ela entra no limite do estoque como os outros recursos. Se a troca no Totem aceitar obsidiana, ela entra em `RECURSOS_TROCA` ([oferenda.js](../../src/game/oferenda.js)).
- **Monte de obsidiana**: um `MONTES.obsidiana` novo que reaproveita todo o [montes.js](../../src/game/montes.js), inclusive a tarefa `coletar` que já existe (1 filho por monte, 1 unidade por vez). Ele fica **só na ilha do vulcão**, ao pé do vulcão. São 200 unidades, e ele **não recarrega sozinho**: quem recarrega é a erupção (abaixo). O `atualizarMontes` ganha uma opção por tipo (`recarrega: false`).

### Módulos novos e onde ficam

| Módulo | Camada | O que tem |
|---|---|---|
| `vulcao.js` | 3 (consulta) | Estado da erupção em `mundo.vulcao`, `emErupcao()`, `fumegando()`, `atualizarVulcao(dt)` (o relógio). Importa só a base e os efeitos; quem recarrega o monte é o `erupcao.js` |
| `erupcao.js` | 5 (domínio) | O que acontece na erupção: tira todo mundo da ilha e recarrega o monte de obsidiana |
| `viagens.js` | 5 (domínio) | IA das viagens dos filhos adultos: **pesca** (sai de `jangada.js`: `tentarViagemDePesca` e `viagemDosFilhos`) e **mineração**. Importa `jangada`, `montes`, `vulcao`, `cardumes`. A jangada não importa as viagens: o `jogo.js` chama `atualizarViagens(dt)` no loop |

`viagens.js` é uma mudança de lugar, sem mudança de regra: o primeiro commit da fase 2 move a pesca para lá e o retrato não pode mudar.

### Expedição de mineração (filhos adultos)
Funciona como a viagem de pesca, com fases a mais:

`ir até o vulcão → desembarcar os dois → coletar (até 15 cada, estoque cheio ou erupção) → embarcar → voltar → descansar`

- Precisa de: jangada nível 2+, dois adultos livres, monte de obsidiana com minério, obsidiana não pausada e o vulcão sem erupção.
- Na ilha, cada filho usa a tarefa `coletar` que já existe; o "até 15" e o "voltar para a jangada" ficam em `viagens.js`. Se precisar de uma tarefa nova (por exemplo `voltarAJangada`), ela é definida em `viagens.js` e registrada em `jogo.js`, com `rotulo` para a árvore genealógica.
- Enquanto eles estão na ilha, a jangada fica parada na praia do vulcão e o Jones não pode usá-la.
- **Pescar ou minerar** (decisão 3): quando as duas viagens são possíveis, os filhos **alternam**. A jangada guarda a última viagem (`est.ultimaViagem: 'pesca' | 'mineracao'`), e a primeira é **sempre pesca**. Se a viagem da vez não pode acontecer (erupção, monte vazio, obsidiana pausada, sem cardume, estoque cheio, chuva), eles fazem a outra, e ela conta como a última. As pausas continuam sendo o controle do jogador: com a obsidiana pausada, só pescam. Fica tudo em `viagens.js`, numa função só que escolhe a viagem.
- O Jones também pode levar um filho de jangada até o vulcão, desembarcar e mandá-lo coletar no painel do monte.

### Erupção
- A cada 4–6 min (sorteado com `entre`, de [aleatorio.js](../../src/game/aleatorio.js)), o vulcão **fumega por 20 s** (aviso em `TOM.lava` e fumaça crescendo) e depois **entra em erupção por 30 s**.
- Durante a erupção ninguém fica na ilha: quem está lá corre para a jangada, e a expedição volta.
- Ao fim de cada erupção, o monte de obsidiana **volta cheio**. "A lava deixou obsidiana nova."
- Só visual e engine, sem dano. Ninguém morre e nada se perde.

### Para que serve a obsidiana
| Onde | Mudança |
|---|---|
| Jangada nível 4 e 5 | +40 e +80 de obsidiana. A jangada 4 é a que atravessa o mar profundo até a moça |
| Moinho nível 4 e 5 | +30 e +60 de obsidiana |
| Abrigos nível 5 | +20 de obsidiana |
| **Ferramentas de obsidiana** no totem (decisão 6) | 100 obsidiana, uma vez só: serrar e coletar ficam 25% mais rápidos, inclusive a coleta da própria obsidiana. É mais uma linha na tabela `PEDIDOS` ([pedidos.js](../../src/game/pedidos.js)), com `disponivel: () => !mundo.ferramentas`, e o efeito fica na `duracao` das tarefas `serrar` ([arvores.js](../../src/game/arvores.js)) e `coletar` ([montes.js](../../src/game/montes.js)), um lugar só cada |

A jangada 2 e 3 **não** pedem obsidiana. Assim não há trava: a obsidiana só passa a ser precisa depois que a jangada já chega ao vulcão.

### Visual
- Modelo `Vulcao.jsx` (low-poly): cone de pedra escura, cratera com brilho laranja, rios de lava em emissivo, fumaça em partículas simples (como `Disparos.jsx`) e rochas pretas na praia.
- `Montes.jsx`: monte de obsidiana: blocos pretos e vidrados, com brilho e arestas cortantes.

### Testes
- A expedição completa num mundo com semente: ir, coletar, voltar, e a obsidiana entra no inventário.
- A erupção tira todo mundo da ilha e recarrega o monte.
- Com a obsidiana pausada, ninguém sai em expedição.
- Ferramentas: o pedido cobra 100 obsidiana, some do Totem depois de feito, e serrar e coletar (madeira, pedra e obsidiana) ficam 25% mais rápidos.
- A primeira viagem é pesca, depois alternam (pesca, mineração, pesca...). Com o vulcão em erupção na vez da mineração, eles pescam, e a próxima volta a ser mineração.
- O retrato muda nos commits que trazem conteúdo (obsidiana, vulcão), não no que move a pesca para `viagens.js`.

**Como ficou (2026-12-06):** pronta. São 4 commits: mover a pesca (o retrato não mudou), obsidiana + vulcão + mineração (o retrato mudou), os usos da obsidiana (não mudou) e a interface.
- **Pesca em `viagens.js`.** **Diferente do plano:** o `jogo.js` não chama `atualizarViagens(dt)` no loop. Ele passa `atualizarViagem` como parâmetro para `atualizarEstruturas(dt, pilotarViagem)` da jangada, porque a viagem precisa rodar no mesmo ponto de antes (entre as reservas e a pesca). Chamada de fora, a ordem mudaria e o retrato também. A jangada continua sem importar as viagens ([padroes.md §3](../padroes.md#3-camadas-da-engine): "receba a ação como parâmetro"). `tentarViagemDePesca` virou `tentarViagem`.
- **Obsidiana e o monte.** `MONTES.obsidiana` ganhou campos opcionais, com o valor de barro e pedra como padrão: `ilha: 'fogo'`, `quantidade: 200`, `recarrega: false` e `vagas: 2` (dois coletam juntos: a regra "1 por monte" virou "até `vagas`"). `gerarMonteDeObsidiana` põe o monte ao pé do vulcão, ao lado da abertura das pedras, antes das árvores do Fogo (que desviam dele). `encherMonte` serve à recarga e à erupção. A obsidiana **não** entrou na troca do Totem: ela só vem do vulcão.
- **Vulcão.** `ilha.vulcao = { raio: 24 }` no Fogo: o cone bloqueia quem anda (`podeFicar`) e encarece a rota reta (`custoSegmento`). [vulcao.js](../../src/game/vulcao.js) é o relógio (`calmo → fumegando 20 s → erupção 30 s → calmo` em 4 a 6 min), sorteado em `criarMundo` depois do arquipélago. Esse sorteio a mais é o que desloca o retrato.
- **Erupção** ([erupcao.js](../../src/game/erupcao.js)): no fim, o monte volta cheio ("A lava deixou obsidiana nova! 🌋", em `TOM.lava`). Durante a erupção o Jones que está no Fogo vai para a jangada (`irEmbarcar`, que chama o filho junto), e `podeDesembarcar` recusa o Fogo.
- **Expedição.** Fases `ir → minerar → reembarcar → voltar`, numa tabela em `viagens.js`. Na praia, `desembarcarTripulacao` (novo na jangada) põe os dois em terra e a jangada fica reservada e vazia. Na ilha eles usam a tarefa `coletar` de sempre, e quem fica parado volta para o monte. Para voltar usam a tarefa `embarcar` que já existia, então não foi preciso uma tarefa nova. **Diferente do plano:** o "até 15 cada" é contado pelo monte (o que ele perdeu desde a chegada, até 15 × 2). A expedição também volta quando o vulcão **começa a fumegar**, e não só na erupção, e quando começa a chover. Na chuva, quem está fora da principal não tenta ir para a cabana: espera parado, e quem estava voltando para a jangada continua.
- **Pescar ou minerar.** `escolherViagem` e `est.ultimaViagem`, como na decisão 3. A mineração pede a jangada nível 2+ (`NIVEL_MINERACAO`).
- **Usos.** Custos da tabela (jangada 4/5, moinho 4/5, abrigos 5) e o pedido "Ferramentas" (100 🌑). O efeito fica em `ritmoDasFerramentas()` ([inventario.js](../../src/game/inventario.js)), dividindo a duração de `serrar` e `coletar` por 1,25.
- **Interface.** Medalhão de obsidiana no HUD (pausável), painel do monte com as vagas e "a próxima erupção traz mais", painel da jangada dizendo se os filhos foram pescar ou minerar, pedidos do Totem em grade 2 × 2, rótulo de contagem em cima do vulcão acordado. Modelos: [modelos/Vulcao.jsx](../../src/components/cena/modelos/Vulcao.jsx) (cone, cratera e rios de lava) e [cena/Vulcao.jsx](../../src/components/cena/Vulcao.jsx), que anima por quadro o brilho, a fumaça (um fiapo quando calmo, crescendo ao fumegar e escura na erupção), as bombas de lava e uma luz laranja. Monte de obsidiana com lascas pretas vidradas. O chão do Fogo é de cinza vulcânica.
- **Testes.** [vulcao.test.js](../../src/game/__tests__/vulcao.test.js): o monte não recarrega sozinho; a expedição completa (vão, coletam 15 cada, voltam e a obsidiana entra no inventário); jangada nível 1 e obsidiana pausada não mineram; a alternância (primeira pesca; com o vulcão acordado na vez da mineração eles pescam e a próxima volta a ser mineração); o ciclo da erupção enche o monte; a expedição sai já no aviso; o Jones e o filho correm para a jangada e ninguém desembarca; as ferramentas; os custos; e 8 minutos com pesca, mineração e erupção sem ninguém fora da ilha nem no Fogo durante a erupção.

---

## Fase 3 — Ilha da Concha: a Coral, a nora e os netos

### Antes do conteúdo: tabela de fases do personagem
Hoje a IA decide quem faz o quê com `a.tipo === 'esposa' || a.tipo === 'adolescente' || a.tipo === 'adulto'` espalhado em [familia.js](../../src/game/familia.js), [arvores.js](../../src/game/arvores.js) e [estruturas.js](../../src/game/estruturas.js). Com a `nora`, cada uma dessas linhas teria de mudar. O primeiro commit da fase 3 troca isso por uma tabela (valores só de exemplo):

```js
const FASES = {
  esposa:      { serra: true, planta: true, caca: false, coleta: false, ajudaObra: false, mae: true },
  nora:        { serra: true, planta: true, caca: false, coleta: false, ajudaObra: false, mae: true },
  adolescente: { serra: true, planta: true, caca: true,  coleta: false, ajudaObra: true },
  ...
};
```

Sem mudar regra: o retrato não muda nesse commit.

### A moça
- `moca.js` (novo, domínio): a moça, a confiança e os pedidos dela. As tarefas dela (passear, `entregarPedido`...) ficam ali e são registradas em `jogo.js`.
- Ela vive sozinha na ilha dela, perto de uma choupana (modelo novo e simples) e de uma fogueirinha, e passeia por ali. A choupana é uma estrutura de verdade em `mundo.estruturas` (`tipo: 'choupana'`, nível 0), criada com a ilha, porque depois ela vira a casa do casal.
- Ela não sai da ilha dela e não embarca na jangada.

O caminho até o casamento (decisões 7, 8 e 10):

`primeira visita de jangada 4 → ponte de terra → ela escolhe um filho → 3 pedidos → o pai aceita ou recusa`

1. **Primeira visita.** Quando o Jones (ou um filho) desembarca lá pela primeira vez, ela aparece com um painel: "Quem é você?". Ela conta que vive sozinha e que só vai embora se a terra chegar até a ilha dela: "Sua ilha é longe demais. Traga a terra até aqui." Antes disso, o painel dela só repete o pedido da ponte.
2. **Ponte de terra.** O jogador aterra, com a expansão que já existe ([expansao.js](../../src/game/expansao.js)), uma fileira de aterros da principal até a ilha dela. Cada aterro avança até ~120 e eles se somam no mesmo ângulo, formando uma península. Com as costas a ~800 uma da outra, são uns 7 a 8 aterros (~400 de madeira, a ajustar). Quando a costa da principal encosta na da moça, as duas **viram uma terra só** (decisão 10): dá para andar a pé até lá, as árvores dela entram na coleta, e plantar e construir passam a valer lá também. Aviso em `TOM.moca`: "A ilha da moça agora faz parte da sua!".
3. **Ela escolhe o filho.** Com as ilhas ligadas, ela escolhe sozinha um dos filhos adultos solteiros. O critério (o mais velho, ao acaso com a semente...) se acerta na implementação, mas ela nunca escolhe um filho que o pai já recusou.
4. **3 pedidos para aquele filho.** Ela faz 3 pedidos, um de cada vez, que dependem do que a família já produz. Por exemplo: 30 🐟, 40 🍖 e 20 🌑 (uma faca de obsidiana). O painel dela mostra para qual filho são os pedidos, e cada pedido entregue enche a barra de confiança. Os pedidos seguem o formato de [pedidos.js](../../src/game/pedidos.js): uma tabela com `custo`, `disponivel` e `realizar`, e uma função só que confere e cobra.
5. **A permissão do pai.** Com os 3 pedidos entregues, abre um painel para o Jones: "A moça quer casar com o fulano. Você permite?".
   - **Aceita:** casam, e ela vira `nora` (ver "O casal novo").
   - **Recusa:** a confiança zera, ela escolhe **outro** filho e refaz os 3 pedidos para ele. Isso se repete até o pai aceitar.
   - Se o pai recusar todos os filhos adultos solteiros, ela espera o próximo filho virar adulto ("Vou esperar alguém para mim").
- O estado fica em `mundo.moca`: `{ fase: 'esperandoPonte' | 'escolhendo' | 'pedidos' | 'aguardandoPai' | 'casada', filho, pedido, recusados: [] }`. Uma tabela de fases, sem `if` espalhado.

### Interface da moça
- `paineis/PainelMoca.jsx` (novo) entra na tabela `PAINEIS` de [PainelInteracao.jsx](../../src/components/PainelInteracao.jsx).
- Em [jogo.js](../../src/game/jogo.js), a lista `INTERACOES` decide o que o toque abre. Hoje um agente que não é a esposa abre o painel de filho: a primeira linha passa a escolher o painel pelo tipo (`moca`, `nora`, `filho`).
- `painelValido` ([ui.js](../../src/game/ui.js)) ganha os casos `moca` e `nora`.

### O casal novo
- `nora` é um tipo de agente novo. O filho ganha `a.conjuge` e a nora `a.conjuge`.
- **O casal mora na choupana da moça** (decisão 2), na ilha dela, que já está ligada à principal. Não há construção nova no menu.
- **Reformar a choupana.** Do jeito que está, a choupana não serve de casa: o casal só namora depois da reforma. Depois do casamento, o painel da choupana mostra "Reformar a choupana", que é uma obra como a evolução de qualquer construção ([obras.js](../../src/game/obras.js)): nível 0 → 1, com custo, tempo e o noivo ajudando. Valores iniciais, para ajustar no jogo: `{ madeira: 250, obsidiana: 20 }`, 45 s, 1 filho (o marido). A choupana só tem esse nível: ela fica de fora da regra de que o nível máximo de toda construção segue o Totem, e isso é anotado na tabela dela em [construcoes.js](../../src/game/construcoes.js). Ao fim, aviso em `TOM.amor`: "A choupana virou um lar!", e o modelo troca para a choupana reformada.
- A choupana reformada é a casa do casal. A cabana ([cabana.js](../../src/game/cabana.js)) já recebe a casa em `tarefaNaPorta(tipo, cabana)` e `entrarNaCabana(a, cabana)`; o que muda é quem escolhe a casa (hoje `cabanaDaFamilia()`): uma função `casaDoCasal(a)` devolve a cabana para o Jones e a Syrena e a choupana para o filho e a nora.
- Os netos nascem e moram lá, mas trabalham na ilha toda, como os outros filhos.
- **Namoro com o par na tarefa.** As definições de `namorar` e `esperarNaCabana` ([familia.js](../../src/game/familia.js)) hoje usam `mundo.jogador` e `mundo.esposa`. Passam a usar `t.par` (quem namora com quem) e `t.cabana`. O Jones e a Syrena viram só mais um par.
- A nora trabalha como a esposa: corta árvore e planta. Ela também tem gravidez, cuidado e descanso.
- O namoro é chamado pelo jogador, no painel do filho casado: "Chamar para namorar". É o mesmo controle que o Jones tem com a Syrena, e com ele o jogador decide quando a família cresce.

### Netos
- A gravidez, o cuidado e o descanso hoje estão em `cicloDaEsposa`. Isso passa a ser um **ciclo de mãe** genérico (`cicloDaMae(mae)`), usado pela Syrena e pela nora. A tarefa `cuidarNaCabana` passa a validar pela própria mãe (`a.cuidado > 0`), não por `mundo.esposa`.
- Cada filho guarda `mae` e `pai`. **Hoje, quando nasce um bebê, crescem todos os adolescentes e crianças do mundo** (`agentes.filter(...)`). Passa a ser só **os irmãos daquela mãe**. Sem essa mudança, um neto nascendo faria os filhos do Jones crescerem.
- Os netos seguem as mesmas fases (criança → adolescente → adulto) e as mesmas tarefas. Neto adulto coleta, pesca e minera como qualquer adulto.
- **Nomes** (decisão 5): o neto leva o nome do pai, com "Neto" e um número romano a partir do segundo: o primeiro filho do Will é **Will Neto**, o segundo **Will Neto II**, depois **Will Neto III**, e assim por diante. Se o pai já tem número ("Jack II", quando a lista dos filhos recomeça), ele fica no nome: "Jack II Neto", "Jack II Neto II". Fica numa função `nomeDoNeto(pai, n)` em [config.js](../../src/game/config.js), ao lado de `nomeDoFilho`. As duas passam a usar uma função de número romano de verdade: hoje `nomeDoFilho` faz `'I'.repeat(...)`, que daria "IIII" em vez de "IV". Os netos são sempre meninos, como os filhos.
- `ArvoreFamilia.jsx`: mostra a geração 2. Cada filho casado vira um sub-casal com coração e os filhos dele.
- `resumoFilhos` e o HUD separam filhos e netos.
- Avisos novos com `TOM.amor`, `TOM.nascimento` e `TOM.moca`.

### Uma moça só
Há **uma moça só no jogo inteiro** (decisão 1). Só um filho casa, e a segunda geração vem toda desse casal. Depois que ela casa, o casal mora na choupana dela, reformada, e a ilha continua ligada à principal. Os outros filhos adultos seguem solteiros.

Mesmo com uma nora só, a fase 3 mantém as generalizações (tabela de fases, namoro com `t.par`, `cicloDaMae`): elas tiram o Jones e a Syrena fixos do código, que é o que a fase precisa para ter um segundo casal.

### Testes
- `cicloDaMae`: o nascimento de um neto **não** faz crescer os filhos do Jones (este é o teste que mais importa).
- Ponte de terra → ilhas viram uma só → escolha do filho → 3 pedidos → permissão → casamento → reforma da choupana → namoro → neto, numa simulação com semente.
- Sem a reforma, o casal não namora.
- Nomes: o 1º, o 2º e o 4º neto do Will são "Will Neto", "Will Neto II" e "Will Neto IV".
- O pai recusa: a confiança zera, ela escolhe outro filho (nunca um recusado) e os pedidos recomeçam.
- Antes da ponte, nenhum pedido aparece. Agentes andam a pé até a ilha dela depois da ligação (`movimento.test.js`).
- A simulação longa (`simulacao.test.js`) com a nora e os netos não trava e não deixa agente preso.
- Os commits de refatoração (tabela de fases, namoro com `t.par`, `cicloDaMae` só para a Syrena) não mudam o retrato; os de conteúdo mudam, explicados no PR.

**Como ficou (2026-12-06):** pronta. São 4 commits: a tabela de fases, o namoro com o par + `cicloDaMae` + números romanos, a ponte de terra (os três sem mudar o retrato) e o conteúdo (a Coral, a nora, os netos e a interface), que muda o retrato.
- **Tabela de fases.** `FASES_DO_PERSONAGEM` e `faz(a, capacidade)` ficaram em [agentes.js](../../src/game/agentes.js) (camada 2), porque `estruturas.js` (camada 3) também pergunta. O nome `FASES` já era usado pelo texto dos painéis no `config.js`. As capacidades: `serra`, `caca`, `coleta`, `navega`, `ajudaObra`, `obraPesada`, `cuidaDoCampo`, `planta`, `plantaDevagar`, `mae` e `pedeComida` (a moça não pede comida na fogueira).
- **Casais.** O marido e a mulher se apontam em `a.conjuge` (o Jones e a Syrena também), e a mulher guarda o tipo da casa (`casa: 'cabana'` ou `'choupana'`). `casaDe(a)` ([cabana.js](../../src/game/cabana.js)) faz o papel do `casaDoCasal` do plano e vale para todos: a mulher, o marido e os filhos dela. Ela só devolve a casa pronta (nível 1+), e é isso que impede o namoro antes da reforma. `namorar(marido)` e `podeNamorar(marido)` levam o marido (o Jones por padrão). A chuva leva cada um para a própria casa.
- **Filhos.** Cada filho guarda `mae`, `pai` e `geracao` (1 os filhos, 2 os netos). Os filhos do Jones continuam contados em `mundo.contadorFilhos`; os netos, em `pai.filhosTidos`. `nomeDoNeto(nomeDoPai, n)` e `romano(n)` no [config.js](../../src/game/config.js).
- **Ponte de terra** ([ilha.js](../../src/game/ilha.js)). **Diferente do plano:** nada mudou na fase 1. `dentroDoContorno` é o antigo `dentroDe`; o novo `dentroDe` também aceita as ilhas ligadas (`ilha.ligadas`). A cada aterro, `ligarIlhasAlcancadas` procura um ponto da costa da principal que fique, com folga de 24, dentro da Concha (`ILHAS.concha.ligavel`, `LIGACAO`). Ao ligar, a Concha ganha `ligadaA` e `ponte` (o ponto e o ângulo), e tudo que tinha `ilha: 'concha'` passa a ser da principal. `terraDe(ilha)` dá a terra de uma ilha: o porto da jangada na Concha é a principal (`terraDaJangada`). As rotas que cruzam a ponte vão pelo meio dela (`caminhoDaPonte`), e as rotas pela areia contornam o pedaço certo (`parteDe`). Medido: **8 a 9 aterros** (400 a 450 🪵) nas 5 sementes. O aterro deixou de contar a choupana como "construção no mar".
- **A moça** ([moca.js](../../src/game/moca.js)). `criarMoca` põe a choupana (nível 0) no centro da Concha e a Coral na frente, antes das árvores da ilha, que passaram a desviar das construções. Nada é sorteado aí. Ela é um agente com IA própria (`IA_PROPRIA` no [jogo.js](../../src/game/jogo.js)): passeia em volta da choupana sem sair do contorno da Concha. As fases são as do plano, mais `sozinha` (antes da primeira visita), numa tabela. A primeira visita é qualquer pessoa da família, fora da jangada, a menos de 150 dela. Ela escolhe o filho adulto solteiro **mais velho** (sem sorteio). Os pedidos são 30 🐟, 40 🍖 e 20 🌑, entregues pelo painel (botão que confere e cobra), sem tarefa nova. A confiança é a fração dos pedidos entregues. Recusados todos os solteiros, ela fica em `escolhendo` e escolhe o próximo que virar adulto.
- **Choupana.** Entrou no catálogo de construções com `semCarta` (fora das cartas e do painel dev), `nivelMaximo: 1` (`nivelMaximoDe`), `ajudante` (só o marido ajuda na reforma: `{ madeira: 250, obsidiana: 20 }`, 45 s) e `evoluido` ("A choupana virou um lar! 💕"). A reforma é a obra `evoluir` de sempre, chamada do painel da choupana.
- **Interface.** [PainelMoca.jsx](../../src/components/paineis/PainelMoca.jsx) (fala de cada fase, barra de confiança, pedido atual, permitir/recusar). O [PainelEsposa.jsx](../../src/components/paineis/PainelEsposa.jsx) virou o painel de qualquer mãe (a Syrena e a nora). O filho casado tem "Chamar para namorar" e o neto diz de quem é filho. A árvore genealógica mostra o filho casado como um sub-casal com os netos embaixo. O rótulo de gravidez/bebê vale para as duas mães. Modelos: [Choupana.jsx](../../src/components/cena/modelos/Choupana.jsx) (palha e fogueirinha; reformada com tábuas, porta e conchas) e a Coral ruiva, de roupa coral, com uma concha no cabelo.
- **Retrato.** Muda só no commit de conteúdo: a Coral e a choupana entram no mundo, as árvores da Concha desviam da choupana e o passeio dela usa sorteios, o que desloca a sequência do resto da partida.
- **Testes.** [familia.test.js](../../src/game/__tests__/familia.test.js) (romanos e nomes: "Will Neto", "Will Neto II", "Will Neto IV"); [ponte.test.js](../../src/game/__tests__/ponte.test.js) (5 sementes: os aterros ligam; antes da ponte ninguém chega a pé; depois, um filho vai e volta a pé); [moca.test.js](../../src/game/__tests__/moca.test.js) (antes da ponte nenhum pedido; escolha e 3 pedidos; recusa, outro filho e nunca um recusado; casamento → sem reforma não namora → reforma com o marido → namoro → neto, **sem fazer crescer os filhos do Jones**); e a simulação de 5 minutos ganhou o caso com a ponte, a nora e os netos. O ajudante `aterrarAteAConcha` repete a ordem se o Jones trombar e largar a tarefa.
- **Não medido:** o peso da IA com muitos agentes (o risco de população). Numa partida de 5 minutos com netos não houve lentidão nos testes.

---

## Fase 4 — Ilhotas de exploração

> Detalhada em 2026-12-06, depois da fase 3. Decisões 11 a 14 no fim.

Duas ilhotas sem gente, cada uma com algo que se ganha **uma vez só** (decisão 11): a **Ilha das Sementes**, com coqueiros, e a **Ilhota do Tesouro**, com um baú. Junto com elas, o arquipélago inteiro ganha a ideia de **explorar**: um "?" em cima de cada ilha que ninguém da família pisou ainda, e uma conquista quando todas forem visitadas.

### As ilhotas no mapa
- Entram em `ILHAS` ([config.js](../../src/game/config.js)) e em `gerarIlhas` ([ilha.js](../../src/game/ilha.js)), **depois** do Fogo e da Concha, para que os ângulos das duas não mudem. Elas ficam de lado, a mais ou menos 90° do Fogo, uma de cada lado, longe da Concha e do caminho da ponte de terra.
- **Sementes**: `{ distancia: 640, raio: 60 }`, no mar raso. Chega-se com a jangada 1 (decisão 14).
- **Tesouro**: `{ distancia: 700, raio: 48 }`, também no mar raso, mas cercada por um **recife de coral**: um anel sem abertura que barra a jangada de troncos (níveis 1 e 2) e deixa passar o bote de tábuas (nível 3+). Aviso em `TOM.erro`: "Recife! Só o bote de tábuas (nível 3) passa". O recife é o anel de pedras do Fogo com um campo novo: `pedras.passaCom` (nível mínimo; sem ele, ninguém passa fora da abertura). O recife também barra o aterro, como as pedras.
- Nenhuma das duas é `ligavel` nem tem cardumes. Nada se planta nem se constrói nelas (já é a regra de `emOutraIlha`).
- Os nomes ficam em `NOMES_ILHAS` (`sementes: 'Ilha das Sementes'`, `tesouro: 'Ilhota do Tesouro'`); os ids do código são `sementes` e `tesouro`.

### Explorar: o "?" e a conquista
- `exploracao.js` (novo, camada 5): `ilha.visitada` vira `true` na primeira vez que alguém da família está nela, fora da jangada. Vale para as **quatro** ilhas de fora (Fogo, Concha, Sementes e Tesouro); a principal nasce visitada. A checagem roda no loop, barata (só as ilhas não visitadas, só os agentes da família).
- Na primeira visita: aviso em `TOM.exploracao` (cor nova) "Ilha das Sementes descoberta!" e o que a ilha tiver de "achado" (ver abaixo).
- [Rotulos.jsx](../../src/components/cena/Rotulos.jsx) desenha um "?" grande e balançando em cima de cada ilha não visitada.
- Quando as quatro forem visitadas: conquista "Explorador do arquipélago". O modal [Conquista.jsx](../../src/components/Conquista.jsx) hoje só sabe de construção (`ui.conquista = { construcao }`); ele passa a aceitar também `{ exploracao: true }`, com outro título ("EXPLORADO!"), o ícone 🗺️ e o texto "Você visitou todas as ilhas do arquipélago". O jogo pausa enquanto o modal está aberto, como já faz.

### Ilha das Sementes: o coqueiro e o coco 🥥
- **Recurso novo: coco** (🥥, decisão 13). Ele serve de comida e de semente.
- **Coqueiro**: um tipo novo de árvore em [arvores.js](../../src/game/arvores.js) (`tipo: 'coqueiro'`), como a árvore da chuva. O `fator` solto vira uma tabela por tipo (`TIPOS_DE_ARVORE`: tempo de crescer, tempo de serrar, madeira, sementes e cocos). Cortado, o coqueiro dá **10 🪵 e 3 🥥** (a ajustar) e nenhuma semente de pinheiro.
- A Ilha das Sementes nasce com ~6 coqueiros adultos. **Achado** da primeira visita: "+6 🥥 caídos na praia", para o jogador já ter o que plantar.
- **Plantar na areia.** O modo plantar continua um só: tocar na **grama** planta um pinheiro (gasta 🌱); tocar na **areia** planta um coqueiro (gasta 🥥). A areia é a faixa entre a costa e a grama (`naAreia(x, y)` em [ilha.js](../../src/game/ilha.js), ao lado de `naGrama`). O modo abre se houver 🌱 ou 🥥. `motivoNaoPlantar(p)` devolve "Só dá para plantar coqueiro na areia" e "Sem cocos" nos casos novos.
- **Coqueiro não bloqueia a passagem.** As rotas da família contornam a ilha pela areia ([movimento.js](../../src/game/movimento.js)); um coqueiro ali não pode virar parede. Por isso o coqueiro fica fora da colisão de `podeFicar` (só o pinheiro e a árvore da chuva colidem). Mesmo assim, coqueiros ficam a pelo menos `DISTANCIA_MIN_ARVORES` uns dos outros.
- A família corta coqueiros como corta qualquer árvore. Quem corta um coqueiro replanta um coco na areia ali perto (se houver coco sobrando acima de uma reserva), do mesmo jeito que replanta o pinheiro: a tarefa `plantar` ganha o campo `especie`.
- **Coco na fogueira.** Um prato novo em `PRATOS` ([fogueira.js](../../src/game/fogueira.js)): **Cocada** 🥥, que gasta coco. A família só pede cocada depois que o coco é conhecido (o jogador já teve coco), e o sorteio do pedido só muda nesse caso: sem coco, a sequência de sorteios é a mesma de hoje.
- Modelo novo em [Natureza.jsx](../../src/components/cena/modelos/Natureza.jsx): o coqueiro low-poly (tronco curvo em gomos, folhas em leque, cocos embaixo da copa).

### Ilhota do Tesouro: o baú 💰
- O baú é uma estrutura em `mundo.estruturas` (`tipo: 'bau'`), criada com a ilhota, no meio dela, com `semCarta` (como a choupana). Ele tem dois estados: fechado e aberto (`aberto: true`). Aberto, fica lá vazio, de lembrança.
- Tocar no baú abre um painel pequeno ([PainelBau.jsx](../../src/components/paineis/PainelBau.jsx), novo, com o compound `Painel`): "Um baú velho, meio enterrado na areia." e o botão "Abrir o baú". O botão manda o Jones até ele.
- `abrirBau`: tarefa nova em `exploracao.js`, registrada em `registrarTarefas` ([jogo.js](../../src/game/jogo.js)). Dura 4 s. O `rendimento` é a soma do tesouro, então ela só começa se **couber no estoque**; senão, aviso "Estoque cheio: abra espaço para o tesouro".
- **O tesouro: só recursos** (decisão 12): `{ madeira: 150, pedra: 40, tijolo: 40, obsidiana: 20 }` (250, a ajustar). Chega na hora em que a jangada 4 é o próximo passo, e ajuda a pagá-la. Aviso grande em `TOM.tesouro`: "Tesouro! +150 🪵 +40 🪨 ...".
- Só o Jones abre (é o jogador quem decide); a família não mexe no baú.
- Modelo novo `modelos/Bau.jsx`: arca de madeira com cintas de ferro, tampa fechada ou aberta.

### Camadas e módulos
| Módulo | Camada | O que muda |
|---|---|---|
| [config.js](../../src/game/config.js) | 1 | `ILHAS.sementes`, `ILHAS.tesouro`, `RECIFE`, `TESOURO`, `COQUEIRO`, `NOMES_ILHAS`, ícone e nome do coco |
| [mundo.js](../../src/game/mundo.js) | 1 | `inventario.coco`, `comida.conheceCoco` |
| [efeitos.js](../../src/game/efeitos.js) | 2 | `TOM.exploracao`, `TOM.tesouro` |
| [ilha.js](../../src/game/ilha.js) | 2 | as ilhotas em `gerarIlhas`, `pedras.passaCom` em `nasPedras(x, y, r, nivel)`, `naAreia` |
| [espaco.js](../../src/game/espaco.js) | 2 | coqueiro fora da colisão; `motivoNaoPlantar` com a espécie |
| [jangada.js](../../src/game/jangada.js) | 5 | passa o nível da jangada para `podeNavegar`; aviso do recife |
| [arvores.js](../../src/game/arvores.js) | 5 | `TIPOS_DE_ARVORE`, coqueiro, `plantar` com `especie` |
| [familia.js](../../src/game/familia.js) | 5 | replantar coco depois de cortar coqueiro |
| [fogueira.js](../../src/game/fogueira.js) | 5 | prato Cocada |
| `exploracao.js` (novo) | 5 | visitas, achados, baú, conquista |
| [ui.js](../../src/game/ui.js) | 3 | modo plantar com 🥥; `painelValido('bau')`; `abrirConquista` aceita a exploração |
| [jogo.js](../../src/game/jogo.js) | 6 | registro das tarefas, `INTERACOES` (baú), loop (visitas) |
| Interface | — | `PainelBau.jsx`, `Bau.jsx`, coqueiro, recife em [Terreno.jsx](../../src/components/cena/Terreno.jsx), "?" em [Rotulos.jsx](../../src/components/cena/Rotulos.jsx), [Conquista.jsx](../../src/components/Conquista.jsx), HUD/inventário com 🥥 |

O motor de tarefas não muda.

### Commits
1. **Recife e ilhotas no mapa** (sem conteúdo): `passaCom`, as duas ilhotas vazias, o desenho do recife. Muda o retrato (as ilhas novas sorteiam ângulos e ondas e entram no mar raso).
2. **Explorar**: `ilha.visitada`, o "?" e a conquista.
3. **Coqueiro e coco**: tipos de árvore em tabela (sem mudar o retrato), depois o coqueiro, plantar na areia, a cocada e o achado.
4. **Baú do tesouro**: estrutura, tarefa, painel e modelo.
5. **Como ficou** neste plano, README e fluxograma.

### Testes
- **Geometria** (5 sementes): as ilhotas não encostam em nenhuma ilha nem no recife de outra; ficam dentro do mundo; o caminho da ponte de terra até a Concha não passa por elas (a medição de 8 a 9 aterros de `ponte.test.js` continua valendo).
- **Recife**: a jangada nível 2 não entra no anel; a nível 3 entra e desembarca na ilhota. O aterro não chega à ilhota do Tesouro.
- **Exploração**: o "?" some na primeira visita; a jangada passando perto não conta; a conquista abre uma vez só, com as quatro ilhas.
- **Coqueiro**: plantar na areia com coco; na grama planta pinheiro; sem coco, "Sem cocos". Um coqueiro na areia não deixa ninguém preso (rota em volta da ilha com coqueiros na faixa toda). Cortar dá 🪵 e 🥥; quem cortou replanta.
- **Cocada**: só é pedida depois que o coco é conhecido; sem coco, os sorteios dos pedidos são os de antes.
- **Baú**: abre uma vez só; com o estoque cheio não começa; o tesouro entra inteiro.
- A simulação longa (`simulacao.test.js`) com coqueiros na principal não trava.

**Como ficou (2026-12-06):** pronta. São 6 commits: o recife e as ilhotas (muda o retrato), explorar (não muda), os tipos de árvore numa tabela (não muda), o coqueiro e o coco (muda), o baú (muda) e este texto.
- **Ilhotas.** **Diferente do plano:** o Tesouro ficou a **700** do centro, não a 780. A 780, entre o mar da principal e o da ilhota sobrava uma faixa de mar profundo, e a jangada 3 parava nela. As Sementes ficaram com raio **75** (não 60), para caberem os 6 coqueiros. O lado de cada uma sai do desvio da Concha (sem sorteio novo): o Tesouro vai para o lado mais longe dela.
- **Recife.** É o anel de pedras com `largura: 0`, `passaCom: 3` e `recife: true`. `nasPedras(x, y, r, nivel)` devolve a ilha (ou null), e `podeNavegar` recebe o nível da jangada. O desvio pela abertura (`passagemPelasPedras`) ignora o recife. Na cena, corais coloridos baixos, quase à flor d'água.
- **Explorar** ([exploracao.js](../../src/game/exploracao.js)). `ilha.visitada`; a principal nasce visitada. A visita é medida pelo **contorno** da ilha (`dentroDoContorno`), não por `a.ilha`, para valer também na Concha depois da ponte. A moça não conta. `ACHADOS` guarda o que cada ilha dá na primeira visita (só as Sementes têm). O modal [Conquista.jsx](../../src/components/Conquista.jsx) aceita `{ exploracao: true }` (`abrirConquistaDaExploracao` no [ui.js](../../src/game/ui.js)), com o título "EXPLORADO!" e a lista das ilhas.
- **Coqueiro.** `TIPOS_DE_ARVORE` em [arvores.js](../../src/game/arvores.js) (`crescer`, `serrar`, `madeira`, `sementes`, `cocos`, `passavel`). A árvore guarda `passavel: true` (só o coqueiro), e `podeFicar` pula essas. `motivoParaPlantar(p, especie)` junta a falta da muda ("Sem cocos", "Sem sementes") com as regras do lugar (`motivoNaoPlantar`). `especieDoLugar(p)` escolhe pela areia (`naAreia` em [ilha.js](../../src/game/ilha.js)). `a.plantarProximo` virou a espécie (`'pinheiro'` ou `'coqueiro'`). Valores: `COQUEIRO` no [config.js](../../src/game/config.js) (80 s para crescer, 4 s para serrar, 10 🪵 + 3 🥥, achado de 6, reserva de 2).
- **Cocada.** `PRATOS.cocada` com `conhecido()`, e `pratosDoCardapio()` para o painel da fogueira. O coco é conhecido na primeira visita às Sementes (`comida.conheceCoco`), e o 🥥 só aparece no inventário a partir daí. O rótulo "Pedindo ..." passou a valer para qualquer prato.
- **Baú.** Entrou no catálogo com `semCarta`, `semNivel` (sem o "Nv" na cena) e `nivelMaximo: 1`. `motivoNaoAbrirBau()` dá o motivo do botão desligado no [PainelBau.jsx](../../src/components/paineis/PainelBau.jsx). Modelo em [Bau.jsx](../../src/components/cena/modelos/Bau.jsx).
- **Ajudantes dos testes.** `casarAMoca` e `aterrarAteAConcha` dependiam do acaso, e a sequência nova de sorteios mostrou isso: numa semente a jangada estava construída na praia, no rumo da ponte (o aterro não enterra a jangada), e noutra ninguém passava perto da Coral. Agora o ajudante leva a jangada para o outro lado da ilha, pausa a pesca e a mineração enquanto aterra e leva o Jones até a Coral.
- **Testes.** [ilhas.test.js](../../src/game/__tests__/ilhas.test.js) (cinco ilhas sem encostar, contando os anéis; Sementes sem mar profundo; Tesouro só com o recife aberto; a jangada 2 para no recife e a 3 desembarca; o aterro não chega ao recife); [exploracao.test.js](../../src/game/__tests__/exploracao.test.js); [coqueiro.test.js](../../src/game/__tests__/coqueiro.test.js) (inclui contornar a ilha a pé com coqueiros na areia toda); [bau.test.js](../../src/game/__tests__/bau.test.js).
- **Visto no jogo (2026-12-06):** as ilhas novas aparecem no mapa e foram aprovadas.
- **Não verificado:** os modelos novos (coqueiro, baú, recife e o "?") só passaram pelo build. Não deu para ver no navegador daqui: falta uma biblioteca do sistema para o Chromium headless. A simulação longa não planta coqueiros (o jogador aleatório não tem cocos), então coqueiros na principal ao longo de uma partida inteira não foram simulados.

---

## Onde

| Fase | Arquivos |
|---|---|
| 1a | [ilha.js](../../src/game/ilha.js), [espaco.js](../../src/game/espaco.js), [movimento.js](../../src/game/movimento.js), [mundo.js](../../src/game/mundo.js), [agentes.js](../../src/game/agentes.js), [animais.js](../../src/game/animais.js) e quem usa `ILHA` direto (arvores, cardumes, expansao, jangada, jogo, montes, obras) |
| 1b | [config.js](../../src/game/config.js), [ilha.js](../../src/game/ilha.js), [jangada.js](../../src/game/jangada.js), [familia.js](../../src/game/familia.js), [montes.js](../../src/game/montes.js), [cardumes.js](../../src/game/cardumes.js), [jogo.js](../../src/game/jogo.js), [Terreno.jsx](../../src/components/cena/Terreno.jsx), [Camera.jsx](../../src/components/cena/Camera.jsx), [coords.js](../../src/components/cena/coords.js), testes e snapshot do retrato |
| 2 | `vulcao.js`, `erupcao.js` e `viagens.js` (novos), [jangada.js](../../src/game/jangada.js) (perde a IA da pesca), [pedidos.js](../../src/game/pedidos.js) e [arvores.js](../../src/game/arvores.js) (ferramentas), [montes.js](../../src/game/montes.js), [construcoes.js](../../src/game/construcoes.js), [inventario.js](../../src/game/inventario.js), [pausas.js](../../src/game/pausas.js), [efeitos.js](../../src/game/efeitos.js) (`TOM`), [jogo.js](../../src/game/jogo.js) (loop e registro), `modelos/Vulcao.jsx` (novo), [Montes.jsx](../../src/components/cena/modelos/Montes.jsx) |
| 3 | `moca.js` (novo), [expansao.js](../../src/game/expansao.js) e [ilha.js](../../src/game/ilha.js) (a ligação das ilhas), [familia.js](../../src/game/familia.js), [cabana.js](../../src/game/cabana.js), [construcoes.js](../../src/game/construcoes.js), [ui.js](../../src/game/ui.js), [jogo.js](../../src/game/jogo.js) (`INTERACOES` e registro), [ArvoreFamilia.jsx](../../src/components/ArvoreFamilia.jsx), [PainelInteracao.jsx](../../src/components/PainelInteracao.jsx), `paineis/PainelMoca.jsx` (novo), [PainelFilho.jsx](../../src/components/paineis/PainelFilho.jsx), [obras.js](../../src/game/obras.js) (a reforma), modelos da nora e da choupana (simples e reformada) |
| 4 | `exploracao.js` (novo), [config.js](../../src/game/config.js), [ilha.js](../../src/game/ilha.js), [espaco.js](../../src/game/espaco.js), [jangada.js](../../src/game/jangada.js), [arvores.js](../../src/game/arvores.js), [familia.js](../../src/game/familia.js), [fogueira.js](../../src/game/fogueira.js), [ui.js](../../src/game/ui.js), [jogo.js](../../src/game/jogo.js), `paineis/PainelBau.jsx` e `modelos/Bau.jsx` (novos), coqueiro, recife, "?" e conquista na interface |
| todas | [docs/fluxograma.html](../fluxograma.html), README (estrutura) e [docs/padroes.md](../padroes.md) se uma camada ganhar módulo |

O motor de tarefas ([tarefas.js](../../src/game/tarefas.js)) **não aparece** em nenhuma fase: se precisar mudar, é sinal de que algo está no lugar errado.

## Riscos
- **A fase 1 é a maior e a mais arriscada**: ela mexe em colisão, rotas e terreno. Por isso ela vem sozinha e sem conteúdo, dividida em 1a (o retrato prova que nada mudou) e 1b, com os testes de passagem e movimento como rede de proteção.
- **Ciclos novos**: o vulcão, as viagens e a moça conversam com muita coisa. A divisão consulta (camada 3) × domínio (camada 5) da tabela da fase 2 existe para isso; o lint barra o que escapar.
- **Desempenho**: o mapa fica com 5× a área. O mar tem que continuar sendo um plano só. As ilhas fora da tela já ficam baratas, porque são poucas malhas.
  - *Como terminou:* o mar não virou um plano só. Cada ilha desenha as próprias faixas, com 6 malhas por ilha (30 com as 5 ilhas), descartadas quando a ilha muda (fase 1b). O desempenho no navegador não foi medido.
- **A ligação das ilhas**: hoje a ilha é um contorno só, medido a partir do centro (`raioIlha`). A ilha da moça é outro círculo, e a ponte é uma lombada desse contorno. Quando elas se tocam, colisão, rotas e terreno têm de tratar as duas como uma terra só, e o lado de trás da ilha da moça fica "atrás" da ponte, visto do centro. A fase 1a/1b precisa deixar isso possível (por exemplo, `dentroDe` aceitando uma lista de ilhas ligadas); vale um teste de rota só para isso.
- **População**: os netos aumentam o número de agentes. A IA percorre `mundo.agentes` em várias buscas (O(n²)). Até uns 40 agentes não deve pesar, mas vale medir na fase 3.
  - *Como terminou:* não foi medido (fase 3). Os testes longos da engine passaram a estourar o tempo (ver pendências), o que pode ser o primeiro sinal.

## Pendências depois da aprovação

Achadas na avaliação de 2026-12-06, depois das cinco fases. Todas resolvidas: a 1 no plano 16, a 3 no plano 15 e as outras no [plano 18](18-pendencias-do-plano-12.md).

| # | Pendência | O que se sabe |
|---|---|---|
| 1 | ~~Testes lentos e CI instável~~ | Resolvido no [plano 16](16-testes-rapidos-e-cobertura.md): o lento eram a geometria das ilhas (um terço do tempo em `raioDe`/`dentroDoContorno`) e testes que simulavam demais, não a população. Antes: o CI do `main` falhou no merge do PR #17 (fase 4) com `Timeout calling "onTaskUpdate"`, mesmo com os 794 testes passando; o mesmo código tinha passado no PR. Numa máquina mais lenta, 15 testes estouram o tempo (5 s e 60 s): vulcão, moça, exploração, determinismo e as simulações com a ponte. Nenhum falha por resultado errado. Falta descobrir se o lento é o jogo (risco de população) ou só os testes. |
| 2 | ~~O HUD não separa filhos e netos~~ | Resolvido no [plano 18](18-pendencias-do-plano-12.md): `resumoFilhos` conta o bebê das duas mães e aparece na árvore recolhida ("3 filhos · 1 neto · 1 bebê"). Aberta, a árvore já separava as gerações. |
| 3 | ~~Componentes que subtraem `ILHA.x`/`ILHA.y`~~ | Resolvido no [plano 15](15-posicao-na-cena.md). |
| 4 | ~~Modelos da fase 4 no navegador~~ | Conferidos no [plano 18](18-pendencias-do-plano-12.md): o coqueiro, o baú, o recife e o "?" aparecem certos. |
| 5 | ~~Coqueiros numa partida longa~~ | Resolvido no [plano 18](18-pendencias-do-plano-12.md): na simulação com a ponte, o Jones planta coqueiros na areia. |
| 6 | ~~O modo dev não cobre o conteúdo novo~~ | Resolvido no [plano 18](18-pendencias-do-plano-12.md): no dev o aterro sai de graça, e o painel tem atalhos para ligar a ponte, acordar o vulcão e ganhar obsidiana e coco. |
| 7 | ~~"Na cabana" na choupana~~ | Resolvido no [plano 18](18-pendencias-do-plano-12.md): quem está na choupana aparece "Na choupana". |

## Decisões tomadas

- **1.** **Quantas moças? Uma só no jogo inteiro** (2026-12-06). Ela faz 3 pedidos para ganhar confiança e casa com um filho. Não aparece outra depois. Motivo: o jogo é peça de portfólio, feito com o conceito de *AI first*. Um evento único e bem acabado mostra mais que um sistema de moças repetidas, e mantém o escopo da fase 3 menor (sem lista de moças, sem pedidos que escalam, menos agentes). As alternativas descartadas foram uma moça de cada vez e várias moças ao mesmo tempo na ilha.
- **2.** **Onde o casal mora: na choupana da moça, depois de uma reforma** (2026-12-06). Com a ilha dela ligada à principal (decisão 10), morar lá deixou de ser uma segunda colônia. A choupana vira a casa do casal depois da obra "Reformar a choupana" (madeira e obsidiana, com o noivo ajudando). A ponte leva até a casa deles, a ilha tem uso depois do casamento e o menu de construção não ganha prédio novo. Descartados: uma "Casa do casal" nova na principal e o casal revezando a cabana do Jones (as tarefas de namoro disputariam a mesma cabana).
- **3.** **Mineração ou pesca: alternar, começando pela pesca** (2026-12-06). Quando as duas viagens são possíveis, os filhos alternam, e a primeira é sempre pesca. Se a da vez não pode acontecer, fazem a outra. As pausas de peixe e obsidiana dão o controle ao jogador. Descartados: ir pelo que está em falta (a obsidiana estaria quase sempre baixa e a regra viraria "sempre minerar") e escolher no painel da jangada (repete o que as pausas já fazem).
- **4.** **Nomes: Ilha do Fogo, Ilha da Concha, Coral e obsidiana** (2026-12-06). A ilha do vulcão é a **Ilha do Fogo**, a ilha da moça é a **Ilha da Concha**, a moça se chama **Coral** e o recurso novo é a **obsidiana** (o vidro preto que a lava deixa ao esfriar, o que explica por que a erupção traz mais). Os nomes aparecem só no texto do jogo e ficam em [config.js](../../src/game/config.js) (`NOME_MOCA`, `NOMES_ILHAS`), junto de `NOME_MAE`. Os identificadores do código continuam descritivos (`vulcao.js`, `moca.js`, `mundo.moca`, `tipo: 'moca'`, `TOM.moca`), para que um nome trocado depois não vire refatoração. O ícone da obsidiana é o 🌑, aprovado em 2026-12-06.
- **5.** **Nomes dos netos: o nome do pai com "Neto"** (2026-12-06). O primeiro filho do Will é Will Neto, o segundo Will Neto II, o terceiro Will Neto III, e segue. Os netos são sempre meninos. Descartados: uma lista própria com nomes do mar e uma mistura (o primeiro neto homenageando o avô).
- **6.** **Ferramentas de obsidiana: entram na fase 2** (2026-12-06). Um pedido único no Totem, por 100 de obsidiana, deixa serrar e coletar 25% mais rápidos, inclusive a coleta da obsidiana. Assim a obsidiana tem uso logo depois da jangada 2, e não só no fim do jogo. Descartado: deixar as ferramentas para um plano futuro.
- **7.** **Como se chega à moça: de jangada na primeira visita, depois uma ponte de terra** (2026-12-06). A jangada 4 leva até ela, que pede que a terra chegue à ilha dela. A ponte é feita com aterros, e só com as ilhas ligadas ela aceita fazer parte da família e fazer os pedidos. Assim a jangada 4 e a obsidiana continuam com função, e o aterro ganha um objetivo. Descartado: ninguém chegar de barco e ela só aparecer quando a terra encostar.
- **8.** **Quem escolhe o filho: ela, com a permissão do pai** (2026-12-06). Ela escolhe um filho adulto solteiro e faz os 3 pedidos para ele. No fim o Jones aceita ou recusa. Se recusar, ela escolhe outro filho e refaz os 3 pedidos, até o pai aceitar.
- **9.** **O vulcão não pode ser ligado por terra: pedras em volta** (2026-12-06). Um anel de pedras grandes cerca a ilha do vulcão, com uma abertura só para a jangada chegar à praia. As pedras barram o aterro, então lá só se chega de jangada e a expedição de mineração continua tendo sentido.
- **10.** **Depois da ponte, a ilha da moça vira parte da principal** (2026-12-06). Dá para andar a pé, coletar, plantar e construir lá. O custo técnico está nos riscos.

- **11.** **Ilhotas: duas, a das Sementes e a do Tesouro** (2026-12-06). Escopo contido, cada uma bem acabada. Descartados: uma terceira com um naufrágio e só o baú.
- **12.** **O baú dá só recursos** (2026-12-06). Uma porção de madeira, pedra, tijolo e obsidiana, uma vez só. A bandeira pirata do esboço já existe no barco nível 5. Descartados: uma luneta (item com efeito) e moedas de ouro (recurso novo).
- **13.** **Coqueiro: planta na areia e dá coco** (2026-12-06). O coco é recurso novo, comida (a cocada) e semente ao mesmo tempo. A praia ganha uso. Descartados: coqueiro só de madeira e coqueiros só na ilhota.
- **14.** **Acesso escalonado** (2026-12-06). As Sementes com a jangada 1 (a primeira exploração) e o Tesouro com a 3, atrás de um recife (prêmio de meio de jogo). Descartados: tudo com a jangada 1 e o baú no mar profundo.

## Decisões em aberto

Nenhuma. Todas as decisões foram tomadas em 2026-12-06.
