# BUG-013 (regression): A failed login returns HTTP 500 "internal error" instead of "could not be verified"

| Field | Value |
|---|---|
| ID | BUG-013 |
| Component | Web login (`POST login.htm`) |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced with curl |
| Severity | Medium: users who mistype a password get an alarming server error and no useful guidance; monitoring sees HTTP 500s |
| Priority | High: it is a **regression**; the same flow worked earlier the same day |
| Detected by | Final full run, 2026-12-16 23:4x: TC-LOGIN-005, 006, 010, 012, 013, 014, 015 failed |
| Status | Open. Still happening on 2026-12-21, so the 7 tests are now marked with `test.fail()` |

## Steps to reproduce
1. Open the home page.
2. Log in with any **non-empty** credentials that are not valid, e.g. an unknown username, or `john` with a wrong password.

## Expected result
HTTP 200, heading "Error!", message **"The username and password could not be verified."** This is the behavior seen in every earlier run on 2026-12-16, including the Phase 1 and Phase 3 full runs.

## Actual result
HTTP **500**, message **"An internal error has occurred and has been logged."**

| Input | Earlier on 2026-12-16 | 2026-12-17 00:10 (curl) |
|---|---|---|
| Unknown username | 200, "could not be verified" | **500, internal error** |
| `john` / wrong password | 200, "could not be verified" | **500, internal error** |
| Empty username and password | 200, "Please enter a username and password." | 200, unchanged ✅ |
| Valid credentials | Logged in | Logged in ✅ (TC-LOGIN-001 passed in the same run) |
| REST `GET services/bank/login/{unknown}/x` | 400 "Invalid username and/or password" | 400, unchanged ✅ |

## Analysis
- Only the *web* path for *non-empty invalid* credentials is affected. Empty-field validation, successful login and the REST login all still behave correctly. That suggests the failure lies in the web controller's "credentials not found" handling, not in the database lookup itself, which the REST endpoint shares.
- The public demo is shared and its data can be changed or reset by anyone. Whether this is a deployment change or a data-induced fault can't be determined from outside; this needs server logs.

## Next steps
- Re-run `npx playwright test --grep "TC-LOGIN-0(05|06|10|1[2-5])"` later to see whether the regression persists.
- Re-checked on 2026-12-21 with curl: still HTTP 500. The tests are now marked with `test.fail()` (see `tests/ui/login.spec.ts`).
- If the tests start passing again, remove the `test.fail()` lines and close this report.
