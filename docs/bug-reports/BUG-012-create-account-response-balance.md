# BUG-012: `createAccount` response reports balance 0 for an account that holds its opening deposit

| Field | Value |
|---|---|
| ID | BUG-012 |
| Component | REST API `POST /createAccount` (also used by the "Open New Account" page) |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Playwright 1.66 `APIRequestContext` |
| Severity | Low: the response is stale and misleading; clients that trust it show the wrong balance |
| Priority | Low |
| Automated in | `tests/api/accounts.api.spec.ts` API-ACC-008 (marked with `test.fail()`) |
| Status | Open |

## Steps to reproduce
1. `POST /createAccount?customerId={id}&newAccountType=1&fromAccountId={checking}`
2. `GET /accounts/{newId}`

## Expected result
The create response shows the account's real state: `"balance": 100.00`.

## Actual result
- Step 1 returns `{"id":…,"type":"SAVINGS","balance":0}`
- Step 2 returns `"balance":100.00`, and the source account was debited $100.00.

The account object appears to be serialized *before* the opening deposit is applied.

> **Note:** the opening deposit was $100.00 when this was found. Since 2026-12-21 the live demo uses $500.00; the bug is the same (the response still says 0). The test compares the response with the account's real balance, so it works with either amount.
