# Login: Test Cases

Precondition for cases marked **(R)**: the test registers a new, unique customer just for itself, using the `registeredCustomer` fixture.
Automated in `tests/ui/login.spec.ts`.

| ID | Type | Title | Steps | Expected result |
|---|---|---|---|---|
| TC-LOGIN-001 | Positive, smoke | Valid credentials **(R)** | Enter the valid username and password, click Log In | Accounts Overview page; "Welcome First Last"; 1 account row plus a Total row; login form hidden |
| TC-LOGIN-002 | Positive | Session persists across reload **(R)** | Log in, reload the page | Still on Accounts Overview, still welcomed by name |
| TC-LOGIN-003 | Positive, smoke | Log out **(R)** | Log in, click Log Out | Login form shown; Log Out link gone |
| TC-LOGIN-004 | Positive, security | No data after log out **(R)** | Log in, note the account number, log out, open overview.htm | Account table and account number not shown |
| TC-LOGIN-005 | Negative | Wrong password **(R)** | Valid username with a wrong password | "The username and password could not be verified." |
| TC-LOGIN-006 | Negative | Unknown user | Username that has never been registered | Same message as TC-LOGIN-005 (no hint about whether the user exists) |
| TC-LOGIN-007 | Negative | Both fields empty | Click Log In with both fields empty | "Please enter a username and password." |
| TC-LOGIN-008 | Negative | Username empty | Password only | "Please enter a username and password." |
| TC-LOGIN-009 | Negative | Password empty | Username only | "Please enter a username and password." |
| TC-LOGIN-010 | Negative | Password is case-sensitive **(R)** | Valid username with the password in uppercase | Rejected |
| TC-LOGIN-011 | Negative, security | SQL-injection payload | `' OR '1'='1` in both fields | Not authenticated (the site's firewall returns 403) |
| TC-LOGIN-012 | Boundary | Username is case-sensitive **(R)** | Username in uppercase with the valid password | Rejected |
| TC-LOGIN-013 | Boundary | Whitespace is not trimmed **(R)** | `"  username  "` with the valid password | Rejected (observed behavior: input is not trimmed) |
| TC-LOGIN-014 | Boundary | Very long input | 1,000 characters in each field | Clean rejection; no internal error |
| TC-LOGIN-015 | Boundary | Minimum length | 1-character username and password | Clean rejection |
| TC-LOGIN-016 | Negative, known bug | Protected page while logged out | Open overview.htm without a session | Login prompt. **Actual: internal error (BUG-001)** |
| TC-LOGIN-017 | Negative, smoke, security | Wrong credentials never log in **(R)** | Wrong password for a real user, then an unknown username | Each time: still on the login page, login form visible, no Log Out link. Passes regardless of BUG-013's message |

> **Note (BUG-013):** since 2026-12-16 the live site usually answers a wrong login with "An internal error has occurred" (HTTP 500). TC-LOGIN-005, 006, 010, 012, 013, 014 and 015 still check the correct message and are marked with `test.fail()`. The bug is **intermittent**: while it is absent, these tests report "Expected to fail, but passed". TC-LOGIN-005 is therefore not in the smoke set; TC-LOGIN-017 covers the wrong-password case there.
