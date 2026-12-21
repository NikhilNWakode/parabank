# BUG-011: REST API returns wrong HTTP status codes and inconsistent error bodies

| Field | Value |
|---|---|
| ID | BUG-011 |
| Component | REST API `services/bank/*`: error handling |
| Environment | https://parabank.parasoft.com/parabank/services/bank (public demo), Playwright 1.66 `APIRequestContext` |
| Severity | Low to medium: API clients can't tell "you sent garbage" from "not found" or "server crashed", and monitoring counts client errors as 5xx outages |
| Priority | Medium |
| Automated in | API-AUTH-006, API-ACC-007, API-TRF-012 (marked with `test.fail()`) |
| Status | Open |

## Observed vs expected
| Request (Accept: application/json) | Expected | Actual |
|---|---|---|
| `GET /login/{user}/{wrongPassword}` | **401**, JSON error | 400, `text/plain` "Invalid username and/or password" |
| `GET /accounts/999999999` | **404** | 400, `text/plain` "Could not find account #999999999" |
| `GET /customers/999999999` | **404** | 400, "Could not find customer #999999999" |
| `GET /transactions/999999999` | **404** | 400, "Could not find transaction #999999999" |
| `POST /transfer` with `amount` missing | **400**, JSON naming the parameter | **500**, an *HTML* "An internal error has occurred" page (`text/html;charset=ISO-8859-1`) |
| `POST /transfer?amount=abc` | **400**, JSON naming the parameter | **404**, empty body |

## Notes
- The UI's own proxy (`services_proxy/bank/transfer`) answers the same malformed requests correctly: 400 with problem JSON such as `"Required parameter 'amount' is not present."`. So the correct handling exists but is not applied to the public REST API.
- Success responses are JSON, while errors are `text/plain` or HTML. Clients have to sniff the content type to parse errors.
- Loan rejection returns the i18n key `error.insufficient.funds` as the human-readable message, even for a **negative loan amount**, where "insufficient funds" is not the reason.
