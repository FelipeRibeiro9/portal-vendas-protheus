# Portal de Vendas · Protheus (TLPP + ADVPL + Angular)

[![CI](https://github.com/FelipeRibeiro9/portal-vendas-protheus/actions/workflows/ci.yml/badge.svg)](https://github.com/FelipeRibeiro9/portal-vendas-protheus/actions/workflows/ci.yml)

Portal web para a equipe comercial consultar clientes, estoque e **incluir pedidos de venda direto no TOTVS Protheus**.
O back-end é uma **API REST em TLPP** rodando no AppServer do Protheus, e o front-end é uma SPA em **Angular 22 com PO UI** (a biblioteca de componentes da própria TOTVS).

![Painel de vendas](docs/telas/02-painel.jpg)

## O que o projeto mostra

| Área | O que tem |
| --- | --- |
| **TLPP** | API REST com anotações (`@Get`, `@Post`, `@Delete`), namespaces, classes tipadas, camadas `api → service → repository → model`, injeção de dependência e testes **PROBAT** |
| **ADVPL** | Ponto de entrada **MT410TOK** (validação do pedido na MATA410) e relatório **TReport** com Embedded SQL (`BeginSql`) |
| **Protheus** | Leitura de SA1, SB1, SB2, SC5 e SC6 com `FWExecStatement` parametrizado, gravação por **ExecAuto da MATA410** com transação, `GetSxeNum`/`ConfirmSX8`, filial com `xFilial` |
| **Angular** | Standalone components, signals, lazy loading, interceptors funcionais, guard, `HttpClient` tipado, testes com Vitest |
| **PO UI** | `po-page-*`, `po-table` com paginação "carregar mais", `po-chart`, `po-widget`, `po-select`, notificações e diálogos |
| **Padrão TOTVS** | Respostas no formato do Guia de API TOTVS (`items`/`hasNext` e `code`/`message`/`detailedMessage`), header `tenantId` e OAuth2 do Protheus |

A **mesma regra de negócio** do pedido (`PedidoValidator`) é usada pela API REST e pelo ponto de entrada ADVPL, então o pedido digitado na tela padrão do Protheus e o pedido vindo do portal passam pelas mesmas validações.

## Telas

| Login | Pedidos |
| --- | --- |
| ![Login](docs/telas/01-login.jpg) | ![Pedidos](docs/telas/03-pedidos.jpg) |
| **Novo pedido** (preço e saldo automáticos) | **Pedido incluído** |
| ![Novo pedido](docs/telas/04-novo-pedido.jpg) | ![Pedido incluído](docs/telas/05-pedido-incluido.jpg) |

![Produtos e estoque](docs/telas/06-produtos-estoque.jpg)

## Arquitetura

```mermaid
flowchart LR
    subgraph Navegador
        A[Angular 22 + PO UI] -->|HTTP + Bearer + tenantId| I{useMock?}
        I -->|sim| M[MockApiInterceptor<br/>mesmas regras em memória]
    end
    I -->|não| R
    subgraph Protheus AppServer
        R[TLPP REST<br/>portal.vendas.api] --> S[PedidoService]
        S --> V[PedidoValidator]
        S --> RP[Repositórios]
        RP -->|FWExecStatement| DB[(SA1 · SB1 · SB2<br/>SC5 · SC6)]
        RP -->|MSExecAuto MATA410| DB
        PE[MT410TOK.prw<br/>ponto de entrada] --> V
    end
```

Mais detalhes em [docs/arquitetura.md](docs/arquitetura.md).

## Estrutura

```
portal-vendas-protheus/
├── backend-tlpp/
│   ├── src/
│   │   ├── api/            ClientesApi, ProdutosApi, PedidosApi (endpoints REST)
│   │   ├── service/        PedidoService (orquestra validação, estoque e gravação)
│   │   ├── repository/     ClienteRepository, ProdutoRepository, PedidoRepository
│   │   ├── model/          PedidoValidator (regras puras, sem banco)
│   │   └── util/           ApiResponse (padrão TOTVS), Paginacao
│   ├── advpl/              MT410TOK.prw (ponto de entrada), PVR001.prw (TReport)
│   ├── test/               Testes PROBAT
│   └── config/             appserver.ini.exemplo
├── frontend-angular/
│   └── src/app/
│       ├── core/           models, services, interceptors, guard, mock (modo demonstração)
│       ├── shared/         regras do pedido, colunas e paginação reaproveitáveis
│       ├── layout/         shell (menu + toolbar)
│       └── features/       login, dashboard, clientes, produtos, pedidos
└── docs/                   arquitetura e telas
```

## Endpoints da API TLPP

Base: `/api/portal-vendas/v1`

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/clientes?search=&page=&pageSize=` | Clientes da filial (SA1) |
| GET | `/clientes/:codigo/:loja` | Um cliente |
| GET | `/produtos?search=&page=&pageSize=` | Produtos PA/ME com preço e saldo disponível (SB1 + SB2) |
| GET | `/produtos/:codigo` | Um produto |
| GET | `/pedidos?status=&cliente=&page=&pageSize=` | Pedidos (SC5) com status calculado e total (SC6) |
| GET | `/pedidos/:numero` | Pedido com itens |
| POST | `/pedidos` | Inclui pedido via ExecAuto MATA410 |
| DELETE | `/pedidos/:numero` | Cancela (exclui) pedido não faturado |
| GET | `/dashboard/resumo` | Indicadores do mês |

Exemplo de inclusão:

```http
POST /api/portal-vendas/v1/pedidos
tenantId: 99,01
Authorization: Bearer <token>
Content-Type: application/json

{
  "cliente": "000001",
  "loja": "01",
  "condicaoPagamento": "001",
  "itens": [
    { "produto": "PA0001", "quantidade": 2, "precoUnitario": 3899.90 }
  ]
}
```

Respostas de erro seguem o Guia de API TOTVS:

| Status | `code` | Quando |
| --- | --- | --- |
| 400 | `PEDIDO_INVALIDO` / `JSON_INVALIDO` | Corpo inválido (todos os erros juntos em `detailedMessage`) |
| 404 | `PEDIDO_NAO_ENCONTRADO` | Pedido inexistente |
| 409 | `PEDIDO_FATURADO` | Cancelar pedido já faturado |
| 422 | `CLIENTE_INVALIDO` / `ESTOQUE_INSUFICIENTE` / `ERRO_PROTHEUS` | Regra de negócio ou recusa do ExecAuto |

## Como rodar

### Front-end (sem Protheus, modo demonstração)

Requisitos: Node.js 20+.

```bash
cd frontend-angular
npm install
npm start          # http://localhost:4200  (qualquer usuário e senha)
npm test           # testes unitários (Vitest)
npm run build      # build de produção
```

No modo demonstração, um interceptor responde as mesmas rotas da API TLPP em memória, com as mesmas regras (estoque, cliente bloqueado, cancelamento só de pedido não faturado).

### Com um Protheus de verdade

1. Compile no RPO (TDS / VS Code com a extensão TOTVS) os fontes de `backend-tlpp/src`, `backend-tlpp/advpl` e, se quiser rodar os testes, `backend-tlpp/test`.
2. Configure o servidor REST TLPP no `appserver.ini` (veja `backend-tlpp/config/appserver.ini.exemplo`) e reinicie o AppServer.
3. Opcional: crie o parâmetro `MV_XTESPV` (tipo C) com o TES de saída usado nos pedidos do portal. Sem ele, o padrão é `501`.
4. Ajuste `frontend-angular/src/environments/environment.protheus.ts` (URL do REST e `tenantId` empresa,filial) e rode:

```bash
npm run start:protheus
```

O login usa o OAuth2 padrão do Protheus (`/api/oauth2/v1/token`) com usuário e senha do sistema.

### Testes TLPP (PROBAT)

Os testes em `backend-tlpp/test` cobrem as regras puras (`PedidoValidator` e `Paginacao`) e não precisam de banco. Compile-os junto com o projeto e execute pelo PROBAT no AppServer (ou pela extensão TOTVS no VS Code).

## Decisões técnicas

- **Gravação só por ExecAuto**: o pedido passa pela MATA410, então TES, impostos, reserva de estoque e pontos de entrada do cliente continuam valendo. Nada é gravado direto na SC5/SC6.
- **Regra em um lugar só**: `PedidoValidator` é TLPP puro, testado com PROBAT e chamado tanto pela API quanto pelo `MT410TOK`.
- **SQL parametrizado**: `FWExecStatement` com `?` evita SQL injection nos filtros de busca.
- **Paginação portável**: feita no cursor, funciona igual em SQL Server, Oracle e PostgreSQL.
- **Front desacoplado do back**: o `PortalApiService` não sabe se fala com o Protheus ou com o modo demonstração. Quem decide é o interceptor registrado no `app.config.ts`.

## Autor

**Felipe Ribeiro** · [GitHub](https://github.com/FelipeRibeiro9)

Licença MIT.
