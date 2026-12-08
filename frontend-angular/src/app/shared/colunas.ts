import { PoTableColumn, PoTableColumnLabel } from '@po-ui/ng-components';
import { StatusPedido } from '../core/models/models';
import { STATUS_PEDIDO } from './pedido-regras';

/** Rótulos coloridos de status para as tabelas do PO UI. */
export const LABELS_STATUS: PoTableColumnLabel[] = (Object.keys(STATUS_PEDIDO) as StatusPedido[]).map((status) => ({
  value: status,
  label: STATUS_PEDIDO[status].label,
  color: STATUS_PEDIDO[status].cor,
}));

/** Colunas da lista de pedidos, reaproveitadas no painel e na tela de pedidos. */
export const COLUNAS_PEDIDO: PoTableColumn[] = [
  { property: 'numero', label: 'Pedido', width: '10%' },
  { property: 'emissao', label: 'Emissão', type: 'date', width: '12%' },
  { property: 'nomeCliente', label: 'Cliente' },
  { property: 'status', label: 'Status', type: 'label', labels: LABELS_STATUS, width: '14%' },
  { property: 'total', label: 'Total', type: 'currency', format: 'BRL', width: '16%' },
];
