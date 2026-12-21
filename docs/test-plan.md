# Test Plan: ParaBank demo bank

| | |
|---|---|
| Application under test | ParaBank, a public demo bank by Parasoft: https://parabank.parasoft.com/parabank/ (website) and `/services/bank` (REST API) |
| Tools | Playwright Test + TypeScript |
| Tested against | The live public demo, December 2026 |

## 1. Objectives
1. Check that the main banking features work, in the browser and through the API.
2. Find defects with positive, negative and boundary tests, and document them so they can be reproduced.
3. Check that money is handled correctly: after every money action, compare the real balance (from the API) with what was expected, not just the message on screen.
4. Keep the tests reliable on a shared, sometimes slow public site, without hiding failures.

## 2. Scope
### In scope
| Feature | Browser (UI) | API | Test files |
|---|---|---|---|
| Registration | ✅ | (no API for this) | `registration.spec.ts` |
| Login and logout | ✅ | ✅ | `login.spec.ts`, `auth.api.spec.ts` |
| Accounts overview, account details, open new account | ✅ | ✅ | `accounts.spec.ts`, `accounts.api.spec.ts` |
| Transfer funds | ✅ | ✅ | `transfer.spec.ts`, `transactions.api.spec.ts` |
| Bill pay | ✅ | ✅ | `billpay.spec.ts`, `transactions.api.spec.ts` |
| Deposit, withdraw, transaction history | | ✅ | `transactions.api.spec.ts` |
| Loans | | ✅ | `loans.api.spec.ts` |
| Basic API login and access checks, API contract | | ✅ | `security.api.spec.ts`, `contract.api.spec.ts` |

### Out of scope
| Item | Why |
|---|---|
| Admin functions (`cleanDB`, `initializeDB`, ...) | They would reset the shared demo for every other user |
| Performance / load testing | It would harm other users of a public site, and the site blocks fast traffic |
| Find Transactions, Update Contact Info, Request Loan pages | Lower priority; loans are covered through the API |
| Firefox, Safari, mobile | Chromium only for now; another browser is one more entry in `playwright.config.ts` |
| Security testing beyond basic access checks | Not allowed against a third-party public website |

## 3. Approach
| Test type | How |
|---|---|
| UI tests | Playwright browser tests using the Page Object Model (`src/pages`) |
| API tests | Playwright's `APIRequestContext`, no browser (`tests/api`) |
| API response checks | Status code, headers, the response body's fields, and the effect on balances |
| Exploratory testing | Trying the app by hand and with curl first; findings became tests and bug reports |

### Test design techniques
| Technique | Examples |
|---|---|
| Equivalence partitioning | Amounts: valid / zero / negative / above the balance / 3 decimals / not a number |
| Boundary value analysis | Username length 20 (accepted) vs 21 (rejected); balance vs balance + $0.01; $0.01 minimum; whole balance |
| Data-driven tests | One test per required registration field (10 tests); invalid bill pay inputs |
| Error guessing | Names with only spaces, accented letters, SQL-injection text, missing request parameters |

## 4. Test environment
| Item | Value |
|---|---|
| Base URL | `https://parabank.parasoft.com/parabank/` (can be changed with the `BASE_URL` environment variable) |
| Browser | Chromium |
| Node.js | 20 or newer (CI uses Node 22 on Ubuntu) |
| Site protection | A firewall in front of the site can block requests (HTTP 403) and blocks clients that send too many requests (HTTP 429 for about 5 minutes) |

## 5. Test data
- **Every test creates its own new customer** with a unique username. The demo database is shared with everyone and cannot be cleaned up, so tests never rely on existing data.
- **Set up through the API, test through the UI.** Logging in and opening a second account are done over HTTP (fast); only the feature being tested goes through the browser.
- **Fake personal data only.** Social security numbers start with 900, a range that is never issued.

## 6. Entry and exit criteria
**Entry:** the site is reachable (checked automatically by `src/global-setup.ts` before the run).

**Exit:**
- Every test passes, except the known-bug tests.
- Every known-bug test fails as expected. If one of them passes, the bug was fixed and its `test.fail()` line should be removed.
- Failures caused by the environment (site down, blocked by the firewall) are reported separately from product defects.

## 7. Defects
Each defect has its own report in `docs/bug-reports/` with steps to reproduce, expected and actual result, and evidence. See the [bug index](bug-reports/README.md).

| Severity | Meaning |
|---|---|
| High | Money is handled wrongly, data is exposed, or a main feature breaks |
| Medium | Wrong or misleading behavior, missing validation |
| Low | Wrong status codes or response details that do not affect users directly |

Known defects are not skipped. Their tests check the correct behavior and are marked with `test.fail()`, so they appear in the report as "expected to fail".

## 8. Risks
| Risk | What was done about it |
|---|---|
| Other people reset or change the shared database | Each test creates its own customer right before it runs |
| The site is slow | Wait for the page HTML and then for specific elements; no fixed waits |
| The site blocks fast traffic (HTTP 429) | The API client spaces requests 0.75 s apart; tests run one at a time |
| The firewall blocks some requests (HTTP 403) | Reported as an environment problem, not as a product bug |
| A known-bug test fails for a different reason | `test.fail()` is placed after the setup steps, so a setup failure is still reported as a real failure |

## 9. Deliverables
| Deliverable | Location |
|---|---|
| 114 automated tests (69 UI, 45 API) | `tests/` |
| Page objects, API client, fixtures | `src/` |
| Test cases | `docs/test-cases/` |
| Traceability matrix | `docs/traceability-matrix.md` |
| Bug reports (13) | `docs/bug-reports/` |
| CI pipeline | `.github/workflows/playwright.yml` |
| Interview preparation notes | `docs/interview-preparation.md` |

## 10. Results
See the *Test results* section of the [README](../README.md) for the latest run.
