# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-08

### Added

- Message codec matching Portage contracts version 1.
- Compliance `precheckSend` and `prepareSend` (EVM calldata / Stellar CLI hints).
- Peer wiring helpers and ULN / DVN config encoding.
- LayerZero Scan status polling (`getMessageStatus`, `waitForDelivery`) with injectable `fetch`.
- Deploy checklist helper and Stellar ↔ Sepolia example docs.
