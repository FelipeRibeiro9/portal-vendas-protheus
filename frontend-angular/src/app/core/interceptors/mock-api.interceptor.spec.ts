import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ListaPaginada, PedidoResumo } from '../models/models';
import { mockApiInterceptor } from './mock-api.interceptor';

describe('mockApiInterceptor (modo demonstração)', () => {
  let http: HttpClient;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([mockApiInterceptor]))] });
    http = TestBed.inject(HttpClient);
  });

  it('respeita os filtros enviados como HttpParams', async () => {
    const resposta = await firstValueFrom(
      http.get<ListaPaginada<PedidoResumo>>(`${environment.apiUrl}/pedidos`, { params: { status: 'faturado', pageSize: 2 } }),
    );
    expect(resposta.items).toHaveLength(2);
    expect(resposta.items.every((p) => p.status === 'faturado')).toBe(true);
    expect(resposta.hasNext).toBe(true);
  });

  it('devolve o erro no padrão TOTVS como HttpErrorResponse', async () => {
    const erro = await firstValueFrom(http.delete(`${environment.apiUrl}/pedidos/000105`)).catch((e: HttpErrorResponse) => e);
    expect(erro).toBeInstanceOf(HttpErrorResponse);
    expect((erro as HttpErrorResponse).status).toBe(409);
    expect((erro as HttpErrorResponse).error.code).toBe('PEDIDO_FATURADO');
  });

  it('simula o token OAuth2 do Protheus', async () => {
    const token = await firstValueFrom(http.post<{ access_token: string }>(environment.authUrl, null));
    expect(token.access_token).toBeTruthy();
  });
});
