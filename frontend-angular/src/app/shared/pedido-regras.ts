import { NovoItemPedido, NovoPedido, StatusPedido } from '../core/models/models';

/**
 * Regras puras do pedido de venda, espelho da classe TLPP
 * portal.vendas.model.PedidoValidator. O formulário usa para avisar o
 * usuário antes de enviar; o Protheus valida de novo no servidor.
 */
export function validarPedido(pedido: NovoPedido): string[] {
  const erros: string[] = [];

  if (!pedido.cliente || !pedido.loja) {
    erros.push('Informe o cliente e a loja.');
  }
  if (!pedido.condicaoPagamento) {
    erros.push('Informe a condição de pagamento.');
  }
  if (!pedido.itens?.length) {
    erros.push('O pedido precisa ter pelo menos um item.');
    return erros;
  }

  const vistos = new Set<string>();
  pedido.itens.forEach((item, i) => {
    const linha = `Item ${i + 1}: `;
    if (!item.produto) {
      erros.push(linha + 'informe o produto.');
    }
    if (!(item.quantidade > 0)) {
      erros.push(linha + 'a quantidade deve ser maior que zero.');
    }
    if (!(item.precoUnitario > 0)) {
      erros.push(linha + 'o preço unitário deve ser maior que zero.');
    }
    if (item.produto) {
      if (vistos.has(item.produto)) {
        erros.push(`${linha}produto ${item.produto} repetido. Some as quantidades em uma linha só.`);
      }
      vistos.add(item.produto);
    }
  });

  return erros;
}

/** Arredonda em centavos evitando o erro de ponto flutuante (ex.: 1.005). */
export function arredondar(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/** Total da linha, arredondado em centavos (regra do C6_VALOR). */
export function totalItem(item: Pick<NovoItemPedido, 'quantidade' | 'precoUnitario'>): number {
  return arredondar((item.quantidade || 0) * (item.precoUnitario || 0));
}

/** Soma das linhas já arredondadas. */
export function totalPedido(itens: Pick<NovoItemPedido, 'quantidade' | 'precoUnitario'>[]): number {
  return arredondar(itens.reduce((soma, item) => soma + totalItem(item), 0));
}

/** Rótulo e cor de cada status, usados nas tabelas e no gráfico. */
export const STATUS_PEDIDO: Record<StatusPedido, { label: string; cor: string }> = {
  aberto: { label: 'Em aberto', cor: 'color-01' },
  liberado: { label: 'Liberado', cor: 'color-08' },
  bloqueado: { label: 'Bloqueado', cor: 'color-07' },
  faturado: { label: 'Faturado', cor: 'color-11' },
};

/** Só pedidos não faturados podem ser cancelados. */
export function podeCancelar(status: StatusPedido): boolean {
  return status !== 'faturado';
}
