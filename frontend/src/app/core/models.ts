export type StatusPedido = 'aberto' | 'liberado' | 'faturado';

export interface PaginaApi<T> {
  items: T[];
  hasNext: boolean;
  total?: number;
}

export interface ErroApi {
  code: string;
  message: string;
  detailedMessage?: string;
}

export interface Cliente {
  id: string;
  codigo: string;
  loja: string;
  nome: string;
  nomeFantasia: string;
  cnpj: string;
  cidade: string;
  uf: string;
  email: string;
  limiteCredito: number;
  bloqueado: boolean;
}

export interface Produto {
  codigo: string;
  descricao: string;
  unidade: string;
  preco: number;
}

export interface CondicaoPagamento {
  codigo: string;
  descricao: string;
}

export interface ItemPedido {
  item: string;
  produto: string;
  descricao: string;
  quantidade: number;
  precoUnitario: number;
  valor: number;
}

export interface Pedido {
  numero: string;
  emissao: string;
  clienteId: string;
  clienteNome: string;
  condicaoPagamento: string;
  status: StatusPedido;
  total: number;
  itens?: ItemPedido[];
}

export interface NovoPedido {
  clienteId: string;
  condicaoPagamento: string;
  itens: { produto: string; quantidade: number; precoUnitario?: number }[];
}

export interface Dashboard {
  totalPedidos: number;
  valorTotal: number;
  ticketMedio: number;
  porStatus: { status: StatusPedido; quantidade: number; valor: number }[];
  topClientes: { clienteNome: string; valor: number }[];
  faturamentoPorMes: { mes: string; valor: number }[];
}

export interface FiltroPedidos {
  status?: StatusPedido | '';
  clienteId?: string;
  search?: string;
}
