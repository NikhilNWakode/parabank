# BUG-004: Accented characters in registration crash the request with a raw Tomcat 400 page that exposes server details

| Field | Value |
|---|---|
| ID | BUG-004 |
| Component | Registration: request character encoding and error pages |
| Environment | https://parabank.parasoft.com/parabank/ (public demo), Chromium (Playwright 1.66), also reproduced with curl |
| Severity | High: customers with common international names (José, Zoë, Muñoz) cannot register, and the error page leaks implementation details |
| Priority | High |
| Automated in | `tests/ui/registration.spec.ts`, TC-REG-015 (`test.fail`) |
| Status | Open |

## Steps to reproduce
1. Open `register.htm`.
2. Fill every field with valid data, with First Name `Zoë` and Last Name `Muñoz`.
3. Click **Register**.

## Expected result
The account is created, and the name is stored and shown correctly ("Welcome Zoë Muñoz").

## Actual result
A default Tomcat error page is returned instead of a ParaBank page:
- Heading: **HTTP Status 400 – Bad Request**
- Message: `InvalidParameterException: Character decoding failed. Parameter [customer.firstName] with value [Zo�] has been ignored.`
- Footer: **Apache Tomcat/11.0.30**

No account is created.

## Security note
The page shows the exception class, framework internals and the exact server version. That helps attackers fingerprint the server.

## Reproduced with curl (UTF-8 form body)
`POST register.htm` with `customer.firstName=Jos%C3%A9` returns HTTP 400 with the same Tomcat report.

## Root-cause hypothesis
The application does not decode request parameters as UTF-8. It may be missing a `CharacterEncodingFilter`, or the connector's `URIEncoding` or `useBodyEncodingForURI` settings may be wrong. There is also no custom error page for 4xx responses.
