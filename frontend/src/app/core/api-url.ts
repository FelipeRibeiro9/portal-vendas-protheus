import { InjectionToken } from '@angular/core';

/**
 * Endereço base da API. Em desenvolvimento o proxy do Angular (proxy.conf.json)
 * encaminha /api para o servidor simulado ou para o REST do Protheus.
 */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => '/api/portalvendas/v1',
});
