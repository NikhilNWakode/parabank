import { test, expect } from '../../src/fixtures';
import { uniqueUsername } from '../../src/testData';

const INVALID_CREDENTIALS = 'Invalid username and/or password';

/** GET /login/{username}/{password} - test cases: docs/test-cases/api-test-cases.md */
test.describe('API: login', { tag: ['@api', '@auth'] }, () => {
  test('API-AUTH-001 valid credentials return the customer as JSON', { tag: ['@smoke', '@positive'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const res = await api.login(customer.username, customer.password);

    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    // toEqual checks every field, so an extra field (for example a password) would fail the test.
    expect(await res.json()).toEqual({
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      address: customer.address,
      phoneNumber: customer.phoneNumber,
      ssn: customer.ssn,
    });
  });

  test('API-AUTH-002 the API answers in XML when XML is requested', { tag: '@positive' }, async ({ api, registeredCustomer: customer }) => {
    const res = await api.login(customer.username, customer.password, 'application/xml');

    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/xml');
    const xml = await res.text();
    expect(xml).toContain(`<id>${customer.id}</id>`);
    expect(xml).toContain(`<firstName>${customer.firstName}</firstName>`);
  });

  test('API-AUTH-003 a wrong password is rejected without returning customer data', { tag: ['@smoke', '@negative'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    const res = await api.login(customer.username, `${customer.password}x`);

    expect(res.ok()).toBe(false);
    expect(await res.text()).toBe(INVALID_CREDENTIALS);
  });

  test('API-AUTH-004 an unknown user gets the same message as a wrong password', { tag: ['@negative', '@security'] }, async ({ api }) => {
    // Same message for both cases, so an attacker can't find out which usernames exist.
    const res = await api.login(uniqueUsername('nx'), 'Whatever1!');

    expect(res.ok()).toBe(false);
    expect(await res.text()).toBe(INVALID_CREDENTIALS);
  });

  test('API-AUTH-005 the password is case-sensitive', { tag: ['@negative', '@boundary'] }, async ({ api, registeredCustomer: customer }) => {
    const res = await api.login(customer.username, customer.password.toUpperCase());

    expect(res.ok()).toBe(false);
  });

  test('API-AUTH-006 a rejected login answers 401 Unauthorized (BUG-011)', { tag: ['@negative', '@known-bug'] }, async ({
    api,
    registeredCustomer: customer,
  }) => {
    test.fail(true, 'BUG-011: a failed login returns 400 Bad Request instead of 401 Unauthorized');
    const res = await api.login(customer.username, 'definitely-wrong');

    expect(res.status()).toBe(401);
  });
});
