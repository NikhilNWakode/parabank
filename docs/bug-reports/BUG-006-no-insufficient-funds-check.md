# BUG-006: No insufficient-funds check: transfers, bill payments and new-account deposits can overdraw an account

| Field | Value |
|---|---|
| ID | BUG-006 |
| Component | Funds transfer, bill pay, open new account: balance checks |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced over HTTP |
| Severity | **High**: unlimited overdraft; money is created out of nothing in the destination account |
| Priority | Highest |
| Automated in | TC-TRF-006 (transfer), TC-BP-009 (bill pay), TC-ACC-005 (open account) (marked with `test.fail()`) |
| Status | Open |

## Steps to reproduce (transfer, boundary)
1. Log in as a customer with checking (A) and savings (B), where B holds $100.00.
2. Transfer **$100.01** (balance + $0.01) from B to A.

## Expected result
"Insufficient funds". The transfer is refused and the balances stay the same.

## Actual result
The transfer completes, and B's balance becomes −$0.01. The automated test recorded checking $515.51 and savings −$0.01.

Extreme case, checked over HTTP: a $99,999 transfer from an account holding about $415 succeeded. The source balance became **−$99,583.50** and the destination **$100,099.00**.

## Variants
| Flow | Input | Result |
|---|---|---|
| Bill pay | $99,999 from a $490.00 balance | Paid; balance **−$99,469.00** |
| Open new account | Source holds $0.01 less than the minimum deposit the page states | New account opened; source goes negative (TC-ACC-005) |
| Transfer, UI boundary | Balance + $0.01 | Completed; source becomes **−$0.01** (TC-TRF-006) |
| Bill pay, UI boundary | Balance + $0.01 | Completed; balance becomes **−$0.01** (TC-BP-009) |
| REST `POST /withdraw` | $99,999 from a $535.50 balance | "Successfully withdrew $99999"; balance **−$99,468.50** |

## Root-cause hypothesis
None of the debit operations compares the amount with the available balance, and the minimum deposit for new accounts ($100.00, changed to $500.00 on the live demo in December 2026) is only text on the page.
