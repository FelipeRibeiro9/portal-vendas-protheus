import { Component, OnInit, inject, signal } from '@angular/core';
import { PoModule, PoNotificationService, PoPageFilter, PoTableColumn } from '@po-ui/ng-components';

import { Cliente } from '../../core/models';
import { PortalApiService } from '../../core/portal-api.service';
import { formatarCnpj } from '../../core/formatos';

@Component({
  selector: 'app-clientes',
  imports: [PoModule],
  templateUrl: './clientes.html',
})
export class ClientesPage implements OnInit {
  private readonly api = inject(PortalApiService);
  private readonly notificacao = inject(PoNotificationService);

  readonly clientes = signal<Cliente[]>([]);
  readonly carregando = signal(false);
  readonly temMais = signal(false);

  private pagina = 1;
  private busca = '';

  readonly filtro: PoPageFilter = {
    action: this.pesquisar.bind(this),
    placeholder: 'Nome, CNPJ, código ou cidade',
  };

  readonly colunas: PoTableColumn[] = [
    { property: 'id', label: 'Cód./Loja', width: '110px' },
    { property: 'nome', label: 'Razão social' },
    { property: 'cnpjFormatado', label: 'CNPJ', width: '190px' },
    { property: 'cidadeUf', label: 'Cidade', width: '200px' },
    { property: 'limiteCredito', label: 'Limite de crédito', type: 'currency', format: 'BRL' },
    {
      property: 'situacao',
      label: 'Situação',
      type: 'label',
      width: '110px',
      labels: [
        { value: 'ativo', label: 'Ativo', color: 'color-11' },
        { value: 'bloqueado', label: 'Bloqueado', color: 'color-07' },
      ],
    },
  ];

  ngOnInit(): void {
    this.carregar(true);
  }

  pesquisar(termo: string): void {
    this.busca = termo ?? '';
    this.carregar(true);
  }

  carregarMais(): void {
    this.carregar(false);
  }

  private carregar(reiniciar: boolean): void {
    if (reiniciar) this.pagina = 1;
    this.carregando.set(true);
    this.api.listarClientes(this.pagina, 10, this.busca).subscribe({
      next: (resp) => {
        const linhas = resp.items.map((c) => ({ ...c, cnpjFormatado: formatarCnpj(c.cnpj), cidadeUf: `${c.cidade} / ${c.uf}`, situacao: c.bloqueado ? 'bloqueado' : 'ativo' }));
        this.clientes.set(reiniciar ? linhas : [...this.clientes(), ...linhas]);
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
