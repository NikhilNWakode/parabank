# BUG-010: The REST API has no authentication or authorization: anyone can read PII, move money and take over accounts

| Field | Value |
|---|---|
| ID | BUG-010 |
| Component | REST API `services/bank/*`: authentication and authorization |
| Environment | https://parabank.parasoft.com/parabank/services/bank (public demo), Playwright 1.66 `APIRequestContext`, also reproduced with curl |
| Severity | **High**: anyone can read and change other customers' data and money without logging in |
| Priority | Highest |
| Automated in | `tests/api/security.api.spec.ts` API-SEC-003 to API-SEC-006 (marked with `test.fail()`) |
| Status | Open |

All evidence below was gathered with **synthetic customers created by the tests**. "Victim" always means a second test customer registered for the same test. No real or pre-existing data was accessed or changed.

## Steps to reproduce
Send each request **with no cookie, no token and no credentials**:

| # | Request | Expected | Actual |
|---|---|---|---|
| 1 | `GET /customers/{victimId}` | 401 | **200**, full profile including the **SSN**, address and phone |
| 2 | `GET /customers/{victimId}/accounts`, `GET /accounts/{id}/transactions` | 401 | **200**, all accounts, balances and history |
| 3 | `POST /transfer?fromAccountId={victimAcct}&toAccountId={attackerAcct}&amount=20` | 401/403 | **200**; the victim's balance dropped from $515.50 to $495.50 |
| 4 | `POST /createAccount?customerId={attacker}&fromAccountId={victimAcct}` | 401/403 | **200**; a new account for the attacker, funded with $100 from the victim |
| 5 | `POST /customers/update/{victimId}?...&password=Changed123!` | 401/403 | **200** "Successfully updated customer profile"; the victim's original password **stops working**. Someone else can take over the account. |
| 6 | `POST /deposit?accountId={anyAcct}&amount=10` | 401/403 | **200**; money is created in any account |

Rows 1, 3, 4 and 5 are checked by the automated tests. Rows 2 and 6 were checked with curl.

## Related design issues
- **Credentials in the URL:** `GET /login/{username}/{password}`. Passwords end up in server logs, proxy logs and browser history.
- **Account and customer ids are sequential integers**, which makes it easy to enumerate every customer's data (combined with row 1).
- **Admin endpoints are published in `openapi.json`:** `POST /cleanDB`, `/initializeDB`, `/setParameter/{name}/{value}` and `/shutdownJmsListener`. Given rows 1 to 6, they are very likely callable without authentication too. **They were deliberately NOT called**, because doing so would wipe or reconfigure the shared demo for every user. The test framework's API client refuses them in code (API-CON-002).

## Expected behavior
Every endpoint except the public spec requires an authenticated session or token. Each request is authorized against the resource's owner: a customer may act only on their own accounts and profile. Admin endpoints are unreachable from the internet.
