import { test, expect } from '../../src/fixtures';
import type { ParaBankApi } from '../../src/ParaBankApi';
import { TransferMessages } from '../../src/pages/TransferPage';
import { formatUsd, toAmountInput } from '../../src/money';

/**
 * Transfer Funds - test cases: docs/test-cases/transfer-test-cases.md
 * Each test gets its own customer with a CHECKING and a SAVINGS account.
 * Tests check the confirmation on screen AND the real balances returned by the API.
 */

let checkingId: number;
let savingsId: number;

async function getBalances(api: ParaBankApi) {
  return { checking: await api.getBalanceCents(checkingId), savings: await api.getBalanceCents(savingsId) };
}

test.describe('Transfer Funds', { tag: '@transfer' }, () => {
  test.beforeEach(async ({ loggedInCustomer: customer, api, transferPage }) => {
    checkingId = customer.checkingAccountId;
    savingsId = (await api.openAccount(customer.id, 'SAVINGS', checkingId)).id;
    await transferPage.open();
  });

  test.describe('positive', () => {
    test('TC-TRF-001 a valid transfer moves the exact amount between accounts', { tag: ['@smoke', '@positive'] }, async ({
      api,
      transferPage,
      overviewPage,
    }) => {
      const amount = 25_50;
      const before = await getBalances(api);

      const status = await transferPage.transfer(toAmountInput(amount), checkingId, savingsId);

      expect(status).toBe(200);
      await transferPage.expectTransferComplete(formatUsd(amount), checkingId, savingsId);
      expect(await getBalances(api)).toEqual({ checking: before.checking - amount, savings: before.savings + amount });

      // The overview shows the new balances, and the total is unchanged (money moved, not created).
      await overviewPage.open();
      await expect(overviewPage.balanceCell(checkingId)).toHaveText(formatUsd(before.checking - amount));
      await expect(overviewPage.balanceCell(savingsId)).toHaveText(formatUsd(before.savings + amount));
      expect(await overviewPage.totalCents()).toBe(before.checking + before.savings);
    });

    test('TC-TRF-002 a transfer is recorded as a debit and a matching credit', { tag: '@positive' }, async ({
      transferPage,
      accountDetailsPage,
    }) => {
      await transferPage.transfer('12.34', checkingId, savingsId);
      await transferPage.expectTransferComplete('$12.34', checkingId, savingsId);

      await accountDetailsPage.open(checkingId);
      await expect(accountDetailsPage.transaction('Funds Transfer Sent', 'debit', '$12.34')).toHaveCount(1);
      await accountDetailsPage.open(savingsId);
      await expect(accountDetailsPage.transaction('Funds Transfer Received', 'credit', '$12.34')).toHaveCount(1);
    });

    test('TC-TRF-003 a transfer in the other direction (savings to checking)', { tag: '@positive' }, async ({ api, transferPage }) => {
      const before = await getBalances(api);

      await transferPage.transfer('40.00', savingsId, checkingId);

      await transferPage.expectTransferComplete('$40.00', savingsId, checkingId);
      expect(await getBalances(api)).toEqual({ checking: before.checking + 40_00, savings: before.savings - 40_00 });
    });
  });

  test.describe('boundary', () => {
    test('TC-TRF-004 the minimum amount, $0.01, is transferred', { tag: '@boundary' }, async ({ api, transferPage }) => {
      const before = await getBalances(api);

      await transferPage.transfer('0.01', checkingId, savingsId);

      await transferPage.expectTransferComplete('$0.01', checkingId, savingsId);
      expect(await getBalances(api)).toEqual({ checking: before.checking - 1, savings: before.savings + 1 });
    });

    test('TC-TRF-005 transferring the whole balance leaves exactly $0.00', { tag: '@boundary' }, async ({ api, transferPage }) => {
      const before = await getBalances(api);

      await transferPage.transfer(toAmountInput(before.savings), savingsId, checkingId);

      await transferPage.expectTransferComplete(formatUsd(before.savings), savingsId, checkingId);
      expect(await getBalances(api)).toEqual({ checking: before.checking + before.savings, savings: 0 });
    });
  });

  test.describe('known defects', () => {
    test('TC-TRF-006 an amount above the balance (balance + $0.01) is refused (BUG-006)', {
      tag: ['@boundary', '@negative', '@known-bug'],
    }, async ({ api, transferPage }) => {
      const before = await getBalances(api);

      test.fail(true, 'BUG-006: there is no insufficient-funds check');
      await transferPage.transfer(toAmountInput(before.savings + 1), savingsId, checkingId);

      await expect.soft(transferPage.resultPanel, 'success message must not appear').toBeHidden();
      expect(await getBalances(api)).toEqual(before);
    });

    test('TC-TRF-007 a negative amount is refused and moves no money (BUG-005)', {
      tag: ['@negative', '@known-bug'],
    }, async ({ api, transferPage }) => {
      const before = await getBalances(api);

      test.fail(true, 'BUG-005: a negative transfer is accepted and moves money backwards');
      await transferPage.transfer('-50.00', checkingId, savingsId);

      await expect.soft(transferPage.resultPanel, 'success message must not appear').toBeHidden();
      expect(await getBalances(api)).toEqual(before);
    });

    test('TC-TRF-008 a zero amount is refused (BUG-008)', { tag: ['@boundary', '@negative', '@known-bug'] }, async ({
      transferPage,
      accountDetailsPage,
    }) => {
      test.fail(true, 'BUG-008: a $0.00 transfer is accepted and recorded');
      await transferPage.transfer('0', checkingId, savingsId);

      await expect.soft(transferPage.resultPanel, 'success message must not appear').toBeHidden();
      await accountDetailsPage.open(checkingId);
      await expect(accountDetailsPage.transaction('Funds Transfer Sent', 'debit', '$0.00')).toHaveCount(0);
    });

    test('TC-TRF-009 a transfer to the same account is refused (BUG-008)', { tag: ['@negative', '@known-bug'] }, async ({ transferPage }) => {
      test.fail(true, 'BUG-008: a transfer from an account to itself is accepted');
      await transferPage.transfer('5.00', checkingId, checkingId);

      await expect(transferPage.resultPanel, 'success message must not appear').toBeHidden();
    });

    test('TC-TRF-010 an empty amount shows "The amount cannot be empty." (BUG-009)', { tag: ['@negative', '@known-bug'] }, async ({
      transferPage,
    }) => {
      test.fail(true, 'BUG-009: the form validation never runs; the server error is shown as "internal error"');
      await transferPage.transfer('', checkingId, savingsId);

      await expect(transferPage.amountErrors).toHaveText([TransferMessages.amountEmpty]);
      await expect(transferPage.errorPanel).toBeHidden();
    });

    test('TC-TRF-011 a non-numeric amount shows "Please enter a valid amount." (BUG-009)', { tag: ['@negative', '@known-bug'] }, async ({
      transferPage,
    }) => {
      test.fail(true, 'BUG-009: the form validation never runs; the server error is shown as "internal error"');
      await transferPage.transfer('abc', checkingId, savingsId);

      await expect(transferPage.amountErrors).toHaveText([TransferMessages.amountInvalid]);
      await expect(transferPage.errorPanel).toBeHidden();
    });

    test('TC-TRF-012 an amount with 3 decimal places is refused and the accounts still work (BUG-007)', {
      tag: ['@boundary', '@negative', '@known-bug'],
    }, async ({ api, transferPage, overviewPage }) => {
      const before = await getBalances(api);

      test.fail(true, 'BUG-007: $1.005 is accepted, after which the accounts return HTTP 500');
      await transferPage.transfer('1.005', checkingId, savingsId);

      await expect.soft(transferPage.resultPanel, 'success message must not appear').toBeHidden();
      expect(await getBalances(api)).toEqual(before);
      await overviewPage.open();
      await overviewPage.expectLoaded();
    });
  });
});
