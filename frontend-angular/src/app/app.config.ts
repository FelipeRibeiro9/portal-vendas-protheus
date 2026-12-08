import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';

import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { erroInterceptor } from './core/interceptors/erro.interceptor';
import { mockApiInterceptor } from './core/interceptors/mock-api.interceptor';

registerLocaleData(localePt);

/** Ordem: token/tenant -> tratamento de erro -> (modo demonstração responde por último). */
const interceptors: HttpInterceptorFn[] = [authInterceptor, erroInterceptor, ...(environment.useMock ? [mockApiInterceptor] : [])];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors(interceptors)),
    { provide: LOCALE_ID, useValue: 'pt-BR' },
  ],
};
