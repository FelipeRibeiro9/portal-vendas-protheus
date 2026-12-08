import { formatarCnpj, moeda, rotuloMes, LABELS_STATUS } from './formatos';

describe('formatos', () => {
  it('formata CNPJ com máscara', () => {
    expect(formatarCnpj('12345678000190')).toBe('12.345.678/0001-90');
  });

  it('mantém CNPJ inválido como veio', () => {
    expect(formatarCnpj('123')).toBe('123');
  });

  it('formata moeda em real', () => {
    expect(moeda(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50');
  });

  it('gera rótulo curto de mês', () => {
    expect(rotuloMes('2026-07')).toBe('jul/26');
  });

  it('tem um rótulo para cada status do pedido', () => {
    expect(LABELS_STATUS.map((l) => l.value)).toEqual(['aberto', 'liberado', 'faturado']);
  });
});
