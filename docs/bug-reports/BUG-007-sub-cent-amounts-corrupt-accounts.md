# BUG-007: An amount with three decimal places permanently breaks the customer's accounts (HTTP 500)

| Field | Value |
|---|---|
| ID | BUG-007 |
| Component | Transfer and bill pay: amount precision and persistence |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced over HTTP |
| Severity | **High**: one request makes all of a customer's accounts unreadable; the customer can no longer see balances, transfer or pay bills |
| Priority | High |
| Automated in | `tests/ui/transfer.spec.ts` TC-TRF-012 (marked with `test.fail()`) |
| Status | Open |

## Steps to reproduce
1. Log in as a customer with two accounts.
2. Transfer **1.005** from one account to the other.
3. Open **Accounts Overview**.

## Expected result
The amount is refused ("enter an amount with at most 2 decimal places"), or rounded to $1.01 or $1.00 under a clear rule. The accounts stay usable.

## Actual result
1. The transfer reports success: "Successfully transferred $1.005 ...".
2. From then on, every account request for this customer fails:
   - `GET services_proxy/bank/customers/{id}/accounts` returns **HTTP 500**
   - `GET services/bank/accounts/{id}` returns **HTTP 500**
   - Accounts Overview shows "An internal error has occurred and has been logged."

The customer record itself can still be read (`GET services/bank/customers/{id}` returns 200).

## Isolation
Each of these was run on a brand-new customer, so only one variable changed:

| Operation | Accounts readable afterwards? |
|---|---|
| Transfer $1.005 | ❌ HTTP 500 |
| Bill pay $1.005 | ❌ HTTP 500 |
| Transfer −$50 | ✅ (see BUG-005) |
| Transfer $99,999 | ✅ (see BUG-006) |

## Root-cause hypothesis
The balance is stored with more than 2 decimal places. Reading it back (a `BigDecimal` scale or column-precision mismatch, or a serializer rule) then throws an exception on every later read.
