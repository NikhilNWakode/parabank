# BUG-005: Negative amounts are accepted in transfers and bill payments, so money flows backwards

| Field | Value |
|---|---|
| ID | BUG-005 |
| Component | Funds transfer and bill pay: server-side amount validation |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced over HTTP |
| Severity | **High**: a customer can pull money out of any account they can name as the destination, and a bill payment can credit the payer |
| Priority | Highest |
| Automated in | `tests/ui/transfer.spec.ts` TC-TRF-007, `tests/ui/billpay.spec.ts` TC-BP-010 (marked with `test.fail()`) |
| Status | Open |

## Steps to reproduce (transfer)
1. Log in as a customer with a checking account (A) and a savings account (B).
2. Open **Transfer Funds** and enter Amount `-50`, From A, To B.
3. Click **Transfer**.

## Expected result
The transfer is refused with a validation message, and both balances stay the same.

## Actual result
"Transfer Complete! -$50.00 has been transferred from account #A to account #B."

| Account | Before | After |
|---|---|---|
| A (source) | $415.50 | **$465.50** (+$50) |
| B (destination) | $100.00 | **$50.00** (−$50) |

## Bill pay variant
Paying a bill with Amount `-40.00` succeeded. The payer's balance went **up** from $490.00 to $530.00, and a "Bill Payment" debit of −40.00 was recorded.

## REST API variant
`POST services/bank/deposit?accountId=X&amount=-5` returns 200 "Successfully deposited $-5". A "deposit" that withdraws money.

## Evidence (HTTP)
`POST services_proxy/bank/transfer?fromAccountId=A&toAccountId=B&amount=-50` returns 200 "Successfully transferred $-50 ...".

## Root-cause hypothesis
The shared debit/credit service has no `amount > 0` guard. The UI doesn't validate the sign either; the transfer form has no working validation at all (see BUG-009).
