import { expect, type Locator, type Page } from '@playwright/test';
import { toCents } from '../money';
import { BasePage } from './BasePage';

/** Accounts Overview: a table with one row per account and a "Total" row. */
export class AccountsOverviewPage extends BasePage {
  readonly accountTable: Locator;
  readonly accountRows: Locator;
  readonly totalRow: Locator;

  constructor(page: Page) {
    super(page);
    this.accountTable = page.locator('#accountTable');
    // Account rows are the ones that link to account details; this leaves out the "Total" row.
    this.accountRows = this.accountTable.locator('tbody tr').filter({ has: page.locator('a[href*="activity.htm"]') });
    this.totalRow = this.accountTable.locator('tbody tr').filter({ hasText: 'Total' });
  }

  async open(): Promise<void> {
    await this.visit('overview.htm');
  }

  /** The table is filled in after the page loads, so wait for real rows. */
  async expectLoaded(): Promise<void> {
    await expect(this.pageTitle).toHaveText('Accounts Overview');
    await expect(this.accountRows.first()).toBeVisible();
    await this.expectNoInternalError();
  }

  /** The row of one account, found by its account-number link. Columns: Account | Balance | Available. */
  rowFor(accountId: number): Locator {
    return this.accountRows.filter({ has: this.page.getByRole('link', { name: String(accountId), exact: true }) });
  }

  balanceCell(accountId: number): Locator {
    return this.rowFor(accountId).locator('td').nth(1);
  }

  async firstAccountNumber(): Promise<string> {
    return (await this.accountRows.first().locator('td').first().innerText()).trim();
  }

  async totalCents(): Promise<number> {
    return toCents(await this.totalRow.locator('td').nth(1).innerText());
  }

  async openAccountDetails(accountId: number): Promise<void> {
    await this.rowFor(accountId).getByRole('link').click();
  }
}
