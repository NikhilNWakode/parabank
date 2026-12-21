import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export const LoginMessages = {
  invalidCredentials: 'The username and password could not be verified.',
  missingCredentials: 'Please enter a username and password.',
};

/** The "Customer Login" panel on the home page. */
export class LoginPage extends BasePage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly registerLink: Locator;

  constructor(page: Page) {
    super(page);
    const loginPanel = page.locator('#loginPanel');
    // The inputs have no label, so their `name` attribute is the most stable locator.
    this.usernameInput = loginPanel.locator('input[name="username"]');
    this.passwordInput = loginPanel.locator('input[name="password"]');
    this.loginButton = loginPanel.getByRole('button', { name: 'Log In' });
    this.registerLink = loginPanel.getByRole('link', { name: 'Register' });
  }

  async open(): Promise<void> {
    await this.visit('index.htm');
  }

  async login(username: string, password: string): Promise<void> {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async expectLoginFormVisible(): Promise<void> {
    await expect(this.page.getByRole('heading', { name: 'Customer Login' })).toBeVisible();
    await expect(this.usernameInput).toBeVisible();
    await expect(this.passwordInput).toBeVisible();
    await expect(this.loginButton).toBeEnabled();
  }

  /**
   * The login was refused and the user is still logged out. The URL check comes first: it proves
   * the server has answered, so the "logged out" checks can't pass before the response arrives.
   */
  async expectLoginRejected(): Promise<void> {
    await expect(this.page).toHaveURL(/login\.htm/);
    await expect(this.pageTitle).toHaveText('Error!');
    await expect(this.usernameInput).toBeVisible();
    await expect(this.logOutLink).toHaveCount(0);
  }

  async expectLoginError(message: string): Promise<void> {
    await this.expectLoginRejected();
    await expect(this.errorMessage).toHaveText(message);
  }
}
