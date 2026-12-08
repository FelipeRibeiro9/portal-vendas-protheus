import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PoModule, PoNotificationService, PoSelectOption } from '@po-ui/ng-components';
import { map } from 'rxjs';
import { CONDICOES_PAGAMENTO } from '../../core/mock/mock-dados';
import { NovoItemPedido, NovoPedido, Produto } from '../../core/models/models';
import { PortalApiService } from '../../core/services/portal-api.service';
import { totalItem, totalPedido, validarPedido } from '../../shared/pedido-regras';

interface LinhaPedido extends NovoItemPedido {
  id: number;
}

/** Inclusão de pedido de venda (POST /pedidos -> ExecAuto MATA410). */
@Component({
  selector: 'app-pedido-form-page',
  imports: [PoModule, FormsModule, CurrencyPipe],
  styleUrl: './pedido-form-page.scss',
  template: `
    <po-page-edit p-title="Novo pedido de venda" (p-save)="salvar()" (p-cancel)="cancelar()" [p-disable-submit]="salvando()">
      <div class="po-row">
        <po-select
          class="po-md-6"
          name="cliente"
          p-label="Cliente"
          p-required="true"
          [p-options]="opcoesClientes()"
          [ngModel]="clienteLoja"
          (ngModelChange)="clienteLoja = $event"
        />
        <po-select
          class="po-md-3"
          name="condicao"
          p-label="Condição de pagamento"
          p-required="true"
          [p-options]="condicoes"
          [ngModel]="condicaoPagamento"
          (ngModelChange)="condicaoPagamento = $event"
        />
        <po-info class="po-md-3 total" p-label="Total do pedido" [p-value]="(total() | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR') ?? ''" />
      </div>

      <po-divider p-label="Itens" />

      @for (linha of linhas(); track linha.id; let i = $index) {
        <div class="po-row linha">
          <po-select
            class="po-md-5"
            [name]="'produto' + linha.id"
            [p-label]="'Produto do item ' + (i + 1)"
            [p-options]="opcoesProdutos()"
            [ngModel]="linha.produto"
            (ngModelChange)="trocarProduto(linha.id, $event)"
          />
          <po-number
            class="po-md-2"
            [name]="'qtd' + linha.id"
            p-label="Quantidade"
            [p-min]="1"
            [ngModel]="linha.quantidade"
            (ngModelChange)="atualizar(linha.id, { quantidade: $event })"
          />
          <po-decimal
            class="po-md-2"
            [name]="'preco' + linha.id"
            p-label="Preço unitário"
            [p-decimals-length]="2"
            [ngModel]="linha.precoUnitario"
            (ngModelChange)="atualizar(linha.id, { precoUnitario: $event })"
          />
          <po-info class="po-md-2" p-label="Total do item" [p-value]="(totalLinha(linha) | currency: 'BRL' : 'symbol' : '1.2-2' : 'pt-BR') ?? ''" />
          <div class="po-md-1 remover">
            <po-button p-icon="an an-trash" p-kind="tertiary" p-label="Remover" [p-disabled]="linhas().length === 1" (p-click)="remover(linha.id)" />
          </div>
          @let s = saldo(linha.produto);
          @if (s !== null) {
            <p class="po-md-12 saldo" [class.insuficiente]="s < linha.quantidade">Disponível em estoque: {{ s }}</p>
          }
        </div>
      }

      <po-button p-label="Adicionar item" p-icon="an an-plus" (p-click)="adicionar()" />
    </po-page-edit>
  `,
})
export class PedidoFormPage implements OnInit {
  private readonly api = inject(PortalApiService);
  private readonly router = inject(Router);
  private readonly notificacao = inject(PoNotificationService);

  /** Pré-seleção vinda da tela de clientes (?cliente=000001&loja=01). */
  readonly cliente = input<string>();
  readonly loja = input<string>();

  clienteLoja = '';
  condicaoPagamento = '001';
  readonly condicoes: PoSelectOption[] = CONDICOES_PAGAMENTO;

  private proximoId = 1;
  readonly linhas = signal<LinhaPedido[]>([this.novaLinha()]);
  readonly salvando = signal(false);
  readonly total = computed(() => totalPedido(this.linhas()));

  private readonly produtos = toSignal(this.api.produtos({ pageSize: 100 }).pipe(map((r) => r.items)), { initialValue: [] as Produto[] });

  readonly opcoesClientes = toSignal(
    this.api.clientes({ pageSize: 100 }).pipe(
      map((r): PoSelectOption[] =>
        r.items.filter((c) => !c.bloqueado).map((c) => ({ value: `${c.codigo}|${c.loja}`, label: `${c.codigo}/${c.loja} - ${c.nome}` })),
      ),
    ),
    { initialValue: [] as PoSelectOption[] },
  );

  readonly opcoesProdutos = computed<PoSelectOption[]>(() =>
    this.produtos()
      .filter((p) => !p.bloqueado)
      .map((p) => ({ value: p.codigo, label: `${p.codigo} - ${p.descricao}` })),
  );

  ngOnInit(): void {
    if (this.cliente() && this.loja()) {
      this.clienteLoja = `${this.cliente()}|${this.loja()}`;
    }
  }

  totalLinha(linha: LinhaPedido): number {
    return totalItem(linha);
  }

  saldo(codigo: string): number | null {
    return this.produtos().find((p) => p.codigo === codigo)?.saldoDisponivel ?? null;
  }

  trocarProduto(id: number, codigo: string): void {
    const produto = this.produtos().find((p) => p.codigo === codigo);
    this.atualizar(id, { produto: codigo, precoUnitario: produto?.precoVenda ?? 0 });
  }

  atualizar(id: number, mudanca: Partial<NovoItemPedido>): void {
    this.linhas.update((linhas) => linhas.map((l) => (l.id === id ? { ...l, ...mudanca } : l)));
  }

  adicionar(): void {
    this.linhas.update((linhas) => [...linhas, this.novaLinha()]);
  }

  remover(id: number): void {
    this.linhas.update((linhas) => linhas.filter((l) => l.id !== id));
  }

  salvar(): void {
    const [cliente = '', loja = ''] = this.clienteLoja.split('|');
    const pedido: NovoPedido = {
      cliente,
      loja,
      condicaoPagamento: this.condicaoPagamento,
      itens: this.linhas().map(({ produto, quantidade, precoUnitario }) => ({ produto, quantidade, precoUnitario })),
    };

    const erros = validarPedido(pedido);
    if (erros.length) {
      this.notificacao.warning(erros.join(' '));
      return;
    }

    this.salvando.set(true);
    this.api.criarPedido(pedido).subscribe({
      next: (criado) => {
        this.notificacao.success(`Pedido ${criado.numero} incluído no Protheus.`);
        this.router.navigate(['/pedidos', criado.numero]);
      },
      error: () => this.salvando.set(false),
    });
  }

  cancelar(): void {
    this.router.navigate(['/pedidos']);
  }

  private novaLinha(): LinhaPedido {
    return { id: this.proximoId++, produto: '', quantidade: 1, precoUnitario: 0 };
  }
}
