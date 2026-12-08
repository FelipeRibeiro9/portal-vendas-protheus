import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PoComboOption, PoModule, PoNotificationService, PoPageAction, PoSelectOption } from '@po-ui/ng-components';
import { forkJoin } from 'rxjs';

import { Produto } from '../../core/models';
import { PortalApiService } from '../../core/portal-api.service';
import { moeda } from '../../core/formatos';
import { LinhaPedido, calcularTotal, montarPedido } from './carrinho';

@Component({
  selector: 'app-novo-pedido',
  imports: [PoModule, FormsModule],
  templateUrl: './novo-pedido.html',
  styleUrl: './novo-pedido.css',
})
export class NovoPedidoPage implements OnInit {
  private readonly api = inject(PortalApiService);
  private readonly notificacao = inject(PoNotificationService);
  private readonly router = inject(Router);

  readonly carregando = signal(true);
  readonly salvando = signal(false);
  readonly opcoesClientes = signal<PoComboOption[]>([]);
  readonly opcoesCondicoes = signal<PoSelectOption[]>([]);
  readonly opcoesProdutos = signal<PoSelectOption[]>([]);
  private readonly produtos = signal<Produto[]>([]);

  clienteId = '';
  condicaoPagamento = '';
  readonly linhas = signal<LinhaPedido[]>([{ produto: '', quantidade: 1 }]);
  readonly total = computed(() => calcularTotal(this.linhas(), this.produtos()));
  readonly moeda = moeda;

  readonly acoes: PoPageAction[] = [
    { label: 'Salvar pedido', action: () => this.salvar() },
    { label: 'Cancelar', action: () => this.router.navigate(['/pedidos']) },
  ];

  ngOnInit(): void {
    forkJoin({
      clientes: this.api.listarClientes(1, 100),
      condicoes: this.api.listarCondicoesPagamento(),
      produtos: this.api.listarProdutos(),
    }).subscribe({
      next: ({ clientes, condicoes, produtos }) => {
        this.opcoesClientes.set(
          clientes.items.map((c) => ({ value: c.id, label: `${c.id} · ${c.nomeFantasia}${c.bloqueado ? ' (bloqueado)' : ''}` })),
        );
        this.opcoesCondicoes.set(condicoes.map((c) => ({ value: c.codigo, label: `${c.codigo} · ${c.descricao}` })));
        this.produtos.set(produtos);
        this.opcoesProdutos.set(produtos.map((p) => ({ value: p.codigo, label: `${p.codigo} · ${p.descricao} (${moeda(p.preco)})` })));
        this.carregando.set(false);
      },
      error: (e: Error) => {
        this.notificacao.error(e.message);
        this.carregando.set(false);
      },
    });
  }

  adicionarLinha(): void {
    this.linhas.update((l) => [...l, { produto: '', quantidade: 1 }]);
  }

  removerLinha(indice: number): void {
    this.linhas.update((l) => l.filter((_, i) => i !== indice));
  }

  atualizarLinha(indice: number, campo: keyof LinhaPedido, valor: string | number | null): void {
    this.linhas.update((l) => l.map((linha, i) => (i === indice ? { ...linha, [campo]: valor } : linha)));
  }

  salvar(): void {
    let corpo;
    try {
      corpo = montarPedido(this.clienteId, this.condicaoPagamento, this.linhas());
    } catch (e) {
      this.notificacao.warning((e as Error).message);
      return;
    }
    this.salvando.set(true);
    this.api.criarPedido(corpo).subscribe({
      next: (p) => {
        this.notificacao.success(`Pedido ${p.numero} incluído no Protheus. Total ${moeda(p.total)}.`);
        this.router.navigate(['/pedidos']);
      },
      error: (e: Error) => {
        this.notificacao.error(e.message);
        this.salvando.set(false);
      },
    });
  }
}
