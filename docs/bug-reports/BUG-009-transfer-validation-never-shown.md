# BUG-009: Transfer form validation never runs; empty or invalid amounts show a generic "internal error"

| Field | Value |
|---|---|
| ID | BUG-009 |
| Component | Transfer Funds page: client-side validation |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66) |
| Severity | Medium: a simple typo produces an alarming "internal error" and the user loses the form |
| Priority | Medium |
| Automated in | `tests/ui/transfer.spec.ts` TC-TRF-010, TC-TRF-011 (marked with `test.fail()`) |
| Status | Open |

## Steps to reproduce
1. Open **Transfer Funds**.
2. Leave Amount empty, or enter `abc`.
3. Click **Transfer**.

## Expected result
The inline message "The amount cannot be empty." or "Please enter a valid amount." appears, and the form stays filled in. The page already contains both messages, hidden.

## Actual result
The form disappears and "Error! An internal error has occurred and has been logged." is shown. The server responded 400, with "Required parameter 'amount' is not present." or "Failed to convert 'amount' with value: 'abc'".

## Root cause (from the page source)
1. The submit handler never validates the amount; it only calls `resetErrors()` and then sends the request.
2. `resetErrors()` uses `$('#amount.errors')`. In CSS, that means *the element with id `amount` and class `errors`*, so it never matches the message elements.
3. Both message elements share the same id, `amount.errors`. Duplicate ids are invalid HTML and make them impossible to target one at a time.
4. Any non-2xx response is shown as a generic "internal error", even though the server sent a precise message.

## Related observation
The bill pay form does validate, but it uses `isNaN(parseFloat(value))`. From reading the source, input such as `12abc` should pass the "valid amount" check, because `parseFloat("12abc")` is 12. This has not been executed yet; it will be checked in the API phase.
