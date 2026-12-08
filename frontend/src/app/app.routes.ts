import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.DashboardPage) },
  { path: 'clientes', loadComponent: () => import('./pages/clientes/clientes').then((m) => m.ClientesPage) },
  { path: 'pedidos', loadComponent: () => import('./pages/pedidos/pedidos').then((m) => m.PedidosPage) },
  { path: 'pedidos/novo', loadComponent: () => import('./pages/novo-pedido/novo-pedido').then((m) => m.NovoPedidoPage) },
  { path: '**', redirectTo: 'dashboard' },
];
