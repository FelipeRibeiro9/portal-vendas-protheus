import { Component, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { PoMenuItem, PoModule, PoToolbarAction, PoToolbarProfile } from '@po-ui/ng-components';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/services/auth.service';

/** Moldura do portal: barra superior, menu lateral e área de conteúdo. */
@Component({
  selector: 'app-shell',
  imports: [PoModule, RouterOutlet],
  template: `
    <div class="po-wrapper">
      <po-toolbar p-title="Portal de Vendas · Protheus" [p-profile]="perfil()" [p-profile-actions]="acoesPerfil" />
      <po-menu [p-menus]="menus" [p-filter]="true" />
      <router-outlet />
    </div>
  `,
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly menus: PoMenuItem[] = [
    { label: 'Painel', shortLabel: 'Painel', icon: 'an an-chart-bar', link: '/dashboard' },
    { label: 'Pedidos de venda', shortLabel: 'Pedidos', icon: 'an an-shopping-cart', link: '/pedidos' },
    { label: 'Novo pedido', shortLabel: 'Novo', icon: 'an an-plus-circle', link: '/pedidos/novo' },
    { label: 'Clientes', shortLabel: 'Clientes', icon: 'an an-users', link: '/clientes' },
    { label: 'Produtos', shortLabel: 'Produtos', icon: 'an an-package', link: '/produtos' },
  ];

  readonly perfil = computed<PoToolbarProfile>(() => ({
    title: this.auth.usuario() ?? '',
    subtitle: environment.useMock ? 'Modo demonstração' : `Empresa/filial ${environment.tenantId}`,
  }));

  readonly acoesPerfil: PoToolbarAction[] = [
    { label: 'Sair', icon: 'an an-sign-out', action: () => this.sair() },
  ];

  private sair(): void {
    this.auth.sair();
    this.router.navigate(['/login']);
  }
}
