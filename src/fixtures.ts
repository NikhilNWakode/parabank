import { test as base, expect } from '@playwright/test';
import { AccountDetailsPage } from './pages/AccountDetailsPage';
import { AccountsOverviewPage } from './pages/AccountsOverviewPage';
import { BillPayPage } from './pages/BillPayPage';
import { LoginPage } from './pages/LoginPage';
import { OpenAccountPage } from './pages/OpenAccountPage';
import { RegisterPage } from './pages/RegisterPage';
import { TransferPage } from './pages/TransferPage';
import { ParaBankApi, type RegisteredCustomer } from './ParaBankApi';

/**
 * Custom fixtures: everything a test needs, created on demand.
 * A test simply lists what it wants, e.g. `async ({ loggedInCustomer, transferPage }) => ...`,
 * and Playwright creates only those fixtures, for that test only.
 */
type Fixtures = {
  // Page objects
  loginPage: LoginPage;
  registerPage: RegisterPage;
  overviewPage: AccountsOverviewPage;
  accountDetailsPage: AccountDetailsPage;
  openAccountPage: OpenAccountPage;
  transferPage: TransferPage;
  billPayPage: BillPayPage;

  /** API client on Playwright's built-in `request` fixture. It does not share the browser's cookies. */
  api: ParaBankApi;
  /** A brand-new customer for this test. Nobody is logged in: not the browser, not `api`. */
  registeredCustomer: RegisteredCustomer;
  /** A brand-new customer who is already logged in in the browser. */
  loggedInCustomer: RegisteredCustomer;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  overviewPage: async ({ page }, use) => use(new AccountsOverviewPage(page)),
  accountDetailsPage: async ({ page }, use) => use(new AccountDetailsPage(page)),
  openAccountPage: async ({ page }, use) => use(new OpenAccountPage(page)),
  transferPage: async ({ page }, use) => use(new TransferPage(page)),
  billPayPage: async ({ page }, use) => use(new BillPayPage(page)),

  api: async ({ request }, use) => use(new ParaBankApi(request)),

  registeredCustomer: async ({ api }, use) => {
    await use(await api.createCustomer());
  },

  loggedInCustomer: async ({ page }, use) => {
    // page.context().request shares the browser's cookies. Registering through it logs the
    // browser in too, so the test does not need to click through the login form.
    const browserApi = new ParaBankApi(page.context().request);
    await use(await browserApi.createCustomer({ stayLoggedIn: true }));
  },
});

export { expect };
