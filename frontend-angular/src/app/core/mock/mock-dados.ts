import { Cliente, Pedido, Produto } from '../models/models';

/** Dados fictícios usados no modo demonstração. */

export const CLIENTES_MOCK: Cliente[] = [
  { codigo: '000001', loja: '01', nome: 'MERCADO BOA COMPRA LTDA', nomeFantasia: 'Boa Compra', cnpjCpf: '12345678000190', cidade: 'Rio de Janeiro', uf: 'RJ', email: 'compras@boacompra.com.br', bloqueado: false },
  { codigo: '000002', loja: '01', nome: 'DISTRIBUIDORA SOL NASCENTE S/A', nomeFantasia: 'Sol Nascente', cnpjCpf: '23456789000101', cidade: 'Vassouras', uf: 'RJ', email: 'pedidos@solnascente.com.br', bloqueado: false },
  { codigo: '000003', loja: '01', nome: 'PAPELARIA CENTRAL EIRELI', nomeFantasia: 'Papelaria Central', cnpjCpf: '34567890000112', cidade: 'Volta Redonda', uf: 'RJ', email: 'contato@papelariacentral.com.br', bloqueado: false },
  { codigo: '000004', loja: '01', nome: 'TECH STORE INFORMATICA LTDA', nomeFantasia: 'Tech Store', cnpjCpf: '45678901000123', cidade: 'São Paulo', uf: 'SP', email: 'financeiro@techstore.com.br', bloqueado: false },
  { codigo: '000004', loja: '02', nome: 'TECH STORE INFORMATICA LTDA', nomeFantasia: 'Tech Store Filial', cnpjCpf: '45678901000204', cidade: 'Campinas', uf: 'SP', email: 'campinas@techstore.com.br', bloqueado: false },
  { codigo: '000005', loja: '01', nome: 'ESCRITORIO MODELO SERVICOS LTDA', nomeFantasia: 'Escritório Modelo', cnpjCpf: '56789012000134', cidade: 'Belo Horizonte', uf: 'MG', email: 'adm@escritoriomodelo.com.br', bloqueado: true },
  { codigo: '000006', loja: '01', nome: 'ATACADAO DO VALE LTDA', nomeFantasia: 'Atacadão do Vale', cnpjCpf: '67890123000145', cidade: 'Barra do Piraí', uf: 'RJ', email: 'compras@atacadaodovale.com.br', bloqueado: false },
];

export const PRODUTOS_MOCK: Produto[] = [
  { codigo: 'PA0001', descricao: 'NOTEBOOK 15.6 I5 16GB 512GB SSD', unidade: 'UN', tipo: 'PA', armazem: '01', precoVenda: 3899.9, saldoDisponivel: 14, bloqueado: false },
  { codigo: 'PA0002', descricao: 'MONITOR 24 FULL HD IPS', unidade: 'UN', tipo: 'PA', armazem: '01', precoVenda: 899, saldoDisponivel: 32, bloqueado: false },
  { codigo: 'PA0003', descricao: 'TECLADO MECANICO ABNT2', unidade: 'UN', tipo: 'PA', armazem: '01', precoVenda: 289.9, saldoDisponivel: 4, bloqueado: false },
  { codigo: 'PA0004', descricao: 'MOUSE SEM FIO 1600DPI', unidade: 'UN', tipo: 'PA', armazem: '01', precoVenda: 99.9, saldoDisponivel: 120, bloqueado: false },
  { codigo: 'PA0005', descricao: 'HEADSET USB COM MICROFONE', unidade: 'UN', tipo: 'PA', armazem: '01', precoVenda: 199.5, saldoDisponivel: 3, bloqueado: false },
  { codigo: 'ME0001', descricao: 'PAPEL A4 75G RESMA 500 FOLHAS', unidade: 'PC', tipo: 'ME', armazem: '01', precoVenda: 32.9, saldoDisponivel: 480, bloqueado: false },
  { codigo: 'ME0002', descricao: 'CABO HDMI 2.0 2 METROS', unidade: 'UN', tipo: 'ME', armazem: '01', precoVenda: 39.9, saldoDisponivel: 0, bloqueado: false },
  { codigo: 'ME0003', descricao: 'WEBCAM FULL HD 1080P', unidade: 'UN', tipo: 'ME', armazem: '01', precoVenda: 249, saldoDisponivel: 18, bloqueado: true },
];

/** Datas relativas a hoje, para o painel sempre mostrar o mês corrente. */
function diasAtras(dias: number): string {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  return data.toISOString().slice(0, 10) + 'T00:00:00';
}

function item(seq: number, codigo: string, quantidade: number, preco: number): Pedido['itens'][number] {
  const produto = PRODUTOS_MOCK.find((p) => p.codigo === codigo)!;
  return {
    item: String(seq).padStart(2, '0'),
    produto: codigo,
    descricao: produto.descricao,
    quantidade,
    precoUnitario: preco,
    total: Math.round(quantidade * preco * 100) / 100,
    tes: '501',
  };
}

function pedido(numero: string, dias: number, cliente: Cliente, status: Pedido['status'], itens: Pedido['itens'], nota = ''): Pedido {
  return {
    numero,
    emissao: diasAtras(dias),
    cliente: cliente.codigo,
    loja: cliente.loja,
    nomeCliente: cliente.nome,
    condicaoPagamento: '001',
    status,
    notaFiscal: nota,
    itens,
    total: Math.round(itens.reduce((s, i) => s + i.total, 0) * 100) / 100,
  };
}

const [c1, c2, c3, c4, , , c6] = CLIENTES_MOCK;

export const PEDIDOS_MOCK: Pedido[] = [
  pedido('000108', 0, c4, 'aberto', [item(1, 'PA0001', 2, 3899.9), item(2, 'PA0004', 2, 99.9)]),
  pedido('000107', 1, c1, 'liberado', [item(1, 'ME0001', 40, 32.9)]),
  pedido('000106', 2, c2, 'bloqueado', [item(1, 'PA0002', 10, 899), item(2, 'ME0002', 10, 39.9)]),
  pedido('000105', 3, c3, 'faturado', [item(1, 'ME0001', 25, 32.9), item(2, 'PA0004', 5, 99.9)], '000004521'),
  pedido('000104', 5, c6, 'faturado', [item(1, 'PA0002', 6, 899)], '000004520'),
  pedido('000103', 6, c4, 'faturado', [item(1, 'PA0003', 8, 289.9), item(2, 'PA0005', 8, 199.5)], '000004519'),
  pedido('000102', 8, c1, 'aberto', [item(1, 'PA0004', 15, 99.9)]),
  pedido('000101', 10, c2, 'faturado', [item(1, 'PA0001', 3, 3899.9)], '000004518'),
];

export const CONDICOES_PAGAMENTO = [
  { value: '001', label: '001 - À vista' },
  { value: '002', label: '002 - 30 dias' },
  { value: '003', label: '003 - 30/60 dias' },
  { value: '004', label: '004 - 30/60/90 dias' },
];
