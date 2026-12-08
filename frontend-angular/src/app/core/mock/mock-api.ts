import { ApiErro, Cliente, ListaPaginada, NovoPedido, Pedido, Produto, ResumoDashboard, StatusPedido } from '../models/models';
import { arredondar, totalItem, validarPedido } from '../../shared/pedido-regras';
import { CLIENTES_MOCK, PEDIDOS_MOCK, PRODUTOS_MOCK } from './mock-dados';

export interface RespostaMock<T = unknown> {
  status: number;
  body: T | ApiErro;
}

/**
 * Back-end em memória com as MESMAS regras da API TLPP
 * (PedidoService + PedidoValidator): validação, cliente bloqueado,
 * produto bloqueado, saldo de estoque e cancelamento só se não faturado.
 */
export class MockApi {
  private clientes: Cliente[];
  private produtos: Produto[];
  private pedidos: Pedido[];

  constructor(clientes = CLIENTES_MOCK, produtos = PRODUTOS_MOCK, pedidos = PEDIDOS_MOCK) {
    this.clientes = structuredClone(clientes);
    this.produtos = structuredClone(produtos);
    this.pedidos = structuredClone(pedidos);
  }

  listarClientes(search = '', page = 1, pageSize = 20): ListaPaginada<Cliente> {
    const termo = search.trim().toUpperCase();
    const filtrados = this.clientes.filter(
      (c) => !termo || c.codigo.includes(termo) || c.nome.includes(termo) || c.nomeFantasia.toUpperCase().includes(termo) || c.cnpjCpf.includes(termo),
    );
    return this.paginar(filtrados, page, pageSize);
  }

  listarProdutos(search = '', page = 1, pageSize = 20): ListaPaginada<Produto> {
    const termo = search.trim().toUpperCase();
    const filtrados = this.produtos.filter((p) => !termo || p.codigo.includes(termo) || p.descricao.includes(termo));
    return this.paginar(filtrados, page, pageSize);
  }

  listarPedidos(status = '', cliente = '', page = 1, pageSize = 20): ListaPaginada<Omit<Pedido, 'itens' | 'notaFiscal'>> {
    const filtrados = this.pedidos
      .filter((p) => (!status || p.status === status) && (!cliente || p.cliente === cliente))
      .map(({ itens, notaFiscal, ...resumo }) => resumo);
    return this.paginar(filtrados, page, pageSize);
  }

  buscarPedido(numero: string): RespostaMock<Pedido> {
    const pedido = this.pedidos.find((p) => p.numero === numero);
    return pedido ? { status: 200, body: structuredClone(pedido) } : this.erro(404, 'PEDIDO_NAO_ENCONTRADO', 'Pedido não encontrado.', numero);
  }

  criarPedido(novo: NovoPedido): RespostaMock<Pedido> {
    const erros = validarPedido(novo);
    if (erros.length) {
      return this.erro(400, 'PEDIDO_INVALIDO', 'Pedido inválido.', erros.join('\n'));
    }

    const cliente = this.clientes.find((c) => c.codigo === novo.cliente && c.loja === novo.loja);
    if (!cliente || cliente.bloqueado) {
      return this.erro(422, 'CLIENTE_INVALIDO', 'Cliente não encontrado ou bloqueado.', `${novo.cliente}/${novo.loja}`);
    }

    const errosEstoque: string[] = [];
    novo.itens.forEach((item, i) => {
      const produto = this.produtos.find((p) => p.codigo === item.produto);
      if (!produto) {
        errosEstoque.push(`Item ${i + 1}: produto ${item.produto} não cadastrado.`);
      } else if (produto.bloqueado) {
        errosEstoque.push(`Item ${i + 1}: produto ${item.produto} bloqueado.`);
      } else if (produto.saldoDisponivel < item.quantidade) {
        errosEstoque.push(`Item ${i + 1}: ${produto.descricao} tem só ${produto.saldoDisponivel} disponível.`);
      }
    });
    if (errosEstoque.length) {
      return this.erro(422, 'ESTOQUE_INSUFICIENTE', 'Não há estoque para todos os itens.', errosEstoque.join('\n'));
    }

    const numero = String(Math.max(0, ...this.pedidos.map((p) => Number(p.numero))) + 1).padStart(6, '0');
    const itens = novo.itens.map((item, i) => {
      const produto = this.produtos.find((p) => p.codigo === item.produto)!;
      produto.saldoDisponivel -= item.quantidade; // reserva de estoque
      return {
        item: String(i + 1).padStart(2, '0'),
        produto: item.produto,
        descricao: produto.descricao,
        quantidade: item.quantidade,
        precoUnitario: item.precoUnitario,
        total: totalItem(item),
        tes: '501',
      };
    });

    const pedido: Pedido = {
      numero,
      emissao: new Date().toISOString().slice(0, 10) + 'T00:00:00',
      cliente: cliente.codigo,
      loja: cliente.loja,
      nomeCliente: cliente.nome,
      condicaoPagamento: novo.condicaoPagamento,
      status: 'aberto',
      notaFiscal: '',
      itens,
      total: arredondar(itens.reduce((s, i) => s + i.total, 0)),
    };
    this.pedidos.unshift(pedido);
    return { status: 201, body: structuredClone(pedido) };
  }

  cancelarPedido(numero: string): RespostaMock<{ numero: string; cancelado: boolean }> {
    const pedido = this.pedidos.find((p) => p.numero === numero);
    if (!pedido) {
      return this.erro(404, 'PEDIDO_NAO_ENCONTRADO', `Pedido ${numero} não encontrado.`);
    }
    if (pedido.status === 'faturado') {
      return this.erro(409, 'PEDIDO_FATURADO', 'Pedido já faturado não pode ser cancelado.', `Nota fiscal ${pedido.notaFiscal}`);
    }
    pedido.itens.forEach((item) => {
      const produto = this.produtos.find((p) => p.codigo === item.produto);
      if (produto) produto.saldoDisponivel += item.quantidade; // devolve a reserva
    });
    this.pedidos = this.pedidos.filter((p) => p.numero !== numero);
    return { status: 200, body: { numero, cancelado: true } };
  }

  resumo(hoje = new Date()): ResumoDashboard {
    const competencia = `${hoje.getFullYear()}${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    const doMes = this.pedidos.filter((p) => p.emissao.slice(0, 7).replace('-', '') === competencia);
    const pedidosPorStatus: Record<StatusPedido, number> = { aberto: 0, liberado: 0, bloqueado: 0, faturado: 0 };
    doMes.forEach((p) => pedidosPorStatus[p.status]++);
    return {
      competencia,
      pedidosNoMes: doMes.length,
      faturadoNoMes: arredondar(doMes.filter((p) => p.status === 'faturado').reduce((s, p) => s + p.total, 0)),
      pedidosPorStatus,
    };
  }

  private paginar<T>(lista: T[], page: number, pageSize: number): ListaPaginada<T> {
    const tamanho = Math.min(100, Math.max(1, pageSize));
    const inicio = (Math.max(1, page) - 1) * tamanho;
    return { items: lista.slice(inicio, inicio + tamanho), hasNext: inicio + tamanho < lista.length };
  }

  private erro(status: number, code: string, message: string, detailedMessage = ''): RespostaMock<never> {
    return { status, body: { code, message, detailedMessage } };
  }
}
