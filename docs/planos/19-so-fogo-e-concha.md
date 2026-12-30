# Plano 19 — Só duas ilhas temáticas: a do Fogo e a da Concha

> **Status:** **proposto** em 2026-12-06, aguardando aprovação das decisões (no fim). Nada foi codado ainda.

## Problema

O usuário testou o arquipélago do [plano 12](12-arquipelago-vulcao-e-noras.md) e achou três coisas:

1. **Aterrar até uma ilha não a junta ao território.** Na partida dele, os aterros da principal chegaram a uma ilha de coqueiros. Na tela as duas viraram uma terra só, mas a ilha continuou "de fora": o "?" seguia em cima dela e tocar numa árvore dizia "Vá de jangada até lá" (print abaixo, descrito).
2. **A Coral e a choupana não apareceram** nessa ilha.
3. **Os coqueiros ficaram lindos** e devem ficar no jogo.

O que ele pediu:

- Ficam **só as duas ilhas temáticas**: a **Ilha do Fogo** (o vulcão) e a **Ilha da Concha** (a Coral, a nora).
- Aterrar até a **Concha** a liga à principal: dá para andar até lá e ela vira território.
- O **Fogo** não pode ser alcançado por aterro.
- Os coqueiros ficam.

> Print: praia da principal aterrada até uma ilhota com ~7 coqueiros e um gramado; em cima, o "?" e o aviso "Vá de jangada até lá".

## Levantamento

- **A ilha do print não é a Concha, é a Ilha das Sementes** (fase 4 do plano 12). Ela é a única ilha que nasce só com coqueiros (`ILHAS.sementes.tipoArvore: 'coqueiro'`, [config.js](../../src/game/config.js)) e fica a **640** do centro, perto o bastante para os aterros chegarem. A Concha fica a **1300**, atrás do mar profundo, e nasce com pinheiros.
- **Por que a Coral não apareceu:** ela mora na Concha, não nas Sementes. O modelo dela ([Seres.jsx](../../src/components/cena/modelos/Seres.jsx), `moca`) e o da choupana ([Choupana.jsx](../../src/components/cena/modelos/Choupana.jsx), no catálogo de [Construcoes.jsx](../../src/components/cena/modelos/Construcoes.jsx)) existem. Ninguém ainda conferiu no navegador a Concha ligada por terra; a fase 4 deste plano faz isso.
- **Por que o aterro "juntou" as Sementes sem juntar:** só ilhas com `ligavel: true` se ligam (`ligarIlhasAlcancadas`, [ilha.js](../../src/game/ilha.js)), e só a Concha é ligável. Mas nada impede o aterro de **encostar** numa ilha não ligável: o aterro só é barrado por pedras (`dentroDasPedras`), e as Sementes não têm pedras. O Terreno desenha a união das duas costas, e a lógica continua achando que são duas ilhas. É um buraco da regra, não só das Sementes.
- **O Fogo já está protegido.** `dentroDasPedras` testa o disco inteiro até o anel, **incluindo a abertura**, então nenhum aterro chega ao Fogo, nem mirando no vão. Falta um teste que mire exatamente o vão.
- **A Ilhota do Tesouro** fica atrás de um recife que também barra o aterro. Com ela fora, o recife (`RECIFE`, `pedras.passaCom`, o aviso da jangada) e o baú (`criarBau`, a tarefa `abrirBau`, `PainelBau.jsx`, `Bau.jsx`, `TOM.tesouro`) ficam sem uso.
- **O coco hoje depende das Sementes:** ele só é "conhecido" (`mundo.comida.conheceCoco`) no achado da primeira visita a ela ([exploracao.js](../../src/game/exploracao.js), `ACHADOS.sementes`). Sem a ilha, o coco precisa de outra origem.
- **Sorteios:** em `gerarIlhas` as ilhotas são geradas **depois** do Fogo e da Concha. Tirá-las não muda o ângulo das duas, mas muda a sequência de sorteios daí em diante: **o retrato muda**.
- Não há save (`localStorage`): nada a migrar.

## Solução

### Fase 1 — Tirar as ilhotas, o recife e o baú
- [config.js](../../src/game/config.js): saem `ILHAS.sementes`, `ILHAS.tesouro`, `RECIFE`, `TESOURO` e os dois nomes de `NOMES_ILHAS`.
- [ilha.js](../../src/game/ilha.js): `gerarIlhas` gera só o Fogo e a Concha; sai `recifeEmVolta`. O `passaCom` sai de `nasPedras`; o parâmetro `nivel` de `nasPedras`/`podeNavegar` sai se só servia ao recife (conferir na implementação).
- [jangada.js](../../src/game/jangada.js): sai `barradaNoRecife` e o aviso "Recife!".
- [exploracao.js](../../src/game/exploracao.js): saem o baú, a tarefa `abrirBau` e `ACHADOS.sementes`. Fica a visita (o "?") e a conquista, agora com **duas** ilhas.
- [jogo.js](../../src/game/jogo.js): sai `criarBau` e o `bau` de `PAINEL_DA_CONSTRUCAO`; [construcoes.js](../../src/game/construcoes.js), [ui.js](../../src/game/ui.js) e [efeitos.js](../../src/game/efeitos.js) perdem o `bau` e o `TOM.tesouro`.
- Interface: saem `PainelBau.jsx`, `Bau.jsx`, a entrada `bau` em [PainelInteracao.jsx](../../src/components/PainelInteracao.jsx) e [Construcoes.jsx](../../src/components/cena/modelos/Construcoes.jsx), e o desenho do recife no [Terreno.jsx](../../src/components/cena/Terreno.jsx).
- Testes: sai `bau.test.js`; [ilhas.test.js](../../src/game/__tests__/ilhas.test.js) e [exploracao.test.js](../../src/game/__tests__/exploracao.test.js) perdem os casos das ilhotas e do recife.

