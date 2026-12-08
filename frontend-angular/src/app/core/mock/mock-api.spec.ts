import { ApiErro, NovoPedido, Pedido } from '../models/models';
import { MockApi } from './mock-api';

function novoPedido(itens: NovoPedido['itens']): NovoPedido {
  return { cliente: '000001', loja: '01', condicaoPagamento: '001', itens };
}

describe('MockApi (mesmas regras da API TLPP)', () => {
  let api: MockApi;

  beforeEach(() => {
    api = new MockApi();
  });

  it('pagina resultados no padrão items/hasNext', () => {
    const pagina1 = api.listarClientes('', 1, 3);
    const pagina3 = api.listarClientes('', 3, 3);
    expect(pagina1.items).toHaveLength(3);
    expect(pagina1.hasNext).toBe(true);
    expect(pagina3.hasNext).toBe(false);
  });

  it('busca clientes por nome sem diferenciar maiúsculas', () => {
    const resultado = api.listarClientes('tech');
    expect(resultado.items.map((c) => c.loja)).toEqual(['01', '02']);
  });

  it('filtra pedidos por status', () => {
    const faturados = api.listarPedidos('faturado');
    expect(faturados.items.length).toBeGreaterThan(0);
    expect(faturados.items.every((p) => p.status === 'faturado')).toBe(true);
  });

  it('cria o pedido, numera em sequência e reserva o estoque', () => {
    const saldoAntes = api.listarProdutos('PA0004').items[0].saldoDisponivel;

    const resposta = api.criarPedido(novoPedido([{ produto: 'PA0004', quantidade: 10, precoUnitario: 99.9 }]));
    const pedido = resposta.body as Pedido;

    expect(resposta.status).toBe(201);
    expect(pedido.numero).toBe('000109');
    expect(pedido.status).toBe('aberto');
    expect(pedido.total).toBe(999);
    expect(api.listarProdutos('PA0004').items[0].saldoDisponivel).toBe(saldoAntes - 10);
  });

  it('recusa pedido sem estoque suficiente', () => {
    const resposta = api.criarPedido(novoPedido([{ produto: 'PA0005', quantidade: 50, precoUnitario: 199.5 }]));
    expect(resposta.status).toBe(422);
    expect((resposta.body as ApiErro).code).toBe('ESTOQUE_INSUFICIENTE');
  });

  it('recusa cliente bloqueado', () => {
    const resposta = api.criarPedido({ ...novoPedido([{ produto: 'PA0004', quantidade: 1, precoUnitario: 99.9 }]), cliente: '000005' });
    expect(resposta.status).toBe(422);
    expect((resposta.body as ApiErro).code).toBe('CLIENTE_INVALIDO');
  });

  it('recusa produto bloqueado', () => {
    const resposta = api.criarPedido(novoPedido([{ produto: 'ME0003', quantidade: 1, precoUnitario: 249 }]));
    expect((resposta.body as ApiErro).detailedMessage).toContain('bloqueado');
  });

  it('devolve 400 com todos os erros de validação', () => {
    const resposta = api.criarPedido(novoPedido([]));
    expect(resposta.status).toBe(400);
    expect((resposta.body as ApiErro).code).toBe('PEDIDO_INVALIDO');
  });

  it('cancela pedido em aberto e devolve a reserva de estoque', () => {
    const saldoAntes = api.listarProdutos('PA0004').items[0].saldoDisponivel;
    const criado = api.criarPedido(novoPedido([{ produto: 'PA0004', quantidade: 5, precoUnitario: 99.9 }])).body as Pedido;

    expect(api.cancelarPedido(criado.numero).status).toBe(200);
    expect(api.buscarPedido(criado.numero).status).toBe(404);
    expect(api.listarProdutos('PA0004').items[0].saldoDisponivel).toBe(saldoAntes);
  });

  it('não cancela pedido faturado (409)', () => {
    const resposta = api.cancelarPedido('000105');
    expect(resposta.status).toBe(409);
    expect((resposta.body as ApiErro).code).toBe('PEDIDO_FATURADO');
  });

  it('resumo do mês soma só os faturados e conta por status', () => {
    const vazio = new MockApi([], [], []);
    expect(vazio.resumo()).toEqual({
      competencia: expect.any(String),
      pedidosNoMes: 0,
      faturadoNoMes: 0,
      pedidosPorStatus: { aberto: 0, liberado: 0, bloqueado: 0, faturado: 0 },
    });

    const resumo = api.resumo();
    const soma = Object.values(resumo.pedidosPorStatus).reduce((a, b) => a + b, 0);
    expect(soma).toBe(resumo.pedidosNoMes);
  });
});
