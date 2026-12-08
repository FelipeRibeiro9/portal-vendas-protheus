import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { PortalApiService } from './portal-api.service';

describe('PortalApiService', () => {
  let api: PortalApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(PortalApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia paginação e filtros e omite parâmetros vazios', () => {
    api.listarPedidos(2, 15, { status: 'aberto', search: '' }).subscribe();
    const req = http.expectOne((r) => r.url === '/api/portalvendas/v1/pedidos');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('pageSize')).toBe('15');
    expect(req.request.params.get('status')).toBe('aberto');
    expect(req.request.params.has('search')).toBe(false);
    req.flush({ items: [], hasNext: false });
  });

  it('extrai items da lista de produtos', () => {
    let resultado: unknown;
    api.listarProdutos().subscribe((p) => (resultado = p));
    http.expectOne((r) => r.url.endsWith('/produtos')).flush({ items: [{ codigo: 'PA0001' }], hasNext: false });
    expect(resultado).toEqual([{ codigo: 'PA0001' }]);
  });

  it('converte erro padrão TOTVS em mensagem legível', () => {
    let mensagem = '';
    api.criarPedido({ clienteId: 'x', condicaoPagamento: '001', itens: [] }).subscribe({ error: (e: Error) => (mensagem = e.message) });
    http
      .expectOne('/api/portalvendas/v1/pedidos')
      .flush({ code: 'LIMITE_CREDITO', message: 'Limite de crédito excedido.', detailedMessage: 'Limite 1000.' }, { status: 422, statusText: 'Unprocessable' });
    expect(mensagem).toBe('Limite de crédito excedido. Limite 1000.');
  });

  it('explica quando a API está fora do ar', () => {
    let mensagem = '';
    api.obterDashboard().subscribe({ error: (e: Error) => (mensagem = e.message) });
    http.expectOne('/api/portalvendas/v1/dashboard').error(new ProgressEvent('error'), { status: 0 });
    expect(mensagem).toContain('Não foi possível conectar');
  });
});
