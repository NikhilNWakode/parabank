import { test, expect } from '../../src/fixtures';

/**
 * If ParaBank renames or removes an endpoint these tests use, this test fails first,
 * with a clear list of what is missing.
 */
test.describe('API: OpenAPI contract', { tag: ['@api', '@contract'] }, () => {
  test('API-CON-001 the published OpenAPI spec lists every endpoint the tests use', { tag: '@smoke' }, async ({ api }) => {
    const res = await api.openApiSpec();

    expect(res.status()).toBe(200);
    const spec = await res.json();
    expect(spec.info.title).toBe('The ParaBank REST API');

    const usedEndpoints = [
      'get /login/{username}/{password}',
      'get /customers/{customerId}',
      'post /customers/update/{customerId}',
      'get /customers/{customerId}/accounts',
      'get /accounts/{accountId}',
      'post /createAccount',
      'post /transfer',
      'post /deposit',
      'post /withdraw',
      'post /billpay',
      'post /requestLoan',
      'get /accounts/{accountId}/transactions',
      'get /transactions/{transactionId}',
      'get /accounts/{accountId}/transactions/amount/{amount}',
      'get /accounts/{accountId}/transactions/month/{month}/type/{type}',
    ];
    const missing = usedEndpoints.filter((endpoint) => {
      const [method, path] = endpoint.split(' ');
      return !spec.paths[path!]?.[method!];
    });
    expect(missing, 'endpoints used by the tests but missing from openapi.json').toEqual([]);
  });
});
