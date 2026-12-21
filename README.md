# ParaBank: Playwright + TypeScript test automation

Automated UI and API tests for [ParaBank](https://parabank.parasoft.com/parabank/index.htm), a public demo banking website by Parasoft.
I built this project to practice test automation on a realistic application. It only tests the existing website; it does not change it.

## Project overview
- **114 automated tests:** 69 browser (UI) tests and 45 REST API tests
- **Features covered:** registration, login, accounts overview, account details, opening accounts, fund transfers, bill payments, deposits and withdrawals, loans
- **Test types:** positive, negative and boundary tests, plus a few data-driven tests
- **13 defects found and documented**, each with steps to reproduce

## Technologies used
| Tool | Used for |
|---|---|
| [Playwright Test](https://playwright.dev) | Browser automation, API testing (`APIRequestContext`), test runner, HTML report |
| TypeScript | Type checking of tests and page objects |
| Node.js 20+ | Runtime |
| GitHub Actions | Running the smoke tests on every push, and the full suite on demand |

## Features tested
| Feature | UI tests | API tests |
|---|---|---|
| Registration: valid data, required fields, duplicate username, field lengths | 24 | |
| Login and logout: valid, wrong password, empty fields, case sensitivity, long input | 17 | 6 |
| Accounts: overview, account details, open a new account | 6 | 9 |
| Fund transfers: amounts, balances, transaction history | 12 | 12 |
| Bill payments: valid payment, form validation, whole balance | 10 | 2 |
| Deposit and withdraw, loans, API contract, basic access checks | | 16 |

## Project structure
```
├── .github/workflows/playwright.yml   CI pipeline (GitHub Actions)
├── docs/
│   ├── test-plan.md                   scope, approach, risks
│   ├── test-cases/                    test cases per feature
│   ├── traceability-matrix.md         requirements → tests → bugs
│   ├── bug-reports/                   one report per defect, plus an index
│   └── interview-preparation.md       how each part works and why
├── src/
│   ├── pages/                         Page Object Model: one class per page
│   │   ├── BasePage.ts                shared parts: heading, errors, menu
│   │   ├── LoginPage.ts  RegisterPage.ts  AccountsOverviewPage.ts  AccountDetailsPage.ts
│   │   └── OpenAccountPage.ts  TransferPage.ts  BillPayPage.ts
│   ├── ParaBankApi.ts                 API client: registration + REST endpoints
│   ├── fixtures.ts                    custom fixtures: page objects, api, new customers
│   ├── testData.ts                    test data builders (unique customers, payees)
│   ├── money.ts                       money helpers (amounts as whole cents)
│   └── global-setup.ts                checks the site is up before the run
├── tests/
│   ├── ui/                            browser tests (*.spec.ts)
│   └── api/                           API tests (*.api.spec.ts)
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

## Install
Requirements: [Node.js](https://nodejs.org) 20 or newer.
```bash
npm ci                              # install dependencies
npx playwright install chromium     # download the browser
```

## Run the tests
```bash
npm test               # all tests (about 20 minutes: tests run one at a time)
npm run test:ui        # browser tests only
npm run test:api       # API tests only
npm run test:smoke     # the 20 most important tests
npm run test:headed    # watch the browser while the UI tests run
npm run typecheck      # TypeScript check without running tests
```
Run a single test by its ID:
```bash
npx playwright test --grep "TC-TRF-001"
```
To test another ParaBank installation, set `BASE_URL` (it must end with `/`), for example `BASE_URL=http://localhost:8080/parabank/ npm test`.

## HTML report
Every run creates an HTML report. Open it with:
```bash
npm run report
```
For a failed test the report shows the error, a screenshot and a **trace**: a step-by-step recording with the page, network calls and console output at each step.
In GitHub Actions the report is uploaded as the `playwright-report` artifact of each run.

## Continuous integration
The ParaBank demo is a shared public site that blocks clients sending too many requests (HTTP 429). GitHub's servers share IP addresses with many other users, so they get blocked much sooner than a home connection. To keep CI traffic low:
- **Every push and pull request** runs the 20 `@smoke` tests (about 3 minutes).
- **The full suite** runs on GitHub only when started by hand: *Actions → Playwright Tests → Run workflow → suite: full*. Locally, run it with `npm test`.

If a CI run fails during setup with `HTTP 429` or `HTTP 403`, the site has blocked GitHub's servers; that is an environment problem, not a test or product bug. The run's HTML report shows which it was.

## Sample test scenarios
**UI: a valid transfer moves the exact amount (`TC-TRF-001`)**
```ts
test('TC-TRF-001 a valid transfer moves the exact amount between accounts', async ({ api, transferPage, overviewPage }) => {
  const amount = 25_50; // cents
  const before = await getBalances(api);

  const status = await transferPage.transfer(toAmountInput(amount), checkingId, savingsId);

  expect(status).toBe(200);
  await transferPage.expectTransferComplete(formatUsd(amount), checkingId, savingsId);
  expect(await getBalances(api)).toEqual({ checking: before.checking - amount, savings: before.savings + amount });
});
```
The test checks the confirmation on screen **and** the real balances from the API.

**API: a deposit increases the balance (`API-DEP-001`)**
```ts
const res = await api.deposit(account, '10.50');

expect(res.status()).toBe(200);
expect(await res.text()).toBe(`Successfully deposited $10.50 to account #${account}`);
expect(await api.getBalanceCents(account)).toBe(before + 10_50);
```

More scenarios:
- **Negative:** wrong password, empty registration form, non-numeric bill pay amount.
- **Boundary:** username of exactly 20 characters (accepted) and 21 (rejected); a $0.01 transfer; paying the whole balance.

All test cases are listed in [docs/test-cases](docs/test-cases/).

## How the tests stay reliable
- **Every test creates its own new customer**, because the demo database is shared with everyone. No test depends on another test.
- **Tests run one at a time** (`workers: 1`). The site is shared and blocks clients that send too many requests.
- **No fixed waits.** Playwright's assertions wait automatically; forms wait for the server's response.
- **No hidden failures.** No retries locally; one retry in CI, and a test that passes only on retry is shown as *flaky*.

## Defects identified
13 defects, each documented in [docs/bug-reports](docs/bug-reports/README.md):

| ID | Severity | Summary |
|---|---|---|
| BUG-005 | High | A negative transfer, bill payment or deposit amount moves money in the wrong direction |
| BUG-006 | High | No balance check: you can transfer, pay or withdraw more than you have |
| BUG-010 | High | The REST API needs no login: anyone can read or change other customers' data |
| BUG-004 | High | Names with accented letters (Zoë) cause a raw "HTTP Status 400" error page |
| BUG-007 | High | Transferring $1.005 is accepted, after which the customer's accounts stop loading |
| BUG-001 | Medium | Opening a protected page while logged out shows "internal error" instead of a login prompt |
| BUG-002 | Medium | Required fields accept input that is only spaces |
| BUG-003 | Medium | "This username already exists" is shown for a username that is too long |
| BUG-008 | Medium | $0.00 transfers and transfers to the same account are accepted |
| BUG-009 | Medium | The transfer form's validation messages are never shown |
| BUG-013 | Medium | Since 2026-12-16, a wrong login usually shows "An internal error has occurred" (intermittent) |
| BUG-011 | Low | Wrong HTTP status codes (400 instead of 401 or 404) |
| BUG-012 | Low | The create-account response shows a balance of 0 instead of $100.00 |

**How known bugs are handled:** a test for a known bug still checks the *correct* behavior and is marked with Playwright's `test.fail()`. It runs on every build and shows as "expected to fail". If the bug is fixed, the test reports it, and the marker is removed.

## Test results
Latest full run: **2026-12-21**, against the live public demo, Chromium, 1 worker.

| | Count |
|---|---|
| Passed | 77 |
| Known-bug tests that failed as expected (`test.fail()`) | 36 |
| Unexpected failures | 0 |
| Flaky (passed only on retry) | 0 |
| **Total** | **113**, in 18.0 minutes |

Playwright prints this as "113 passed", because an expected failure counts as a pass. The real split is **77 passing checks and 36 documented bugs**.
Each of the 36 expected failures was checked: every one fails on its intended assertion (wrong status code, wrong balance or wrong message), not during setup.

After that run, one test was added: TC-LOGIN-017 ("a wrong password does not log anyone in"), which keeps the login security check active while BUG-013 makes the message tests fail. It was run with the whole login suite on 2026-12-21: 17 of 17 behaved as expected (TC-LOGIN-017 passed). Total now: **114 tests (78 passing, 36 known bugs)**.

**BUG-013 is intermittent.** Later the same day a CI smoke run reported TC-LOGIN-005 as "Expected to fail, but passed": the bug had disappeared. An hour later it was back (confirmed with curl and a local run). So the 7 BUG-013 tests keep `test.fail()`, and while the bug is absent they may show "Expected to fail, but passed". That is a signal to re-check the bug, not a test defect. TC-LOGIN-005 was removed from the smoke set so CI doesn't depend on this bug; TC-LOGIN-017 covers wrong passwords there.

**Environment problems seen during testing** (not product bugs):
- The demo changed its minimum opening deposit from $100.00 to $500.00. The tests now read the amount from the page instead of hard-coding it.
- Someone reset the shared database during one run, so a customer's account disappeared mid-test. The test passed on re-run.
- On other days the site's firewall blocked sign-ups (HTTP 403) or rate-limited the tests (HTTP 429).

## Key learning outcomes
- **Page Object Model and fixtures** keep tests short and readable; a UI change is fixed in one place.
- **Checking the backend, not just the screen:** a money test that only checks "Transfer Complete!" would have missed several of the bugs above.
- **Boundary testing finds real bugs:** the 20/21-character username limit and the balance + $0.01 case came from testing the edges.
- **Negative tests must wait for the server.** Otherwise a "nothing happened" check can pass before the request has even finished.
- **Separate environment problems from product bugs:** a firewall block (HTTP 403) or rate limit (HTTP 429) is not a ParaBank defect.
- **Comparing money as whole cents** avoids decimal rounding errors in JavaScript.
- **Don't hard-code values the application shows.** The minimum deposit changed from $100 to $500 on the live site; reading it from the page made the tests follow the app's own rule.
- **Known bugs stay visible** with `test.fail()`, instead of being skipped or deleted. But `test.fail()` covers the whole test, so an important check ("a wrong password never logs you in") gets its own passing test (TC-LOGIN-017).

## Limitations
- Chromium only (Firefox and WebKit could be added as extra projects).
- The full run takes about 20 minutes because tests run one at a time on a shared public site.
- Some UI tests prepare data through the REST API, which works only because that API needs no login (BUG-010).
- Results depend on the public demo site, which other people use and reset.

## Documentation
| Document | Content |
|---|---|
| [Test plan](docs/test-plan.md) | Scope, approach, test data, risks |
| [Test cases](docs/test-cases/) | All test cases per feature |
| [Traceability matrix](docs/traceability-matrix.md) | Requirements linked to tests and bugs |
| [Bug reports](docs/bug-reports/README.md) | 13 defect reports with evidence |
| [Interview preparation](docs/interview-preparation.md) | How and why each part works |
