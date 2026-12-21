import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Account Details (activity.htm?id=...): account information plus its transaction history. */
export class AccountDetailsPage extends BasePage {
  readonly accountNumber: Locator;
  readonly accountType: Locator;
  readonly balance: Locator;
  readonly availableBalance: Locator;
  readonly transactionRows: Locator;

  constructor(page: Page) {
    super(page);
    const details = page.locator('#accountDetails');
    this.accountNumber = details.locator('#accountId');
    this.accountType = details.locator('#accountType');
    this.balance = details.locator('#balance');
    this.availableBalance = details.locator('#availableBalance');
    this.transactionRows = page.locator('#transactionTable tbody tr');
  }

  async open(accountId: number): Promise<void> {
    await this.visit(`activity.htm?id=${accountId}`);
    await expect(this.accountNumber).toHaveText(String(accountId));
  }

  /**
   * Transaction rows with this description and exactly this amount in the Debit or Credit column.
   * Columns: Date | Transaction | Debit (-) | Credit (+)
   */
  transaction(description: string, column: 'debit' | 'credit', amount: string): Locator {
    const columnNumber = column === 'debit' ? 3 : 4;
    // Exact match, so "$25.50" does not also match "$125.50". "$" and "." are escaped for the regex.
    const exactAmount = new RegExp(`^\\s*${amount.replace(/[$.]/g, '\\$&')}\\s*$`);
    return this.transactionRows
      .filter({ has: this.page.getByRole('link', { name: description }) })
      .filter({ has: this.page.locator(`td:nth-child(${columnNumber})`, { hasText: exactAmount }) });
  }
}
