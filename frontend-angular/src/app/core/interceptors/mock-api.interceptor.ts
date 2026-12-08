import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NovoPedido } from '../models/models';
import { MockApi, RespostaMock } from '../mock/mock-api';

/** Uma instância por aba do navegador: os pedidos criados ficam até recarregar a página. */
const api = new MockApi();
const LATENCIA_MS = 250;

/**
 * Modo demonstração: responde as rotas da API TLPP sem sair do navegador.
 * Só é registrado quando environment.useMock = true.
 */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  // urlWithParams: os filtros (page, status, search...) vêm do HttpParams
  const url = new URL(req.urlWithParams, 'http://mock');
  const base = new URL(environment.apiUrl, 'http://mock').pathname;
  const q = url.searchParams;
  const page = Number(q.get('page') ?? 1);
  const pageSize = Number(q.get('pageSize') ?? 20);

  if (url.pathname === new URL(environment.authUrl, 'http://mock').pathname) {
    return responder({ status: 201, body: { access_token: 'token-demonstracao', token_type: 'Bearer', expires_in: 3600 } });
  }

  if (!url.pathname.startsWith(base)) {
    return next(req);
  }

  const rota = url.pathname.slice(base.length);
  const pedidoMatch = rota.match(/^\/pedidos\/(\w+)$/);

  if (req.method === 'GET' && rota === '/clientes') {
    return responder({ status: 200, body: api.listarClientes(q.get('search') ?? '', page, pageSize) });
  }
  if (req.method === 'GET' && rota === '/produtos') {
    return responder({ status: 200, body: api.listarProdutos(q.get('search') ?? '', page, pageSize) });
  }
  if (req.method === 'GET' && rota === '/pedidos') {
    return responder({ status: 200, body: api.listarPedidos(q.get('status') ?? '', q.get('cliente') ?? '', page, pageSize) });
  }
  if (req.method === 'POST' && rota === '/pedidos') {
    return responder(api.criarPedido(req.body as NovoPedido));
  }
  if (req.method === 'GET' && pedidoMatch) {
    return responder(api.buscarPedido(pedidoMatch[1]));
  }
  if (req.method === 'DELETE' && pedidoMatch) {
    return responder(api.cancelarPedido(pedidoMatch[1]));
  }
  if (req.method === 'GET' && rota === '/dashboard/resumo') {
    return responder({ status: 200, body: api.resumo() });
  }

  return responder({ status: 404, body: { code: 'ROTA_NAO_ENCONTRADA', message: `Rota ${req.method} ${rota} não existe.` } });

  function responder(resposta: RespostaMock) {
    if (resposta.status >= 400) {
      return throwError(() => new HttpErrorResponse({ status: resposta.status, error: resposta.body, url: req.url })).pipe(delay(LATENCIA_MS));
    }
    return of(new HttpResponse({ status: resposta.status, body: resposta.body, url: req.url })).pipe(delay(LATENCIA_MS));
  }
};
