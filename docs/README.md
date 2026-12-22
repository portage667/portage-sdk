# Portage SDK

`@portage667/portage-sdk` is the TypeScript toolkit for the off-chain steps of moving a regulated
token with [Portage](https://github.com/portage667/portage-contracts): encode the wire message,
pre-check a send, plan deployment and peer wiring, build DVN configuration and track a message
through LayerZero Scan. It does not host a service and never takes a private key: you bring your
own RPC endpoints and signing tools.

## What works today

| Capability | Function | Verified by |
|---|---|---|
| Wire message encode and decode | `encodeMessage`, `decodeMessage` | unit tests plus a golden vector shared with the contracts |
| Address conversion | `evmAddressToBytes32`, `stellarAddressToBytes32` and inverses | unit tests |
| Compliance pre-check | `precheckSend`, `MemoryRegistry`, `prepareSend` | unit tests with an injected registry and simulator |
| EVM `send` calldata | `prepareSend` (`chain: "evm"`) | decoded back with viem in tests |
| Stellar `send` command hint | `prepareSend` (`chain: "stellar"`) | unit tests |
| Peer wiring plan | `planWirePeers` | unit tests |
| Deployment checklist | `planDeploy` | unit tests |
| DVN / ULN config | `buildUlnConfig`, `encodeUlnConfig` | unit tests |
| Message status | `getMessageStatus`, `waitForDelivery`, `withRetry` | unit tests, and the Scan response shape checked against a live read of the public API |

## What it does not do yet

* It does not submit transactions. It returns calldata and command hints for your wallet or CLI.
* The Stellar pre-check takes a `simulate` function you provide (for example one that calls
  `simulateTransaction`); a built-in live simulator is a [Wave issue](wave-issues.md).
* The registry lookup is an interface (`IdentityLookup`); only an in-memory implementation ships.
* No transfer through a real LayerZero path has been run with it.

## Where to start

| You are | Read |
|---|---|
| Evaluating | [Concepts](concepts.md) |
| Issuing a regulated token | [Token issuers](guides/issuers.md) |
| Building an app or script | [Application developers](guides/developers.md) |
| Contributing | [Setup](developer/setup.md), [Wave issues](wave-issues.md) |
