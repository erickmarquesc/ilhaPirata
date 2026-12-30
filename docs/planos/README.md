# Planos

Cada mudança maior do jogo começa aqui, num arquivo `NN-nome.md` com o problema, o levantamento, a solução, as decisões e os testes. Depois de pronto, o plano ganha a seção "Como ficou", com o que saiu diferente do previsto. O status detalhado fica no topo de cada arquivo.

Os planos concluídos ficam guardados porque o código aponta para eles (comentários como "plano 12, fase 4") e porque explicam decisões que o código não mostra.

| # | Plano | Tema | Status |
|---|---|---|---|
| 1 | [Refatoração da física](01-refatoracao-fisica.md) | Engine | Concluído |
| 2 | [Preferência de recurso para filho adulto](02-preferencia-recurso-filho-adulto.md) | Jogabilidade | Concluído |
| 3 | [Fogueira sem travar e oferenda aos deuses](03-fogueira-sem-travar-e-oferenda.md) | Jogabilidade | Concluído |
| 4 | [Pausar a produção automática de recursos](04-pausar-producao-de-recursos.md) | Jogabilidade | Concluído (fase 2 descartada) |
| 5 | [Câmera volta ao Jones ao clicar](05-camera-livre-e-foco.md) | Interface | Concluído |
| 6 | [Pedido de chuva no Totem da Vida](06-pedido-de-chuva.md) | Jogabilidade | Concluído |
| 7 | [Cursor de machado nas árvores](07-cursor-machado.md) | Interface | Concluído |
| 8 | [Faixas do mar, mar profundo e cardumes grandes](08-faixas-do-mar.md) | Mundo | Concluído |
| 9 | [Testes automatizados da engine](09-testes-da-engine.md) | Qualidade | Concluído |
| 10 | [Gerador aleatório com semente](10-rng-com-semente.md) | Qualidade | Concluído |
| 11 | [ESLint, Prettier e CI](11-lint-e-ci.md) | Qualidade | Concluído |
| 12 | [Arquipélago: Ilha do Fogo e Ilha da Concha](12-arquipelago-vulcao-e-noras.md) | Mundo | Concluído (pendências fechadas nos planos 15, 16 e 18) |
| 13 | [Engine em camadas](13-engine-em-camadas.md) | Arquitetura | Concluído |
| 14 | [Componentes compostos e barrel da `ui/`](14-componentes-compostos.md) | Arquitetura | Concluído |
| 15 | [Posição na cena num lugar só](15-posicao-na-cena.md) | Arquitetura | Concluído |
| 16 | [Testes mais enxutos, mais rápidos e onde faltam](16-testes-rapidos-e-cobertura.md) | Qualidade | Concluído |
| 17 | [Colisão visível no modo dev](17-colisao-no-modo-dev.md) | Modo dev | Concluído (falta conferir o overlay no navegador) |
| 18 | [As pendências do plano 12](18-pendencias-do-plano-12.md) | Mundo | Concluído |
| 19 | [Só duas ilhas temáticas: a do Fogo e a da Concha](19-so-fogo-e-concha.md) | Mundo | Proposto |

Ao criar um plano novo, acrescente uma linha nesta tabela com o status "Em andamento" e atualize quando ele terminar.
