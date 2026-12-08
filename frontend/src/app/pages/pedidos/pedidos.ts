import { Component, OnInit, ViewChild, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  PoModalComponent,
  PoModule,
  PoNotificationService,
  PoPageAction,
  PoPageFilter,
  PoSelectOption,
  PoTableAction,
  PoTableColumn,
} from '@po-ui/ng-components';
import { FormsModule } from '@angular/forms';

import { Pedido, StatusPedido } from '../../core/models';
import { PortalApiService } from '../../core/portal-api.service';
import { LABELS_STATUS, STATUS_PEDIDO, moeda } from '../../core/formatos';

@Component({
  selector: 'app-pedidos',
  imports: [PoModule, FormsModule],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.css',
})
export class PedidosPage implements OnInit {
  private readonly api = inject(PortalApiService);
  private readonly notificacao = inject(PoNotificationService);
  private readonly router = inject(Router);

  @ViewChild('modalDetalhe', { static: true }) modalDetalhe!: PoModalComponent;

  readonly pedidos = signal<Pedido[]>([]);
  readonly carregando = signal(false);
  readonly temMais = signal(false);
  readonly detalhe = signal<Pedido | null>(null);

  status: StatusPedido | 'todos' = 'todos';
  private busca = '';
  private pagina = 1;

  readonly moeda = moeda;
  readonly rotuloStatus = (s: StatusPedido) => STATUS_PEDIDO[s].label;

  readonly acoesPagina: PoPageAction[] = [{ label: 'Novo pedido', icon: 'an an-plus', action: () => this.router.navigate(['/pedidos/novo']) }];

  readonly filtro: PoPageFilter = { action: this.pesquisar.bind(this), placeholder: 'Número do pedido ou cliente' };

  readonly opcoesStatus: PoSelectOption[] = [
    { label: 'Todos', value: 'todos' },
    ...LABELS_STATUS.map((l) => ({ label: l.label!, value: l.value as string })),
  ];

  readonly colunas: PoTableColumn[] = [
    { property: 'numero', label: 'Pedido', width: '100px' },
    { property: 'emissao', label: 'Emissão', type: 'date', width: '120px' },
    { property: 'clienteNome', label: 'Cliente' },
    { property: 'total', label: 'Total', type: 'currency', format: 'BRL', width: '150px' },
    { property: 'status', label: 'Status', type: 'label', labels: LABELS_STATUS, width: '120px' },
  ];

  readonly colunasItens: PoTableColumn[] = [
    { property: 'item', label: 'Item', width: '60px' },
    { property: 'produto', label: 'Produto', width: '100px' },
    { property: 'descricao', label: 'Descrição' },
    { property: 'quantidade', label: 'Qtd.', type: 'number', width: '70px' },
    { property: 'precoUnitario', label: 'Unitário', type: 'currency', format: 'BRL' },
    { property: 'valor', label: 'Valor', type: 'currency', format: 'BRL' },
  ];

  readonly acoesTabela: PoTableAction[] = [{ label: 'Ver itens', icon: 'an an-eye', action: this.abrirDetalhe.bind(this) }];

  ngOnInit(): void {
    this.carregar(true);
  }

  pesquisar(termo: string): void {
    this.busca = termo ?? '';
    this.carregar(true);
  }

  mudarStatus(): void {
    this.carregar(true);
  }

  carregarMais(): void {
    this.carregar(false);
  }

  abrirDetalhe(pedido: Pedido): void {
    this.detalhe.set(null);
    this.modalDetalhe.open();
    this.api.obterPedido(pedido.numero).subscribe({
      next: (p) => this.detalhe.set(p),
      error: (e: Error) => {
        this.modalDetalhe.close();
        this.notificacao.error(e.message);
      },
    });
  }

  private carregar(reiniciar: boolean): void {
    if (reiniciar) this.pagina = 1;
    this.carregando.set(true);
    this.api.listarPedidos(this.pagina, 15, { status: this.status === 'todos' ? '' : this.status, search: this.busca }).subscribe({
      next: (resp) => {
        this.pedidos.set(reiniciar ? resp.items : [...this.pedidos(), ...resp.items]);
        this.temMais.set(resp.hasNext);
        this.pagina++;
        this.carregando.set(false);
      },
      error: (e: Error) => {
        this.notificacao.error(e.message);
        this.carregando.set(false);
      },
    });
  }
}
