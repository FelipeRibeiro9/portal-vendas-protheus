import { NovoPedido } from '../core/models/models';
import { arredondar, podeCancelar, totalItem, totalPedido, validarPedido } from './pedido-regras';

function pedidoValido(): NovoPedido {
  return {
    cliente: '000001',
    loja: '01',
    condicaoPagamento: '001',
    itens: [{ produto: 'PA0001', quantidade: 2, precoUnitario: 150.9 }],
  };
}

describe('pedido-regras', () => {
  describe('validarPedido', () => {
    it('aceita um pedido válido', () => {
      expect(validarPedido(pedidoValido())).toEqual([]);
    });

    it('exige pelo menos um item', () => {
      expect(validarPedido({ ...pedidoValido(), itens: [] })).toEqual(['O pedido precisa ter pelo menos um item.']);
    });

    it('exige cliente, loja e condição de pagamento', () => {
      const erros = validarPedido({ ...pedidoValido(), cliente: '', condicaoPagamento: '' });
      expect(erros).toEqual(['Informe o cliente e a loja.', 'Informe a condição de pagamento.']);
    });

    it('rejeita quantidade e preço que não são positivos, indicando a linha', () => {
      const erros = validarPedido({
        ...pedidoValido(),
        itens: [
          { produto: 'PA0001', quantidade: 0, precoUnitario: 10 },
          { produto: 'PA0002', quantidade: 1, precoUnitario: -5 },
        ],
      });
      expect(erros).toEqual(['Item 1: a quantidade deve ser maior que zero.', 'Item 2: o preço unitário deve ser maior que zero.']);
    });

    it('rejeita o mesmo produto em duas linhas', () => {
      const erros = validarPedido({
        ...pedidoValido(),
        itens: [
          { produto: 'PA0001', quantidade: 1, precoUnitario: 10 },
          { produto: 'PA0001', quantidade: 3, precoUnitario: 10 },
        ],
      });
      expect(erros).toHaveLength(1);
      expect(erros[0]).toContain('repetido');
    });
  });

  describe('totais', () => {
    it('arredonda em centavos sem erro de ponto flutuante', () => {
      expect(arredondar(1.005)).toBe(1.01);
      expect(arredondar(0.1 + 0.2)).toBe(0.3);
    });

    it('calcula o total da linha e do pedido com linhas arredondadas', () => {
      expect(totalItem({ quantidade: 2.5, precoUnitario: 10.333 })).toBe(25.83);
      expect(totalPedido([
        { quantidade: 3, precoUnitario: 19.99 },
        { quantidade: 2.5, precoUnitario: 10.333 },
      ])).toBe(85.8);
    });
  });

  it('só permite cancelar pedido não faturado', () => {
    expect(podeCancelar('aberto')).toBe(true);
    expect(podeCancelar('bloqueado')).toBe(true);
    expect(podeCancelar('faturado')).toBe(false);
  });
});
