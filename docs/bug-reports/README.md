# Bug Report Index

13 defects found in the ParaBank public demo (2026-12-16/17). BUG-001 to BUG-012 are reproducible, documented with evidence, and tracked by at least one automated test marked with `test.fail()`. BUG-013 appeared during testing on 2026-12-16 and is **intermittent**: on 2026-12-21 it disappeared for a while and came back the same evening.
A tracked test is reported as "expected to fail". When the bug is fixed the test turns red, signalling that its marker should be removed.

| Severity | Count |
|---|---|
| High | 5 |
| Medium | 6 (incl. BUG-013, intermittent) |
| Low | 2 |

| ID | Severity | Area | Summary | Tracked by |
|---|---|---|---|---|
| [BUG-010](BUG-010-rest-api-has-no-authentication.md) | **High** | API security | REST API has no authentication: anonymous callers read SSNs, move other customers' money, change their passwords | API-SEC-003…006 |
| [BUG-005](BUG-005-negative-amounts-reverse-money-flow.md) | **High** | Money | Negative transfer, bill pay or deposit amounts move money backwards | TC-TRF-007, TC-BP-010, API-TRF-007, API-DEP-005 |
| [BUG-006](BUG-006-no-insufficient-funds-check.md) | **High** | Money | No insufficient-funds check: unlimited overdraft via transfer, bill pay, withdraw and open account | TC-TRF-006, TC-BP-009, TC-ACC-005, API-TRF-009, API-DEP-004 |
| [BUG-004](BUG-004-non-ascii-input-raw-400.md) | High | Registration | Accented names cause a raw Tomcat 400 page that leaks the server version | TC-REG-015 |
| [BUG-007](BUG-007-sub-cent-amounts-corrupt-accounts.md) | High | Money | One $1.005 amount makes all of a customer's accounts return HTTP 500 permanently | TC-TRF-012, API-TRF-010 |
| [BUG-001](BUG-001-protected-page-internal-error.md) | Medium | Session | Protected page while logged out shows "internal error" instead of a login prompt | TC-LOGIN-016 |
| [BUG-002](BUG-002-whitespace-only-required-fields.md) | Medium | Registration | Whitespace-only values pass "required" validation | TC-REG-014 |
| [BUG-003](BUG-003-misleading-username-exists-error.md) | Medium | Registration | "This username already exists." shown for length or missing-field errors | TC-REG-013 |
| [BUG-009](BUG-009-transfer-validation-never-shown.md) | Medium | Transfer UI | Transfer form validation never runs; a 400 is shown as "internal error" | TC-TRF-010, TC-TRF-011 |
| [BUG-013](BUG-013-failed-login-internal-error.md) | Medium | Login | Failed web login returns HTTP 500 "internal error" instead of "could not be verified" (**intermittent**) | TC-LOGIN-005, 006, 010, 012…015 |
| [BUG-008](BUG-008-zero-and-same-account-transfers.md) | Medium (low–medium) | Money | Zero-amount and same-account transfers accepted | TC-TRF-008, TC-TRF-009, API-TRF-008, API-TRF-011 |
| [BUG-011](BUG-011-incorrect-http-status-codes.md) | Low (low–medium) | API | Wrong status codes: 400 instead of 401/404; 500 HTML or 404 for malformed input | API-AUTH-006, API-ACC-007, API-TRF-012 |
| [BUG-012](BUG-012-create-account-response-balance.md) | Low | API | `createAccount` response reports balance 0 for a newly funded account | API-ACC-008 |

## How a bug was confirmed
1. Reproduced at least twice, with curl and/or Playwright, using **new synthetic customers**.
2. For state-corrupting or ambiguous behavior, isolated by changing **one variable at a time**, each on its own new customer (BUG-003, BUG-007).
3. Automated as a test that checks the **correct** behavior, marked with `test.fail()` after its setup steps, so a broken setup still shows as a real failure.

## Observations (not filed as defects: no requirement to test against)
- No password policy: a 1-character password is accepted (TC-REG-012).
- SSN, zip code and phone accept any text, with no format checks.
- The transfer page has two elements with the same id (`amount.errors`), which is invalid HTML (part of BUG-009).
- The bill pay amount check uses `parseFloat`, so `12abc` would count as a valid amount (from reading the source; not executed).
