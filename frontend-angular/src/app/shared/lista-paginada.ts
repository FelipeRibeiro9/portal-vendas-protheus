import { signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ListaPaginada } from '../core/models/models';

/**
 * Estado de uma tabela com "Carregar mais resultados" (hasNext do padrão TOTVS).
 * Reaproveitado pelas telas de clientes, produtos e pedidos.
 */
export class ListaPaginadaState<T, F extends object> {
  readonly itens = signal<T[]>([]);
  readonly carregando = signal(false);
  readonly temMais = signal(false);

  private pagina = 1;
  private filtro = {} as F;
  private requisicao?: Subscription;

  constructor(
    private readonly buscar: (filtro: F & { page: number; pageSize: number }) => Observable<ListaPaginada<T>>,
    private readonly tamanhoPagina = 20,
  ) {}

  /** Recomeça da página 1 com um novo filtro. */
  filtrar(filtro: F): void {
    this.filtro = filtro;
    this.pagina = 1;
    this.itens.set([]);
    this.carregar();
  }

  /** Busca a próxima página e acrescenta ao fim da tabela. */
  carregarMais(): void {
    this.pagina++;
    this.carregar();
  }

  private carregar(): void {
    // Um filtro novo cancela a busca anterior, para não misturar resultados
    this.requisicao?.unsubscribe();
    this.carregando.set(true);
    this.requisicao = this.buscar({ ...this.filtro, page: this.pagina, pageSize: this.tamanhoPagina }).subscribe({
      next: (resposta) => {
        this.itens.update((atuais) => [...atuais, ...resposta.items]);
        this.temMais.set(resposta.hasNext);
        this.carregando.set(false);
      },
      error: () => this.carregando.set(false),
    });
  }
}
