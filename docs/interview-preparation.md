# Interview preparation

How to explain each part of this project in an interview. For every component:
**What** it is, **Why** it is used, **How** it works here, **Alternatives**, likely **Questions**, and **How to say it**.

Start with the short pitch, then use the sections below when the interviewer asks for detail.

---

## The 30-second pitch

> "I wrote automated tests for ParaBank, a public demo bank, using Playwright and TypeScript. There are 114 tests: 69 browser tests for registration, login, accounts, transfers and bill pay, and 45 API tests for the REST API. I used the Page Object Model and Playwright fixtures. Every test creates its own new customer, because the database is shared with everyone. For money features I check the real balance through the API, not just the success message. I found 13 bugs, for example negative transfers that move money in the wrong direction and an API that doesn't require a login. Known bugs stay in the suite as expected failures. The tests run on GitHub Actions and produce an HTML report."

---

## 1. Playwright Test with TypeScript

**What:** Playwright is a tool that controls real browsers (Chromium, Firefox, WebKit) and can also send HTTP requests. Playwright Test is its test runner. TypeScript is JavaScript with types.

**Why:** Playwright waits for elements automatically, which makes tests less flaky. It has a built-in test runner, HTML report, traces and API testing in one package. TypeScript catches mistakes, like a wrong method name, before the tests run (`npm run typecheck`).

**How:** Tests are in `tests/`, settings in `playwright.config.ts`. `npx playwright test` runs everything.

**Alternatives:** Selenium WebDriver (older, more setup, no auto-waiting), Cypress (runs inside the browser, one browser tab only, weaker for API tests), plain JavaScript instead of TypeScript.

**Questions:**
- Why Playwright and not Selenium?
- What does auto-waiting mean?
- What does TypeScript give you in a test project?

**How to say it:** "Playwright waits for an element to be ready before clicking it, so I don't need sleeps. It also gives me API testing, reports and traces without extra libraries. TypeScript tells me about mistakes when I write the code instead of when the test runs."

---

## 2. Page Object Model (POM)

**What:** A design pattern where each page of the app has a class. The class holds the page's locators and actions; tests call those methods.

**Why:** If a button changes, I fix one page class instead of every test. Tests become readable: `await transferPage.transfer('25.50', fromId, toId)`.

**How:** `src/pages/` has 8 classes: `LoginPage`, `RegisterPage`, `AccountsOverviewPage`, `AccountDetailsPage`, `OpenAccountPage`, `TransferPage`, `BillPayPage`, and the shared parent `BasePage`. Page classes contain **actions** (`login`, `transfer`) and **reusable checks** (`expectLoginError`). Tests contain the test steps and the test-specific assertions.

**Alternatives:** Writing locators directly in tests (duplication); the Screenplay pattern (more abstract, more code); App Actions (calling app code directly, not possible for a third-party app).

**Questions:**
- What is the Page Object Model and why use it?
- Should assertions be inside page objects?
- How do you handle parts shared by many pages?

**How to say it:** "Each page has one class with its locators and actions. Tests read like steps and don't know about selectors. When the UI changes, I change one place. I keep a few reusable checks in the page objects, like `expectLoginError`, but the test decides what to check."

---

## 3. BasePage and inheritance

**What:** An abstract parent class that every page class extends.

**Why:** Every ParaBank page has the same heading area, error message and logged-in menu. Writing those once avoids copying them into 7 classes.

**How:** `BasePage` (`src/pages/BasePage.ts`) has `pageTitle`, `errorMessage`, `logOutLink`, `welcomeText`, the `logOut()` method, and a `visit(path)` method that opens a page. For example `LoginPage extends BasePage`.

**Alternatives:** Composition: a separate `Menu` class that page classes hold as a property. That's better when only some pages have the menu.

**Questions:**
- Inheritance vs composition: when would you use each?
- What does `abstract` mean?

**How to say it:** "All ParaBank pages share a layout, so I put the shared locators in an abstract BasePage. It's abstract because you never test 'a base page', only real pages."

---

## 4. Locators

**What:** A locator describes how to find an element. Playwright locators are lazy: the element is looked up only when an action or assertion runs.

