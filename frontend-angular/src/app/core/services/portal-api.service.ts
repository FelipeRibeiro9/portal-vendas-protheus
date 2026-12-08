import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Cliente, FiltroLista, ListaPaginada, NovoPedido, Pedido, PedidoResumo, Produto, ResumoDashboard } from '../models/models';

/**
 * Cliente HTTP da API TLPP do portal (/api/portal-vendas/v1).
 * Não sabe se fala com o Protheus ou com o modo demonstração:
 * quem decide é o interceptor registrado no app.config.ts.
 */
@Injectable({ providedIn: 'root' })
export class PortalApiService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  clientes(filtro: FiltroLista = {}): Observable<ListaPaginada<Cliente>> {
    return this.http.get<ListaPaginada<Cliente>>(`${this.url}/clientes`, { params: this.params(filtro) });
  }

  produtos(filtro: FiltroLista = {}): Observable<ListaPaginada<Produto>> {
    return this.http.get<ListaPaginada<Produto>>(`${this.url}/produtos`, { params: this.params(filtro) });
  }

  pedidos(filtro: FiltroLista = {}): Observable<ListaPaginada<PedidoResumo>> {
    return this.http.get<ListaPaginada<PedidoResumo>>(`${this.url}/pedidos`, { params: this.params(filtro) });
  }

  pedido(numero: string): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.url}/pedidos/${encodeURIComponent(numero)}`);
  }

  criarPedido(pedido: NovoPedido): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.url}/pedidos`, pedido);
  }

  cancelarPedido(numero: string): Observable<{ numero: string; cancelado: boolean }> {
    return this.http.delete<{ numero: string; cancelado: boolean }>(`${this.url}/pedidos/${encodeURIComponent(numero)}`);
  }

  resumo(): Observable<ResumoDashboard> {
    return this.http.get<ResumoDashboard>(`${this.url}/dashboard/resumo`);
  }

  /** Monta a query string ignorando filtros vazios. */
  private params(filtro: FiltroLista): HttpParams {
    let params = new HttpParams();
    for (const [chave, valor] of Object.entries(filtro)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(chave, String(valor));
      }
    }
    return params;
  }
}
