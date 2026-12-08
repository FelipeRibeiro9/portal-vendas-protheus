import { NovoPedido, Produto } from '../../core/models';

export interface LinhaPedido {
  produto: string;
  quantidade: number | null;
}

/** Soma o valor das linhas válidas usando o preço de tabela do produto. */
export function calcularTotal(linhas: LinhaPedido[], produtos: Produto[]): number {
  const preco = new Map(produtos.map((p) => [p.codigo, p.preco]));
  const total = linhas.reduce((soma, l) => soma + (preco.get(l.produto) ?? 0) * (l.quantidade ?? 0), 0);
  return Math.round(total * 100) / 100;
}

/** Valida e monta o corpo de POST /pedidos. Linhas repetidas do mesmo produto são somadas. */
export function montarPedido(clienteId: string, condicaoPagamento: string, linhas: LinhaPedido[]): NovoPedido {
  if (!clienteId) throw new Error('Selecione o cliente.');
  if (!condicaoPagamento) throw new Error('Selecione a condição de pagamento.');

  const porProduto = new Map<string, number>();
  for (const [i, l] of linhas.entries()) {
    if (!l.produto) throw new Error(`Item ${i + 1}: selecione o produto.`);
    if (!l.quantidade || l.quantidade <= 0 || !Number.isInteger(l.quantidade)) {
      throw new Error(`Item ${i + 1}: informe uma quantidade inteira maior que zero.`);
    }
    porProduto.set(l.produto, (porProduto.get(l.produto) ?? 0) + l.quantidade);
  }
  if (porProduto.size === 0) throw new Error('Adicione ao menos um item.');

  return {
    clienteId,
    condicaoPagamento,
    itens: [...porProduto].map(([produto, quantidade]) => ({ produto, quantidade })),
  };
}
