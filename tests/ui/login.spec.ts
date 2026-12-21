import { test, expect } from '../../src/fixtures';
import { LoginMessages } from '../../src/pages/LoginPage';
import { uniqueUsername } from '../../src/testData';

/** Login - test cases: docs/test-cases/login-test-cases.md */

// Since 2026-12-16 the live site usually answers a wrong login with HTTP 500 "An internal error has
// occurred" instead of "could not be verified". The tests below still check the correct message
// and are expected to fail. The bug is INTERMITTENT: on 2026-12-21 it disappeared for a while and
// came back, so while it is absent these tests report "Expected to fail, but passed". They are kept
// out of @smoke for that reason; TC-LOGIN-017 covers the wrong-password case in the smoke set.
// See docs/bug-reports/BUG-013-failed-login-internal-error.md
const BUG_013 = 'BUG-013: a failed login shows "An internal error has occurred" (HTTP 500)';
test.describe('Login', { tag: '@login' }, () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.expectLoginFormVisible();
  });

  test.describe('positive', () => {
    test('TC-LOGIN-001 valid credentials open the Accounts Overview', { tag: ['@smoke', '@positive'] }, async ({
      loginPage,
      overviewPage,
      registeredCustomer: customer,
    }) => {
      await loginPage.login(customer.username, customer.password);

      await overviewPage.expectLoaded();
      await overviewPage.expectWelcome(customer.firstName, customer.lastName);
      await expect(overviewPage.accountRows).toHaveCount(1); // a new customer has exactly one account
      await expect(overviewPage.totalRow).toBeVisible();
      await expect(loginPage.usernameInput).toBeHidden();
    });

    test('TC-LOGIN-002 session persists after a page reload', { tag: '@positive' }, async ({
      page,
      loginPage,
      overviewPage,
      registeredCustomer: customer,
    }) => {
      await loginPage.login(customer.username, customer.password);
      await overviewPage.expectLoaded();

      await page.reload({ waitUntil: 'domcontentloaded' });

      await overviewPage.expectLoaded();
      await overviewPage.expectWelcome(customer.firstName, customer.lastName);
    });

    test('TC-LOGIN-003 log out ends the session and shows the login form', { tag: ['@smoke', '@positive'] }, async ({
      loginPage,
      overviewPage,
      registeredCustomer: customer,
    }) => {
      await loginPage.login(customer.username, customer.password);
      await overviewPage.expectLoaded();

      await overviewPage.logOut();

      await loginPage.expectLoginFormVisible();
      await expect(overviewPage.logOutLink).toBeHidden();
    });

    test('TC-LOGIN-004 account data is not reachable after log out', { tag: ['@positive', '@security'] }, async ({
      page,
      loginPage,
      overviewPage,
      registeredCustomer: customer,
    }) => {
      await loginPage.login(customer.username, customer.password);
      await overviewPage.expectLoaded();
      const accountNumber = await overviewPage.firstAccountNumber();
      await overviewPage.logOut();

      await overviewPage.open(); // go straight back to a page that needs a login

      await expect(overviewPage.accountTable).toBeHidden();
      await expect(page.getByText(accountNumber, { exact: true })).toHaveCount(0);
      await expect(overviewPage.logOutLink).toBeHidden();
    });
  });

  test.describe('negative', () => {
    test('TC-LOGIN-005 wrong password is rejected', { tag: ['@negative', '@known-bug'] }, async ({ loginPage, registeredCustomer: customer }) => {
      test.fail(true, BUG_013);
      await loginPage.login(customer.username, `${customer.password}x`);
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });

    test('TC-LOGIN-006 unknown username is rejected', { tag: ['@negative', '@known-bug'] }, async ({ loginPage }) => {
      test.fail(true, BUG_013);
      await loginPage.login(uniqueUsername('nx'), 'Whatever123!');
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });

    // Not marked as a known bug: whatever message BUG-013 shows, a wrong password must never log the
    // user in. This keeps that security check active while TC-LOGIN-005/006 are expected to fail.
    test('TC-LOGIN-017 a wrong password or unknown user does not log anyone in', { tag: ['@smoke', '@negative', '@security'] }, async ({
      loginPage,
      registeredCustomer: customer,
    }) => {
      await loginPage.login(customer.username, `${customer.password}x`);
      await loginPage.expectLoginRejected();

      await loginPage.open();
      await loginPage.login(uniqueUsername('nx'), 'Whatever123!');
      await loginPage.expectLoginRejected();
    });

    // Data-driven: one test per row.
    const missingFieldCases = [
      { id: 'TC-LOGIN-007', title: 'both fields empty', username: '', password: '' },
      { id: 'TC-LOGIN-008', title: 'username empty', username: '', password: 'Whatever123!' },
      { id: 'TC-LOGIN-009', title: 'password empty', username: 'someone', password: '' },
    ];
    for (const c of missingFieldCases) {
      test(`${c.id} ${c.title} shows the required-fields message`, { tag: '@negative' }, async ({ loginPage }) => {
        await loginPage.login(c.username, c.password);
        await loginPage.expectLoginError(LoginMessages.missingCredentials);
      });
    }

    test('TC-LOGIN-010 password is case-sensitive', { tag: ['@negative', '@known-bug'] }, async ({ loginPage, registeredCustomer: customer }) => {
      test.fail(true, BUG_013);
      await loginPage.login(customer.username, customer.password.toUpperCase());
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });

    test('TC-LOGIN-011 SQL-injection text does not log anyone in', { tag: ['@negative', '@security'] }, async ({ page, loginPage }) => {
      const sqlInjection = "' OR '1'='1";
      await loginPage.login(sqlInjection, sqlInjection);

      // The site's firewall sometimes answers this request itself (HTTP 403), so the test checks
      // the outcome that matters, "not logged in", instead of a specific error text.
      await expect(page).not.toHaveURL(/overview\.htm/);
      await expect(page.getByRole('link', { name: 'Log Out' })).toHaveCount(0);
    });
  });

  test.describe('boundary', () => {
    test('TC-LOGIN-012 username is case-sensitive', { tag: ['@boundary', '@known-bug'] }, async ({ loginPage, registeredCustomer: customer }) => {
      test.fail(true, BUG_013);
      await loginPage.login(customer.username.toUpperCase(), customer.password);
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });

    test('TC-LOGIN-013 spaces around the username are not trimmed', { tag: ['@boundary', '@known-bug'] }, async ({ loginPage, registeredCustomer: customer }) => {
      test.fail(true, BUG_013);
      await loginPage.login(`  ${customer.username}  `, customer.password);
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });

    test('TC-LOGIN-014 very long input (1,000 characters) is handled cleanly', { tag: ['@boundary', '@known-bug'] }, async ({ loginPage }) => {
      test.fail(true, BUG_013);
      const longText = 'a'.repeat(1000);
      await loginPage.login(longText, longText);
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });

    test('TC-LOGIN-015 single-character credentials are rejected cleanly', { tag: ['@boundary', '@known-bug'] }, async ({ loginPage }) => {
      test.fail(true, BUG_013);
      await loginPage.login('a', 'b');
      await loginPage.expectLoginError(LoginMessages.invalidCredentials);
    });
  });

  test.describe('known defects', () => {
    test('TC-LOGIN-016 a protected page asks a logged-out user to log in (BUG-001)', { tag: ['@negative', '@known-bug'] }, async ({
      loginPage,
      overviewPage,
    }) => {
      // test.fail(): this test checks the CORRECT behavior and is expected to fail until BUG-001 is fixed.
      // It still runs and is shown in the report. If the bug gets fixed, the test turns red as a reminder.
      test.fail(true, 'BUG-001: overview.htm shows "An internal error has occurred" when logged out');
      await overviewPage.open();

      await loginPage.expectNoInternalError();
      await loginPage.expectLoginFormVisible();
    });
  });
});
