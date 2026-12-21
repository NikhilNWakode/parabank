import { test, expect } from '../../src/fixtures';

/** POST /requestLoan - test cases: docs/test-cases/api-test-cases.md */
test.describe('API: loans', { tag: ['@api', '@loans'] }, () => {
  test('API-LOAN-001 an affordable loan is approved, opens a loan account and takes the down payment', { tag: ['@smoke', '@positive'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const before = await api.getBalanceCents(customer.checkingAccountId);

    const res = await api.requestLoan(customer.id, '1000', '100', customer.checkingAccountId);

    expect(res.status()).toBe(200);
    const loan = await res.json();
    expect(loan).toMatchObject({ approved: true, accountId: expect.any(Number) });

    const loanAccount = (await api.getAccounts(customer.id)).find((a) => a.id === loan.accountId);
    expect(loanAccount).toMatchObject({ customerId: customer.id, type: 'LOAN' });
    expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before - 100_00);
  });

  // Data-driven: one test per row.
  const deniedCases = [
    { id: 'API-LOAN-002', title: 'a loan far beyond the customer\'s means', amount: '1000000', downPayment: '1' },
    { id: 'API-LOAN-003', title: 'a down payment larger than the balance', amount: '1000', downPayment: '999999' },
    { id: 'API-LOAN-004', title: 'a negative loan amount', amount: '-1000', downPayment: '0' },
  ];
  for (const c of deniedCases) {
    test(`${c.id} ${c.title} is denied and no account is opened`, { tag: ['@negative', '@boundary'] }, async ({
      api,
      registeredCustomer: customer,
    }) => {
      const before = await api.getBalanceCents(customer.checkingAccountId);

      const res = await api.requestLoan(customer.id, c.amount, c.downPayment, customer.checkingAccountId);

      expect(res.status()).toBe(200); // a denied loan is a business answer, not an HTTP error
      const loan = await res.json();
      expect(loan).toMatchObject({ approved: false, accountId: null, message: expect.any(String) });
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before);
      expect(await api.getAccounts(customer.id)).toHaveLength(1);
    });
  }
});
