import { test, expect } from '../../src/fixtures';

/**
 * Basic authentication and authorization checks of the REST API.
 *
 * Safety rule: these tests only touch customers they create themselves. "Another customer"
 * is always a second customer created in the same test. Existing demo data is never touched.
 * The `api` fixture sends no login credentials, so every request here is anonymous.
 */
test.describe('API: authorization', { tag: ['@api', '@security'] }, () => {
  test('API-SEC-001 responses carry the X-Content-Type-Options: nosniff header', { tag: '@positive' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const res = await api.account(customer.checkingAccountId);

    expect(res.headers()['x-content-type-options']).toBe('nosniff');
  });

  test('API-SEC-002 the customer data never contains the password', { tag: '@positive' }, async ({ api, registeredCustomer: customer }) => {
    const body = await (await api.customer(customer.id)).text();

    expect(body).not.toContain(customer.password);
    expect(body.toLowerCase()).not.toContain('password');
  });

  test.describe('known defects (BUG-010: the REST API has no authentication)', () => {
    test('API-SEC-003 reading a customer profile requires a login', { tag: ['@negative', '@known-bug'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      test.fail(true, 'BUG-010: anyone can read any customer profile, including the SSN');
      const res = await api.customer(customer.id);

      expect([401, 403]).toContain(res.status());
    });

    test('API-SEC-004 an anonymous caller cannot move money out of another customer\'s account', { tag: ['@negative', '@known-bug'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      const otherCustomer = await api.createCustomer();
      const before = await api.getBalanceCents(otherCustomer.checkingAccountId);

      test.fail(true, 'BUG-010: an anonymous transfer between two customers\' accounts succeeds');
      const res = await api.transfer(otherCustomer.checkingAccountId, customer.checkingAccountId, '20.00');

      expect.soft([401, 403], `HTTP status (got ${res.status()})`).toContain(res.status());
      expect(await api.getBalanceCents(otherCustomer.checkingAccountId), 'other customer\'s balance must not change').toBe(before);
    });

    test('API-SEC-005 an anonymous caller cannot change another customer\'s password', { tag: ['@negative', '@known-bug'] }, async ({ api }) => {
      const otherCustomer = await api.createCustomer();

      test.fail(true, 'BUG-010: anyone can change any customer\'s profile, including the password');
      const res = await api.updateCustomer(otherCustomer.id, {
        firstName: otherCustomer.firstName,
        lastName: otherCustomer.lastName,
        street: otherCustomer.address.street,
        city: otherCustomer.address.city,
        state: otherCustomer.address.state,
        zipCode: otherCustomer.address.zipCode,
        phoneNumber: otherCustomer.phoneNumber,
        ssn: otherCustomer.ssn,
        username: otherCustomer.username,
        password: 'Changed123!',
      });

      expect.soft([401, 403], `HTTP status (got ${res.status()})`).toContain(res.status());
      const loginWithOriginalPassword = await api.login(otherCustomer.username, otherCustomer.password);
      expect(loginWithOriginalPassword.status(), 'the original password must still work').toBe(200);
    });

    test('API-SEC-006 an account cannot be funded from another customer\'s account', { tag: ['@negative', '@known-bug'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      const otherCustomer = await api.createCustomer();
      const before = await api.getBalanceCents(otherCustomer.checkingAccountId);

      test.fail(true, 'BUG-010: createAccount accepts a source account owned by a different customer');
      const res = await api.createAccount(customer.id, 'CHECKING', otherCustomer.checkingAccountId);

      expect.soft(res.ok(), `HTTP status (got ${res.status()})`).toBe(false);
      expect(await api.getBalanceCents(otherCustomer.checkingAccountId), 'other customer\'s balance must not change').toBe(before);
    });
  });
});
