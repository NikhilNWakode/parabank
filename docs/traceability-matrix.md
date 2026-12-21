# Requirements Traceability Matrix

ParaBank has no published requirements document. The requirements below come from three sources: on-screen text (e.g. "A minimum of $500.00 must be deposited"), the published `openapi.json`, and standard banking and security expectations (marked †).
Test IDs link to `docs/test-cases/`, bugs to `docs/bug-reports/`.

## Registration and authentication
| ID | Requirement | UI tests | API tests | Status / bugs |
|---|---|---|---|---|
| R-REG-1 | A visitor can register with valid details and is logged in | TC-REG-001…005 | (no endpoint) | ✅ Pass |
| R-REG-2 | All fields except phone are required, each with its own message | TC-REG-006, TC-REG-007 ×10 | n/a | ✅ Pass |
| R-REG-3 | Whitespace-only input counts as missing † | TC-REG-014 | n/a | ❌ BUG-002 |
| R-REG-4 | Password confirmation must match | TC-REG-008, TC-REG-010 | n/a | ✅ Pass |
| R-REG-5 | Usernames are unique | TC-REG-009 | n/a | ✅ Pass |
| R-REG-6 | Invalid input gets an accurate error message † | TC-REG-011, TC-REG-013 | n/a | ❌ BUG-003 |
| R-REG-7 | International (non-ASCII) names are supported † | TC-REG-015 | n/a | ❌ BUG-004 |
| R-AUTH-1 | Valid credentials log in; the session survives a reload; logout ends it | TC-LOGIN-001…004 | API-AUTH-001, 002 | ✅ Pass |
| R-AUTH-2 | Invalid or missing credentials are rejected, case-sensitively, without revealing whether the user exists † | TC-LOGIN-005…015, 017 | API-AUTH-003…005 | ⚠️ API passes; UI: wrong logins are refused (TC-LOGIN-017 ✅) but show the wrong message ❌ BUG-013 (wrong logins show an internal error since 2026-12-16; intermittent) |
| R-AUTH-3 | Protected pages and endpoints require authentication † | TC-LOGIN-004, TC-LOGIN-016 | API-SEC-003 | ❌ BUG-001, **BUG-010** |
| R-AUTH-4 | Customers may act only on their own data (object-level authorization) † | n/a | API-SEC-004…006 | ❌ **BUG-010** |
| R-AUTH-5 | No sensitive data in responses or error pages † | TC-REG-015 | API-SEC-001, 002 | ⚠️ Pass in the API; ❌ BUG-004 in the UI |

## Accounts
| ID | Requirement | UI tests | API tests | Status / bugs |
|---|---|---|---|---|
| R-ACC-1 | The overview lists every account with balances matching the backend, and a correct total | TC-ACC-001, 002 | API-ACC-001…003 | ✅ Pass |
| R-ACC-2 | A new SAVINGS/CHECKING account is funded with the minimum deposit from a chosen own account | TC-ACC-003 ×2, 004 | API-ACC-004 ×2 | ✅ Pass |
| R-ACC-3 | An account can't be opened from a source with less than the minimum deposit (on-screen rule) | TC-ACC-005 | n/a | ❌ BUG-006 |
| R-ACC-4 | API responses reflect the real state | n/a | API-ACC-008 | ❌ BUG-012 |

## Money movement
| ID | Requirement | UI tests | API tests | Status / bugs |
|---|---|---|---|---|
| R-MON-1 | A valid transfer moves exactly the amount; the total is conserved | TC-TRF-001, 003…005 | API-TRF-001 | ✅ Pass |
| R-MON-2 | Every movement is recorded as a matching debit/credit, retrievable by id, amount and type | TC-TRF-002, TC-BP-002, TC-ACC-004 | API-TRF-002, 003, API-DEP-001, 002, API-BP-001 | ✅ Pass |
| R-MON-3 | Amounts must be positive † | TC-TRF-007, 008, TC-BP-010 | API-TRF-007, 008, API-DEP-005 | ❌ **BUG-005**, BUG-008 |
| R-MON-4 | No debit beyond the available balance † | TC-TRF-006, TC-BP-009, TC-ACC-005 | API-TRF-009, API-DEP-004 | ❌ **BUG-006** |
| R-MON-5 | At most 2 decimal places; invalid precision never corrupts data † | TC-TRF-012 | API-TRF-010 | ❌ **BUG-007** |
| R-MON-6 | Source and destination must differ † | TC-TRF-009 | API-TRF-011 | ❌ BUG-008 |
| R-MON-7 | Bad input gets a clear validation message (UI) or a 4xx with an explanation (API) † | TC-TRF-010, 011, TC-BP-003…007 | API-TRF-004…006, 012, API-BP-002 | ⚠️ Bill pay UI passes; ❌ BUG-009 (transfer UI), BUG-011 (API) |
| R-MON-7a | Paying or withdrawing the entire balance leaves exactly $0.00 | TC-BP-008, TC-TRF-005 | API-DEP-003 | ✅ Pass |
| R-LOAN-1 | Affordable loans are approved, open a LOAN account and take the down payment | n/a | API-LOAN-001 | ✅ Pass |
| R-LOAN-2 | Unaffordable or invalid loans are denied with no side effects | n/a | API-LOAN-002…004 | ✅ Pass |

## API contract and operations
| ID | Requirement | Tests | Status / bugs |
|---|---|---|---|
| R-API-1 | Responses match the documented shapes; the endpoints used exist in `openapi.json` | All API tests (`toEqual` / `toMatchObject` checks), API-CON-001 | ✅ Pass |
| R-API-2 | Content negotiation (JSON/XML) | API-AUTH-002 | ✅ Pass |
| R-API-3 | Correct status codes: 401 unauthenticated, 404 not found, 400 bad input † | API-AUTH-006, API-ACC-005…007, API-TRF-012 | ❌ BUG-011 |
| R-OPS-1 | Tests never harm the shared environment | No automated test: a working rule (each test uses only its own customers; admin endpoints are never called) | ✅ Followed |

## Coverage summary
| Requirements | Count |
|---|---|
| Total | 30 |
| Fully passing | 14 |
| Failing with a documented bug | 12 |
| Partial (⚠️) | 3 |
| Working rule, no test | 1 (R-OPS-1) |
