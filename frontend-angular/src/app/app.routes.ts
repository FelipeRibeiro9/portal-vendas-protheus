import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/login/login-page').then((m) => m.LoginPage), title: 'Entrar | Portal de Vendas' },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage), title: 'Painel | Portal de Vendas' },
      { path: 'clientes', loadComponent: () => import('./features/clientes/clientes-page').then((m) => m.ClientesPage), title: 'Clientes | Portal de Vendas' },
      { path: 'produtos', loadComponent: () => import('./features/produtos/produtos-page').then((m) => m.ProdutosPage), title: 'Produtos | Portal de Vendas' },
      { path: 'pedidos', loadComponent: () => import('./features/pedidos/pedidos-lista-page').then((m) => m.PedidosListaPage), title: 'Pedidos | Portal de Vendas' },
      { path: 'pedidos/novo', loadComponent: () => import('./features/pedidos/pedido-form-page').then((m) => m.PedidoFormPage), title: 'Novo pedido | Portal de Vendas' },
      { path: 'pedidos/:numero', loadComponent: () => import('./features/pedidos/pedido-detalhe-page').then((m) => m.PedidoDetalhePage), title: 'Pedido | Portal de Vendas' },
    ],
  },
  { path: '**', redirectTo: '' },
];
