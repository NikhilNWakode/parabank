# BUG-013 (regression): A failed login returns HTTP 500 "internal error" instead of "could not be verified"

| Field | Value |
|---|---|
| ID | BUG-013 |
| Component | Web login (`POST login.htm`) |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced with curl |
| Severity | Medium: users who mistype a password get an alarming server error and no useful guidance; monitoring sees HTTP 500s |
| Priority | High: it is a **regression**; the same flow worked earlier the same day |
| Detected by | Final full run, 2026-12-16 23:4x: TC-LOGIN-005, 006, 010, 012, 013, 014, 015 failed |
| Status | Open, **intermittent**. Absent for a while on 2026-12-21, then back the same evening. The 7 tests stay marked with `test.fail()` |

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

## Update 2026-12-21: the bug is intermittent
| Time (2026-12-21) | Evidence | Result |
|---|---|---|
| Daytime | Full run; 7 login tests | Bug present (all 7 failed as expected) |
| ~21:30 | GitHub Actions smoke run | TC-LOGIN-005 **"Expected to fail, but passed"**, also on retry |
| ~21:35 | 3 wrong logins with curl | HTTP 200, "could not be verified": bug absent |
| ~22:00 | Login suite with the `test.fail()` markers removed | All 7 failed: "An internal error has occurred" |
| 22:04 | 6 wrong logins with curl | HTTP 500, "internal error": bug back |

**Conclusion:** the bug is not fixed; it comes and goes. The cause can't be seen from outside (possibly different server instances, a deployment, or data on the shared demo).

**How the tests handle it:**
- The 7 tests keep `test.fail()`. While the bug is absent they report "Expected to fail, but passed", which is a signal to re-check, not a test defect.
- TC-LOGIN-005 was removed from `@smoke`, so the CI smoke run doesn't depend on this bug. TC-LOGIN-017 ("a wrong password does not log anyone in") passes either way and covers this case in the smoke set.
- Close this report only after the tests have passed consistently over several days.
