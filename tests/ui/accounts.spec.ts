import { test, expect } from '../../src/fixtures';
import { formatUsd, toAmountInput } from '../../src/money';

/**
 * Accounts Overview, Account Details and Open New Account - test cases: docs/test-cases/accounts-test-cases.md
 * Balances shown in the UI are compared with the balances returned by the API.
 */
test.describe('Accounts', { tag: '@accounts' }, () => {
  test.describe('overview and details', () => {
    test('TC-ACC-001 the overview shows the account balance and a correct total', { tag: ['@smoke', '@positive'] }, async ({
      loggedInCustomer: customer,
      api,
      overviewPage,
    }) => {
      const balance = await api.getBalanceCents(customer.checkingAccountId);

      await overviewPage.open();
      await overviewPage.expectLoaded();

      await expect(overviewPage.balanceCell(customer.checkingAccountId)).toHaveText(formatUsd(balance));
      expect(await overviewPage.totalCents()).toBe(balance);
    });

    test('TC-ACC-002 the account details page shows number, type and balance', { tag: '@positive' }, async ({
      loggedInCustomer: customer,
      api,
      overviewPage,
      accountDetailsPage,
    }) => {
      const balance = formatUsd(await api.getBalanceCents(customer.checkingAccountId));

      await overviewPage.open();
      await overviewPage.openAccountDetails(customer.checkingAccountId);

      await expect(accountDetailsPage.pageTitle).toHaveText('Account Details');
      await expect(accountDetailsPage.accountNumber).toHaveText(String(customer.checkingAccountId));
      await expect(accountDetailsPage.accountType).toHaveText('CHECKING');
      await expect(accountDetailsPage.balance).toHaveText(balance);
      await expect(accountDetailsPage.availableBalance).toHaveText(balance);
    });
  });

  test.describe('open new account', () => {
    for (const type of ['SAVINGS', 'CHECKING'] as const) {
      test(`TC-ACC-003 opening a ${type} account moves the minimum deposit from the source account`, {
        tag: type === 'SAVINGS' ? ['@smoke', '@positive'] : '@positive',
      }, async ({ loggedInCustomer: customer, api, openAccountPage, overviewPage }) => {
        const sourceBefore = await api.getBalanceCents(customer.checkingAccountId);

        await openAccountPage.open();
        const minimum = await openAccountPage.minimumDepositCents(); // shown on the page
        const newAccountId = await openAccountPage.openAccount(type, customer.checkingAccountId);

        // Backend: the new account exists, has the right type, and the minimum deposit moved into it.
        const accounts = await api.getAccounts(customer.id);
        expect(accounts.map((a) => a.id).sort()).toEqual([customer.checkingAccountId, newAccountId].sort());
        expect(accounts.find((a) => a.id === newAccountId)?.type).toBe(type);
        expect(await api.getBalanceCents(newAccountId)).toBe(minimum);
        expect(await api.getBalanceCents(customer.checkingAccountId)).toBe(sourceBefore - minimum);

        // UI: two accounts, and the total is unchanged (money was moved, not created).
        await overviewPage.open();
        await expect(overviewPage.accountRows).toHaveCount(2);
        await expect(overviewPage.balanceCell(newAccountId)).toHaveText(formatUsd(minimum));
        expect(await overviewPage.totalCents()).toBe(sourceBefore);
      });
    }

    test('TC-ACC-004 the new account number links to its details, showing the opening deposit', { tag: '@positive' }, async ({
      loggedInCustomer: customer,
      openAccountPage,
      accountDetailsPage,
    }) => {
      await openAccountPage.open();
      const minimum = formatUsd(await openAccountPage.minimumDepositCents());
      const newAccountId = await openAccountPage.openAccount('SAVINGS', customer.checkingAccountId);

      await openAccountPage.newAccountIdLink.click();

      await expect(accountDetailsPage.accountNumber).toHaveText(String(newAccountId));
      await expect(accountDetailsPage.accountType).toHaveText('SAVINGS');
      await expect(accountDetailsPage.balance).toHaveText(minimum);
      await expect(accountDetailsPage.transaction('Funds Transfer Received', 'credit', minimum)).toHaveCount(1);
    });
  });

  test.describe('known defects', () => {
    test('TC-ACC-005 opening an account is refused when the source has less than the minimum deposit (BUG-006)', {
      tag: ['@boundary', '@known-bug'],
    }, async ({ loggedInCustomer: customer, api, openAccountPage }) => {
      // Arrange: leave exactly (minimum - $0.01) in checking, using a savings account to hold the rest.
      await openAccountPage.open();
      const belowMinimum = (await openAccountPage.minimumDepositCents()) - 1;
      const checking = customer.checkingAccountId;
      const savings = (await api.openAccount(customer.id, 'SAVINGS', checking)).id;
      const difference = (await api.getBalanceCents(checking)) - belowMinimum;
      const [from, to] = difference > 0 ? [checking, savings] : [savings, checking]; // move money the right way
      expect((await api.transfer(from, to, toAmountInput(Math.abs(difference)))).ok()).toBe(true);
      expect(await api.getBalanceCents(checking)).toBe(belowMinimum);

      test.fail(true, 'BUG-006: an account below the minimum deposit can still fund a new account');
      await openAccountPage.open();
      await openAccountPage.submit('CHECKING', checking);

      // Expected: refused, no new account, balance unchanged.
      await expect.soft(openAccountPage.resultPanel, 'success message must not appear').toBeHidden();
      expect(await api.getAccounts(customer.id)).toHaveLength(2);
      expect(await api.getBalanceCents(checking)).toBe(belowMinimum);
    });
  });
});
