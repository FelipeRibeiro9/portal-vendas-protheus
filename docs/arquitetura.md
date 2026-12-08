# Arquitetura

## Visão geral

O portal tem duas partes que conversam por HTTP:

- **backend-tlpp**: código TLPP e ADVPL compilado no RPO do Protheus. Publica a API REST no servidor HTTP do AppServer.
- **frontend-angular**: SPA em Angular 22 + PO UI. Pode ser servida por qualquer servidor web, inclusive pelo próprio AppServer (`RootPath` do `appserver.ini`).

## Back-end TLPP: camadas

```
api/          Recebe a requisição (oRest), lê query/path/body e devolve a resposta.
              Não tem regra de negócio.
service/      Orquestra o caso de uso: valida, consulta cliente/produto/estoque, grava.
              Devolve { statusHttp, json } para a camada api.
repository/   Única camada que acessa o banco: SQL parametrizado para leitura,
              ExecAuto MATA410 para gravação.
model/        Regras puras (sem banco nem interface). Testáveis com PROBAT.
util/         Padrão de resposta TOTVS e paginação.
advpl/        Fontes clássicos .prw: ponto de entrada e relatório.
```

`PedidoService` recebe os repositórios no construtor. Em produção usa os reais; em testes dá para passar dublês com os mesmos métodos.

## Fluxo de inclusão de pedido

```mermaid
sequenceDiagram
    participant UI as Angular (PO UI)
    participant API as PedidosApi (TLPP)
    participant SVC as PedidoService
    participant VAL as PedidoValidator
    participant REP as Repositórios
    participant P as MATA410 (ExecAuto)

    UI->>UI: validarPedido() (mesmas regras, feedback imediato)
    UI->>API: POST /pedidos (Bearer + tenantId)
    API->>SVC: criar(json)
    SVC->>VAL: validar(json)
    VAL-->>SVC: erros?  -> 400 PEDIDO_INVALIDO
    SVC->>REP: cliente existe e ativo?  -> 422 CLIENTE_INVALIDO
    SVC->>REP: produto ativo e com saldo?  -> 422 ESTOQUE_INSUFICIENTE
    SVC->>REP: incluir(json)
    REP->>P: MSExecAuto(MATA410, opção 3) em transação
    P->>P: MT410TOK (ponto de entrada) chama PedidoValidator
    P-->>REP: lMsErroAuto?  -> 422 ERRO_PROTHEUS (log do ExecAuto)
    REP-->>SVC: número do pedido
    SVC-->>API: 201 + pedido completo
    API-->>UI: 201
```

## Status do pedido

Calculado com a mesma legenda da tela padrão:

| Status | Regra |
| --- | --- |
| `faturado` | `C5_NOTA` preenchido |
| `bloqueado` | sem nota e `C5_BLQ` preenchido |
| `liberado` | sem nota, sem bloqueio e `C5_LIBEROK` preenchido |
| `aberto` | nenhum dos anteriores |

## Front-end Angular

```
core/models        Tipos da API (espelham o JSON do TLPP)
core/services      PortalApiService (HTTP) e AuthService (OAuth2 Protheus)
core/interceptors  auth (Bearer + tenantId), erro (notificação PO UI, 401 -> login),
                   mock-api (modo demonstração)
core/guards        authGuard
core/mock          MockApi: back-end em memória com as regras do PedidoService
shared             regras do pedido, colunas de tabela, estado de lista paginada
layout             Shell: po-toolbar + po-menu
features           Telas (carregadas sob demanda pelo router)
```

Os interceptors são registrados nesta ordem: `auth → erro → mock`. Com `useMock: false`, o `mock` não é registrado e as chamadas vão para o Protheus.

## Testes

| Onde | Ferramenta | O que cobre |
| --- | --- | --- |
| `backend-tlpp/test` | PROBAT (TLPP) | `PedidoValidator` e `Paginacao` |
| `frontend-angular/src/**/*.spec.ts` | Vitest (`ng test`) | regras do pedido, MockApi (regras de estoque, status e cancelamento), interceptors e `PortalApiService` |

O CI do GitHub Actions roda os testes e o build do front-end a cada push. Os testes TLPP precisam de um AppServer, então rodam no ambiente Protheus.
