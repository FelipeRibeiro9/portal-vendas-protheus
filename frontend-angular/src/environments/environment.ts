/**
 * Ambiente padrão: modo demonstração.
 * As chamadas HTTP são respondidas por um back-end em memória (MockApiInterceptor)
 * com as mesmas regras da API TLPP, então o portal roda sem Protheus.
 */
export const environment = {
  production: false,
  useMock: true,
  apiUrl: '/api/portal-vendas/v1',
  authUrl: '/api/oauth2/v1/token',
  /** Empresa,filial no padrão do header tenantId do Protheus */
  tenantId: '99,01',
};
