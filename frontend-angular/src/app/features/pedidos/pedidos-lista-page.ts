import { Component, OnInit, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PoDialogService, PoModule, PoNotificationService, PoPageAction, PoSelectOption, PoTableAction } from '@po-ui/ng-components';
import { PedidoResumo, StatusPedido } from '../../core/models/models';
import { PortalApiService } from '../../core/services/portal-api.service';
import { COLUNAS_PEDIDO } from '../../shared/colunas';
import { ListaPaginadaState } from '../../shared/lista-paginada';
import { STATUS_PEDIDO, podeCancelar } from '../../shared/pedido-regras';

type FiltroPedidos = { status?: StatusPedido | ''; cliente?: string };

/** Lista de pedidos de venda (SC5) com filtro por status e cliente. */
@Component({
  selector: 'app-pedidos-lista-page',
  imports: [PoModule, FormsModule],
  template: `
    <po-page-default p-title="Pedidos de venda" [p-actions]="acoesPagina">
      <div class="po-row">
        <po-select
          class="po-md-3"
          name="status"
          p-label="Status"
          [p-options]="opcoesStatus"
          [ngModel]="status"
          (ngModelChange)="status = $event; filtrar()"
        />
        <po-input class="po-md-3" name="cliente" p-label="Código do cliente" [(ngModel)]="codigoCliente" (p-change)="filtrar()" />
      </div>

      <po-table
        [p-columns]="colunas"
        [p-items]="lista.itens()"
        [p-loading]="lista.carregando()"
        [p-show-more-disabled]="!lista.temMais()"
        [p-actions]="acoes"
        (p-show-more)="lista.carregarMais()"
        p-striped="true"
      />
    </po-page-default>
  `,
})
export class PedidosListaPage implements OnInit {
  private readonly api = inject(PortalApiService);
  private readonly router = inject(Router);
  private readonly dialogo = inject(PoDialogService);
  private readonly notificacao = inject(PoNotificationService);

  /** Vem da URL (?cliente=000001), via withComponentInputBinding. */
  readonly cliente = input<string>();

  status: StatusPedido | 'todos' = 'todos';
  codigoCliente = '';

  readonly lista = new ListaPaginadaState<PedidoResumo, FiltroPedidos>((f) => this.api.pedidos(f));
  readonly colunas = COLUNAS_PEDIDO;

  readonly opcoesStatus: PoSelectOption[] = [
    { value: 'todos', label: 'Todos' },
    ...(Object.keys(STATUS_PEDIDO) as StatusPedido[]).map((s) => ({ value: s, label: STATUS_PEDIDO[s].label })),
  ];

  readonly acoesPagina: PoPageAction[] = [{ label: 'Novo pedido', icon: 'an an-plus', action: () => this.router.navigate(['/pedidos/novo']) }];

  readonly acoes: PoTableAction[] = [
    { label: 'Ver', icon: 'an an-eye', action: (p: PedidoResumo) => this.router.navigate(['/pedidos', p.numero]) },
    {
      label: 'Cancelar',
      icon: 'an an-x-circle',
      type: 'danger',
      disabled: (p: PedidoResumo) => !podeCancelar(p.status),
      action: (p: PedidoResumo) => this.confirmarCancelamento(p),
    },
  ];

  ngOnInit(): void {
    this.codigoCliente = this.cliente() ?? '';
    this.filtrar();
  }

  filtrar(): void {
    this.lista.filtrar({ status: this.status === 'todos' ? '' : this.status, cliente: this.codigoCliente.trim() });
  }

  private confirmarCancelamento(pedido: PedidoResumo): void {
    this.dialogo.confirm({
      title: `Cancelar pedido ${pedido.numero}`,
      message: `O pedido de ${pedido.nomeCliente} será excluído no Protheus e a reserva de estoque devolvida. Deseja continuar?`,
      confirm: () =>
        this.api.cancelarPedido(pedido.numero).subscribe(() => {
          this.notificacao.success(`Pedido ${pedido.numero} cancelado.`);
          this.filtrar();
        }),
    });
  }
}
