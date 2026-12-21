# Transfer Funds: Test Cases

Automated in `tests/ui/transfer.spec.ts`. Each test gets its own customer with CHECKING (A) and SAVINGS (B) accounts, created in the test's `beforeEach`, so tests never share balances.
Every check verifies **both** the confirmation page **and** the backend balances. Money is compared as integer cents.

| ID | Type | Title | Input | Expected result |
|---|---|---|---|---|
| TC-TRF-001 | Positive, smoke | Valid transfer | $25.50, A → B | "Transfer Complete!" with the amount and both accounts; A −$25.50, B +$25.50 (backend and overview); overview Total unchanged |
| TC-TRF-002 | Positive | Recorded in activity | $12.34, A → B | A: "Funds Transfer Sent" debit $12.34; B: "Funds Transfer Received" credit $12.34 |
| TC-TRF-003 | Positive | Opposite direction | $40.00, B → A | Balances move the right way |
| TC-TRF-004 | Boundary | Minimum amount | $0.01 | Moves exactly 1 cent |
| TC-TRF-005 | Boundary | Entire balance | B's full balance, B → A | B = $0.00 exactly |
| TC-TRF-006 | Boundary, known bug | Balance + $0.01 | B's balance + 1 cent | Refused, balances unchanged. **Actual: overdraft (BUG-006)** |
| TC-TRF-007 | Negative, security, known bug | Negative amount | −50.00 | Refused, balances unchanged. **Actual: money moves backwards (BUG-005)** |
| TC-TRF-008 | Boundary, known bug | Zero | 0 | Refused, nothing recorded. **Actual: $0.00 transfer recorded (BUG-008)** |
| TC-TRF-009 | Negative, known bug | Same account | $5.00, A → A | Refused. **Actual: accepted (BUG-008)** |
| TC-TRF-010 | Negative, known bug | Empty amount | (blank) | "The amount cannot be empty." **Actual: generic internal error (BUG-009)** |
| TC-TRF-011 | Negative, known bug | Non-numeric | abc | "Please enter a valid amount." **Actual: generic internal error (BUG-009)** |
| TC-TRF-012 | Boundary, known bug | Sub-cent precision | 1.005 | Refused; accounts still readable. **Actual: accepted, then the accounts return HTTP 500 (BUG-007)** |

## Equivalence classes and boundaries for the amount field
| Class | Representative values | Covered by |
|---|---|---|
| Valid: 0.01 ≤ amount ≤ balance, 2 decimals | 0.01, 12.34, 25.50, = balance | 004, 002, 001, 005 |
| Invalid: above balance | balance + 0.01 | 006 |
| Invalid: zero | 0 | 008 |
| Invalid: negative | −50.00 | 007 |
| Invalid: more than 2 decimals | 1.005 | 012 |
| Invalid: not a number | "", "abc" | 010, 011 |
