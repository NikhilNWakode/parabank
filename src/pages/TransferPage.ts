import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export const TransferMessages = {
  amountEmpty: 'The amount cannot be empty.',
  amountInvalid: 'Please enter a valid amount.',
};

export class TransferPage extends BasePage {
  readonly amountInput: Locator;
  readonly fromAccountSelect: Locator;
  readonly toAccountSelect: Locator;
  readonly transferButton: Locator;
  /** Validation messages under the amount field. */
  readonly amountErrors: Locator;
  /** Shown after a successful transfer. */
  readonly resultPanel: Locator;
  /** Shown when the server returns an error ("An internal error has occurred"). */
  readonly errorPanel: Locator;

  constructor(page: Page) {
    super(page);
    const form = page.locator('#showForm');
    this.amountInput = form.locator('#amount');
    this.fromAccountSelect = form.locator('#fromAccountId');
    this.toAccountSelect = form.locator('#toAccountId');
    this.transferButton = form.getByRole('button', { name: 'Transfer' });
    // Two elements on this page share id="amount.errors", so the messages are matched by class.
    this.amountErrors = form.locator('p.error').filter({ visible: true });
    this.resultPanel = page.locator('#showResult');
    this.errorPanel = page.locator('#showError');
  }

  async open(): Promise<void> {
    await this.visit('transfer.htm');
    await expect(this.pageTitle).toHaveText('Transfer Funds');
    // The account lists are loaded after the page; wait until they have options.
    await expect(this.toAccountSelect.locator('option').first()).toBeAttached();
  }

  /**
   * Fills in and submits the form, then waits for the server's answer and returns its HTTP status.
   * Waiting matters for negative tests: "no success message" must be checked AFTER the server replied.
   */
  async transfer(amount: string, fromAccountId: number, toAccountId: number): Promise<number> {
    await this.amountInput.fill(amount);
    await this.fromAccountSelect.selectOption(String(fromAccountId));
    await this.toAccountSelect.selectOption(String(toAccountId));
    const response = this.page.waitForResponse((r) => r.url().includes('/bank/transfer'));
    await this.transferButton.click();
    return (await response).status();
  }

  async expectTransferComplete(amountText: string, fromAccountId: number, toAccountId: number): Promise<void> {
    await expect(this.resultPanel.getByRole('heading', { name: 'Transfer Complete!' })).toBeVisible();
    await expect(this.resultPanel.locator('#amountResult')).toHaveText(amountText);
    await expect(this.resultPanel.locator('#fromAccountIdResult')).toHaveText(String(fromAccountId));
    await expect(this.resultPanel.locator('#toAccountIdResult')).toHaveText(String(toAccountId));
  }
}