**Why:** Good locators survive design changes. Bad ones (long CSS paths, XPath by position) break easily.

**How:** My order of preference:
1. **Role and name:** `getByRole('button', { name: 'Log In' })`, which is how a user sees the page.
2. **Text:** `getByText('Your account was created successfully...')`.
3. **Stable id or `name` attribute** when the page gives nothing better: `#accountTable`, `[name="customer.firstName"]`.

Problems I found and solved:
- The bill pay phone input gets a **random id on every page load**, so I use its `name` attribute.
- The transfer page has **two elements with the same id**, so I find its error messages by class within the form.
- Some pages contain **hidden error templates**, so I filter to visible elements: `.filter({ visible: true })`.

**Alternatives:** XPath; `data-testid` attributes (the best option when you own the app, but I can't add them to a third-party site).

**Questions:**
- Which locator strategy do you prefer and why?
- What do you do when an element has no good locator?
- How do you handle dynamic ids?

**How to say it:** "I start with `getByRole`, because it matches what the user sees and also checks accessibility. If the page doesn't give a role or label, I use a stable id or the `name` attribute. I avoid XPath and position-based selectors. On this site I hit random ids and duplicate ids, and I chose the `name` attribute and scoping to the form to deal with them."

---

## 5. Assertions and auto-waiting

**What:** Web-first assertions like `await expect(locator).toHaveText('...')` retry until they pass or time out (10 seconds here).

**Why:** No fixed waits. The test continues as soon as the condition is true, and fails with a clear message if it never becomes true.

**How:**
- Web-first assertions for UI: `toBeVisible`, `toHaveText`, `toHaveCount`, `toHaveValue`.
- Value assertions for data: `expect(balance).toBe(before - 2550)`, `toEqual` for whole objects.
- **Soft assertions** (`expect.soft`) in a few known-bug tests: the test keeps going after the first failure, so the report shows *all* the evidence, for example both the wrong status code and the wrong balance.
- Each assertion has one clear purpose; messages like `'success message must not appear'` explain the intent.

**Alternatives:** `waitForTimeout(3000)` (slow and still flaky; never used in this project), manual polling loops.

**Questions:**
- Why should you avoid `waitForTimeout`?
- What's the difference between `toBe` and `toEqual`?
- What is a soft assertion and when is it useful?

**How to say it:** "I use Playwright's assertions that wait automatically, so there are no sleeps in the project. `toBe` compares exact values; `toEqual` compares objects field by field. I use soft assertions only when I want to collect more evidence for a bug report."

---

## 6. Waiting for the server in negative tests

**What:** Waiting for the HTTP response of a form before checking the result.

**Why:** A negative check like "the success message is hidden" passes immediately, even *before* the server has answered. Without waiting, such a test can pass by accident.

**How:** `TransferPage.transfer()` starts `page.waitForResponse(...)` before clicking and awaits it after the click. The method returns the HTTP status.

**Alternatives:** Waiting for a loading spinner to disappear (ParaBank has none); `waitForLoadState('networkidle')` (not reliable on this site).

**Questions:**
- How do you make sure a "something did NOT happen" check is valid?

**How to say it:** "For negative tests I wait for the server's response before asserting that nothing happened. Otherwise the assertion could pass before the request even finished. That would be a fake pass."

---

## 7. Fixtures

**What:** Playwright fixtures give a test everything it needs, prepared and cleaned up automatically. A test lists what it needs in its parameters.

**Why:** No repeated setup code in every test, and each test only creates what it asks for.

**How:** `src/fixtures.ts` defines:
- one fixture per page object (`loginPage`, `transferPage`, ...),
- `api`: the API client,
- `registeredCustomer`: a new customer, nobody logged in,
- `loggedInCustomer`: a new customer, already logged in in the browser.

Example: `test('...', async ({ loggedInCustomer, transferPage }) => { ... })`.

The login trick: `page.context().request` shares the browser's cookies. Registering through it logs the browser in, so tests don't click through the login form every time. Login itself has its own UI tests.

**Alternatives:** `beforeEach` hooks (run for every test in the file, even ones that don't need them; not reusable across files); global login with `storageState` (shares one user across tests, which is bad when tests change data).

**Questions:**
- Fixtures vs `beforeEach`: what's the difference?
- How do you log in faster in UI tests?
- What is the scope of a fixture?

**How to say it:** "Fixtures are like dependency injection for tests. The test asks for `loggedInCustomer` and gets a fresh, logged-in customer. Fixtures are created only when a test asks for them, and they can be reused in every test file. I still use `beforeEach` for simple things like opening the page."

---

## 8. Test data management

**What:** How tests get the data they need.

**Why:** ParaBank's database is shared with everyone and can be reset at any time. A user created yesterday may be gone today, and another tester may change "my" account.

**How:** `src/testData.ts`:
- `uniqueUsername()`: prefix + timestamp + random characters, about 16 characters (the limit is 20).
- `buildCustomer(overrides)`: a valid customer; overrides create negative and boundary cases, for example `buildCustomer({ firstName: '' })`.
- `buildPayee()`: a valid bill payee.
- Fake data only: SSNs start with 900, which is never issued.

**Every test creates its own customer**, so tests are independent and can run in any order.

**Alternatives:** Fixed test users in a JSON file (break when the database is reset, and tests interfere); a database seed (not possible on a third-party site); libraries like Faker (not needed here).

**Questions:**
- How do you keep tests independent?
- How do you generate unique data?
- Where do you keep test data?

**How to say it:** "Because the database is shared, every test registers its own new customer with a unique username. No test depends on another test or on existing data. A builder function gives valid data by default, and I override single fields for negative tests."

---

## 9. API testing with APIRequestContext

**What:** Playwright's `request` fixture (an `APIRequestContext`) sends HTTP requests without a browser.

**Why:** API tests are fast and test the business rules directly. I also use the API in UI tests to prepare data (open a second account) and to check the real balance after a UI action.

**How:**
- `src/ParaBankApi.ts` is one client class with a method per endpoint: `login`, `transfer`, `deposit`, `billPay`, ...
- **Endpoint methods return the raw response**, so tests can check status codes, headers and error messages:
  ```ts
  const res = await api.transfer(from, to, '33.33');
  expect(res.status()).toBe(200);
  expect(await res.text()).toBe(`Successfully transferred $33.33 ...`);
  ```
- **Helper methods** (`getBalanceCents`, `getAccounts`, `openAccount`) return parsed data and throw if the call fails; they are used for setup and checks.
- Every API test checks the status code, the response body, **and** the effect (the balance or transaction actually changed or did not).

**Alternatives:** Postman / Newman (good for manual and collection-based testing, separate from UI tests); REST Assured (Java); Axios or fetch in Node (no built-in test reporting).

**Questions:**
- How do you test an API? What do you check?
- Why return the raw response instead of the parsed body?
- How would you test a POST request?

**How to say it:** "For each API test I check the status code, the response body and the side effect. For a transfer, that means the balances of both accounts. The client returns the raw response so I can also test error cases, not only the happy path."

---

## 10. Checking response bodies

**What:** Making sure the response has the right fields and values.

**How:** `toEqual` for an exact match: in API-AUTH-001, an extra field such as a password would fail the test. `toMatchObject` when only some fields matter. `expect.any(Number)` for values I can't know in advance, such as a new account id.

**Alternatives:** JSON Schema validation (with libraries like Ajv or zod), useful when there are many endpoints and shapes. For this project, plain Playwright assertions are enough and need no extra library.

**Questions:**
- `toEqual` vs `toMatchObject`?
- How would you check the shape of a large response?

**How to say it:** "I use `toEqual` when the whole object matters and `toMatchObject` when only some fields do. For a bigger API I would add JSON Schema validation."

---

## 11. Money as whole cents

**What:** Comparing amounts as integers: 2550 instead of 25.50.

**Why:** Decimal numbers aren't exact in JavaScript: `0.1 + 0.2` is `0.30000000000000004`. That can make a balance check fail even when the app is right.

**How:** `src/money.ts` has `toCents("$1,234.56")` → `123456`, `formatUsd(2550)` → `"$25.50"`, and `toAmountInput(2550)` → `"25.50"`.

**Questions:** Why not compare the numbers directly?

**How to say it:** "Floating-point numbers can't store most decimals exactly, so I convert money to whole cents before comparing. Integer comparisons are always exact."

---

## 12. Positive, negative and boundary tests

**What:**
- **Positive:** valid input works.
- **Negative:** invalid input is rejected.
- **Boundary:** values at the edges of what's allowed.

**Examples:**
- **Boundary:** username length 20 (accepted) vs 21 (rejected); transfer $0.01; transfer the whole balance; balance + $0.01.
- **Negative:** empty fields, wrong password, non-numeric amounts, accounts that don't match.
- **Data-driven tests:** one loop creates one test per required registration field (10 tests) from a single list.

**Questions:**
- What is boundary value analysis? Give an example.
- What is equivalence partitioning?
- How do you write data-driven tests in Playwright?

**How to say it:** "Bugs often hide at the edges. I found the username limit by testing 20 and 21 characters. For amounts I test the minimum $0.01, exactly the balance, and one cent more than the balance."

---

## 13. Known bugs with `test.fail()`

**What:** Playwright's `test.fail()` marks a test as *expected to fail*.

**Why:** When I find a bug, I don't delete or skip the test. The test checks the **correct** behavior and is marked as expected to fail. It still runs and still shows in the report. When the bug is fixed, the test unexpectedly passes, Playwright reports that as a failure, and I know to remove the marker.

**How:**
```ts
const before = await api.getBalanceCents(account);              // setup
test.fail(true, 'BUG-005: a negative deposit is accepted');      // after the setup
const res = await api.deposit(account, '-5.00');                // the step that triggers the bug
expect(await api.getBalanceCents(account)).toBe(before);
```
I put `test.fail()` **after** the setup steps on purpose. If setup breaks (the site is down, say), the test fails as a real failure instead of being hidden as "expected".

**Real example from this project (intermittent bug):** a CI run went red with TC-LOGIN-005 "Expected to fail, but passed": BUG-013 had disappeared. Before changing the tests I checked manually, and an hour later the bug was back. So I kept `test.fail()`, documented the bug as intermittent with timestamps, and moved TC-LOGIN-005 out of the smoke set so CI doesn't depend on it. Lesson: verify before changing tests, and a known bug that comes and goes needs a decision, not a quick fix.

`test.fail()` covers the **whole** test, so any check inside it stops protecting you. Example: because of BUG-013, the wrong-password tests are expected to fail on the error message. If the site started *logging users in* with a wrong password, those tests would still just "fail as expected". So the important part, "a wrong password never logs you in", has its own normal, passing test: TC-LOGIN-017.

**Alternatives:** `test.skip()` (hides the problem), `test.fixme()` (doesn't run at all), commenting the test out (worst option: nobody notices when the bug is fixed).

**Questions:**
- What do you do with a test that fails because of a known bug?
- `test.skip` vs `test.fail` vs `test.fixme`?
- Couldn't `test.fail()` hide a different failure?

**How to say it:** "I keep known bugs visible. The test checks the right behavior and is marked expected-to-fail, so the suite stays green but the bug stays in the report. When the bug is fixed, the test tells me. I put the marker after the setup so a setup problem is never mistaken for the known bug."

---

## 14. playwright.config.ts

**What:** The project's settings file.

**How:**
| Setting | Value | Why |
|---|---|---|
| `workers: 1`, `fullyParallel: false` | One test at a time | The site is shared and blocks fast traffic |
| `retries` | 0 locally, 1 in CI | Retries don't hide failures: a test that passes only on retry is labeled **flaky** |
| `baseURL` | ParaBank URL (or `BASE_URL`) | Tests use short paths like `index.htm` |
| `screenshot: 'only-on-failure'`, `trace: 'retain-on-failure'` | | Evidence for every failure |
| `reporter` | list + html | Console output and an HTML report |
| `projects` | `api`, `chromium-ui` | API tests run without a browser |

**Questions:**
- What is a trace and how do you use it?
- Are retries good or bad?
- How would you run tests in parallel?

**How to say it:** "I run one worker because the demo site is shared and rate-limited. My tests are independent, so with a private test environment I could simply raise the number of workers. Retries are off locally; in CI one retry is allowed, and the report still marks such a test as flaky so I investigate it."

---

## 15. Handling an unreliable public site

**What:** The demo site is slow at times, has a firewall, and blocks clients that send too many requests.

**How:**
- **Health check** (`src/global-setup.ts`): before any test, check the site responds. If not, stop with one clear message.
- **Request spacing:** the API client waits at least 0.75 s between requests. My first API run was blocked with HTTP 429 for about 5 minutes; spacing fixed that.
- **Page loads:** wait for `domcontentloaded` instead of `load`, because some images take 30+ seconds. Then wait for the elements the test needs.
- **Clear errors:** if registration fails during setup, the error names the HTTP status, so a firewall block (403) isn't mistaken for a product bug.

**How to say it:** "I separate environment problems from product bugs. A firewall block or a slow image is not a ParaBank bug, so the framework reports those clearly instead of hiding them behind retries."

---

## 16. Reports and debugging

**What:** The HTML report (`npm run report`) shows every test, its steps, errors, screenshots and traces.

**How I debug a failure:**
1. Open the HTML report and read the error.
2. Open the **trace**: every step with a DOM snapshot, network calls and console logs.
3. Reproduce by hand or with curl.
4. Change one thing at a time to find the cause.

That's how I found that "This username already exists" was really caused by a missing phone number (BUG-003), and that one $1.005 transfer breaks all of a customer's accounts (BUG-007).

**Questions:** A test fails in CI but passes locally. What do you do?

**How to say it:** "First the report and the trace, because they show exactly what the browser saw. Then I reproduce outside the test and change one variable at a time."

---

## 17. GitHub Actions (CI)

**What:** A workflow (`.github/workflows/playwright.yml`) that runs the tests on GitHub's servers.

**How:** Install Node and dependencies → type-check → install Chromium → run the tests → upload the HTML report as an artifact. Every push or pull request to `main` runs the `@smoke` tests; the full suite runs only when started by hand (`workflow_dispatch` with a `suite` choice). `concurrency` cancels an older run when a new one starts.

**Why smoke only on push:** the first CI runs with the full suite failed because the demo site rate-limited GitHub's shared IP addresses (HTTP 429 while registering customers). That was an environment problem, not a test bug, so the fix was to send less traffic rather than add retries or long waits that would hide it.

**Alternatives:** Jenkins, GitLab CI, Azure DevOps. The steps are the same.

**Questions:**
- What happens when you push code?
- Where do you see the results of a CI run?
- Your CI run failed with HTTP 429. Is that a bug? What did you change?

**How to say it:** "Every push runs the type check and the smoke tests on GitHub Actions; I run the full suite on demand, because the public demo rate-limits GitHub's shared servers. The HTML report is uploaded so anyone can download it and see the failures with screenshots and traces."

---

## 18. Bugs found (prepare 2 stories)

| Bug | Short story |
|---|---|
| BUG-005 | A **negative** transfer amount is accepted and moves money in the opposite direction. Found by equivalence partitioning of amounts. |
| BUG-006 | No balance check: you can transfer or pay more than you have. Found with the boundary "balance + $0.01". |
| BUG-007 | Transferring **$1.005** is accepted, and afterwards the customer's accounts return HTTP 500. |
| BUG-010 | The REST API needs no login: a test could move another *test* customer's money and change their password. Only customers created by the test were used. |
| BUG-003 | "This username already exists" is shown for a username that is too long, which is misleading. |
| BUG-013 | Since 2026-12-16, every wrong login shows "An internal error has occurred". Caught by the regression tests. |

**How to tell a bug story (STAR):** situation (what I tested) → what I saw → how I confirmed it (reproduced, changed one variable at a time) → what I did (bug report + a test marked `test.fail()`).

---

## 19. Honest limitations (good to mention yourself)
- Chromium only; no Firefox or Safari project yet.
- Tests run one at a time, so the full run takes about 20 minutes.
- Some UI tests prepare data through the REST API. That works because this API needs no login (BUG-010); if that bug were fixed, the setup would need to log in first.
- No accessibility or visual tests yet.

**Next steps I would take:** add Firefox/WebKit projects, accessibility checks with axe, UI tests for Find Transactions and Update Contact Info, and parallel runs against a private test environment.
