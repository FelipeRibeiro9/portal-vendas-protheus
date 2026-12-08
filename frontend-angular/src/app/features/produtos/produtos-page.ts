import { Component, inject } from '@angular/core';
import { PoModule, PoPageFilter, PoTableColumn } from '@po-ui/ng-components';
import { map } from 'rxjs';
import { Produto } from '../../core/models/models';
import { PortalApiService } from '../../core/services/portal-api.service';
import { ListaPaginadaState } from '../../shared/lista-paginada';

/** Estoque abaixo deste valor aparece como "baixo". */
export const ESTOQUE_BAIXO = 5;

export function situacaoEstoque(p: Produto): 'bloqueado' | 'sem-estoque' | 'baixo' | 'ok' {
  if (p.bloqueado) return 'bloqueado';
  if (p.saldoDisponivel <= 0) return 'sem-estoque';
  if (p.saldoDisponivel < ESTOQUE_BAIXO) return 'baixo';
  return 'ok';
}

/** Consulta de produtos (SB1) com saldo disponível (SB2). */
@Component({
  selector: 'app-produtos-page',
  imports: [PoModule],
  template: `
    <po-page-list p-title="Produtos e estoque" [p-filter]="filtro">
      <po-table
        [p-columns]="colunas"
        [p-items]="lista.itens()"
        [p-loading]="lista.carregando()"
        [p-show-more-disabled]="!lista.temMais()"
        (p-show-more)="lista.carregarMais()"
        p-striped="true"
      />
    </po-page-list>
  `,
})
export class ProdutosPage {
  private readonly api = inject(PortalApiService);

  /** Acrescenta a situação calculada para a coluna de rótulo. */
  readonly lista = new ListaPaginadaState<Produto & { situacao: string }, { search?: string }>((f) =>
    this.api.produtos(f).pipe(map((r) => ({ ...r, items: r.items.map((p) => ({ ...p, situacao: situacaoEstoque(p) })) }))),
  );

  readonly filtro: PoPageFilter = {
    placeholder: 'Buscar por código ou descrição',
    action: (busca: string) => this.lista.filtrar({ search: busca }),
  };

  readonly colunas: PoTableColumn[] = [
    { property: 'codigo', label: 'Código', width: '10%' },
    { property: 'descricao', label: 'Descrição' },
    { property: 'unidade', label: 'UM', width: '6%' },
    { property: 'tipo', label: 'Tipo', width: '6%' },
    { property: 'precoVenda', label: 'Preço de venda', type: 'currency', format: 'BRL', width: '14%' },
    { property: 'saldoDisponivel', label: 'Disponível', type: 'number', width: '10%' },
    {
      property: 'situacao',
      label: 'Situação',
      type: 'label',
      width: '13%',
      labels: [
        { value: 'ok', label: 'Disponível', color: 'color-11' },
        { value: 'baixo', label: 'Estoque baixo', color: 'color-08' },
        { value: 'sem-estoque', label: 'Sem estoque', color: 'color-07' },
        { value: 'bloqueado', label: 'Bloqueado', color: 'color-04' },
      ],
    },
  ];

  constructor() {
    this.lista.filtrar({});
  }
}
