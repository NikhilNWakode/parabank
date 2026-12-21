import { expect, type Locator, type Page } from '@playwright/test';
import { toCents } from '../money';
import type { AccountType } from '../ParaBankApi';
import { BasePage } from './BasePage';

export class OpenAccountPage extends BasePage {
  readonly accountTypeSelect: Locator;
  readonly fromAccountSelect: Locator;
  readonly openButton: Locator;
  readonly resultPanel: Locator;
  readonly newAccountIdLink: Locator;
  readonly minimumDepositText: Locator;

  constructor(page: Page) {
    super(page);
    const form = page.locator('#openAccountForm');
    this.accountTypeSelect = form.locator('#type');
    this.fromAccountSelect = form.locator('#fromAccountId');
    this.openButton = form.getByRole('button', { name: 'Open New Account' });
    this.resultPanel = page.locator('#openAccountResult');
    this.newAccountIdLink = this.resultPanel.locator('#newAccountId');
    this.minimumDepositText = page.getByText(/A minimum of \$[\d,.]+ must be deposited/);
  }

  async open(): Promise<void> {
    await this.visit('openaccount.htm');
    await expect(this.pageTitle).toHaveText('Open New Account');
    // The account list is loaded after the page; wait until it has options.
    await expect(this.fromAccountSelect.locator('option').first()).toBeAttached();
  }

  /**
   * The minimum opening deposit, read from the page text "A minimum of $500.00 must be deposited...".
   * Read from the page, not hard-coded: the demo changed it from $100.00 to $500.00 in December 2026.
   */
  async minimumDepositCents(): Promise<number> {
    const text = await this.minimumDepositText.innerText();
    return toCents(text.match(/\$[\d,.]+/)![0]);
  }

  /**
   * Submits the form and waits for the server's answer. Without this wait, a check like
   * "the result is hidden" could pass before the server has even replied.
   */
  async submit(type: AccountType, fromAccountId: number): Promise<void> {
    await this.accountTypeSelect.selectOption({ label: type });
    await this.fromAccountSelect.selectOption(String(fromAccountId));
    const response = this.page.waitForResponse((r) => r.url().includes('/createAccount'));
    await this.openButton.click();
    await response;
  }

  /** Opens an account and returns the new account number. */
  async openAccount(type: AccountType, fromAccountId: number): Promise<number> {
    await this.submit(type, fromAccountId);
    await expect(this.resultPanel.getByRole('heading', { name: 'Account Opened!' })).toBeVisible();
    await expect(this.newAccountIdLink).toHaveText(/^\d+$/);
    return Number(await this.newAccountIdLink.innerText());
  }
}
