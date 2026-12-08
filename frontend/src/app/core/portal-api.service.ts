import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, throwError } from 'rxjs';

import { API_URL } from './api-url';
import {
  Cliente,
  CondicaoPagamento,
  Dashboard,
  ErroApi,
  FiltroPedidos,
  NovoPedido,
  PaginaApi,
  Pedido,
  Produto,
} from './models';

@Injectable({ providedIn: 'root' })
export class PortalApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  listarClientes(page = 1, pageSize = 10, search = ''): Observable<PaginaApi<Cliente>> {
    return this.get<PaginaApi<Cliente>>('/clientes', { page, pageSize, search });
  }

  listarProdutos(search = ''): Observable<Produto[]> {
    return this.get<PaginaApi<Produto>>('/produtos', { pageSize: 100, search }).pipe(map((p) => p.items));
  }

  listarCondicoesPagamento(): Observable<CondicaoPagamento[]> {
    return this.get<PaginaApi<CondicaoPagamento>>('/condicoes-pagamento').pipe(map((p) => p.items));
  }

  listarPedidos(page = 1, pageSize = 10, filtro: FiltroPedidos = {}): Observable<PaginaApi<Pedido>> {
    return this.get<PaginaApi<Pedido>>('/pedidos', { page, pageSize, ...filtro });
  }

  obterPedido(numero: string): Observable<Pedido> {
    return this.get<Pedido>(`/pedidos/${encodeURIComponent(numero)}`);
  }

  criarPedido(pedido: NovoPedido): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.base}/pedidos`, pedido).pipe(catchError(traduzirErro));
  }

  obterDashboard(): Observable<Dashboard> {
    return this.get<Dashboard>('/dashboard');
  }

  private get<T>(caminho: string, parametros: Record<string, string | number | undefined> = {}): Observable<T> {
    let params = new HttpParams();
    for (const [chave, valor] of Object.entries(parametros)) {
      if (valor !== undefined && valor !== '') params = params.set(chave, String(valor));
    }
    return this.http.get<T>(`${this.base}${caminho}`, { params }).pipe(catchError(traduzirErro));
  }
}

/** Converte a resposta de erro da API (padrão TOTVS: code/message/detailedMessage) em um Error legível. */
export function traduzirErro(erro: HttpErrorResponse): Observable<never> {
  const corpo = erro.error as Partial<ErroApi> | null;
  const mensagem =
    corpo?.message ??
    (erro.status === 0 ? 'Não foi possível conectar à API. Verifique se o servidor está no ar.' : `Erro HTTP ${erro.status}`);
  const detalhe = corpo?.detailedMessage ? ` ${corpo.detailedMessage}` : '';
  return throwError(() => new Error(mensagem + detalhe));
}
