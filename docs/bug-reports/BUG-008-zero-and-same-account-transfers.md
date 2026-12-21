# BUG-008: Zero-amount transfers and transfers to the same account are accepted

| Field | Value |
|---|---|
| ID | BUG-008 |
| Component | Funds transfer: business-rule validation |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced over HTTP |
| Severity | Low to medium: no money is lost, but meaningless transactions are recorded and fill up the statement |
| Priority | Medium |
| Automated in | `tests/ui/transfer.spec.ts` TC-TRF-008, TC-TRF-009 (marked with `test.fail()`) |
| Status | Open |

## Steps to reproduce
**A: zero amount.** Transfer `0` from checking to savings.
**B: same account.** Choose the same account in both "From" and "To", amount `5.00`.

## Expected result
- A: "Amount must be greater than zero."
- B: "Choose two different accounts." The UI could also stop the same account from being picked in both lists.

## Actual result
- A: "Transfer Complete! $0.00 has been transferred". A "Funds Transfer Sent" debit of $0.00 is recorded on the source account (checked in TC-TRF-008). Bill pay and the REST `deposit` endpoint accept $0 the same way.
- B: "Transfer Complete! $5.00 has been transferred from account #X to account #X."
