import { expect, type Locator, type Page } from '@playwright/test';
import type { Payee } from '../testData';
import { BasePage } from './BasePage';

/** Everything typed into the Bill Pay form: the payee plus the account check and the amount. */
export interface BillPayForm extends Payee {
  verifyAccount: string;
  amount: string;
}

/**
 * `name` attributes of the form inputs. (Ids can't be used: the phone input gets a new random id
 * on every page load.)
 */
const FIELD_NAMES: Record<keyof BillPayForm, string> = {
  name: 'payee.name',
  street: 'payee.address.street',
  city: 'payee.address.city',
  state: 'payee.address.state',
  zipCode: 'payee.address.zipCode',
  phoneNumber: 'payee.phoneNumber',
  accountNumber: 'payee.accountNumber',
  verifyAccount: 'verifyAccount',
  amount: 'amount',
};

/** Validation messages, keyed by the id of the element that shows them. */
export const BillPayMessages = {
  'validationModel-name': 'Payee name is required.',
  'validationModel-address': 'Address is required.',
  'validationModel-city': 'City is required.',
  'validationModel-state': 'State is required.',
  'validationModel-zipCode': 'Zip Code is required.',
  'validationModel-phoneNumber': 'Phone number is required.',
  'validationModel-account-empty': 'Account number is required.',
  'validationModel-account-invalid': 'Please enter a valid number.',
  'validationModel-verifyAccount-empty': 'Account number is required.',
  'validationModel-verifyAccount-invalid': 'Please enter a valid number.',
  'validationModel-verifyAccount-mismatch': 'The account numbers do not match.',
  'validationModel-amount-empty': 'The amount cannot be empty.',
  'validationModel-amount-invalid': 'Please enter a valid amount.',
};

export type BillPayErrorId = keyof typeof BillPayMessages;

/** Builds the form values for a payee: the account is repeated in "Verify Account". */
export function toBillPayForm(payee: Payee, amount: string, overrides: Partial<BillPayForm> = {}): BillPayForm {
  return { ...payee, verifyAccount: payee.accountNumber, amount, ...overrides };
}

export class BillPayPage extends BasePage {
  readonly form: Locator;
  readonly fromAccountSelect: Locator;
  readonly sendButton: Locator;
  readonly visibleErrors: Locator;
  readonly resultPanel: Locator;

  constructor(page: Page) {
    super(page);
    this.form = page.locator('#billpayForm');
    this.fromAccountSelect = this.form.locator('select[name="fromAccountId"]');
    this.sendButton = this.form.getByRole('button', { name: 'Send Payment' });
    this.visibleErrors = this.form.locator('span.error').filter({ visible: true });
    this.resultPanel = page.locator('#billpayResult');
  }

  async open(): Promise<void> {
    await this.visit('billpay.htm');
    await expect(this.pageTitle).toHaveText('Bill Payment Service');
    await expect(this.fromAccountSelect.locator('option').first()).toBeAttached();
  }

  async fill(form: BillPayForm, fromAccountId: number): Promise<void> {
    for (const field of Object.keys(FIELD_NAMES) as (keyof BillPayForm)[]) {
      await this.form.locator(`[name="${FIELD_NAMES[field]}"]`).fill(form[field]);
    }
    await this.fromAccountSelect.selectOption(String(fromAccountId));
  }

  /** For invalid input: the page's own validation stops the request, so nothing is sent. */
  async submitInvalid(form: BillPayForm, fromAccountId: number): Promise<void> {
    await this.fill(form, fromAccountId);
    await this.sendButton.click();
  }

  /** For valid input: submits and waits for the server's answer, returning its HTTP status. */
  async pay(form: BillPayForm, fromAccountId: number): Promise<number> {
    await this.fill(form, fromAccountId);
    const response = this.page.waitForResponse((r) => r.url().includes('/bank/billpay'));
    await this.sendButton.click();
    return (await response).status();
  }

  async expectPaymentComplete(payeeName: string, amountText: string, fromAccountId: number): Promise<void> {
    await expect(this.resultPanel.getByRole('heading', { name: 'Bill Payment Complete' })).toBeVisible();
    await expect(this.resultPanel.locator('#payeeName')).toHaveText(payeeName);
    await expect(this.resultPanel.locator('#amount')).toHaveText(amountText);
    await expect(this.resultPanel.locator('#fromAccountId')).toHaveText(String(fromAccountId));
  }

  /** Checks the exact set of visible validation errors, and that no payment was made. */
  async expectErrors(ids: BillPayErrorId[]): Promise<void> {
    for (const id of ids) {
      await expect(this.page.locator(`#${id}`)).toHaveText(BillPayMessages[id]);
    }
    await expect(this.visibleErrors).toHaveCount(ids.length);
    await expect(this.resultPanel).toBeHidden();
  }
}
