import { expect, type Locator, type Page } from '@playwright/test';
import type { Customer } from '../testData';
import { BasePage } from './BasePage';

/** Form fields and their `name` attributes on the page. */
const FIELD_NAMES = {
  firstName: 'customer.firstName',
  lastName: 'customer.lastName',
  street: 'customer.address.street',
  city: 'customer.address.city',
  state: 'customer.address.state',
  zipCode: 'customer.address.zipCode',
  phoneNumber: 'customer.phoneNumber',
  ssn: 'customer.ssn',
  username: 'customer.username',
  password: 'customer.password',
  repeatedPassword: 'repeatedPassword',
};

export type RegisterField = keyof typeof FIELD_NAMES;
export type RegistrationForm = Record<RegisterField, string>;

/** Validation messages shown by the app (checked against the live site). */
export const RequiredMessages = {
  firstName: 'First name is required.',
  lastName: 'Last name is required.',
  street: 'Address is required.',
  city: 'City is required.',
  state: 'State is required.',
  zipCode: 'Zip Code is required.',
  ssn: 'Social Security Number is required.',
  username: 'Username is required.',
  password: 'Password is required.',
  repeatedPassword: 'Password confirmation is required.',
};

/** Every field except the phone number is mandatory. */
export const REQUIRED_FIELDS = Object.keys(RequiredMessages) as (keyof typeof RequiredMessages)[];

export const RegisterMessages = {
  passwordsDidNotMatch: 'Passwords did not match.',
  usernameExists: 'This username already exists.',
  success: 'Your account was created successfully. You are now logged in.',
};

/** Turns a customer into form values. Overrides let a test change single fields. */
export function toRegistrationForm(customer: Customer, overrides: Partial<RegistrationForm> = {}): RegistrationForm {
  return {
    firstName: customer.firstName,
    lastName: customer.lastName,
    street: customer.address.street,
    city: customer.address.city,
    state: customer.address.state,
    zipCode: customer.address.zipCode,
    phoneNumber: customer.phoneNumber,
    ssn: customer.ssn,
    username: customer.username,
    password: customer.password,
    repeatedPassword: customer.password,
    ...overrides,
  };
}

export class RegisterPage extends BasePage {
  readonly form: Locator;
  readonly registerButton: Locator;
  readonly successMessage: Locator;
  readonly visibleFieldErrors: Locator;

  constructor(page: Page) {
    super(page);
    this.form = page.locator('#customerForm');
    this.registerButton = this.form.getByRole('button', { name: 'Register' });
    this.successMessage = page.getByText(RegisterMessages.success);
    this.visibleFieldErrors = this.form.locator('span.error').filter({ visible: true });
  }

  async open(): Promise<void> {
    await this.visit('register.htm');
  }

  /** The labels are not linked to the inputs, so inputs are found by their `name` attribute. */
  field(name: RegisterField): Locator {
    return this.form.locator(`[name="${FIELD_NAMES[name]}"]`);
  }

  /** The error message next to a field, e.g. id="customer.firstName.errors". */
  fieldError(name: RegisterField): Locator {
    return this.form.locator(`[id="${FIELD_NAMES[name]}.errors"]`);
  }

  async expectFormVisible(): Promise<void> {
    await expect(this.pageTitle).toHaveText('Signing up is easy!');
    await expect(this.registerButton).toBeVisible();
  }

  async register(form: RegistrationForm): Promise<void> {
    for (const name of Object.keys(FIELD_NAMES) as RegisterField[]) {
      await this.field(name).fill(form[name]);
    }
    await this.registerButton.click();
  }

  async expectRegistered(customer: Customer): Promise<void> {
    await expect(this.pageTitle).toHaveText(`Welcome ${customer.username}`);
    await expect(this.successMessage).toBeVisible();
    await this.expectWelcome(customer.firstName, customer.lastName);
    await expect(this.form).toBeHidden();
  }

  async expectNotRegistered(): Promise<void> {
    await expect(this.form).toBeVisible();
    await expect(this.successMessage).toBeHidden();
    await expect(this.logOutLink).toBeHidden();
  }

  /** Checks the exact set of field errors: each expected message, and no other errors. */
  async expectFieldErrors(expected: Partial<Record<RegisterField, string>>): Promise<void> {
    for (const [name, message] of Object.entries(expected)) {
      await expect(this.fieldError(name as RegisterField)).toHaveText(message);
    }
    await expect(this.visibleFieldErrors).toHaveCount(Object.keys(expected).length);
    await this.expectNotRegistered();
  }
}
