import { request, type FullConfig } from '@playwright/test';

/**
 * Runs once before all tests. If the public demo is down or is blocking us, stop the run
 * with one clear message instead of 100 confusing timeouts.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL;
  const context = await request.newContext({ baseURL });
  const response = await context.get('index.htm');
  const isUp = response.ok() && (await response.text()).includes('Customer Login');
  await context.dispose();

  if (!isUp) {
    throw new Error(`ParaBank is not available (GET ${baseURL}index.htm returned HTTP ${response.status()}). Try again later.`);
  }
}
