# BUG-002: Registration accepts whitespace-only values in required fields

| Field | Value |
|---|---|
| ID | BUG-002 |
| Component | Registration: server-side validation |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced with curl |
| Severity | Medium: lets customer records be created without a real name, which hurts data quality |
| Priority | Low (demo application) |
| Automated in | `tests/ui/registration.spec.ts`, TC-REG-014 (`test.fail`) |
| Status | Open |

## Steps to reproduce
1. Open `register.htm`.
2. Fill every field with valid data, but type three spaces (`"   "`) as the **First Name**.
3. Click **Register**.

## Expected result
"First name is required." is shown, and no account is created. A value made only of whitespace should count as empty.

## Actual result
The registration succeeds: the page heading is "Welcome &lt;username&gt;", followed by "Your account was created successfully. You are now logged in." A customer record is created with a blank first name.

## Notes
- The required check is probably `value != null && !value.isEmpty()` without trimming. The other required fields most likely have the same problem. The fix is to trim before validating, for example using `@NotBlank` instead of `@NotEmpty`.