**Pronto quando:** o mapa tem 3 ilhas, lint e testes passam, o retrato muda (explicado no PR).

### Fase 2 — Coqueiros na praia da principal (decisão 1)
- A principal nasce com alguns coqueiros adultos **na areia** (`COQUEIRO.naPraia`, ~5, a ajustar), gerados com a semente depois das árvores de hoje, a `DISTANCIA_MIN_ARVORES` uns dos outros. Usa a `naAreia` e a `gerarArvores` que já existem.
- O coco passa a ser **conhecido no primeiro coco ganho** (cortar um coqueiro), e não mais numa visita. O resto do coqueiro não muda: plantar na areia, não bloquear a passagem, replantar, a cocada e o modelo.
- O atalho do modo dev "ganhar coco" continua.

**Pronto quando:** numa partida nova há coqueiros na praia; cortar um dá 🪵 e 🥥, o 🥥 aparece no inventário e a cocada entra no cardápio.

### Fase 3 — Aterro só encosta em ilha que se liga
Regra geral, para o bug não voltar com uma ilha nova:
- `aterroEm` ([expansao.js](../../src/game/expansao.js)) recusa uma costa nova que encoste (com folga) numa ilha **não ligável** e ainda não ligada, com aviso em `TOM.erro` ("Essa ilha não se liga por terra"). As pedras do Fogo continuam com o aviso delas.
- A ponte da Concha não muda (8 a 9 aterros, `ponte.test.js`).

**Testes:**
- Invariante, em 5 sementes: toda ilha de fora ou é `ligavel` ou é barrada para o aterro.
- Aterrar mirando **o vão das pedras** do Fogo é recusado.
- Depois de ligar a Concha: um filho anda até lá e volta; as árvores dela entram na coleta; dá para plantar e construir nela; o "?" dela some quando alguém chega a pé.

### Fase 4 — Conferir a Concha no jogo
Com o atalho dev "ligar a ponte" (plano 18): a Coral e a choupana aparecem na Concha; o Jones vai a pé até ela; o painel dela abre; a ilha se comporta como território. Se a Coral ou a choupana não renderizarem, investigar ali (posição na cena, filtro por ilha, câmera) antes de fechar o plano.

### Fase 5 — Documentação
"Como ficou" aqui; no [plano 12](12-arquipelago-vulcao-e-noras.md), uma nota na fase 4 de que as ilhotas saíram (plano 19) e as decisões 11, 12 e 14 viram históricas; [README](README.md) e [fluxograma](../fluxograma.html).

## Onde

| Fase | Arquivos |
|---|---|
| 1 | config, ilha, jangada, exploracao, jogo, construcoes, ui, efeitos; `PainelBau.jsx`, `Bau.jsx`, PainelInteracao, Construcoes, Terreno; testes `bau`, `ilhas`, `exploracao`; snapshot do retrato |
| 2 | config (`COQUEIRO.naPraia`), arvores (geração na areia, coco conhecido ao ganhar), jogo (`criarMundo`), exploracao, atalhos; `coqueiro.test.js` |
| 3 | expansao; `ilhas.test.js`, `ponte.test.js` |
| 4 | só verificação (e o conserto, se algo faltar) |

O motor de tarefas não muda. Nenhuma camada ganha módulo.

## Riscos
- **Retrato e ajudantes dos testes:** a sequência de sorteios muda. `casarAMoca` e `aterrarAteAConcha` já foram endurecidos no plano 12; se algum teste longo falhar pela sequência nova, corrigir o ajudante, não o jogo.
- **Coqueiros na praia e as rotas:** eles não colidem (`passavel`), e o teste de contornar a ilha com coqueiros na areia toda já existe.

## Decisões em aberto (com a recomendação)

1. **De onde vêm os coqueiros sem a Ilha das Sementes?** **Recomendado:** a praia da principal já nasce com uns 5 coqueiros, e o coco vira conhecido no primeiro coco ganho. Aparecem desde o começo e a praia fica bonita. Alternativas: coqueiros só na Concha, com os cocos como achado da primeira visita (o coco vira coisa de fim de jogo); ou as duas coisas.
2. **O baú do tesouro.** **Recomendado:** sai junto com a ilhota (e o recife), sem deixar código morto. Alternativa: o baú vai para a Ilha do Fogo, como prêmio da primeira chegada.
3. **A conquista "Explorador do arquipélago".** **Recomendado:** continua, valendo para as duas ilhas (Fogo e Concha).
