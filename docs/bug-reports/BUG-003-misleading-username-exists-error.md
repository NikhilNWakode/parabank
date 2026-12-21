# BUG-003: "This username already exists." shown for errors that have nothing to do with duplicates

| Field | Value |
|---|---|
| ID | BUG-003 |
| Component | Registration: error handling |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced with curl |
| Severity | Medium: the user is told to choose a different username when the username is not the problem, so they keep retrying |
| Priority | Medium |
| Automated in | `tests/ui/registration.spec.ts`, TC-REG-013 (`test.fail`). The missing-parameter variant will be covered in the API phase. |
| Status | Open |

## Steps to reproduce
**Variant A (UI): username too long**
1. Open `register.htm` and fill every field with valid data.
2. Enter a never-used username that is **21 or more characters** long, e.g. `qamxpm13gn26badeXXXXX`.
3. Click **Register**.

**Variant B (UI): other field too long**
- Enter a valid username, but a first name 300 characters long. The result is the same.

**Variant C (HTTP): optional field missing from the request**
- POST the registration form without the `customer.phoneNumber` parameter at all. Sending it empty works fine.

## Expected result
- A: a clear validation message such as "Username must be 20 characters or less".
- B: a length validation message on the field that is too long.
- C: the request is accepted, because phone is optional, or a 400 response that says what is wrong.

## Actual result
All three variants show the username field error **"This username already exists."**, and no account is created.

## Boundary evidence
| Username length | Result |
|---|---|
| 20 | Registered |
| 21, 22, 23, 24, 25, 26, 30, 40, 45, 50, 100, 255, 256, 300 | "This username already exists." |

All test usernames were randomly generated, so a real duplicate is ruled out.

## Root-cause hypothesis
The registration controller seems to catch any exception thrown while saving (for example a database column-length violation, or a null that should not be there) and report it as a duplicate username.
