import { test, expect } from '../../src/fixtures';
import { toBillPayForm, type BillPayErrorId, type BillPayForm } from '../../src/pages/BillPayPage';
import { buildPayee } from '../../src/testData';
import { formatUsd, toAmountInput } from '../../src/money';

/**
 * Bill Pay - test cases: docs/test-cases/billpay-test-cases.md
 * Each test gets its own logged-in customer; balances are checked through the API.
 */

const EMPTY_FORM: BillPayForm = {
  name: '', street: '', city: '', state: '', zipCode: '', phoneNumber: '',
  accountNumber: '', verifyAccount: '', amount: '',
};

test.describe('Bill Pay', { tag: '@billpay' }, () => {
  // Asking for loggedInCustomer logs the browser in before the page is opened.
  test.beforeEach(async ({ loggedInCustomer, billPayPage }) => {
    await billPayPage.open();
  });

  test.describe('positive', () => {
    test('TC-BP-001 a valid payment debits the account and shows a confirmation', { tag: ['@smoke', '@positive'] }, async ({
      loggedInCustomer: customer,
      api,
      billPayPage,
    }) => {
      const payee = buildPayee();
      const before = await api.getBalanceCents(customer.checkingAccountId);

      const status = await billPayPage.pay(toBillPayForm(payee, '42.75'), customer.checkingAccountId);

      expect(status).toBe(200);
      await billPayPage.expectPaymentComplete(payee.name, '$42.75', customer.checkingAccountId);
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before - 42_75);
    });

    test('TC-BP-002 the payment is recorded in the account activity', { tag: '@positive' }, async ({
      loggedInCustomer: customer,
      billPayPage,
      accountDetailsPage,
    }) => {
      const payee = buildPayee({ name: 'Water Utility' });

      await billPayPage.pay(toBillPayForm(payee, '19.99'), customer.checkingAccountId);
      await billPayPage.expectPaymentComplete(payee.name, '$19.99', customer.checkingAccountId);

      await accountDetailsPage.open(customer.checkingAccountId);
      await expect(accountDetailsPage.transaction(`Bill Payment to ${payee.name}`, 'debit', '$19.99')).toHaveCount(1);
    });
  });

  test.describe('negative (form validation)', () => {
    test('TC-BP-003 an empty form shows every "required" message and sends nothing', { tag: ['@smoke', '@negative'] }, async ({
      loggedInCustomer: customer,
      api,
      billPayPage,
    }) => {
      const before = await api.getBalanceCents(customer.checkingAccountId);

      await billPayPage.submitInvalid(EMPTY_FORM, customer.checkingAccountId);

      await billPayPage.expectErrors([
        'validationModel-name', 'validationModel-address', 'validationModel-city', 'validationModel-state',
        'validationModel-zipCode', 'validationModel-phoneNumber', 'validationModel-account-empty',
        'validationModel-verifyAccount-empty', 'validationModel-amount-empty',
      ]);
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before);
    });

    // Data-driven: one test per row.
    const invalidCases: { id: string; title: string; changes: Partial<BillPayForm>; errors: BillPayErrorId[] }[] = [
      { id: 'TC-BP-004', title: 'account numbers that do not match', changes: { accountNumber: '12345', verifyAccount: '12346' }, errors: ['validationModel-verifyAccount-mismatch'] },
      { id: 'TC-BP-005', title: 'a non-numeric account number', changes: { accountNumber: 'abc', verifyAccount: 'abc' }, errors: ['validationModel-account-invalid', 'validationModel-verifyAccount-invalid'] },
      { id: 'TC-BP-006', title: 'a non-numeric amount', changes: { amount: 'abc' }, errors: ['validationModel-amount-invalid'] },
      { id: 'TC-BP-007', title: 'a missing payee name', changes: { name: '' }, errors: ['validationModel-name'] },
    ];
    for (const c of invalidCases) {
      test(`${c.id} ${c.title} is rejected`, { tag: '@negative' }, async ({ loggedInCustomer: customer, billPayPage }) => {
        await billPayPage.submitInvalid(toBillPayForm(buildPayee(), '42.75', c.changes), customer.checkingAccountId);

        await billPayPage.expectErrors(c.errors);
      });
    }
  });

  test.describe('boundary', () => {
    test('TC-BP-008 paying the whole balance leaves exactly $0.00', { tag: '@boundary' }, async ({ loggedInCustomer: customer, api, billPayPage }) => {
      const payee = buildPayee();
      const balance = await api.getBalanceCents(customer.checkingAccountId);

      await billPayPage.pay(toBillPayForm(payee, toAmountInput(balance)), customer.checkingAccountId);

      await billPayPage.expectPaymentComplete(payee.name, formatUsd(balance), customer.checkingAccountId);
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(0);
    });
  });

  test.describe('known defects', () => {
    test('TC-BP-009 a payment above the balance (balance + $0.01) is refused (BUG-006)', {
      tag: ['@boundary', '@negative', '@known-bug'],
    }, async ({ loggedInCustomer: customer, api, billPayPage }) => {
      const before = await api.getBalanceCents(customer.checkingAccountId);

      test.fail(true, 'BUG-006: bill payments can overdraw the account');
      await billPayPage.pay(toBillPayForm(buildPayee(), toAmountInput(before + 1)), customer.checkingAccountId);

      await expect.soft(billPayPage.resultPanel, 'success message must not appear').toBeHidden();
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before);
    });

    test('TC-BP-010 a negative amount is refused and does not add money (BUG-005)', {
      tag: ['@negative', '@known-bug'],
    }, async ({ loggedInCustomer: customer, api, billPayPage }) => {
      const before = await api.getBalanceCents(customer.checkingAccountId);

      test.fail(true, 'BUG-005: a negative bill payment is accepted and adds money to the account');
      await billPayPage.pay(toBillPayForm(buildPayee(), '-40.00'), customer.checkingAccountId);

      await expect.soft(billPayPage.resultPanel, 'success message must not appear').toBeHidden();
      expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(before);
    });
  });
});
