import { PoTableColumnLabel } from '@po-ui/ng-components';
import { StatusPedido } from './models';

export const STATUS_PEDIDO: Record<StatusPedido, { label: string; color: string }> = {
  aberto: { label: 'Em aberto', color: 'color-08' },
  liberado: { label: 'Liberado', color: 'color-01' },
  faturado: { label: 'Faturado', color: 'color-11' },
};

export const LABELS_STATUS: PoTableColumnLabel[] = (Object.keys(STATUS_PEDIDO) as StatusPedido[]).map((value) => ({
  value,
  ...STATUS_PEDIDO[value],
}));

const moedaBR = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = (valor: number): string => moedaBR.format(valor);

/** 12345678000190 -> 12.345.678/0001-90 */
export function formatarCnpj(cnpj: string): string {
  const d = (cnpj ?? '').replace(/\D/g, '');
  return d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : cnpj;
}

/** 2026-07 -> jul/26 */
export function rotuloMes(anoMes: string): string {
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const [ano, mes] = anoMes.split('-');
  return `${meses[Number(mes) - 1]}/${ano.slice(2)}`;
}
