# Registration: Test Cases

Automated in `tests/ui/registration.spec.ts`. Every successful registration uses a new unique username (the shared database is never cleaned).
Validation messages and limits below were checked against the live app on 2026-12-16.

| ID | Type | Title | Steps | Expected result |
|---|---|---|---|---|
| TC-REG-001 | Positive, smoke | Full valid registration | Fill all fields with valid data, click Register | "Welcome &lt;username&gt;", success message, logged in by name; Accounts Overview shows 1 account |
| TC-REG-002 | Positive | Phone is optional | Valid data with the phone field empty | Registered |
| TC-REG-003 | Positive, smoke | New customer can log in again | Register, log out, log in with the same credentials | Accounts Overview, welcomed by name |
| TC-REG-004 | Positive | Navigation | Click "Register" on the login panel | Registration form opens |
| TC-REG-005 | Positive | Hyphens and spaces in names | First "Mary Jane", last "Smith-Jones" | Registered; name shown exactly |
| TC-REG-006 | Negative, smoke | Empty form | Click Register with nothing filled in | 10 required-field messages; none for phone |
| TC-REG-007 ×10 | Negative | Each required field on its own | Valid data with one required field left empty (one test per field) | Exactly one error, for that field: "&lt;Field&gt; is required." |
| TC-REG-008 | Negative, smoke | Password mismatch | Confirmation differs from the password | "Passwords did not match." (only error) |
| TC-REG-009 | Negative | Duplicate username | Use a username that already exists | "This username already exists." |
| TC-REG-010 | Negative, usability | Form keeps input after an error | Submit with mismatched passwords | First name and username fields still filled in |
| TC-REG-011 | Boundary | Username at maximum length | Exactly 20 characters | Registered |
| TC-REG-012 | Boundary | Minimum field lengths | One character in every text field (including the password) | Registered (observed: no length or format rules) |
| TC-REG-013 | Boundary, known bug | Username at maximum + 1 | 21 characters | Clear length error. **Actual: "This username already exists." (BUG-003)** |
| TC-REG-014 | Negative, known bug | Whitespace-only required field | First name = 3 spaces | "First name is required." **Actual: accepted (BUG-002)** |
| TC-REG-015 | Positive, known bug | Accented characters | First "Zoë", last "Muñoz" | Registered. **Actual: raw Tomcat HTTP 400 page (BUG-004)** |

## Boundary analysis: username length
| Length | Result |
|---|---|
| 20 | ✅ accepted (TC-REG-011) |
| 21 | ❌ rejected with a misleading message (TC-REG-013) |
| 25 / 30 / 50 / 300 | ❌ same misleading message (checked manually) |

## Observations (not automated as defects)
- There are no rules on password strength or length: a 1-character password is accepted. This is a security risk, but there is no requirement to test it against, so it is recorded as an observation (TC-REG-012 documents it).
- SSN, zip code and phone accept any text, with no format checks.
