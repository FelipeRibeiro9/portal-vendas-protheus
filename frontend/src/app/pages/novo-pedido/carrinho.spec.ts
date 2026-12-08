import { Produto } from '../../core/models';
import { calcularTotal, montarPedido } from './carrinho';

const produtos: Produto[] = [
  { codigo: 'PA0001', descricao: 'NOTEBOOK', unidade: 'UN', preco: 4299 },
  { codigo: 'PA0004', descricao: 'MOUSE', unidade: 'UN', preco: 119.9 },
];

describe('carrinho do novo pedido', () => {
  it('calcula o total com preço de tabela', () => {
    expect(calcularTotal([{ produto: 'PA0001', quantidade: 1 }, { produto: 'PA0004', quantidade: 3 }], produtos)).toBe(4658.7);
  });

  it('ignora linhas sem produto ou quantidade no total', () => {
    expect(calcularTotal([{ produto: '', quantidade: 2 }, { produto: 'PA0004', quantidade: null }], produtos)).toBe(0);
  });

  it('monta o corpo da API somando produtos repetidos', () => {
    const pedido = montarPedido('000001-01', '002', [
      { produto: 'PA0004', quantidade: 1 },
      { produto: 'PA0004', quantidade: 2 },
      { produto: 'PA0001', quantidade: 1 },
    ]);
    expect(pedido).toEqual({
      clienteId: '000001-01',
      condicaoPagamento: '002',
      itens: [
        { produto: 'PA0004', quantidade: 3 },
        { produto: 'PA0001', quantidade: 1 },
      ],
    });
  });

  it('exige cliente, condição e quantidade inteira positiva', () => {
    expect(() => montarPedido('', '001', [{ produto: 'PA0001', quantidade: 1 }])).toThrow('Selecione o cliente.');
    expect(() => montarPedido('000001-01', '', [{ produto: 'PA0001', quantidade: 1 }])).toThrow('condição de pagamento');
    expect(() => montarPedido('000001-01', '001', [{ produto: 'PA0001', quantidade: 1.5 }])).toThrow('Item 1');
    expect(() => montarPedido('000001-01', '001', [])).toThrow('ao menos um item');
  });
});
