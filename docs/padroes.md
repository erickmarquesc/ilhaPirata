# Padrões do código

Regras que valem para todo o projeto. Um PR que foge delas precisa explicar o porquê.
Origem: [plano 13](planos/13-engine-em-camadas.md) (engine) e [plano 14](planos/14-componentes-compostos.md) (interface).

## 1. Duas metades: engine e interface

- **`src/game/` é a engine**: JavaScript puro, sem React, sem `window` e sem `document`. Roda inteira no Node (é assim que os testes rodam).
- **`src/components/` é a interface**: lê o estado com `useMundo()` e muda o jogo **só** chamando funções da engine. Nenhum componente altera `mundo` direto.
- A ponte é uma só: `notificar()`/`assinar()` em [mundo.js](../src/game/mundo.js) e o hook [useMundo.js](../src/hooks/useMundo.js).
- **Posição na cena: só o [coords.js](../src/components/cena/coords.js) conhece a origem** (o centro da ilha principal). Para a prop `position` do JSX, `paraCena(x, y, h)`; no `useFrame`, que roda a cada quadro, `posicionarNaCena(obj, x, y, h)` e `vetorNaCena(v, x, y, h)`, que escrevem no objeto sem criar array; da cena para o mundo, `doMundo(X, Z)`. O ESLint barra `ILHA` nos componentes (plano 15).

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
| 3. Regras de consulta | `chuva`, `pausas`, `estruturas`, `inventario`, `ui`, `cardumes`, `cabana`, `vulcao` | Perguntas sobre o estado ("está chovendo?", "cabe no estoque?") e estado da interface. |
| 4. Motor de tarefas | `tarefas` | Inicia, executa e conclui tarefas. Não conhece nenhuma tarefa específica. |
| 5. Domínio | `arvores`, `animais`, `trigo`, `montes`, `fogueira`, `jangada`, `viagens`, `erupcao`, `expansao`, `obras`, `oferenda`, `canhoes`, `familia`, `moca`, `exploracao`, `atalhos` | Cada assunto do jogo, com as **suas** tarefas. Podem importar uns aos outros, sem ciclo. `atalhos` junta o modo dev (`dev`) com as regras do domínio para o painel dev. |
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

## 6. Interface: componentes compostos e a pasta `ui/`

Origem: [plano 14](planos/14-componentes-compostos.md).

### O que é um componente composto

Um componente pai e as suas **partes**, usadas juntas:

```jsx
<Painel onFechar={fecharPainel}>
  <Painel.Cabecalho>
    <Painel.Titulo>🔥 Fogueira</Painel.Titulo>
    <Painel.Fechar />
  </Painel.Cabecalho>
  <Painel.Texto>...</Painel.Texto>
</Painel>
```

O pai cuida da caixa e do estado comum. Quem usa escolhe quais partes entram, em que ordem e com que conteúdo.

**Quando usar:** quando o componente tem partes que quem usa arranja (painel, moldura, botão, carta, inventário).
**Quando não usar:** para algo de estrutura fixa, que só muda o conteúdo. Aí bastam props: `<Custo custo={...} />`, `<Flamula icone rotulo detalhe />`.

### O molde

Todo compound segue este molde, num arquivo só:

```jsx
import { createContext, useContext } from 'react';

// Carta de madeira com aro de ouro.          ← 1. comentário com o uso, no topo
//
// <Carta estado="disponivel" onClick={...}>
//   <Carta.Fita>Construir!</Carta.Fita>
//   <Carta.Nome>Cabana</Carta.Nome>
// </Carta>
const CartaContext = createContext(null);       // ← 2. começa em null

function useCarta(parte) {                      // ← 3. lê o Context com erro claro
  const contexto = useContext(CartaContext);
  if (!contexto) throw new Error(`<Carta.${parte}> precisa ficar dentro de <Carta>`);
  return contexto;
}

function Carta({ estado = 'apagada', children, ...props }) {
  return (
    <CartaContext.Provider value={{ estado }}>
      <button {...props}>{children}</button>
    </CartaContext.Provider>
  );
}

function Nome({ children }) {
  const { estado } = useCarta('Nome');
  return <span className={estado === 'ativa' ? 'texto-gravado' : 'texto-ouro'}>{children}</span>;
}

Carta.Nome = Nome;                              // ← 4. partes penduradas no pai
export default Carta;                           // ← 5. só o pai é exportado
```

