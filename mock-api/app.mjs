// Rotas do servidor simulado. Mesmo contrato da API TLPP (ver ../docs/api.md).
import { clientes, produtos, condicoesPagamento, gerarPedidos } from './dados.mjs';

export const PREFIXO = '/api/portalvendas/v1';

export function criarEstado() {
  return { pedidos: gerarPedidos() };
}

const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

function paginar(lista, query) {
  const page = Math.max(1, parseInt(query.get('page') ?? '1', 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(query.get('pageSize') ?? '10', 10) || 10));
  const inicio = (page - 1) * pageSize;
  return { items: lista.slice(inicio, inicio + pageSize), hasNext: inicio + pageSize < lista.length, total: lista.length };
}

const erro = (status, code, message, detailedMessage = '') => ({ status, body: { code, message, detailedMessage } });
const ok = (body, status = 200) => ({ status, body });

const resumo = ({ itens, ...p }) => p;

export function rotear(estado, metodo, url, corpo) {
  const { pathname, searchParams: q } = new URL(url, 'http://local');
  if (!pathname.startsWith(PREFIXO)) return erro(404, 'NOT_FOUND', 'Rota não encontrada.');
  const caminho = pathname.slice(PREFIXO.length) || '/';
  let m;

  if (metodo === 'GET' && caminho === '/clientes') {
    const termo = normalizar(q.get('search') ?? q.get('filter'));
    const lista = clientes.filter((c) => !termo || normalizar(`${c.codigo} ${c.nome} ${c.nomeFantasia} ${c.cnpj} ${c.cidade}`).includes(termo));
    return ok(paginar(lista, q));
  }
  if (metodo === 'GET' && (m = caminho.match(/^\/clientes\/([\w-]+)$/))) {
    const c = clientes.find((x) => x.id === m[1]);
    return c ? ok(c) : erro(404, 'CLIENTE_NAO_ENCONTRADO', `Cliente ${m[1]} não encontrado.`);
  }
  if (metodo === 'GET' && caminho === '/produtos') {
    const termo = normalizar(q.get('search') ?? q.get('filter'));
    return ok(paginar(produtos.filter((p) => !termo || normalizar(`${p.codigo} ${p.descricao}`).includes(termo)), q));
  }
  if (metodo === 'GET' && caminho === '/condicoes-pagamento') {
    return ok({ items: condicoesPagamento, hasNext: false, total: condicoesPagamento.length });
  }
  if (metodo === 'GET' && caminho === '/pedidos') {
    const status = q.get('status');
    const cliente = q.get('clienteId');
    const termo = normalizar(q.get('search'));
    const lista = estado.pedidos
      .filter((p) => (!status || p.status === status) && (!cliente || p.clienteId === cliente))
      .filter((p) => !termo || normalizar(`${p.numero} ${p.clienteNome}`).includes(termo))
      .map(resumo);
    return ok(paginar(lista, q));
  }
  if (metodo === 'GET' && (m = caminho.match(/^\/pedidos\/(\d{6})$/))) {
    const p = estado.pedidos.find((x) => x.numero === m[1]);
    return p ? ok(p) : erro(404, 'PEDIDO_NAO_ENCONTRADO', `Pedido ${m[1]} não encontrado.`);
  }
  if (metodo === 'POST' && caminho === '/pedidos') {
    return criarPedido(estado, corpo);
  }
  if (metodo === 'GET' && caminho === '/dashboard') {
    return ok(dashboard(estado.pedidos));
  }
  return erro(404, 'NOT_FOUND', 'Rota não encontrada.');
}

function criarPedido(estado, corpo) {
  const cliente = clientes.find((c) => c.id === corpo?.clienteId);
  if (!cliente) return erro(422, 'CLIENTE_INVALIDO', 'Informe um cliente válido.');
  if (cliente.bloqueado) return erro(422, 'CLIENTE_BLOQUEADO', `Cliente ${cliente.nome} está bloqueado para vendas.`);
  if (!condicoesPagamento.some((c) => c.codigo === corpo.condicaoPagamento)) {
    return erro(422, 'CONDICAO_INVALIDA', 'Informe uma condição de pagamento válida.');
  }
  if (!Array.isArray(corpo.itens) || corpo.itens.length === 0) return erro(422, 'SEM_ITENS', 'Informe ao menos um item.');

  const itens = [];
  for (const [i, it] of corpo.itens.entries()) {
    const p = produtos.find((x) => x.codigo === it.produto);
    if (!p) return erro(422, 'PRODUTO_INVALIDO', `Item ${i + 1}: produto ${it.produto} não encontrado.`);
    if (!(it.quantidade > 0)) return erro(422, 'QUANTIDADE_INVALIDA', `Item ${i + 1}: quantidade deve ser maior que zero.`);
    const preco = it.precoUnitario > 0 ? it.precoUnitario : p.preco;
    itens.push({ item: String(i + 1).padStart(2, '0'), produto: p.codigo, descricao: p.descricao, quantidade: it.quantidade, precoUnitario: preco, valor: Math.round(it.quantidade * preco * 100) / 100 });
  }

  const total = Math.round(itens.reduce((s, i) => s + i.valor, 0) * 100) / 100;
  const emAberto = estado.pedidos.filter((p) => p.clienteId === cliente.id && p.status !== 'faturado').reduce((s, p) => s + p.total, 0);
  if (emAberto + total > cliente.limiteCredito) {
    return erro(422, 'LIMITE_CREDITO', 'Limite de crédito excedido.', `Limite ${cliente.limiteCredito}, em aberto ${emAberto.toFixed(2)}, pedido ${total.toFixed(2)}.`);
  }

  const numero = String(Math.max(...estado.pedidos.map((p) => Number(p.numero))) + 1).padStart(6, '0');
  const pedido = { numero, emissao: new Date().toISOString().slice(0, 10), clienteId: cliente.id, clienteNome: cliente.nome, condicaoPagamento: corpo.condicaoPagamento, status: 'aberto', total, itens };
  estado.pedidos.unshift(pedido);
  return ok(pedido, 201);
}

export function dashboard(pedidos) {
  const soma = (l) => Math.round(l.reduce((s, p) => s + p.total, 0) * 100) / 100;
  const porStatus = ['aberto', 'liberado', 'faturado'].map((status) => {
    const l = pedidos.filter((p) => p.status === status);
    return { status, quantidade: l.length, valor: soma(l) };
  });
  const porCliente = new Map();
  for (const p of pedidos) porCliente.set(p.clienteNome, (porCliente.get(p.clienteNome) ?? 0) + p.total);
  const porMes = new Map();
  for (const p of pedidos.filter((x) => x.status === 'faturado')) porMes.set(p.emissao.slice(0, 7), (porMes.get(p.emissao.slice(0, 7)) ?? 0) + p.total);

  return {
    totalPedidos: pedidos.length,
    valorTotal: soma(pedidos),
    ticketMedio: pedidos.length ? Math.round((soma(pedidos) / pedidos.length) * 100) / 100 : 0,
    porStatus,
    topClientes: [...porCliente].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([clienteNome, valor]) => ({ clienteNome, valor: Math.round(valor * 100) / 100 })),
    faturamentoPorMes: [...porMes].sort().slice(-6).map(([mes, valor]) => ({ mes, valor: Math.round(valor * 100) / 100 })),
  };
}
