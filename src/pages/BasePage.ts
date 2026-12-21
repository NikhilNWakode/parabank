import { expect, type Locator, type Page } from '@playwright/test';

/**
 * What every ParaBank page has in common:
 *  - the page heading and the error message in the main (right) panel
 *  - the account menu in the left panel, shown when a customer is logged in
 */
export abstract class BasePage {
  readonly pageTitle: Locator;
  readonly errorMessage: Locator;
  readonly welcomeText: Locator;
  readonly logOutLink: Locator;

  constructor(readonly page: Page) {
    const mainPanel = page.locator('#rightPanel');
    // Some pages contain hidden error templates, so only visible elements are matched.
    this.pageTitle = mainPanel.locator('h1.title').filter({ visible: true }).first();
    this.errorMessage = mainPanel.locator('p.error').filter({ visible: true });
    this.welcomeText = page.locator('#leftPanel p.smallText');
    this.logOutLink = page.getByRole('link', { name: 'Log Out' });
  }

  /**
   * Opens a page relative to baseURL. Waits for the HTML only ("domcontentloaded"), not for
   * every image: the demo's images sometimes take 30+ seconds. Tests then wait for the
   * elements they need with web-first assertions.
   */
  protected async visit(path: string): Promise<void> {
    await this.page.goto(path, { waitUntil: 'domcontentloaded' });
  }

  menuLink(name: string): Locator {
    return this.page.locator('#leftPanel').getByRole('link', { name, exact: true });
  }

  async logOut(): Promise<void> {
    await this.logOutLink.click();
    await expect(this.page.locator('#loginPanel')).toBeVisible();
  }

  async expectWelcome(firstName: string, lastName: string): Promise<void> {
    await expect(this.welcomeText).toHaveText(`Welcome ${firstName} ${lastName}`);
  }

  async expectNoInternalError(): Promise<void> {
    await expect(this.errorMessage.filter({ hasText: 'An internal error has occurred' })).toHaveCount(0);
  }
}
