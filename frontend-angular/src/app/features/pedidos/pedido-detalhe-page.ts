import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { PoModule, PoTableColumn } from '@po-ui/ng-components';
import { switchMap } from 'rxjs';
import { PortalApiService } from '../../core/services/portal-api.service';
import { STATUS_PEDIDO } from '../../shared/pedido-regras';

/** Detalhe do pedido com seus itens (SC5 + SC6). */
@Component({
  selector: 'app-pedido-detalhe-page',
  imports: [PoModule, CurrencyPipe, DatePipe],
  template: `
    @if (pedido(); as p) {
      <po-page-detail [p-title]="'Pedido ' + p.numero" (p-back)="voltar()">
        <div class="po-row">
          <po-info class="po-md-3" p-label="Status" [p-value]="statusLabel(p.status)" />
          <po-info class="po-md-3" p-label="Emissão" [p-value]="(p.emissao | date: 'dd/MM/yyyy') ?? ''" />
          <po-info class="po-md-3" p-label="Condição de pagamento" [p-value]="p.condicaoPagamento" />
          <po-info class="po-md-3" p-label="Nota fiscal" [p-value]="p.notaFiscal || 'Não faturado'" />
          <po-info class="po-md-6" p-label="Cliente" [p-value]="p.cliente + '/' + p.loja + ' - ' + p.nomeCliente" />
          <po-info class="po-md-6" p-label="Total do pedido" [p-value]="(p.total | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR') ?? ''" />
        </div>

        <po-divider p-label="Itens" />
        <po-table [p-columns]="colunasItens" [p-items]="p.itens" p-hide-columns-manager="true" />
      </po-page-detail>
    } @else {
      <po-loading-overlay p-text="Carregando pedido" />
    }
  `,
})
export class PedidoDetalhePage {
  private readonly api = inject(PortalApiService);
  private readonly router = inject(Router);

  /** Parâmetro da rota /pedidos/:numero. */
  readonly numero = input.required<string>();

  readonly pedido = toSignal(toObservable(this.numero).pipe(switchMap((n) => this.api.pedido(n))));

  readonly colunasItens: PoTableColumn[] = [
    { property: 'item', label: 'Item', width: '7%' },
    { property: 'produto', label: 'Produto', width: '12%' },
    { property: 'descricao', label: 'Descrição' },
    { property: 'quantidade', label: 'Quantidade', type: 'number', width: '11%' },
    { property: 'precoUnitario', label: 'Preço unitário', type: 'currency', format: 'BRL', width: '14%' },
    { property: 'total', label: 'Total', type: 'currency', format: 'BRL', width: '14%' },
    { property: 'tes', label: 'TES', width: '7%' },
  ];

  statusLabel(status: keyof typeof STATUS_PEDIDO): string {
    return STATUS_PEDIDO[status].label;
  }

  voltar(): void {
    this.router.navigate(['/pedidos']);
  }
}
