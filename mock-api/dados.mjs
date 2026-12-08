// Dados fictícios no mesmo formato que a API TLPP devolve a partir de SA1, SB1, SC5 e SC6.

export const clientes = [
  ['000001', '01', 'DISTRIBUIDORA CARIOCA LTDA', 'DIST CARIOCA', '12345678000190', 'RIO DE JANEIRO', 'RJ', 50000],
  ['000002', '01', 'MERCADO BOM PRECO EIRELI', 'BOM PRECO', '23456789000101', 'NITEROI', 'RJ', 20000],
  ['000003', '01', 'TECH STORE COMERCIO DE INFORMATICA', 'TECH STORE', '34567890000112', 'SAO PAULO', 'SP', 80000],
  ['000003', '02', 'TECH STORE COMERCIO DE INFORMATICA - FILIAL', 'TECH STORE CAMPINAS', '34567890000203', 'CAMPINAS', 'SP', 30000],
  ['000004', '01', 'PAPELARIA ESCOLAR MINAS LTDA', 'PAPELARIA MINAS', '45678901000123', 'BELO HORIZONTE', 'MG', 15000],
  ['000005', '01', 'CONSTRUTORA HORIZONTE S/A', 'HORIZONTE', '56789012000134', 'CURITIBA', 'PR', 120000],
  ['000006', '01', 'FARMACIA SAUDE TOTAL LTDA', 'SAUDE TOTAL', '67890123000145', 'SALVADOR', 'BA', 25000],
  ['000007', '01', 'AUTO PECAS SUL LTDA', 'AUTO PECAS SUL', '78901234000156', 'PORTO ALEGRE', 'RS', 40000],
  ['000008', '01', 'RESTAURANTE SABOR CASEIRO ME', 'SABOR CASEIRO', '89012345000167', 'VITORIA', 'ES', 8000],
  ['000009', '01', 'ESCRITORIO CONTABIL EXATO', 'CONTABIL EXATO', '90123456000178', 'RIO DE JANEIRO', 'RJ', 10000],
  ['000010', '01', 'LOJA DO AGRO LTDA', 'LOJA DO AGRO', '01234567000189', 'GOIANIA', 'GO', 60000],
  ['000011', '01', 'HOSPITAL VIDA PLENA', 'VIDA PLENA', '11223344000190', 'RECIFE', 'PE', 150000],
].map(([codigo, loja, nome, nomeFantasia, cnpj, cidade, uf, limiteCredito], i) => ({
  id: `${codigo}-${loja}`,
  codigo,
  loja,
  nome,
  nomeFantasia,
  cnpj,
  cidade,
  uf,
  email: `compras@${nomeFantasia.toLowerCase().replace(/[^a-z]/g, '')}.com.br`,
  limiteCredito,
  bloqueado: i === 7,
}));

export const produtos = [
  ['PA0001', 'NOTEBOOK CORPORATIVO I5 16GB', 'UN', 4299],
  ['PA0002', 'MONITOR 24 POL FULL HD', 'UN', 899],
  ['PA0003', 'TECLADO MECANICO ABNT2', 'UN', 289.9],
  ['PA0004', 'MOUSE SEM FIO', 'UN', 119.9],
  ['PA0005', 'SSD NVME 1TB', 'UN', 449],
  ['PA0006', 'CADEIRA ERGONOMICA', 'UN', 1290],
  ['PA0007', 'PAPEL A4 CAIXA 10 RESMAS', 'CX', 289],
  ['PA0008', 'TONER IMPRESSORA LASER', 'UN', 359],
].map(([codigo, descricao, unidade, preco]) => ({ codigo, descricao, unidade, preco }));

export const condicoesPagamento = [
  { codigo: '001', descricao: 'A VISTA' },
  { codigo: '002', descricao: '30 DIAS' },
  { codigo: '003', descricao: '30/60/90 DIAS' },
];

// Gerador determinístico (mesma sequência a cada execução)
function aleatorio(semente) {
  let s = semente;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

export function gerarPedidos() {
  const rnd = aleatorio(42);
  const pedidos = [];
  const statusPorIdade = (diasAtras) => (diasAtras > 45 ? 'faturado' : diasAtras > 15 ? (rnd() > 0.3 ? 'faturado' : 'liberado') : rnd() > 0.5 ? 'liberado' : 'aberto');
  const hoje = new Date('2026-12-08T12:00:00Z');

  for (let n = 1; n <= 64; n++) {
    const diasAtras = Math.floor(rnd() * 180);
    const emissao = new Date(hoje.getTime() - diasAtras * 86400000).toISOString().slice(0, 10);
    const cliente = clientes[Math.floor(rnd() * clientes.length)];
    const qtdItens = 1 + Math.floor(rnd() * 3);
    const usados = new Set();
    const itens = [];
    for (let i = 0; i < qtdItens; i++) {
      let p;
      do p = produtos[Math.floor(rnd() * produtos.length)];
      while (usados.has(p.codigo));
      usados.add(p.codigo);
      const quantidade = 1 + Math.floor(rnd() * 10);
      itens.push({
        item: String(i + 1).padStart(2, '0'),
        produto: p.codigo,
        descricao: p.descricao,
        quantidade,
        precoUnitario: p.preco,
        valor: Math.round(quantidade * p.preco * 100) / 100,
      });
    }
    pedidos.push({
      numero: String(n).padStart(6, '0'),
      emissao,
      clienteId: cliente.id,
      clienteNome: cliente.nome,
      condicaoPagamento: condicoesPagamento[Math.floor(rnd() * 3)].codigo,
      status: statusPorIdade(diasAtras),
      total: Math.round(itens.reduce((s, i) => s + i.valor, 0) * 100) / 100,
      itens,
    });
  }
  return pedidos.sort((a, b) => b.emissao.localeCompare(a.emissao) || b.numero.localeCompare(a.numero));
}
