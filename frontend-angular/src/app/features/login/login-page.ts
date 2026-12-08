import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PoModule } from '@po-ui/ng-components';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

/** Login com usuário e senha do Protheus (OAuth2). */
@Component({
  selector: 'app-login-page',
  imports: [PoModule, FormsModule],
  styleUrl: './login-page.scss',
  template: `
    <main class="login">
      <section class="cartao">
        <h1>Portal de Vendas</h1>
        <p class="subtitulo">Pedidos de venda integrados ao Protheus</p>

        @if (demo) {
          <p class="aviso-demo">Modo demonstração: entre com qualquer usuário e senha.</p>
        }

        <form #form="ngForm" (ngSubmit)="entrar()">
          <po-login name="usuario" [(ngModel)]="usuario" p-label="Usuário do Protheus" p-required="true" />
          <po-password name="senha" [(ngModel)]="senha" p-label="Senha" p-required="true" />
          <po-button p-label="Entrar" p-kind="primary" [p-loading]="carregando()" [p-disabled]="!!form.invalid" (p-click)="entrar()" />
        </form>
      </section>
    </main>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly demo = environment.useMock;
  readonly carregando = signal(false);
  usuario = this.demo ? 'felipe.ribeiro' : '';
  senha = this.demo ? 'demo' : '';

  entrar(): void {
    this.carregando.set(true);
    this.auth.entrar(this.usuario, this.senha).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => this.carregando.set(false),
    });
  }
}
