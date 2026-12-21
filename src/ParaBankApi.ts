import type { APIRequestContext, APIResponse } from '@playwright/test';
import { toCents } from './money';
import { buildCustomer, type Customer, type Payee } from './testData';

export type AccountType = 'CHECKING' | 'SAVINGS';

export interface Account {
  id: number;
  customerId: number;
  type: 'CHECKING' | 'SAVINGS' | 'LOAN';
  balance: number;
}

export interface Transaction {
  id: number;
  accountId: number;
  type: 'Debit' | 'Credit';
  date: number;
  amount: number;
  description: string;
}

/** A customer that exists in ParaBank, with the ids the tests need. */
export interface RegisteredCustomer extends Customer {
  id: number;
  checkingAccountId: number;
}

const REST = 'services/bank/'; // the REST API lives under <baseURL>/services/bank/
const ACCOUNT_TYPE_CODE: Record<AccountType, number> = { CHECKING: 0, SAVINGS: 1 };

/**
 * The public demo blocks clients that send requests too fast (HTTP 429 for ~5 minutes).
 * Browser tests are naturally slow; API tests are not. So every request made by this
 * client waits until at least MIN_GAP_MS has passed since the previous one.
 */
const MIN_GAP_MS = 750;
let lastRequestAt = 0;

async function waitForTurn(): Promise<void> {
  const wait = lastRequestAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastRequestAt = Date.now();
}

/**
 * One client for everything the tests do over HTTP:
 *  - register a customer through the HTML form (the REST API has no sign-up endpoint)
 *  - call the REST API (services/bank/...)
 *
 * Two kinds of methods:
 *  - endpoint methods (login, transfer, account, ...) return the raw APIResponse, so API tests
 *    can assert status codes and error bodies themselves;
 *  - get... / open... helpers return parsed data and throw if the call fails. They are used to
 *    prepare test data and to check backend state after a UI action.
 */
export class ParaBankApi {
  constructor(private readonly request: APIRequestContext) {}

  private async send(method: 'GET' | 'POST', path: string, options: { params?: Record<string, string | number>; data?: unknown; form?: Record<string, string>; accept?: string } = {}): Promise<APIResponse> {
    await waitForTurn();
    return this.request.fetch(path, {
      method,
      params: options.params,
      data: options.data,
      form: options.form,
      headers: { Accept: options.accept ?? 'application/json' }, // the API answers in XML by default
    });
  }

  private async readJson<T>(res: APIResponse, what: string): Promise<T> {
    if (!res.ok()) throw new Error(`${what} failed: HTTP ${res.status()} ${(await res.text()).slice(0, 200)}`);
    return (await res.json()) as T;
  }

  // ---- registration (HTML form) ---------------------------------------------------------------

  /**
   * Registers a customer through the sign-up form. ParaBank logs the new customer in, so the
   * request context used here ends up with a logged-in session.
   * The form must be loaded first: without its session cookie the POST fails with "internal error".
   */
  async register(customer: Customer): Promise<void> {
    await this.send('GET', 'register.htm', { accept: 'text/html' });
    const res = await this.send('POST', 'register.htm', {
      accept: 'text/html',
      form: {
        'customer.firstName': customer.firstName,
        'customer.lastName': customer.lastName,
        'customer.address.street': customer.address.street,
        'customer.address.city': customer.address.city,
        'customer.address.state': customer.address.state,
        'customer.address.zipCode': customer.address.zipCode,
        'customer.phoneNumber': customer.phoneNumber,
        'customer.ssn': customer.ssn,
        'customer.username': customer.username,
        'customer.password': customer.password,
        repeatedPassword: customer.password,
      },
    });
    if (!(await res.text()).includes('Your account was created successfully')) {
      // 403 and 429 come from the site's firewall, not from ParaBank: an environment problem.
      throw new Error(`Test setup failed: could not register "${customer.username}" (HTTP ${res.status()}).`);
    }
  }

  async logOut(): Promise<void> {
    await this.send('GET', 'logout.htm', { accept: 'text/html' });
  }

  /**
   * Creates a brand-new customer and returns it with its ids.
   * stayLoggedIn: keep the session that registration opens (used to log a browser in).
   */
  async createCustomer({ stayLoggedIn = false } = {}): Promise<RegisteredCustomer> {
    const customer = buildCustomer();
    await this.register(customer);
    if (!stayLoggedIn) await this.logOut();
    return this.findCustomer(customer);
  }

  /** Looks up a registered customer's id and their first (CHECKING) account. */
  async findCustomer(customer: Customer): Promise<RegisteredCustomer> {
    const { id } = await this.readJson<{ id: number }>(await this.login(customer.username, customer.password), 'Login');
    const accounts = await this.getAccounts(id);
    if (accounts.length !== 1 || accounts[0]?.type !== 'CHECKING') {
      throw new Error(`Test setup failed: a new customer should have 1 CHECKING account, got ${JSON.stringify(accounts)}`);
    }
    return { ...customer, id, checkingAccountId: accounts[0].id };
  }

