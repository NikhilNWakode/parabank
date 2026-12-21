# BUG-001: Opening a protected page while logged out shows "internal error" instead of the login prompt

| Field | Value |
|---|---|
| ID | BUG-001 |
| Component | Authentication / Session handling |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66) |
| Severity | Medium: no data is exposed, but the user gets a misleading server error and error handling is broken |
| Priority | Low (demo application) |
| Found by | Exploratory probing, automated in `tests/ui/login.spec.ts`, TC-LOGIN-016 |
| Status | Open, tracked with `test.fail()` |

## Steps to reproduce
1. Make sure you are logged out (new private window, or click **Log Out**).
2. Open `https://parabank.parasoft.com/parabank/overview.htm` directly.

## Expected result
You are redirected to the login page, or shown a clear "please log in" message. No server error.

## Actual result
- Page title: `ParaBank | Error`
- Heading: `Error!`
- Message: `An internal error has occurred and has been logged.`

The login panel is displayed on the left, so the user can still log in. No account data is leaked, which TC-LOGIN-004 checks.

## Evidence
- `curl https://parabank.parasoft.com/parabank/overview.htm` returns the error page.
- Playwright trace/screenshot: run `npx playwright test --grep TC-LOGIN-016` and remove `test.fail()` to capture it.

## Notes
An unauthenticated request is being handled as an unexpected exception instead of an authorization case. Other protected pages (`transfer.htm`, `billpay.htm`) probably behave the same way. Verify this in the next phase.
