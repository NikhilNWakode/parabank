# Bill Pay: Test Cases

Automated in `tests/ui/billpay.spec.ts`. Each test registers its own customer and starts logged in. The balance is checked through the backend API.

| ID | Type | Title | Input | Expected result |
|---|---|---|---|---|
| TC-BP-001 | Positive, smoke | Valid payment | All payee fields, $42.75 | "Bill Payment Complete" with payee, amount and account; balance −$42.75 |
| TC-BP-002 | Positive | Recorded in activity | $19.99 to "Water Utility" | "Bill Payment to Water Utility" debit $19.99 |
| TC-BP-003 | Negative, smoke | Empty form | Nothing filled in | 9 required messages (name, address, city, state, zip, phone, account, verify account, amount); balance unchanged |
| TC-BP-004 | Negative | Account mismatch | 12345 / 12346 | "The account numbers do not match." only |
| TC-BP-005 | Negative | Non-numeric account | abc / abc | "Please enter a valid number." on both account fields |
| TC-BP-006 | Negative | Non-numeric amount | abc | "Please enter a valid amount." only |
| TC-BP-007 | Negative | One required field missing | Payee name blank | "Payee name is required." only |
| TC-BP-008 | Boundary | Entire balance | Amount = balance | Balance = $0.00 exactly |
| TC-BP-009 | Boundary, known bug | Balance + $0.01 | Balance + 1 cent | Refused, balance unchanged. **Actual: overdraft (BUG-006)** |
| TC-BP-010 | Negative, security, known bug | Negative amount | −40.00 | Refused, balance unchanged. **Actual: the account is credited (BUG-005)** |

Validation-error checks assert the *exact* set of visible messages, so an unexpected extra message also fails the test.
Sub-cent and zero amounts were checked over HTTP and behave as in transfers (BUG-007, BUG-008). They are not repeated in the UI.
