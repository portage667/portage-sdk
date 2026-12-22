# Contributing

Thanks for helping issuers move regulated tokens across chains safely.

## Setup

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

Node 22.12 or later is required (CI uses Node 24).

## Workflow

1. Pick an issue from `docs/wave-issues.md` and comment that you are working on it.
2. Branch from `main`. Prefer Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`).
3. Keep message encoding compatible with `portage-contracts` (add a fixture test when the layout changes).
4. Open a pull request that says `Closes #<issue>`.

## Rules

- No secrets in code, tests, fixtures or logs. Testnet and local networks only.
- Inject `fetch` / clocks in status helpers so unit tests stay offline.
