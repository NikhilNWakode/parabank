import { test, expect } from '../../src/fixtures';
import type { Account } from '../../src/ParaBankApi';
import { toCents } from '../../src/money';

/** Customers and accounts endpoints - test cases: docs/test-cases/api-test-cases.md */
test.describe('API: customers and accounts', { tag: ['@api', '@accounts'] }, () => {
  test('API-ACC-001 GET customer returns the registered profile', { tag: '@positive' }, async ({ api, registeredCustomer: customer }) => {
    const res = await api.customer(customer.id);

    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ id: customer.id, firstName: customer.firstName, lastName: customer.lastName });
  });

  test('API-ACC-002 a new customer has exactly one CHECKING account with money in it', { tag: ['@smoke', '@positive'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const res = await api.customerAccounts(customer.id);

    expect(res.status()).toBe(200);
    const accounts: Account[] = await res.json();
    expect(accounts).toEqual([
      { id: expect.any(Number), customerId: customer.id, type: 'CHECKING', balance: expect.any(Number) },
    ]);
    expect(accounts[0]?.balance).toBeGreaterThan(0);
  });

  test('API-ACC-003 GET account by id matches the entry in the customer\'s list', { tag: '@positive' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const [listed] = await api.getAccounts(customer.id);

    const res = await api.account(customer.checkingAccountId);

    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual(listed);
  });

  for (const type of ['SAVINGS', 'CHECKING'] as const) {
    test(`API-ACC-004 createAccount opens a ${type} account funded from the source account`, { tag: '@positive' }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      const sourceBefore = await api.getBalanceCents(customer.checkingAccountId);

      const res = await api.createAccount(customer.id, type, customer.checkingAccountId);

      expect(res.status()).toBe(200);
      const created: Account = await res.json();
      expect(created).toMatchObject({ customerId: customer.id, type });
      // The opening deposit moves from the source account: no money is created or lost.
      // (The amount is the site's minimum deposit; the UI test TC-ACC-003 checks it against the page text.)
      const openingDeposit = await api.getBalanceCents(created.id);
      expect(openingDeposit).toBeGreaterThan(0);
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(sourceBefore - openingDeposit);
      const ids = (await api.getAccounts(customer.id)).map((a) => a.id);
      expect(ids.sort()).toEqual([customer.checkingAccountId, created.id].sort());
    });
  }

  test('API-ACC-005 unknown ids are rejected with a "could not find" message', { tag: '@negative' }, async ({ api }) => {
    const account = await api.account(999_999_999);
    expect(account.ok()).toBe(false);
    expect(await account.text()).toBe('Could not find account #999999999');

    const customer = await api.customer(999_999_999);
    expect(customer.ok()).toBe(false);
    expect(await customer.text()).toBe('Could not find customer #999999999');
  });

  test('API-ACC-006 a non-numeric account id returns 404', { tag: ['@negative', '@boundary'] }, async ({ api }) => {
    const res = await api.account('abc');

    expect(res.status()).toBe(404);
  });

  test('API-ACC-007 unknown resources answer 404 Not Found (BUG-011)', { tag: ['@negative', '@known-bug'] }, async ({ api }) => {
    test.fail(true, 'BUG-011: a missing account, customer or transaction returns 400 instead of 404');
    // expect.soft: all three are checked even if the first one fails.
    expect.soft((await api.account(999_999_999)).status(), 'GET accounts/999999999').toBe(404);
    expect.soft((await api.customer(999_999_999)).status(), 'GET customers/999999999').toBe(404);
    expect.soft((await api.transaction(999_999_999)).status(), 'GET transactions/999999999').toBe(404);
  });

  test('API-ACC-008 the createAccount response shows the funded balance (BUG-012)', { tag: '@known-bug' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    test.fail(true, 'BUG-012: createAccount responds with balance 0 although the new account holds the opening deposit');
    const res = await api.createAccount(customer.id, 'SAVINGS', customer.checkingAccountId);

    expect(res.status()).toBe(200);
    const created: Account = await res.json();
    expect(toCents(created.balance), 'balance in the response').toBe(await api.getBalanceCents(created.id));
  });
});
