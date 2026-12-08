# Contrato da API

Base: `/api/portalvendas/v1`. Implementada em TLPP (`tlpp/src/api/PortalVendasApi.tlpp`) e simulada em Node (`mock-api/`) com o mesmo contrato.

Listas seguem o Guia de API TOTVS: `{ "items": [...], "hasNext": true }`, com `page` (padrão 1) e `pageSize` (padrão 10, máximo 100).
Erros seguem o mesmo guia: `{ "code": "LIMITE_CREDITO", "message": "...", "detailedMessage": "..." }`.

| Método | Rota | Tabelas | Descrição |
| --- | --- | --- | --- |
| GET | `/clientes?search=` | SA1 | Lista clientes. Busca por nome, fantasia, CNPJ, código ou cidade |
| GET | `/clientes/{codigo-loja}` | SA1 | Detalhe do cliente |
| GET | `/produtos?search=` | SB1 | Produtos ativos com preço de venda (`B1_PRV1`) |
| GET | `/condicoes-pagamento` | SE4 | Condições de pagamento ativas |
| GET | `/pedidos?status=&clienteId=&search=` | SC5, SC6, SA1 | Pedidos de venda com total. `status`: `aberto`, `liberado` ou `faturado` |
| GET | `/pedidos/{numero}` | SC5, SC6, SB1 | Pedido com itens |
| POST | `/pedidos` | MATA410 | Inclui pedido pela rotina padrão (ExecAuto) |
| GET | `/dashboard` | SC5, SC6, SA1 | Totais, pedidos por status, maiores clientes e faturamento dos últimos 6 meses |

## Regra de status

| Status | Condição na SC5 |
| --- | --- |
| `faturado` | `C5_NOTA` preenchido |
| `liberado` | `C5_NOTA` vazio e `C5_LIBEROK` preenchido |
| `aberto` | `C5_NOTA` e `C5_LIBEROK` vazios |

## POST /pedidos

```json
{
  "clienteId": "000001-01",
  "condicaoPagamento": "001",
  "itens": [
    { "produto": "PA0001", "quantidade": 2 },
    { "produto": "PA0004", "quantidade": 5, "precoUnitario": 109.9 }
  ]
}
```

Sem `precoUnitario`, usa o preço de venda do produto. A TES vem do parâmetro `MV_XPVTES` (padrão `501`).

| HTTP | code | Quando |
| --- | --- | --- |
| 201 | – | Pedido incluído. Retorna o pedido com itens |
| 400 | `JSON_INVALIDO` | Corpo não é JSON |
| 422 | `DADOS_INVALIDOS` | Falta cliente, condição ou itens, ou quantidade inválida |
| 422 | `CLIENTE_BLOQUEADO` | `A1_MSBLQL = '1'` |
| 422 | `LIMITE_CREDITO` | Pedidos não faturados + este pedido ultrapassam `A1_LC` |
| 422 | `ERRO_MATA410` | O ExecAuto recusou. `detailedMessage` traz o log do `GetAutoGRLog()` |
