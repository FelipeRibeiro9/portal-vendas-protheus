# Portal de Vendas · Protheus

![CI](https://github.com/FelipeRibeiro9/portal-vendas-protheus/actions/workflows/ci.yml/badge.svg)

Portal web para a equipe comercial consultar clientes, acompanhar pedidos de venda e incluir novos pedidos no **TOTVS Protheus**, sem abrir o SmartClient.

- **Back-end:** API REST em **TLPP** (TL++) publicada no AppServer do Protheus, lendo SA1, SB1, SE4, SC5 e SC6 e incluindo pedidos pela rotina padrão **MATA410** (ExecAuto).
- **Front-end:** **Angular 22** com **PO UI**, a biblioteca de componentes da TOTVS.
- **API simulada:** servidor Node com o mesmo contrato, para rodar e demonstrar o front-end sem um ambiente Protheus.

![Visão geral](docs/telas/dashboard.png)

| Pedidos de venda | Novo pedido |
| --- | --- |
| ![Pedidos](docs/telas/pedidos.png) | ![Novo pedido](docs/telas/pedidos-novo.png) |

## Arquitetura

```
Angular + PO UI  ──HTTP/JSON──►  TLPP REST (AppServer)  ──►  Banco do Protheus (SA1, SB1, SE4, SC5, SC6)
  frontend/                       tlpp/src/api                     │
                                  tlpp/src/service  ── MATA410 ────┘  (inclusão via ExecAuto)
                                  tlpp/src/util

mock-api/  ── mesmo contrato, dados fictícios, para desenvolvimento e demonstração
```

```
tlpp/
├── src/api/PortalVendasApi.tlpp        Endpoints (@Get/@Post), só leitura da requisição e resposta
├── src/service/ClienteService.tlpp     Clientes, produtos e condições de pagamento
├── src/service/PedidoService.tlpp      Pedidos, inclusão via MATA410, dashboard
├── src/util/                           Paginação, resposta padrão TOTVS, regra de status
├── test/PortalVendasTest.tlpp          Testes unitários com PROBAT
└── config/appserver.ini.exemplo        Publicação do REST no AppServer
frontend/src/app/
├── core/                               Modelos, serviço HTTP, formatação, tratamento de erro
└── pages/                              Dashboard, Clientes, Pedidos (com detalhe), Novo pedido
mock-api/                               API simulada em Node (sem dependências) + testes
docs/api.md                             Contrato completo da API
```

## Destaques técnicos

**TLPP / Protheus**
- Classes com `namespace`, tipagem e anotações REST (`@Get`, `@Post`) do TLPP.
- Queries com `FWExecStatement` e parâmetros (`?`), sem concatenar texto do usuário (proteção contra SQL injection), filtrando `D_E_L_E_T_` e `xFilial`.
- Paginação no padrão do Guia de API TOTVS (`items` + `hasNext`) feita no AppServer, compatível com SQL Server, Oracle e PostgreSQL.
- Inclusão de pedido pela **MATA410 via ExecAuto** dentro de transação, respeitando validações, gatilhos e pontos de entrada. Erros do ExecAuto voltam ao front com o log do `GetAutoGRLog()`.
- Validações de negócio antes do ExecAuto: cliente bloqueado (`A1_MSBLQL`) e limite de crédito (`A1_LC`) contra pedidos não faturados.
- Respostas de erro padronizadas (`code`, `message`, `detailedMessage`) e códigos HTTP corretos (400, 404, 422).
- Testes unitários com **PROBAT** para as regras que não dependem de banco.

**Angular / PO UI**
- Componentes standalone, `signals`, rotas com lazy loading.
- PO UI: `po-page-list` com busca, `po-table` com "carregar mais", rótulos de status, `po-modal` de detalhe, `po-chart`, `po-widget`, `po-combo`, notificações.
- Serviço HTTP único que converte o erro padrão TOTVS em mensagem para o usuário.
- Regra do carrinho isolada em funções puras (`carrinho.ts`) e testada.
- 13 testes com Vitest (serviço HTTP com `HttpTestingController`, formatação e carrinho).

## Como rodar sem Protheus (API simulada)

Pré-requisito: Node.js 20+.

```bash
git clone https://github.com/FelipeRibeiro9/portal-vendas-protheus.git
cd portal-vendas-protheus

# terminal 1: API simulada em http://localhost:3000
cd mock-api && npm start

# terminal 2: front-end em http://localhost:4200
cd frontend && npm install && npm start
```

## Como rodar com Protheus

1. Compile a pasta `tlpp/src` no RPO pelo **TDS (TOTVS Developer Studio for VSCode)**.
2. Publique o REST no AppServer usando `tlpp/config/appserver.ini.exemplo` como base e reinicie o serviço.
3. Opcional: crie o parâmetro `MV_XPVTES` com a TES de saída a usar nos pedidos (padrão `501`).
4. No front-end, rode `npm run start:protheus`. O proxy encaminha `/api` para `http://localhost:8181/rest/api`.

Use sempre um ambiente de **desenvolvimento ou homologação**. A rota `POST /pedidos` grava pedidos de verdade.

## Testes

```bash
cd frontend && npm test     # 13 testes (Vitest)
cd mock-api && npm test     # 6 testes (node --test)
```

Testes TLPP: no TDS, clique com o botão direito em `tlpp/test` e execute com PROBAT.

O CI (GitHub Actions) roda os testes e o build do front-end e os testes da API simulada a cada push. O código TLPP não é compilado no CI, porque depende de um AppServer e de um RPO do Protheus.

## Contrato da API

Ver [docs/api.md](docs/api.md).