### Regras

1. **Um compound por arquivo.** As partes são funções do mesmo arquivo, penduradas no pai (`Pai.Parte = Parte`) logo antes do `export default`. Partes não são exportadas soltas.
2. **O comentário do topo mostra o uso em JSX.** É a documentação da API. Mudou a API, muda o comentário.
3. **Partes têm nome de substantivo, em português**, pelo que são na tela. Mesmo papel, mesmo nome em todo compound: `Cabecalho`, `Titulo`, `Corpo`, `Texto`, `Acoes`, `Fechar`, `Rodape`.
4. **Estado comum vai em Context**, e não repetido como prop em cada parte. Exemplos: o `onFechar` e a `variante` do Painel, o `estado` da Carta. Sem estado comum, sem Context: partes simples bastam (`Moldura`, `Botao`, `Hud`).
5. **Context começa em `null`, e cada parte lê por `usePai('Parte')`**, que dá erro se a parte estiver fora do pai. Parte fora do pai é bug e não pode sumir em silêncio.
6. **Encaixe por parte, nunca por tipo.** O pai não procura filhos com `filho.type === Parte` nem os reordena. Se algo precisa ficar em outro lugar da caixa, vira uma parte que se posiciona sozinha (ex.: `Inventario.Corpo` e `Inventario.Rodape`).
7. **Variante é prop do pai**, lida pelas partes no Context (`<Painel variante="moldura">`). Nada de propriedade pendurada no conteúdo (como `PainelTotem.moldura = true`) para o pai adivinhar.
8. **Montagem com o jogo fica separada da peça.** O compound define as partes; quem monta com os dados do `mundo` é outro componente, no mesmo arquivo ou no de quem usa (`HudPadrao`, `FamiliaDoJogo`).

### A pasta `ui/` e o barrel

- **[`src/components/ui/`](../src/components/ui/) guarda as peças visuais reutilizáveis**: `Botao`, `Carta`, `Custo`, `Flamula`, `ListaCusto`, `Medalhao`, `Moldura`, `Painel`. Elas podem **ler** o mundo (o `Custo` pinta de vermelho o que falta), mas não chamam ações da engine: a ação chega por prop (`onClick`).
- **Uma peça vai para a `ui/` quando aparece em dois lugares ou mais.** Com um uso só, ela fica no arquivo de quem usa.
- **De fora da `ui/`, importe sempre pelo barrel:**

  ```js
  import { Botao, Custo, Painel } from '../ui/index.js';
  ```

  O ESLint (`no-restricted-imports`) dá erro em `../ui/Botao.jsx`.
