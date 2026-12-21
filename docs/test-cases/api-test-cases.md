# REST API: Test Cases

Automated in `tests/api/*.api.spec.ts` (Playwright project `api`, no browser).
Base URL: `…/parabank/services/bank/`, with `Accept: application/json` by default.
Response bodies are checked with `toEqual` / `toMatchObject`. Where `toEqual` is used (for example the login response), an unexpected extra field such as a password would also fail the test.
Each test creates its own customer. Security tests use a second test customer as the "victim" and never touch other data.

## Contract and safety (`contract.api.spec.ts`)
| ID | Title | Expected result |
|---|---|---|
| API-CON-001 | Published OpenAPI spec lists every endpoint the suite uses | 200; nothing missing |

## Login (`auth.api.spec.ts`)
| ID | Type | Title | Expected result |
|---|---|---|---|
| API-AUTH-001 | Positive, smoke | Valid login | 200 JSON; the customer matches the registered data exactly; no password field |
| API-AUTH-002 | Positive | Content negotiation | `Accept: application/xml` returns 200 XML with the same customer |
| API-AUTH-003 | Negative, smoke | Wrong password | Not 2xx; body "Invalid username and/or password" |
| API-AUTH-004 | Negative, security | Unknown user | Same message as a wrong password (no user enumeration) |
| API-AUTH-005 | Negative, boundary | Password case | Uppercased password rejected |
| API-AUTH-006 | Known bug | Status code | 401 expected. **Actual: 400 (BUG-011)** |

## Customers and accounts (`accounts.api.spec.ts`)
| ID | Type | Title | Expected result |
|---|---|---|---|
| API-ACC-001 | Positive | GET customer | 200; profile matches |
| API-ACC-002 | Positive, smoke | New customer's accounts | Exactly one CHECKING account with a positive balance |
| API-ACC-003 | Positive | GET account | Equals the entry in the customer's account list |
| API-ACC-004 ×2 | Positive | createAccount SAVINGS / CHECKING | 200; type correct; the source is reduced by exactly the new account's balance (no money created or lost); listed under the customer |
| API-ACC-005 | Negative | Unknown ids | Rejected with "Could not find account/customer #…" |
| API-ACC-006 | Negative, boundary | Non-numeric id | 404 (not routed) |
| API-ACC-007 | Known bug | Not found | 404 expected for account, customer and transaction. **Actual: 400 (BUG-011)** |
| API-ACC-008 | Known bug | createAccount response | balance 100 expected. **Actual: 0 (BUG-012)** |

## Transfers, deposits, withdrawals, bill pay (`transactions.api.spec.ts`)
| ID | Type | Title | Expected result |
|---|---|---|---|
| API-TRF-001 | Positive, smoke | Transfer $33.33 | 200; exact confirmation text; balances ±3333 cents |
| API-TRF-002 | Positive | Transaction records | "Funds Transfer Sent" debit and "Funds Transfer Received" credit; GET by id and by amount return them |
| API-TRF-003 | Positive | Type filter | `month/All/type/Credit` returns only credits |
| API-TRF-004 | Negative | Missing amount | Not 2xx; no money moves |
| API-TRF-005 | Negative | Amount "abc" | Not 2xx; no money moves |
| API-TRF-006 | Negative | Unknown source account | 400 "Could not find account" |
| API-TRF-007 | Known bug | −50.00 | Refused. **Actual: 200, money moves backwards (BUG-005)** |
| API-TRF-008 | Known bug | 0 | Refused. **Actual: 200 (BUG-008)** |
| API-TRF-009 | Known bug, boundary | Balance + $0.01 | Refused. **Actual: 200, overdraft (BUG-006)** |
| API-TRF-010 | Known bug, boundary | 1.005 | Refused; account readable. **Actual: 200, then account HTTP 500 (BUG-007)** |
| API-TRF-011 | Known bug | Same account | Refused. **Actual: 200 (BUG-008)** |
| API-TRF-012 | Known bug | Malformed request status | 400 + JSON. **Actual: 500 HTML / 404 empty (BUG-011)** |
| API-DEP-001 | Positive, smoke | Deposit $10.50 | 200; balance +1050 cents; "Deposit via Web Service" credit |
| API-DEP-002 | Positive | Withdraw $7.25 | 200; balance −725 cents; debit recorded |
| API-DEP-003 | Boundary | Withdraw the entire balance | Balance exactly 0.00 |
| API-DEP-004 | Known bug, boundary | Withdraw balance + $0.01 | Refused. **Actual: balance −$0.01 (BUG-006)** |
| API-DEP-005 | Known bug | Deposit −5.00 | Refused. **Actual: balance −$5.00 (BUG-005)** |
| API-BP-001 | Positive, smoke | Bill pay $15.40 | 200 JSON {payeeName, amount, accountId}; balance −1540 cents; "Bill Payment to …" debit |
| API-BP-002 | Negative | Bill pay without a payee body | 4xx; nothing debited |

## Loans (`loans.api.spec.ts`)
| ID | Type | Title | Expected result |
|---|---|---|---|
| API-LOAN-001 | Positive, smoke | $1,000 loan, $100 down | approved; new LOAN account owned by the customer; down payment debited |
| API-LOAN-002 | Negative, boundary | $1,000,000 loan, $1 down | approved=false, accountId=null, a message; no balance change, no account |
| API-LOAN-003 | Negative, boundary | Down payment > balance | Denied as above |
| API-LOAN-004 | Negative | Negative loan amount | Denied as above |

## Security (`security.api.spec.ts`): all requests sent without credentials
| ID | Type | Title | Expected result |
|---|---|---|---|
| API-SEC-001 | Positive | Hardening header | `X-Content-Type-Options: nosniff` |
| API-SEC-002 | Positive | No password exposure | Customer payload never contains the password |
| API-SEC-003 | Known bug | Anonymous profile read | 401/403. **Actual: 200 with SSN (BUG-010)** |
| API-SEC-004 | Known bug | Anonymous cross-customer transfer | Refused; victim unchanged. **Actual: victim −$20.00 (BUG-010)** |
| API-SEC-005 | Known bug | Anonymous password change | Refused. **Actual: password changed, another customer's password changed (BUG-010)** |
| API-SEC-006 | Known bug | Account funded from another customer | Refused. **Actual: victim −$100.00 (BUG-010)** |
