import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { PoNotificationService } from '@po-ui/ng-components';
import { catchError, throwError } from 'rxjs';
import { ApiErro } from '../models/models';
import { AuthService } from '../services/auth.service';

/**
 * Mostra os erros da API (padrão TOTVS: code/message/detailedMessage)
 * como notificação do PO UI e volta ao login quando o token expira.
 */
export const erroInterceptor: HttpInterceptorFn = (req, next) => {
  const notificacao = inject(PoNotificationService);
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status === 401) {
        auth.sair();
        router.navigate(['/login']);
        notificacao.warning('Sua sessão expirou. Entre novamente.');
      } else {
        notificacao.error(mensagemDeErro(erro));
      }
      return throwError(() => erro);
    }),
  );
};

export function mensagemDeErro(erro: HttpErrorResponse): string {
  if (erro.status === 0) {
    return 'Não foi possível falar com o Protheus. Verifique se o servidor REST está no ar.';
  }
  const corpo = erro.error as Partial<ApiErro> | null;
  if (corpo?.message) {
    return corpo.detailedMessage ? `${corpo.message} ${corpo.detailedMessage}` : corpo.message;
  }
  return `Erro inesperado (${erro.status}).`;
}