  // ---- REST endpoints: return the raw response ----------------------------------------------

  /** Note: this API puts the password in the URL path. */
  login(username: string, password: string, accept?: string): Promise<APIResponse> {
    return this.send('GET', `${REST}login/${encodeURIComponent(username)}/${encodeURIComponent(password)}`, { accept });
  }

  customer(customerId: number): Promise<APIResponse> {
    return this.send('GET', `${REST}customers/${customerId}`);
  }

  updateCustomer(customerId: number, profile: Record<string, string>): Promise<APIResponse> {
    return this.send('POST', `${REST}customers/update/${customerId}`, { params: profile });
  }

  customerAccounts(customerId: number): Promise<APIResponse> {
    return this.send('GET', `${REST}customers/${customerId}/accounts`);
  }

  account(accountId: number | string): Promise<APIResponse> {
    return this.send('GET', `${REST}accounts/${accountId}`);
  }

  createAccount(customerId: number, type: AccountType, fromAccountId: number): Promise<APIResponse> {
    return this.send('POST', `${REST}createAccount`, {
      params: { customerId, newAccountType: ACCOUNT_TYPE_CODE[type], fromAccountId },
    });
  }

  /** `amount` is a string so tests can send exactly what they want to test ("1.005", "-50", "abc"). */
  transfer(fromAccountId: number, toAccountId: number, amount: string): Promise<APIResponse> {
    return this.send('POST', `${REST}transfer`, { params: { fromAccountId, toAccountId, amount } });
  }

  deposit(accountId: number, amount: string): Promise<APIResponse> {
    return this.send('POST', `${REST}deposit`, { params: { accountId, amount } });
  }

  withdraw(accountId: number, amount: string): Promise<APIResponse> {
    return this.send('POST', `${REST}withdraw`, { params: { accountId, amount } });
  }

  billPay(accountId: number, amount: string, payee: Payee): Promise<APIResponse> {
    return this.send('POST', `${REST}billpay`, {
      params: { accountId, amount },
      data: {
        name: payee.name,
        address: { street: payee.street, city: payee.city, state: payee.state, zipCode: payee.zipCode },
        phoneNumber: payee.phoneNumber,
        accountNumber: payee.accountNumber,
      },
    });
  }

  requestLoan(customerId: number, amount: string, downPayment: string, fromAccountId: number): Promise<APIResponse> {
    return this.send('POST', `${REST}requestLoan`, { params: { customerId, amount, downPayment, fromAccountId } });
  }

  transactions(accountId: number): Promise<APIResponse> {
    return this.send('GET', `${REST}accounts/${accountId}/transactions`);
  }

  transaction(transactionId: number): Promise<APIResponse> {
    return this.send('GET', `${REST}transactions/${transactionId}`);
  }

  transactionsByAmount(accountId: number, amount: string): Promise<APIResponse> {
    return this.send('GET', `${REST}accounts/${accountId}/transactions/amount/${amount}`);
  }

  transactionsByType(accountId: number, type: 'Credit' | 'Debit'): Promise<APIResponse> {
    return this.send('GET', `${REST}accounts/${accountId}/transactions/month/All/type/${type}`);
  }

  openApiSpec(): Promise<APIResponse> {
    return this.send('GET', `${REST}openapi.json`);
  }

  /** For malformed-request tests: POST with exactly the parameters given (e.g. a required one left out). */
  postRaw(endpoint: string, params: Record<string, string | number>): Promise<APIResponse> {
    return this.send('POST', `${REST}${endpoint}`, { params });
  }

  // ---- helpers: return parsed data, throw on failure -----------------------------------------

  async getAccounts(customerId: number): Promise<Account[]> {
    return this.readJson<Account[]>(await this.customerAccounts(customerId), `Get accounts of customer ${customerId}`);
  }

  async getBalanceCents(accountId: number): Promise<number> {
    const account = await this.readJson<Account>(await this.account(accountId), `Get account ${accountId}`);
    return toCents(account.balance);
  }

  async getTransactions(accountId: number): Promise<Transaction[]> {
    return this.readJson<Transaction[]>(await this.transactions(accountId), `Get transactions of account ${accountId}`);
  }

  /** Opens a new account funded from `fromAccountId` (ParaBank moves the minimum opening deposit into it). */
  async openAccount(customerId: number, type: AccountType, fromAccountId: number): Promise<Account> {
    return this.readJson<Account>(await this.createAccount(customerId, type, fromAccountId), `Open ${type} account`);
  }
}
