# Security policy

## Reporting a vulnerability

Report suspected vulnerabilities privately through GitHub Security Advisories on this repository
("Security" tab → "Report a vulnerability"). Do not open public issues for security problems. We aim
to acknowledge reports within 5 business days.

## Handling keys

- The SDK does not accept private keys as function arguments. Integrators must load secrets from
  environment variables they name themselves.
- Never commit `.env` files. Use `.env.example` for placeholder names only.
- Prefer testnet while evaluating. Do not move mainnet funds with this MVP.
- Status polling talks to the public LayerZero Scan API; treat responses as untrusted metadata.
