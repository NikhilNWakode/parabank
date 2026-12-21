import { test, expect } from '../../src/fixtures';
import { REQUIRED_FIELDS, RegisterMessages, RequiredMessages, toRegistrationForm } from '../../src/pages/RegisterPage';
import { buildCustomer, MAX_USERNAME_LENGTH, uniqueUsernameOfLength } from '../../src/testData';

/** Registration - test cases: docs/test-cases/registration-test-cases.md */
test.describe('Registration', { tag: '@registration' }, () => {
  test.beforeEach(async ({ registerPage }) => {
    await registerPage.open();
    await registerPage.expectFormVisible();
  });

  test.describe('positive', () => {
    test('TC-REG-001 registering with all fields creates a logged-in customer with one account', { tag: ['@smoke', '@positive'] }, async ({
      registerPage,
      overviewPage,
    }) => {
      const customer = buildCustomer();

      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectRegistered(customer);
      await overviewPage.menuLink('Accounts Overview').click();
      await overviewPage.expectLoaded();
      await expect(overviewPage.accountRows).toHaveCount(1);
    });

    test('TC-REG-002 phone number is optional', { tag: '@positive' }, async ({ registerPage }) => {
      const customer = buildCustomer({ phoneNumber: '' });

      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectRegistered(customer);
    });

    test('TC-REG-003 a new customer can log out and log back in', { tag: ['@smoke', '@positive'] }, async ({
      registerPage,
      loginPage,
      overviewPage,
    }) => {
      const customer = buildCustomer();
      await registerPage.register(toRegistrationForm(customer));
      await registerPage.expectRegistered(customer);

      await registerPage.logOut();
      await loginPage.login(customer.username, customer.password);

      await overviewPage.expectLoaded();
      await overviewPage.expectWelcome(customer.firstName, customer.lastName);
    });

    test('TC-REG-004 the Register link on the login panel opens the form', { tag: '@positive' }, async ({ loginPage, registerPage }) => {
      await loginPage.open();
      await loginPage.registerLink.click();
      await registerPage.expectFormVisible();
    });

    test('TC-REG-005 names with hyphens and spaces are accepted', { tag: '@positive' }, async ({ registerPage }) => {
      const customer = buildCustomer({ firstName: 'Mary Jane', lastName: 'Smith-Jones' });

      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectRegistered(customer);
    });
  });

  test.describe('negative', () => {
    test('TC-REG-006 empty form shows a "required" message for every mandatory field', { tag: ['@smoke', '@negative'] }, async ({
      registerPage,
    }) => {
      await registerPage.registerButton.click();

      await registerPage.expectFieldErrors(RequiredMessages);
      await expect(registerPage.fieldError('phoneNumber')).toBeHidden(); // phone is optional
    });

    // One test per mandatory field, so each "required" rule is checked on its own.
    for (const field of REQUIRED_FIELDS) {
      test(`TC-REG-007 missing ${field} is rejected with its own message`, { tag: '@negative' }, async ({ registerPage }) => {
        await registerPage.register(toRegistrationForm(buildCustomer(), { [field]: '' }));

        await registerPage.expectFieldErrors({ [field]: RequiredMessages[field] });
      });
    }

    test('TC-REG-008 a different password confirmation is rejected', { tag: ['@smoke', '@negative'] }, async ({ registerPage }) => {
      const customer = buildCustomer();

      await registerPage.register(toRegistrationForm(customer, { repeatedPassword: `${customer.password}x` }));

      await registerPage.expectFieldErrors({ repeatedPassword: RegisterMessages.passwordsDidNotMatch });
    });

    test('TC-REG-009 an existing username is rejected', { tag: '@negative' }, async ({ registerPage, registeredCustomer }) => {
      const newcomer = buildCustomer({ username: registeredCustomer.username });

      await registerPage.register(toRegistrationForm(newcomer));

      await registerPage.expectFieldErrors({ username: RegisterMessages.usernameExists });
    });

    test('TC-REG-010 entered values are kept after a validation error', { tag: '@negative' }, async ({ registerPage }) => {
      const customer = buildCustomer();

      await registerPage.register(toRegistrationForm(customer, { repeatedPassword: 'different' }));

      await registerPage.expectFieldErrors({ repeatedPassword: RegisterMessages.passwordsDidNotMatch });
      await expect(registerPage.field('firstName')).toHaveValue(customer.firstName);
      await expect(registerPage.field('username')).toHaveValue(customer.username);
    });
  });

  test.describe('boundary', () => {
    test(`TC-REG-011 a username of exactly ${MAX_USERNAME_LENGTH} characters is accepted`, { tag: '@boundary' }, async ({ registerPage }) => {
      const customer = buildCustomer({ username: uniqueUsernameOfLength(MAX_USERNAME_LENGTH) });
      expect(customer.username).toHaveLength(MAX_USERNAME_LENGTH);

      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectRegistered(customer);
    });

    test('TC-REG-012 1-character values in every text field are accepted', { tag: '@boundary' }, async ({ registerPage }) => {
      // The username stays unique: a 1-character username would already exist in the shared database.
      const customer = buildCustomer({
        firstName: 'A',
        lastName: 'B',
        address: { street: '1', city: 'C', state: 'D', zipCode: '9' },
        phoneNumber: '',
        ssn: '9',
        password: 'p',
      });

      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectRegistered(customer);
    });
  });

  test.describe('known defects', () => {
    test(`TC-REG-013 a username over ${MAX_USERNAME_LENGTH} characters gets a length message, not "already exists" (BUG-003)`, {
      tag: ['@boundary', '@known-bug'],
    }, async ({ registerPage }) => {
      const customer = buildCustomer({ username: uniqueUsernameOfLength(MAX_USERNAME_LENGTH + 1) });

      test.fail(true, 'BUG-003: an over-length username is reported as "This username already exists."');
      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectNotRegistered();
      await expect(registerPage.fieldError('username')).toBeVisible();
      await expect(registerPage.fieldError('username')).not.toHaveText(RegisterMessages.usernameExists);
    });

    test('TC-REG-014 a first name of only spaces is rejected as missing (BUG-002)', { tag: ['@negative', '@known-bug'] }, async ({
      registerPage,
    }) => {
      const customer = buildCustomer({ firstName: '   ' });

      test.fail(true, 'BUG-002: required fields accept input that is only spaces');
      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectFieldErrors({ firstName: RequiredMessages.firstName });
    });

    test('TC-REG-015 names with accented letters can register (BUG-004)', { tag: ['@positive', '@known-bug'] }, async ({ registerPage }) => {
      const customer = buildCustomer({ firstName: 'Zoë', lastName: 'Muñoz' });

      test.fail(true, 'BUG-004: accented letters cause a raw "HTTP Status 400" error page');
      await registerPage.register(toRegistrationForm(customer));

      await registerPage.expectRegistered(customer);
    });
  });
});
