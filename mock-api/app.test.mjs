import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarEstado, rotear } from './app.mjs';

const P = '/api/portalvendas/v1';

test('lista clientes paginada com hasNext', () => {
  const { status, body } = rotear(criarEstado(), 'GET', `${P}/clientes?page=1&pageSize=5`);
  assert.equal(status, 200);
  assert.equal(body.items.length, 5);
  assert.equal(body.hasNext, true);
});

test('busca de cliente ignora acentos e caixa', () => {
  const { body } = rotear(criarEstado(), 'GET', `${P}/clientes?search=niterói`);
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].nomeFantasia, 'BOM PRECO');
});

test('lista de pedidos não traz itens e filtra por status', () => {
  const { body } = rotear(criarEstado(), 'GET', `${P}/pedidos?status=aberto&pageSize=100`);
  assert.ok(body.items.length > 0);
  assert.ok(body.items.every((p) => p.status === 'aberto' && !('itens' in p)));
});

test('cria pedido válido com número sequencial', () => {
  const estado = criarEstado();
  const { status, body } = rotear(estado, 'POST', `${P}/pedidos`, {
    clienteId: '000011-01', condicaoPagamento: '002', itens: [{ produto: 'PA0004', quantidade: 2 }],
  });
  assert.equal(status, 201);
  assert.equal(body.numero, '000065');
  assert.equal(body.total, 239.8);
  assert.equal(rotear(estado, 'GET', `${P}/pedidos/000065`).status, 200);
});

test('recusa cliente bloqueado e limite de crédito excedido', () => {
  const estado = criarEstado();
  const bloqueado = rotear(estado, 'POST', `${P}/pedidos`, { clienteId: '000007-01', condicaoPagamento: '001', itens: [{ produto: 'PA0004', quantidade: 1 }] });
  assert.equal(bloqueado.body.code, 'CLIENTE_BLOQUEADO');

  const limite = rotear(estado, 'POST', `${P}/pedidos`, { clienteId: '000008-01', condicaoPagamento: '001', itens: [{ produto: 'PA0001', quantidade: 10 }] });
  assert.equal(limite.status, 422);
  assert.equal(limite.body.code, 'LIMITE_CREDITO');
});

test('dashboard soma por status igual ao total', () => {
  const { body } = rotear(criarEstado(), 'GET', `${P}/dashboard`);
  const soma = body.porStatus.reduce((s, x) => s + x.quantidade, 0);
  assert.equal(soma, body.totalPedidos);
  assert.ok(body.faturamentoPorMes.length > 0);
});
