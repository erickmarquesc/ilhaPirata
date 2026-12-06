# Plano 12 — Arquipélago: ilha do vulcão (ferro) e ilha da moça (noras e netos)

> **Status:** proposta, aguardando aprovação. Revisado em 2026-12-06 (e de novo depois do plano 14: sem a dependência de um hook que não existe) para a estrutura do [plano 13](13-engine-em-camadas.md) (camadas, registro de tarefas, `TOM`, retrato). O conteúdo do jogo não mudou; mudou o **como**. Ver "O que mudou nesta revisão". São 4 fases, cada uma vira um PR e pode ser testada no jogo sozinha. As decisões em aberto estão no fim.

## Ideia

Em volta da ilha principal surgem ilhas menores, que só se alcançam de barco. Elas existem para **explorar**, e cada uma traz uma coisa que a ilha principal não tem:

| Ilha | O que tem | Como chegar |
|---|---|---|
| **Ilha do Vulcão** | Monte de ferro (recurso novo **ferro**) e erupções | Jangada nível 2+, pelo mar (sem passar pelo mar profundo) |
| **Ilha da Moça** | Uma moça que vive sozinha. Ela pode casar com um filho adulto, e o casal tem os **netos** do Jones | Jangada nível 4+ (atravessa o mar profundo) |
| Ilhotas de exploração (opcional, fase 4) | Baú de tesouro e coisas que só se ganham uma vez | Varia |

A progressão fica assim: o ferro do vulcão entra no custo da jangada 4 e 5. A jangada 4 atravessa o mar profundo e chega à moça. A moça traz a segunda geração.

Do print só pegamos a ideia de ilhas pequenas e temáticas em volta da principal. Os modelos e nomes são nossos, no low-poly que o jogo já usa.

## O que mudou nesta revisão

