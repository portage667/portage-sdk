# Architecture and tests

| File | Responsibility |
|---|---|
| `src/message.ts` | wire codec and address conversion |
| `src/precheck.ts` | identity and simulation gate |
| `src/send.ts` | pre-check plus calldata and command hints |
| `src/wire.ts` | peer wiring plans |
| `src/deploy.ts` | deployment checklist |
| `src/dvn.ts` | ULN configuration |
| `src/status.ts` | LayerZero Scan lookups, polling, retry |
| `src/config.ts` | endpoint ids and config types |

Tests live in `test/` and run offline with vitest. Network behaviour is injected (`fetch`,
`sleep`, `now`, `simulate`, `registry`). `examples/stellar-to-sepolia.ts` is a typechecked
walkthrough that runs locally; sections that need LayerZero are marked in
`examples/README.md`.