- **Dentro da `ui/`, importe pelo arquivo** (`./Moldura.jsx`), nunca pelo `index.js`: senão o barrel importa a peça, que importa o barrel, e isso é um ciclo. O ESLint também barra.
- **O [`index.js`](../src/components/ui/index.js) só reexporta componentes**, em ordem alfabética: `export { default as Painel } from './Painel.jsx';`. Sem lógica e sem dados. Dado do jogo (nomes, ícones) fica no [config.js](../src/game/config.js) (`ICONES`, `NOMES_RECURSOS`).
- **Peça nova na `ui/`:** crie o arquivo seguindo o molde e acrescente uma linha no `index.js`.
- **Barrel só na `ui/`.** Não use barrel em `src/game/`: ele esconderia as camadas do [§3](#3-camadas-da-engine) e abriria ciclos. Também não use em pastas com um consumidor só (`paineis/`, `cena/`).

## 7. Escrita do código

- **Nomes em português**, com as palavras do jogo (`serrar`, `jangada`, `oferenda`). Ações são verbos (`cozinhar`, `realizarPedido`). Perguntas começam com `pode`, `tem`, `esta`/`está` ou são adjetivos (`adulta`, `chovendo`).
- **Números com sentido viram constante** com nome: em [config.js](../src/game/config.js) se forem regra do jogo (tempo, custo, quantidade), ou no topo do módulo se forem só daquele arquivo.
- **Tabela em vez de `if`/`switch` longo sobre um tipo** (`PAINEIS`, tarefas, `INTERACOES`): acrescentar um tipo é acrescentar uma linha.
- **O que um personagem faz vem da tabela de fases** (`FASES_DO_PERSONAGEM` em [agentes.js](../src/game/agentes.js)): pergunte `faz(a, 'serra')`, não `a.tipo === 'adulto' || ...`.
- **Funções curtas, que fazem uma coisa.** Se o comentário diz "primeiro... depois... por fim...", são três funções.
- Comentário explica o **porquê** e a regra do jogo, não o que a linha faz.
- Formatação é do Prettier (`npm run format`); não se discute no PR.

## 8. Testes

- `npm test` roda os testes de **unidade** (`*.test.js`), para o dia a dia. `npm run test:tudo` roda também os de **integração** (`*.lento.test.js`), e é o que o CI usa. `npm run test:cobertura` mede a cobertura da engine, só para consulta (não barra o CI).
- **Retrato** ([retrato.lento.test.js](../src/game/__tests__/retrato.lento.test.js)): grava como o mundo termina depois de 3 minutos de partida, com 3 sementes. **Uma refatoração não pode mudar o retrato.** Se uma mudança de regra mudar, confira o diff, atualize com `npm run test:tudo -- -u` e explique no PR o que mudou e por quê.
- Regra nova do jogo vem com teste de unidade da regra.

Como escrever um teste (plano 16):

1. **Um `it` por regra.** O nome é a regra em uma frase. Se o nome pede um "e", são dois testes. Vários `expect` no mesmo teste estão certos quando conferem a mesma regra.
2. **Montar, não jogar até chegar.** O teste começa no ponto que interessa, montado por ajudantes de [ajudantes.js](../src/game/__tests__/ajudantes.js) (`colocarConstrucao`, `povoarIlha`, `casarAMoca`...). Só se simula a regra testada.
3. **A menor peça que mostra a regra.** Se a regra é de um personagem, chame `executar(a, dt)` ou a função da regra. `passo()` roda o mundo inteiro e fica para regras que dependem do mundo.
4. **Tempo com saída e com limite.** Use `rodarAte(condicao, limite)` de `ajudantes.js`, nunca um `rodar()` local: ele para assim que a condição vale e devolve se ela valeu. O limite vem da config com uma folga com nome (`TEMPO_GRAVIDEZ + FOLGA`), nunca de um número solto.
5. **Pré-condição não é teste.** O que só garante que a montagem está certa vira `expect` dentro do teste ou do ajudante, não um `it` separado.
6. **Dois tipos de teste.** Os de **unidade** ficam em `*.test.js` e cada um leva menos de 1 s. Os de **integração**, que simulam partidas (simulação, retrato, determinismo, os "8 minutos" do vulcão), ficam em `*.lento.test.js`.
7. **Timeout não se aumenta para fazer passar.** Teste de unidade lento é sinal de que ele faz coisa demais. Timeout maior que o padrão só existe nos arquivos `*.lento.test.js`.
8. **Montagem cara compartilhada com cuidado.** `mundo` é um objeto só para o arquivo inteiro, então um `beforeAll` que monta o mundo para vários testes cria dependência de ordem. Prefira montar de novo e mais barato, ou testar menos sementes, a compartilhar estado entre testes.

## 9. Processo

1. **Plano primeiro**: toda mudança maior começa em `docs/planos/NN-nome.md` (problema, levantamento, solução, decisões, teste). Depois de pronto, o plano ganha a seção "Como ficou". Todo plano tem uma linha no [índice](planos/README.md), com o status atualizado.
2. Um branch por plano, commits pequenos que passam sozinhos, PR com merge commit.
3. O CI (lint, formatação, testes, build) tem que passar.
