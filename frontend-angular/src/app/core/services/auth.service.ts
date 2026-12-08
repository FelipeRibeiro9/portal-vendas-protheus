import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

interface TokenProtheus {
  access_token: string;
  token_type: string;
  expires_in: number;
}

const CHAVE_TOKEN = 'portal-vendas.token';
const CHAVE_USUARIO = 'portal-vendas.usuario';

/**
 * Login no OAuth2 padrão do Protheus (POST /api/oauth2/v1/token,
 * grant_type=password). O token fica no sessionStorage: some ao fechar a aba.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly token = signal<string | null>(sessionStorage.getItem(CHAVE_TOKEN));
  readonly usuario = signal<string | null>(sessionStorage.getItem(CHAVE_USUARIO));
  readonly autenticado = computed(() => !!this.token());

  entrar(usuario: string, senha: string): Observable<void> {
    const params = new HttpParams().set('grant_type', 'password').set('username', usuario).set('password', senha);

    return this.http.post<TokenProtheus>(environment.authUrl, null, { params }).pipe(
      map((resposta) => {
        sessionStorage.setItem(CHAVE_TOKEN, resposta.access_token);
        sessionStorage.setItem(CHAVE_USUARIO, usuario);
        this.token.set(resposta.access_token);
        this.usuario.set(usuario);
      }),
    );
  }

  sair(): void {
    sessionStorage.removeItem(CHAVE_TOKEN);
    sessionStorage.removeItem(CHAVE_USUARIO);
    this.token.set(null);
    this.usuario.set(null);
  }
}
