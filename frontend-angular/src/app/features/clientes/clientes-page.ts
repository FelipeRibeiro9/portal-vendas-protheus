import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PoModule, PoPageFilter, PoTableAction, PoTableColumn } from '@po-ui/ng-components';
import { map } from 'rxjs';
import { Cliente } from '../../core/models/models';
import { PortalApiService } from '../../core/services/portal-api.service';
import { ListaPaginadaState } from '../../shared/lista-paginada';

/** Consulta de clientes (SA1). */
@Component({
  selector: 'app-clientes-page',
  imports: [PoModule],
  template: `
    <po-page-list p-title="Clientes" [p-filter]="filtro">
      <po-table
        [p-columns]="colunas"
        [p-items]="lista.itens()"
        [p-loading]="lista.carregando()"
        [p-show-more-disabled]="!lista.temMais()"
        [p-actions]="acoes"
        (p-show-more)="lista.carregarMais()"
        p-striped="true"
      />
    </po-page-list>
  `,
})
export class ClientesPage {
  private readonly api = inject(PortalApiService);
  private readonly router = inject(Router);

  readonly lista = new ListaPaginadaState<Cliente & { situacao: string }, { search?: string }>((f) =>
    this.api.clientes(f).pipe(map((r) => ({ ...r, items: r.items.map((c) => ({ ...c, situacao: c.bloqueado ? 'bloqueado' : 'ativo' })) }))),
  );

  readonly filtro: PoPageFilter = {
    placeholder: 'Buscar por código, nome ou CNPJ',
    action: (busca: string) => this.lista.filtrar({ search: busca }),
  };

  readonly colunas: PoTableColumn[] = [
    { property: 'codigo', label: 'Código', width: '9%' },
    { property: 'loja', label: 'Loja', width: '6%' },
    { property: 'nome', label: 'Razão social' },
    { property: 'nomeFantasia', label: 'Nome fantasia' },
    { property: 'cnpjCpf', label: 'CNPJ/CPF', width: '15%' },
    { property: 'cidade', label: 'Cidade' },
    { property: 'uf', label: 'UF', width: '5%' },
    {
      property: 'situacao',
      label: 'Situação',
      type: 'label',
      width: '10%',
      labels: [
        { value: 'ativo', label: 'Ativo', color: 'color-11' },
        { value: 'bloqueado', label: 'Bloqueado', color: 'color-07' },
      ],
    },
  ];

  readonly acoes: PoTableAction[] = [
    {
      label: 'Ver pedidos',
      icon: 'an an-shopping-cart',
      action: (c: Cliente) => this.router.navigate(['/pedidos'], { queryParams: { cliente: c.codigo } }),
    },
    {
      label: 'Novo pedido',
      icon: 'an an-plus',
      disabled: (c: Cliente) => c.bloqueado,
      action: (c: Cliente) => this.router.navigate(['/pedidos/novo'], { queryParams: { cliente: c.codigo, loja: c.loja } }),
    },
  ];

  constructor() {
    this.lista.filtrar({});
  }
}
