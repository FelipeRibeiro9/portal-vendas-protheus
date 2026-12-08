import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PoLanguageService, PoMenuItem, PoMenuModule, PoToolbarModule } from '@po-ui/ng-components';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PoToolbarModule, PoMenuModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  constructor() {
    inject(PoLanguageService).setLanguage('pt');
  }

  readonly menus: PoMenuItem[] = [
    { label: 'Visão geral', icon: 'an an-chart-bar', shortLabel: 'Início', link: '/dashboard' },
    { label: 'Clientes', icon: 'an an-users', shortLabel: 'Clientes', link: '/clientes' },
    { label: 'Pedidos de venda', icon: 'an an-shopping-cart', shortLabel: 'Pedidos', link: '/pedidos' },
    { label: 'Novo pedido', icon: 'an an-plus-circle', shortLabel: 'Novo', link: '/pedidos/novo' },
  ];
}
