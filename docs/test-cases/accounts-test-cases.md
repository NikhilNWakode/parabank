# Accounts (Overview, Details, Open New Account): Test Cases

Automated in `tests/ui/accounts.spec.ts`. Each test registers its own customer and starts logged in (`loggedInCustomer` fixture). Every new customer starts with one CHECKING account.
UI values are compared with backend values read through the REST API (`src/ParaBankApi.ts`).

| ID | Type | Title | Steps | Expected result |
|---|---|---|---|---|
| TC-ACC-001 | Positive, smoke | Overview matches the backend | Open Accounts Overview | The account's balance equals the backend balance; Total equals the sum of all balances |
| TC-ACC-002 | Positive | Account details | Click the account number | Account Details shows the number, CHECKING, and Balance = Available = backend balance |
| TC-ACC-003 ×2 | Positive, smoke | Open a SAVINGS / CHECKING account | Open New Account, choose the type and source, submit | "Account Opened!" with a new number; backend lists 2 accounts of the right types; new account = the minimum deposit shown on the page; source reduced by the same amount; overview Total unchanged |
| TC-ACC-004 | Positive | New account link | Open an account, then click the new account number | Details show SAVINGS, the minimum deposit, and a matching "Funds Transfer Received" credit |
| TC-ACC-005 | Boundary, known bug | Source below the minimum deposit | Bring the source to minimum − $0.01, try to open an account | Refused; still 2 accounts; source unchanged. **Actual: account opened (BUG-006)** |

> **Note:** the minimum opening deposit is read from the page text, not hard-coded. It is the minimum deposit shown on the Open Account page ($100.00 until 2026-12-21, $500.00 since).