| Antes (rascunho) | Agora |
|---|---|
| Tarefas novas iam para o `tarefas.js` | O motor não muda. Cada tarefa nova é definida no módulo do assunto (`vulcao.js`, `moca.js`...) e registrada em `registrarTarefas` no [jogo.js](../../src/game/jogo.js) ([padroes.md §4](../padroes.md#4-tarefas)) |
| `terraLivrePerto` em `ilha.js` | Está em [espaco.js](../../src/game/espaco.js) desde o plano 13 |
| A expedição de mineração ia para dentro de `jangada.js` | A IA das viagens sai da jangada para um módulo próprio, `viagens.js`: a jangada fica só com o barco (tripulação, navegar, pescar). Senão `jangada.js` teria de importar o vulcão e os montes, e o vulcão importa a jangada: ciclo, que agora derruba o CI |
| O vulcão era um módulo só | Dividido como a chuva: `vulcao.js` só com o estado e as consultas (`emErupcao()`, camada 3) e o resto no domínio. Assim a jangada, a família e as viagens podem perguntar "está em erupção?" sem ciclo |
| Fase 1 numa tacada | Fase 1 em duas: **1a** muda as funções para receber a ilha, **sem mudar o jogo** (o retrato prova); **1b** cresce o mapa e cria as ilhas (o retrato muda, de propósito) |
| Cores dos avisos em hexadecimal | Nomes novos em `TOM` ([efeitos.js](../../src/game/efeitos.js)): `lava`, `ferro`, `moca` |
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

## Fase 1b — Mundo com várias ilhas

### 1. Mapa e ilhas
- `config.js`: `MUNDO` cresce para **3600 × 3600**. A ilha principal vai para o centro `{ x: 1800, y: 1800 }`.
- As ilhas novas são geradas em `criarMundo` com a semente, **depois** de tudo que já é gerado hoje (para não embaralhar os sorteios da ilha principal). O **ângulo** em volta da principal é sorteado e a **distância** é fixa por tipo, para que a progressão seja sempre a mesma. Valores iniciais, para ajustar no jogo:

| Ilha | Distância do centro | Raio |
|---|---|---|
| Vulcão | ~700 | ~85 |
| Moça | ~1300, do lado oposto ao vulcão (±60°) | ~110 |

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
- `ilhas.test.js` (novo): a mesma semente gera as mesmas ilhas; as ilhas não se sobrepõem; existe um caminho por mar (sem mar profundo) entre a principal e o vulcão; até a moça, não.
- `movimento.test.js` e `passagem.test.js`: continuam passando, e ganham um caso de agente na ilha do vulcão.

**Pronto quando:** dá para navegar de jangada até as duas ilhas novas (a da moça só com nível 4), desembarcar, andar nelas e voltar. As ilhas ainda estão vazias, só com árvores.

---

## Fase 2 — Ilha do Vulcão e o ferro

### Recurso novo: ferro ⛓️
- `inventario`, `ICONES`, `PAUSAVEIS` ([pausas.js](../../src/game/pausas.js)) e o medalhão do inventário ganham `ferro`. Ele entra no limite do estoque como os outros recursos. Se a troca no Totem aceitar ferro, ele entra em `RECURSOS_TROCA` ([oferenda.js](../../src/game/oferenda.js)).
- **Monte de ferro**: um `MONTES.ferro` novo que reaproveita todo o [montes.js](../../src/game/montes.js), inclusive a tarefa `coletar` que já existe (1 filho por monte, 1 unidade por vez). Ele fica **só na ilha do vulcão**, ao pé do vulcão. São 200 unidades, e ele **não recarrega sozinho**: quem recarrega é a erupção (abaixo). O `atualizarMontes` ganha uma opção por tipo (`recarrega: false`).

### Módulos novos e onde ficam

| Módulo | Camada | O que tem |
|---|---|---|
| `vulcao.js` | 3 (consulta) | Estado da erupção em `mundo.vulcao`, `emErupcao()`, `fumegando()`, `atualizarVulcao(dt)` (o relógio). Importa só a base e os efeitos; quem recarrega o monte é o `erupcao.js` |
| `erupcao.js` | 5 (domínio) | O que acontece na erupção: tira todo mundo da ilha e recarrega o monte de ferro |
| `viagens.js` | 5 (domínio) | IA das viagens dos filhos adultos: **pesca** (sai de `jangada.js`: `tentarViagemDePesca` e `viagemDosFilhos`) e **mineração**. Importa `jangada`, `montes`, `vulcao`, `cardumes`. A jangada não importa as viagens: o `jogo.js` chama `atualizarViagens(dt)` no loop |

`viagens.js` é uma mudança de lugar, sem mudança de regra: o primeiro commit da fase 2 move a pesca para lá e o retrato não pode mudar.

### Expedição de mineração (filhos adultos)
Funciona como a viagem de pesca, com fases a mais:

`ir até o vulcão → desembarcar os dois → coletar (até 15 cada, estoque cheio ou erupção) → embarcar → voltar → descansar`

- Precisa de: jangada nível 2+, dois adultos livres, monte de ferro com minério, ferro não pausado e o vulcão sem erupção.
- Na ilha, cada filho usa a tarefa `coletar` que já existe; o "até 15" e o "voltar para a jangada" ficam em `viagens.js`. Se precisar de uma tarefa nova (por exemplo `voltarAJangada`), ela é definida em `viagens.js` e registrada em `jogo.js`, com `rotulo` para a árvore genealógica.
- Enquanto eles estão na ilha, a jangada fica parada na praia do vulcão e o Jones não pode usá-la.
- A preferência entre pescar e minerar: ver decisão 3.
- O Jones também pode levar um filho de jangada até o vulcão, desembarcar e mandá-lo coletar no painel do monte.

### Erupção
- A cada 4–6 min (sorteado com `entre`, de [aleatorio.js](../../src/game/aleatorio.js)), o vulcão **fumega por 20 s** (aviso em `TOM.lava` e fumaça crescendo) e depois **entra em erupção por 30 s**.
- Durante a erupção ninguém fica na ilha: quem está lá corre para a jangada, e a expedição volta.
- Ao fim de cada erupção, o monte de ferro **volta cheio**. "A lava trouxe minério novo."
- Só visual e engine, sem dano. Ninguém morre e nada se perde.

### Para que serve o ferro
| Onde | Mudança |
|---|---|
| Jangada nível 4 e 5 | +40 e +80 de ferro. A jangada 4 é a que atravessa o mar profundo até a moça |
| Moinho nível 4 e 5 | +30 e +60 de ferro |
| Abrigos nível 5 | +20 de ferro |
| (opcional) **Ferramentas de ferro** no totem | 100 ferro: serrar e coletar ficam 25% mais rápidos (na `duracao` das tarefas `serrar` e `coletar`, um lugar só cada) |

A jangada 2 e 3 **não** pedem ferro. Assim não há trava: o ferro só passa a ser preciso depois que a jangada já chega ao vulcão.

### Visual
- Modelo `Vulcao.jsx` (low-poly): cone de pedra escura, cratera com brilho laranja, rios de lava em emissivo, fumaça em partículas simples (como `Disparos.jsx`) e rochas pretas na praia.
- `Montes.jsx`: monte de ferro em pedra escura com veios avermelhados.

### Testes
- A expedição completa num mundo com semente: ir, coletar, voltar, e o ferro entra no inventário.
- A erupção tira todo mundo da ilha e recarrega o monte.
- Com o ferro pausado, ninguém sai em expedição.
- O retrato muda nos commits que trazem conteúdo (ferro, vulcão), não no que move a pesca para `viagens.js`.

---

## Fase 3 — Ilha da Moça: noras e netos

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
- Ela vive sozinha na ilha dela, perto de uma choupana (modelo novo e simples) e de uma fogueirinha, e passeia por ali.
- Quando o Jones (ou um filho) desembarca lá pela primeira vez, ela aparece com um painel: "Quem é você?".
- **Confiança**: ela faz até 3 pedidos, um por visita ou em sequência, que dependem do que a família já produz. Por exemplo: 30 🐟, 40 🍖 e 20 ⛓️ (uma faca nova). Cada pedido entregue enche a barra de confiança. Os pedidos seguem o formato de [pedidos.js](../../src/game/pedidos.js): uma tabela com `custo`, `disponivel` e `realizar`, e uma função só que confere e cobra.
- Com a confiança cheia, o painel dela mostra os **filhos adultos solteiros**. O jogador escolhe um, que precisa estar a bordo ou na ilha, e ela aceita vir embora.
- Ela embarca e vai para a principal. Para isso a tripulação passa a caber 3 a partir da jangada nível 4.

### Interface da moça
- `paineis/PainelMoca.jsx` (novo) entra na tabela `PAINEIS` de [PainelInteracao.jsx](../../src/components/PainelInteracao.jsx).
- Em [jogo.js](../../src/game/jogo.js), a lista `INTERACOES` decide o que o toque abre. Hoje um agente que não é a esposa abre o painel de filho: a primeira linha passa a escolher o painel pelo tipo (`moca`, `nora`, `filho`).
- `painelValido` ([ui.js](../../src/game/ui.js)) ganha os casos `moca` e `nora`.

### O casal novo
- `nora` é um tipo de agente novo. O filho ganha `a.conjuge` e a nora `a.conjuge`.
- **Casa do casal** (construção nova, uma por casal): igual à cabana, porém menor. O casal precisa dela para namorar. A cabana ([cabana.js](../../src/game/cabana.js)) já recebe a casa em `tarefaNaPorta(tipo, cabana)` e `entrarNaCabana(a, cabana)`; o que muda é quem escolhe a casa (hoje `cabanaDaFamilia()`).
- **Namoro com o par na tarefa.** As definições de `namorar` e `esperarNaCabana` ([familia.js](../../src/game/familia.js)) hoje usam `mundo.jogador` e `mundo.esposa`. Passam a usar `t.par` (quem namora com quem) e `t.cabana`. O Jones e a Syrena viram só mais um par.
- A nora trabalha como a esposa: corta árvore e planta. Ela também tem gravidez, cuidado e descanso.
- O namoro é chamado pelo jogador, no painel do filho casado: "Chamar para namorar". É o mesmo controle que o Jones tem com a Syrena, e com ele o jogador decide quando a família cresce.

### Netos
- A gravidez, o cuidado e o descanso hoje estão em `cicloDaEsposa`. Isso passa a ser um **ciclo de mãe** genérico (`cicloDaMae(mae)`), usado pela Syrena e pelas noras. A tarefa `cuidarNaCabana` passa a validar pela própria mãe (`a.cuidado > 0`), não por `mundo.esposa`.
- Cada filho guarda `mae` e `pai`. **Hoje, quando nasce um bebê, crescem todos os adolescentes e crianças do mundo** (`agentes.filter(...)`). Passa a ser só **os irmãos daquela mãe**. Sem essa mudança, um neto nascendo faria os filhos do Jones crescerem.
- Os netos seguem as mesmas fases (criança → adolescente → adulto) e as mesmas tarefas. Neto adulto coleta, pesca e minera como qualquer adulto.
- Nomes: lista própria (ver decisão 5).
- `ArvoreFamilia.jsx`: mostra a geração 2. Cada filho casado vira um sub-casal com coração e os filhos dele.
- `resumoFilhos` e o HUD separam filhos e netos.
- Avisos novos com `TOM.amor`, `TOM.nascimento` e `TOM.moca`.

### Uma moça só, ou várias?
Com uma só, só um filho casa e a família cresce devagar. Recomendo que, depois que a moça vai embora, **outra apareça na ilha depois de alguns minutos**, cada uma com nome e pedidos diferentes, e o máximo de noras seja o número de filhos adultos. Ver decisão 1.

### Testes
- `cicloDaMae`: o nascimento de um neto **não** faz crescer os filhos do Jones (este é o teste que mais importa).
- Confiança → casamento → casa → namoro → neto, numa simulação com semente.
- A simulação longa (`simulacao.test.js`) com noras e netos não trava e não deixa agente preso.
- Os commits de refatoração (tabela de fases, namoro com `t.par`, `cicloDaMae` só para a Syrena) não mudam o retrato; os de conteúdo mudam, explicados no PR.

---

## Fase 4 (opcional) — Ilhotas de exploração
Duas ou três ilhotas sem gente, cada uma com algo que se ganha uma vez só:
- **Baú de tesouro**: dá uma porção grande de um recurso ou um item único, como a bandeira pirata no barco.
- **Ilha das sementes**: uma planta nova (um coqueiro, que dá madeira e comida). O coqueiro é um tipo novo de árvore em [arvores.js](../../src/game/arvores.js), como a árvore da chuva (`tipo: 'chuva'`).
- Aparece um "?" no mapa da ilha até ela ser visitada, e uma conquista quando todas forem exploradas.

Fica para depois das fases 1–3. Ela só reaproveita o que essas fases criam.

---

## Onde

| Fase | Arquivos |
|---|---|
| 1a | [ilha.js](../../src/game/ilha.js), [espaco.js](../../src/game/espaco.js), [movimento.js](../../src/game/movimento.js), [mundo.js](../../src/game/mundo.js), [agentes.js](../../src/game/agentes.js), [animais.js](../../src/game/animais.js) e quem usa `ILHA` direto (arvores, cardumes, expansao, jangada, jogo, montes, obras) |
| 1b | [config.js](../../src/game/config.js), [ilha.js](../../src/game/ilha.js), [jangada.js](../../src/game/jangada.js), [familia.js](../../src/game/familia.js), [montes.js](../../src/game/montes.js), [cardumes.js](../../src/game/cardumes.js), [jogo.js](../../src/game/jogo.js), [Terreno.jsx](../../src/components/cena/Terreno.jsx), [Camera.jsx](../../src/components/cena/Camera.jsx), [coords.js](../../src/components/cena/coords.js), testes e snapshot do retrato |
| 2 | `vulcao.js`, `erupcao.js` e `viagens.js` (novos), [jangada.js](../../src/game/jangada.js) (perde a IA da pesca), [montes.js](../../src/game/montes.js), [construcoes.js](../../src/game/construcoes.js), [inventario.js](../../src/game/inventario.js), [pausas.js](../../src/game/pausas.js), [efeitos.js](../../src/game/efeitos.js) (`TOM`), [jogo.js](../../src/game/jogo.js) (loop e registro), `modelos/Vulcao.jsx` (novo), [Montes.jsx](../../src/components/cena/modelos/Montes.jsx) |
| 3 | `moca.js` (novo), [familia.js](../../src/game/familia.js), [cabana.js](../../src/game/cabana.js), [construcoes.js](../../src/game/construcoes.js), [ui.js](../../src/game/ui.js), [jogo.js](../../src/game/jogo.js) (`INTERACOES` e registro), [ArvoreFamilia.jsx](../../src/components/ArvoreFamilia.jsx), [PainelInteracao.jsx](../../src/components/PainelInteracao.jsx), `paineis/PainelMoca.jsx` (novo), [PainelFilho.jsx](../../src/components/paineis/PainelFilho.jsx), modelos da nora e da choupana |
| todas | [docs/fluxograma.html](../fluxograma.html), README (estrutura) e [docs/padroes.md](../padroes.md) se uma camada ganhar módulo |

O motor de tarefas ([tarefas.js](../../src/game/tarefas.js)) **não aparece** em nenhuma fase: se precisar mudar, é sinal de que algo está no lugar errado.

## Riscos
- **A fase 1 é a maior e a mais arriscada**: ela mexe em colisão, rotas e terreno. Por isso ela vem sozinha e sem conteúdo, dividida em 1a (o retrato prova que nada mudou) e 1b, com os testes de passagem e movimento como rede de proteção.
- **Ciclos novos**: o vulcão, as viagens e a moça conversam com muita coisa. A divisão consulta (camada 3) × domínio (camada 5) da tabela da fase 2 existe para isso; o lint barra o que escapar.
- **Desempenho**: o mapa fica com 5× a área. O mar tem que continuar sendo um plano só. As ilhas fora da tela já ficam baratas, porque são poucas malhas.
- **População**: os netos aumentam o número de agentes. A IA percorre `mundo.agentes` em várias buscas (O(n²)). Até uns 40 agentes não deve pesar, mas vale medir na fase 3.

## Decisões em aberto
1. **Quantas moças?** Recomendo uma de cada vez, com outra aparecendo alguns minutos depois que a anterior casa. A alternativa é uma moça só no jogo inteiro.
2. **Onde o casal mora?** Recomendo uma "Casa do casal" na ilha principal. A alternativa é o casal morar na ilha da moça, criando uma segunda colônia, o que é bem mais complexo.
3. **Mineração ou pesca?** O que os filhos adultos priorizam quando os dois são possíveis? Recomendo alternar a cada viagem.
4. **Nome da ilha, da moça e do recurso.** "Ilha do Vulcão" / "Ilha da Moça" / "ferro" são nomes provisórios.
5. **Nomes dos netos.** Uma lista própria, ou "Jack Jr."-style ligado ao pai?
6. **Ferramentas de ferro** no totem: entram na fase 2 ou ficam de fora?
