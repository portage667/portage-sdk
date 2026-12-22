# Starter Wave backlog (SDK)

Points follow the Drips levels: Trivial 100, Medium 150, High 200. Open each as a GitHub issue and
close it with `Closes #<issue>` in the PR.

## 1. Live Stellar simulation pre-check (High)

**Context:** SEP-57 rejects in hooks; the SDK currently accepts an injected `simulate` callback.
**Scope:** helper that builds a Soroban `simulateTransaction` for token transfer / adapter `send`
against a caller-supplied RPC URL and maps common panic codes to `PrecheckResult`.
**Hints:** `src/precheck.ts`, `src/send.ts`; never log secrets.
**Done:** unit tests with a mocked RPC; docs in README.
**Test:** `npm test`

## 2. Retry helpers for blocked / payload-stored messages (High)

**Context:** `waitForDelivery` stops on terminal states but does not guide executor retries.
**Scope:** document and optionally call LayerZero retry / clear endpoints when Scan reports
`PAYLOAD_STORED` or `BLOCKED`.
**Hints:** `src/status.ts`.
**Done:** tested state machine + README section.
**Test:** `npm test`

## 3. Peer wiring + DVN config one-shot script (Medium)

**Context:** `planWirePeers` returns calldata/hints only.
**Scope:** optional example script that submits EVM `setPeer` via viem when `EVM_PRIVATE_KEY_ENV`
is set, and prints the matching Stellar CLI command.
**Done:** example runs dry-run by default; refuses mainnet.
**Test:** `npm test` and documented dry-run

## 4. Example config for testnets (Trivial)

**Context:** integrators need EIDs and placeholder addresses in one file.
**Scope:** `examples/testnets.json` with Stellar testnet + Sepolia EIDs and empty address fields.
**Done:** example imports the file; README links it.
**Test:** `npm test`
