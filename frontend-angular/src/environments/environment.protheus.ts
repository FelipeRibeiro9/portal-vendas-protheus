/**
 * Ambiente conectado a um Protheus real (ng serve --configuration protheus).
 * Ajuste a URL do servidor REST TLPP e a empresa/filial.
 */
export const environment = {
  production: false,
  useMock: false,
  apiUrl: 'http://localhost:8181/api/portal-vendas/v1',
  authUrl: 'http://localhost:8181/api/oauth2/v1/token',
  tenantId: '99,01',
};
