import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { PoChartSerie, PoChartType, PoModule, PoPageAction, PoTableColumn } from '@po-ui/ng-components';
import { map } from 'rxjs';
import { PedidoResumo, StatusPedido } from '../../core/models/models';
import { PortalApiService } from '../../core/services/portal-api.service';
import { COLUNAS_PEDIDO } from '../../shared/colunas';
import { STATUS_PEDIDO } from '../../shared/pedido-regras';

/** Painel inicial: indicadores do mês, pedidos por status e últimos pedidos. */
@Component({
  selector: 'app-dashboard-page',
  imports: [PoModule, CurrencyPipe],
  styleUrl: './dashboard-page.scss',
  template: `
    <po-page-default p-title="Painel de vendas" [p-actions]="acoes">
      @if (resumo(); as r) {
        <div class="po-row">
          <po-widget class="po-md-4" p-title="Faturado no mês">
            <p class="kpi">{{ r.faturadoNoMes | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR' }}</p>
            <p class="legenda">Competência {{ competencia() }}</p>
          </po-widget>
          <po-widget class="po-md-4" p-title="Pedidos no mês">
            <p class="kpi">{{ r.pedidosNoMes }}</p>
            <p class="legenda">{{ r.pedidosPorStatus.faturado }} faturados</p>
          </po-widget>
          <po-widget class="po-md-4" p-title="Aguardando ação">
            <p class="kpi alerta">{{ r.pedidosPorStatus.aberto + r.pedidosPorStatus.bloqueado }}</p>
            <p class="legenda">{{ r.pedidosPorStatus.aberto }} em aberto · {{ r.pedidosPorStatus.bloqueado }} bloqueados</p>
          </po-widget>
        </div>

        <div class="po-row">
          <po-widget class="po-md-4" p-title="Pedidos por status">
            <po-chart [p-type]="tipoGrafico" [p-series]="series()" [p-height]="260" />
          </po-widget>
          <po-widget class="po-md-8" p-title="Últimos pedidos">
            <po-table [p-columns]="colunas" [p-items]="ultimos()" [p-hide-columns-manager]="true" />
          </po-widget>
        </div>
      } @else {
        <po-loading-overlay p-text="Carregando indicadores" />
      }
    </po-page-default>
  `,
})
export class DashboardPage {
  private readonly api = inject(PortalApiService);
  private readonly router = inject(Router);

  readonly resumo = toSignal(this.api.resumo());
  readonly ultimos = toSignal(this.api.pedidos({ pageSize: 5 }).pipe(map((r) => r.items)), { initialValue: [] as PedidoResumo[] });

  readonly tipoGrafico = PoChartType.Donut;
  /** Versão compacta da lista: sem emissão e com o número do pedido como link. */
  readonly colunas: PoTableColumn[] = COLUNAS_PEDIDO.filter((c) => c.property !== 'emissao').map((c) =>
    c.property === 'numero'
      ? { ...c, width: undefined, type: 'link', action: (numero: string) => this.router.navigate(['/pedidos', numero]) }
      : { ...c, width: undefined },
  );

  readonly acoes: PoPageAction[] = [{ label: 'Novo pedido', icon: 'an an-plus', action: () => this.router.navigate(['/pedidos/novo']) }];

  readonly competencia = computed(() => {
    const c = this.resumo()?.competencia ?? '';
    return c ? `${c.slice(4, 6)}/${c.slice(0, 4)}` : '';
  });

  readonly series = computed<PoChartSerie[]>(() => {
    const porStatus = this.resumo()?.pedidosPorStatus;
    if (!porStatus) return [];
    return (Object.keys(STATUS_PEDIDO) as StatusPedido[]).map((status) => ({
      label: STATUS_PEDIDO[status].label,
      data: porStatus[status],
      color: STATUS_PEDIDO[status].cor,
    }));
  });
}
