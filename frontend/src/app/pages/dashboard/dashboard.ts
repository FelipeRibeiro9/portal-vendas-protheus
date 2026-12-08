import { Component, OnInit, inject, signal } from '@angular/core';
import { PoChartSerie, PoChartType, PoModule } from '@po-ui/ng-components';

import { Dashboard } from '../../core/models';
import { PortalApiService } from '../../core/portal-api.service';
import { STATUS_PEDIDO, moeda, rotuloMes } from '../../core/formatos';

@Component({
  selector: 'app-dashboard',
  imports: [PoModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardPage implements OnInit {
  private readonly api = inject(PortalApiService);

  readonly carregando = signal(true);
  readonly erro = signal('');
  readonly dados = signal<Dashboard | null>(null);
  readonly seriesMes = signal<PoChartSerie[]>([]);
  readonly categoriasMes = signal<string[]>([]);
  readonly seriesStatus = signal<PoChartSerie[]>([]);

  readonly tipoColuna = PoChartType.Column;
  readonly tipoDonut = PoChartType.Donut;
  readonly moeda = moeda;

  ngOnInit(): void {
    this.api.obterDashboard().subscribe({
      next: (d) => {
        this.dados.set(d);
        this.categoriasMes.set(d.faturamentoPorMes.map((m) => rotuloMes(m.mes)));
        this.seriesMes.set([{ label: 'Faturado', data: d.faturamentoPorMes.map((m) => m.valor), color: 'color-01' }]);
        this.seriesStatus.set(
          d.porStatus.map((s) => ({ label: STATUS_PEDIDO[s.status].label, data: s.quantidade, color: STATUS_PEDIDO[s.status].color })),
        );
        this.carregando.set(false);
      },
      error: (e: Error) => {
        this.erro.set(e.message);
        this.carregando.set(false);
      },
    });
  }
}
