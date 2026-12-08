/** Lista paginada no padrão do Guia de API TOTVS. */
export interface ListaPaginada<T> {
  items: T[];
  hasNext: boolean;
}

/** Erro no padrão do Guia de API TOTVS. */
export interface ApiErro {
  code: string;
  message: string;
  detailedMessage?: string;
}

export interface Cliente {
  codigo: string;
  loja: string;
  nome: string;
  nomeFantasia: string;
  cnpjCpf: string;
  cidade: string;
  uf: string;
  email: string;
  bloqueado: boolean;
}

export interface Produto {
  codigo: string;
  descricao: string;
  unidade: string;
  tipo: string;
  armazem: string;
  precoVenda: number;
  saldoDisponivel: number;
  bloqueado: boolean;
}

export type StatusPedido = 'aberto' | 'liberado' | 'bloqueado' | 'faturado';

export interface ItemPedido {
  item: string;
  produto: string;
  descricao: string;
  quantidade: number;
  precoUnitario: number;
  total: number;
  tes: string;
}

export interface PedidoResumo {
  numero: string;
  emissao: string;
  cliente: string;
  loja: string;
  nomeCliente: string;
  condicaoPagamento: string;
  status: StatusPedido;
  total: number;
}

export interface Pedido extends PedidoResumo {
  notaFiscal: string;
  itens: ItemPedido[];
}

export interface NovoItemPedido {
  produto: string;
  quantidade: number;
  precoUnitario: number;
}

export interface NovoPedido {
  cliente: string;
  loja: string;
  condicaoPagamento: string;
  itens: NovoItemPedido[];
}

export interface ResumoDashboard {
  competencia: string;
  pedidosNoMes: number;
  faturadoNoMes: number;
  pedidosPorStatus: Record<StatusPedido, number>;
}

export interface FiltroLista {
  search?: string;
  status?: StatusPedido | '';
  cliente?: string;
  page?: number;
  pageSize?: number;
}
