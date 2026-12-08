import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../interceptors/auth.interceptor';
import { mensagemDeErro } from '../interceptors/erro.interceptor';
import { AuthService } from './auth.service';
import { PortalApiService } from './portal-api.service';

describe('PortalApiService', () => {
  let api: PortalApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    api = TestBed.inject(PortalApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envia só os filtros preenchidos na query string', () => {
    api.pedidos({ status: 'aberto', cliente: '', page: 2, pageSize: 10 }).subscribe();

    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/pedidos`);
    expect(req.request.params.get('status')).toBe('aberto');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.has('cliente')).toBe(false);
    req.flush({ items: [], hasNext: false });
  });

  it('manda o header tenantId e o token do Protheus', () => {
    TestBed.inject(AuthService).token.set('abc123');

    api.resumo().subscribe();

    const req = http.expectOne(`${environment.apiUrl}/dashboard/resumo`);
    expect(req.request.headers.get('tenantId')).toBe(environment.tenantId);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc123');
    req.flush({});
  });

  it('cria pedido com POST no corpo esperado pela API TLPP', () => {
    const pedido = { cliente: '000001', loja: '01', condicaoPagamento: '001', itens: [{ produto: 'PA0001', quantidade: 1, precoUnitario: 10 }] };

    api.criarPedido(pedido).subscribe();

    const req = http.expectOne(`${environment.apiUrl}/pedidos`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(pedido);
    req.flush({ numero: '000001' });
  });
});

describe('mensagemDeErro', () => {
  it('junta message e detailedMessage do padrão TOTVS', () => {
    const erro = new HttpErrorResponse({ status: 422, error: { code: 'X', message: 'Pedido inválido.', detailedMessage: 'Item 1: sem estoque.' } });
    expect(mensagemDeErro(erro)).toBe('Pedido inválido. Item 1: sem estoque.');
  });

  it('explica quando o servidor REST está fora do ar', () => {
    expect(mensagemDeErro(new HttpErrorResponse({ status: 0 }))).toContain('servidor REST');
  });
});
