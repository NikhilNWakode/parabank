import { test, expect } from '../../src/fixtures';
import type { Transaction } from '../../src/ParaBankApi';
import { buildPayee } from '../../src/testData';
import { toAmountInput } from '../../src/money';

/**
 * Money movement and transaction history: transfer, deposit, withdraw, bill pay.
 * Test cases: docs/test-cases/api-test-cases.md
 */

test.describe('API: transfers', { tag: ['@api', '@transfer'] }, () => {
  test('API-TRF-001 a transfer moves the exact amount and confirms it in plain text', { tag: ['@smoke', '@positive'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const from = customer.checkingAccountId;
    const to = (await api.openAccount(customer.id, 'SAVINGS', from)).id;
    const fromBefore = await api.getBalanceCents(from);
    const toBefore = await api.getBalanceCents(to);

    const res = await api.transfer(from, to, '33.33');

    expect(res.status()).toBe(200);
    expect(await res.text()).toBe(`Successfully transferred $33.33 from account #${from} to account #${to}`);
    expect(await api.getBalanceCents(from)).toBe(fromBefore - 33_33);
    expect(await api.getBalanceCents(to)).toBe(toBefore + 33_33);
  });

  test('API-TRF-002 a transfer creates a debit and a credit, which can be found by id and by amount', { tag: '@positive' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const savings = (await api.openAccount(customer.id, 'SAVINGS', customer.checkingAccountId)).id;
    await api.transfer(customer.checkingAccountId, savings, '21.07');

    const debit = (await api.getTransactions(customer.checkingAccountId)).find((t) => t.amount === 21.07);
    const credit = (await api.getTransactions(savings)).find((t) => t.amount === 21.07);
    expect(debit).toMatchObject({ type: 'Debit', description: 'Funds Transfer Sent' });
    expect(credit).toMatchObject({ type: 'Credit', description: 'Funds Transfer Received' });

    const byId = await api.transaction(debit!.id);
    expect(byId.status()).toBe(200);
    expect(await byId.json()).toEqual(debit);

    const byAmount: Transaction[] = await (await api.transactionsByAmount(savings, '21.07')).json();
    expect(byAmount.map((t) => t.id)).toEqual([credit!.id]);
  });

  test('API-TRF-003 the type filter returns only transactions of that type', { tag: '@positive' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const savings = (await api.openAccount(customer.id, 'SAVINGS', customer.checkingAccountId)).id;
    await api.transfer(customer.checkingAccountId, savings, '5.00');
    await api.transfer(savings, customer.checkingAccountId, '2.00');

    const res = await api.transactionsByType(savings, 'Credit');

    expect(res.status()).toBe(200);
    const credits: Transaction[] = await res.json();
    expect(credits.length).toBeGreaterThan(0);
    expect(credits.every((t) => t.type === 'Credit')).toBe(true);
  });

  // The REST API answers a missing amount with 500 (an HTML error page) and a non-numeric amount
  // with 404. These tests check what must always hold: the request fails and no money moves.
  // The correct status code (400) is checked by API-TRF-012 (BUG-011).
  test('API-TRF-004 a transfer without an amount is rejected and moves no money', { tag: '@negative' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const savings = (await api.openAccount(customer.id, 'SAVINGS', customer.checkingAccountId)).id;
    const before = await api.getBalanceCents(customer.checkingAccountId);

    const res = await api.postRaw('transfer', { fromAccountId: customer.checkingAccountId, toAccountId: savings });

    expect(res.ok(), `HTTP ${res.status()}`).toBe(false);
    expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before);
  });

  test('API-TRF-005 a non-numeric amount is rejected and moves no money', { tag: '@negative' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const savings = (await api.openAccount(customer.id, 'SAVINGS', customer.checkingAccountId)).id;
    const before = await api.getBalanceCents(customer.checkingAccountId);

    const res = await api.transfer(customer.checkingAccountId, savings, 'abc');

    expect(res.ok(), `HTTP ${res.status()}`).toBe(false);
    expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before);
  });

  test('API-TRF-006 a transfer from an unknown account is rejected', { tag: '@negative' }, async ({ api, registeredCustomer: customer }) => {
    const res = await api.transfer(999_999_999, customer.checkingAccountId, '1.00');

    expect(res.status()).toBe(400);
    expect(await res.text()).toContain('Could not find account');
  });

  test.describe('known defects', () => {
    // Data-driven: one test per row.
    const invalidAmounts = [
      { id: 'API-TRF-007', bug: 'BUG-005', title: 'a negative amount', amount: '-50.00' },
      { id: 'API-TRF-008', bug: 'BUG-008', title: 'a zero amount', amount: '0' },
      { id: 'API-TRF-009', bug: 'BUG-006', title: 'an amount above the balance', amount: 'balance + 0.01' },
    ];
    for (const c of invalidAmounts) {
      test(`${c.id} ${c.title} is refused and the balances stay the same (${c.bug})`, {
        tag: ['@negative', '@boundary', '@known-bug'],
      }, async ({ api, registeredCustomer: customer }) => {
        const savings = (await api.openAccount(customer.id, 'SAVINGS', customer.checkingAccountId)).id;
        const before = { savings: await api.getBalanceCents(savings), checking: await api.getBalanceCents(customer.checkingAccountId) };
        const amount = c.amount === 'balance + 0.01' ? toAmountInput(before.savings + 1) : c.amount;

        test.fail(true, `${c.bug}: a transfer with ${c.title} is accepted (HTTP 200)`);
        const res = await api.transfer(savings, customer.checkingAccountId, amount);

        expect.soft(res.status(), `HTTP status for amount ${amount}`).toBe(400);
        const after = { savings: await api.getBalanceCents(savings), checking: await api.getBalanceCents(customer.checkingAccountId) };
        expect(after).toEqual(before);
      });
    }

    test('API-TRF-010 an amount with 3 decimal places is refused and the account still works (BUG-007)', {
      tag: ['@negative', '@boundary', '@known-bug'],
    }, async ({ api, registeredCustomer: customer }) => {
      const savings = (await api.openAccount(customer.id, 'SAVINGS', customer.checkingAccountId)).id;

      test.fail(true, 'BUG-007: $1.005 is accepted, after which the account endpoints return HTTP 500');
      const res = await api.transfer(customer.checkingAccountId, savings, '1.005');

      expect.soft(res.status(), 'transfer of 1.005').toBe(400);
      expect((await api.account(customer.checkingAccountId)).status(), 'account still readable afterwards').toBe(200);
    });

    test('API-TRF-011 a transfer to the same account is refused (BUG-008)', { tag: ['@negative', '@known-bug'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      test.fail(true, 'BUG-008: a transfer from an account to itself is accepted');
      const res = await api.transfer(customer.checkingAccountId, customer.checkingAccountId, '5.00');

      expect(res.status()).toBe(400);
    });

    test('API-TRF-012 malformed transfer requests get 400 with a JSON explanation (BUG-011)', { tag: ['@negative', '@known-bug'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      const accounts = { fromAccountId: customer.checkingAccountId, toAccountId: customer.checkingAccountId };

      test.fail(true, 'BUG-011: a missing amount returns 500 (HTML page); a non-numeric amount returns 404');
      const missing = await api.postRaw('transfer', accounts);
      const nonNumeric = await api.postRaw('transfer', { ...accounts, amount: 'abc' });

      expect.soft(missing.status(), 'missing amount').toBe(400);
      expect.soft(missing.headers()['content-type'] ?? '', 'missing amount content type').toContain('json');
      expect.soft(nonNumeric.status(), 'non-numeric amount').toBe(400);
    });
  });
});

test.describe('API: deposit and withdraw', { tag: ['@api', '@transfer'] }, () => {
  test('API-DEP-001 a deposit increases the balance and is recorded as a credit', { tag: ['@smoke', '@positive'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const account = customer.checkingAccountId;
    const before = await api.getBalanceCents(account);

    const res = await api.deposit(account, '10.50');

    expect(res.status()).toBe(200);
    expect(await res.text()).toBe(`Successfully deposited $10.50 to account #${account}`);
    expect(await api.getBalanceCents(account)).toBe(before + 10_50);
    expect((await api.getTransactions(account)).find((t) => t.amount === 10.5)).toMatchObject({
      type: 'Credit',
      description: 'Deposit via Web Service',
    });
  });

  test('API-DEP-002 a withdrawal decreases the balance and is recorded as a debit', { tag: '@positive' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const account = customer.checkingAccountId;
    const before = await api.getBalanceCents(account);

    const res = await api.withdraw(account, '7.25');

    expect(res.status()).toBe(200);
    expect(await res.text()).toBe(`Successfully withdrew $7.25 from account #${account}`);
    expect(await api.getBalanceCents(account)).toBe(before - 7_25);
    expect((await api.getTransactions(account)).find((t) => t.amount === 7.25)?.type).toBe('Debit');
  });

  test('API-DEP-003 withdrawing the whole balance leaves exactly 0.00', { tag: '@boundary' }, async ({ api, registeredCustomer: customer }) => {
    const account = customer.checkingAccountId;
    const balance = await api.getBalanceCents(account);

    const res = await api.withdraw(account, toAmountInput(balance));

    expect(res.status()).toBe(200);
    expect(await api.getBalanceCents(account)).toBe(0);
  });

  test.describe('known defects', () => {
    test('API-DEP-004 withdrawing more than the balance is refused (BUG-006)', {
      tag: ['@negative', '@boundary', '@known-bug'],
    }, async ({ api, registeredCustomer: customer }) => {
      const account = customer.checkingAccountId;
      const before = await api.getBalanceCents(account);

      test.fail(true, 'BUG-006: withdraw has no insufficient-funds check');
      const res = await api.withdraw(account, toAmountInput(before + 1));

      expect.soft(res.status()).toBe(400);
      expect(await api.getBalanceCents(account)).toBe(before);
    });

    test('API-DEP-005 a negative deposit is refused (BUG-005)', { tag: ['@negative', '@known-bug'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      const account = customer.checkingAccountId;
      const before = await api.getBalanceCents(account);

      test.fail(true, 'BUG-005: a negative deposit is accepted and takes money out');
      const res = await api.deposit(account, '-5.00');

      expect.soft(res.status()).toBe(400);
      expect(await api.getBalanceCents(account)).toBe(before);
    });
  });
});

test.describe('API: bill pay', { tag: ['@api', '@billpay'] }, () => {
  test('API-BP-001 bill pay debits the account and returns payee, amount and account', { tag: ['@smoke', '@positive'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const account = customer.checkingAccountId;
    const payee = buildPayee({ name: 'Gas Company' });
    const before = await api.getBalanceCents(account);

    const res = await api.billPay(account, '15.40', payee);

    expect(res.status()).toBe(200);
    expect(await res.json()).toEqual({ payeeName: payee.name, amount: 15.4, accountId: account });
    expect(await api.getBalanceCents(account)).toBe(before - 15_40);
    expect((await api.getTransactions(account)).find((t) => t.amount === 15.4)).toMatchObject({
      type: 'Debit',
      description: `Bill Payment to ${payee.name}`,
    });
  });

  test('API-BP-002 bill pay without payee details is rejected and nothing is debited', { tag: '@negative' }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const account = customer.checkingAccountId;
    const before = await api.getBalanceCents(account);

    const res = await api.postRaw('billpay', { accountId: account, amount: '5.00' });

    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
    expect(await api.getBalanceCents(account)).toBe(before);
  });
});
