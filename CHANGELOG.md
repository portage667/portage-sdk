# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- GitBook-ready documentation under `docs/` (`SUMMARY.md`, `.gitbook.yaml`).
- Golden message vector shared with the contracts; EVM calldata round-trip test.
- `npm run example` (via `tsx`) and `scripts/create-issues.sh`.

- `lzReceiveOptions` builds LayerZero type 3 execution options; `isStellarEid` identifies Stellar.
- `prepareSend` rejects recipients that cannot exist on the destination chain.

### Fixed

- Stellar CLI hints write bytes arguments without a `0x` prefix, which the CLI requires.
- The README quick start and the example send to a Stellar address when the destination is Stellar.
- `encodeMessage` rejects amounts above the Soroban `i128` maximum.

### Changed

- `planDeploy` sets the endpoint delegate and DVNs before peers, because a peer opens the path.
- Scan status names follow the LayerZero Scan schema (`APPLICATION_BURNED`, `APPLICATION_SKIPPED`,
  `UNRESOLVABLE_COMMAND`, `MALFORMED_COMMAND` added; `VERIFIED` removed). Unrecognised names keep
  `waitForDelivery` polling.
- `prepareSend` for a Stellar sender encodes the sender's real address in the message.
- The Stellar CLI hint uses `--source-account <identity>`.

## [0.1.0] - 2026-12-08

### Added

- Message codec matching Portage contracts version 1.
- Compliance `precheckSend` and `prepareSend` (EVM calldata / Stellar CLI hints).
- Peer wiring helpers and ULN / DVN config encoding.
- LayerZero Scan status polling (`getMessageStatus`, `waitForDelivery`) with injectable `fetch`.
- Deploy checklist helper and Stellar ↔ Sepolia example docs.
