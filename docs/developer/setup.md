# Setup and environment

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run example
```

| Tool | Version |
|---|---|
| Node | 22.12 or later (CI uses 24) |
| TypeScript | 6.0.3 |
| `@stellar/stellar-sdk` | 17.5.0 |
| `viem` | 2.58.10 |
| vitest, eslint | see `package.json` |

Environment variables are listed in `.env.example` (names only). Copy it to `.env` if you want to
run the example against real addresses; `.env` is git-ignored.
