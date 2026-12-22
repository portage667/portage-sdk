# Wave issues

Open tasks, each sized for one contributor in a one-week Wave sprint.
Points: Trivial 100, Medium 150, High 200.

Every task starts from the same setup and must keep CI green:

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
```

`scripts/create-issues.sh` turns each `## ` section of this page into a GitHub
issue, so keep the layout: a commit-style title, the `Complexity` and `Type`
lines, then `### Summary`, `### Acceptance Criteria` and `### Tech Stack`.

---

## feat(precheck): live Soroban simulation pre-check

- Complexity: High
- Type: feature

### Summary

SEP-57 compliance rejects from inside the token's hooks, so the only pre-check is a simulation.
`precheckSend` accepts a `simulate` callback but the SDK ships no implementation. Add a helper
that builds the adapter `send` (or token `transfer`) invocation with `@stellar/stellar-sdk`, calls
RPC `simulateTransaction` on a caller-supplied URL, and maps a failed simulation to
`{ ok: false, error }`. Nothing is signed or submitted.

Affected files: `src/precheck.ts`, new `src/simulate.ts`, `src/send.ts`, `src/index.ts`,
`test/`, `docs/guides/developers.md`.

Test command: `npm test`

### Acceptance Criteria

- [ ] The RPC URL and network passphrase come only from arguments; nothing is hard-coded.
- [ ] A recorded `simulateTransaction` error response (checked into `test/fixtures/`) maps to a
      readable `compliance_rejected` detail.
- [ ] A successful simulation returns `{ ok: true }` and exposes the minimum resource fee.
- [ ] `prepareSend` accepts the helper through its existing `simulate` option.
- [ ] An opt-in test (skipped by default) runs against Stellar testnet and its command is documented.

### Tech Stack

TypeScript, `@stellar/stellar-sdk` RPC client, vitest.

## feat(precheck): on-chain identity registry lookups

- Complexity: Medium
- Type: feature

### Summary

`IdentityLookup` has only an in-memory implementation. Add two real implementations: an EVM one
that calls the ERC-3643 `isVerified(address)` view with viem, and a Soroban one that treats a
simulated `verify_identity(account)` that does not panic as verified.

Affected files: `src/precheck.ts`, new `src/registry.ts`, `src/index.ts`, `test/`.

Test command: `npm test`

### Acceptance Criteria

- [ ] `evmRegistry({ client, address })` returns true and false from a mocked viem client.
- [ ] `sorobanRegistry({ rpcUrl, contractId, networkPassphrase })` is tested with a mocked RPC.
- [ ] Both implement `IdentityLookup` and work with `precheckSend` unchanged.
- [ ] README and `docs/guides/developers.md` show how to use them.

### Tech Stack

TypeScript, viem, `@stellar/stellar-sdk`, vitest.

## feat(status): recovery guidance for blocked and payload-stored messages

- Complexity: Medium
- Type: feature

### Summary

`waitForDelivery` stops on `BLOCKED` and `PAYLOAD_STORED` but does not say what to do. Return a
structured next action for each terminal failure state (for example "retry the stored payload",
"clear the blocked nonce", "contact the issuer to release the quarantine") with the LayerZero
documentation link for the step, and let callers pass a handler.

Affected files: `src/status.ts`, `test/status.test.ts`, `docs/concepts.md`.

Test command: `npm test`

### Acceptance Criteria

- [ ] Every terminal state in `MessageState` maps to an action or to "none".
- [ ] The mapping is covered by a table-driven test.
- [ ] The helper never calls the network on its own.
- [ ] `docs/concepts.md` lists the actions.

### Tech Stack

TypeScript, vitest.

## feat(wire): dry-run peer wiring script with viem

- Complexity: Medium
- Type: feature

### Summary

`planWirePeers` returns calldata and CLI hints only. Add an example script that reads the key from
the environment variable named by `EVM_PRIVATE_KEY_ENV`, prints the planned `setPeer`
transaction and the matching Stellar CLI command, and submits only when `--send` is passed on a
testnet chain id.

Affected files: new `examples/wire-peers.ts`, `examples/README.md`, `package.json` scripts.

Test command: `npm test` and `npm run example:wire -- --dry-run`

### Acceptance Criteria

- [ ] Dry run is the default and prints both chains' commands without any network call.
- [ ] The script refuses chain ids that are not testnets.
- [ ] The private key is never printed or logged.
- [ ] The argument parsing is unit tested.

### Tech Stack

TypeScript, viem, `tsx`.

## feat(send): quote the LayerZero messaging fee

- Complexity: Medium
- Type: feature

### Summary

The EVM adapter exposes `quoteSend`, but the SDK cannot call it, so callers do not know the
`msg.value` to attach. Add the `quoteSend` ABI and a `quoteEvmSend` helper that reads the fee
through a viem public client, and let `prepareSend` include a `value` when a client is provided.

Affected files: `src/send.ts`, `src/index.ts`, `test/precheck-send.test.ts`.

Test command: `npm test`

### Acceptance Criteria

- [ ] `EVM_QUOTE_ABI` matches `PortageAdapter.quoteSend` in `portage-contracts`.
- [ ] `quoteEvmSend` returns the native fee as a bigint from a mocked client.
- [ ] `prepareSend` returns `value` only when a client is supplied.
- [ ] README documents the option.

### Tech Stack

TypeScript, viem, vitest.

## feat(dvn): read and compare the on-chain ULN configuration

- Complexity: Medium
- Type: feature

### Summary

`buildUlnConfig` creates the intended configuration. Add `diffUlnConfig(expected, actual)` and an
EVM reader (`getConfig` on the endpoint through viem) so an issuer can confirm both sides run the
agreed DVN set before sending.

Affected files: `src/dvn.ts`, `src/index.ts`, `test/`, `docs/guides/issuers.md`.

Test command: `npm test`

### Acceptance Criteria

- [ ] `diffUlnConfig` reports missing, extra and reordered DVNs and a confirmations mismatch.
- [ ] The reader decodes a config returned by a mocked client.
- [ ] A test covers a configuration with fewer than two required DVNs and reports a warning.

### Tech Stack

TypeScript, viem, vitest.

## test(status): recorded Scan responses for every status

- Complexity: Trivial
- Type: test

### Summary

The status tests build tiny hand-written payloads. Add recorded LayerZero Scan responses for
delivered, in-flight and not-found messages to `test/fixtures/`, a test that parses each, and an
opt-in test (skipped by default) that reads one public message from the testnet Scan API.

Affected files: `test/status.test.ts`, new `test/fixtures/`.

Test command: `npm test`

### Acceptance Criteria

- [ ] Fixtures contain no personal data and cite the Scan endpoint they came from.
- [ ] The opt-in test is enabled by an environment variable that is documented in the file.
- [ ] `getMessageStatus` reads `detail` from the fixtures as well.

### Tech Stack

TypeScript, vitest.
