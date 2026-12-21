import { randomBytes, randomInt } from 'crypto';

/**
 * Test data for ParaBank.
 * The demo database is shared with everyone and cannot be cleaned up, so every test
 * creates its OWN customer with a unique username instead of relying on existing data.
 */

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface Customer {
  firstName: string;
  lastName: string;
  address: Address;
  phoneNumber: string;
  ssn: string; // always synthetic (starts with 900, a range that is never issued)
  username: string;
  password: string;
}

/** A bill payee, as both the Bill Pay page and the REST API expect it. */
export interface Payee {
  name: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  phoneNumber: string;
  accountNumber: string;
}

/** Longest username ParaBank accepts: found by boundary testing (20 accepted, 21 rejected). */
export const MAX_USERNAME_LENGTH = 20;

const randomDigits = (count: number): string => Array.from({ length: count }, () => randomInt(10)).join('');

/** A unique username of about 16 characters: prefix + timestamp + random hex. */
export function uniqueUsername(prefix = 'qa'): string {
  return `${prefix}${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
}

/** A unique username padded to an exact length, for boundary tests. */
export function uniqueUsernameOfLength(length: number): string {
  const username = uniqueUsername();
  return username + 'x'.repeat(length - username.length);
}

/** A valid new customer. Pass overrides to build negative or boundary cases. */
export function buildCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    firstName: 'Test',
    lastName: 'Customer',
    address: { street: `${randomInt(1, 9999)} Automation Ave`, city: 'Testville', state: 'CA', zipCode: randomDigits(5) },
    phoneNumber: `555${randomDigits(7)}`,
    ssn: `900-${randomDigits(2)}-${randomDigits(4)}`,
    username: uniqueUsername(),
    password: `Pw${randomDigits(4)}!`,
    ...overrides,
  };
}

/** A valid payee with a random account number. */
export function buildPayee(overrides: Partial<Payee> = {}): Payee {
  return {
    name: 'City Electric Co',
    street: '100 Power Ave',
    city: 'Testville',
    state: 'CA',
    zipCode: '90001',
    phoneNumber: '5550001111',
    accountNumber: String(randomInt(10_000, 99_999)),
    ...overrides,
  };
}
