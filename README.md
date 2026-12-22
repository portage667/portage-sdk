# portage-sdk

TypeScript helpers for **Portage**: wire peers, compliance pre-check before send, encode the
shared wire message, configure DVNs, and track LayerZero message status.

[![CI](https://github.com/portage667/portage-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/portage667/portage-sdk/actions/workflows/ci.yml)

Contracts live in [`portage-contracts`](https://github.com/portage667/portage-contracts).

## Why it matters for Stellar

Issuers moving SEP-57 tokens over LayerZero need the same identity rules on every chain. This SDK
packages the off-chain steps: simulate/pre-check compliance before paying messaging fees, wire
trusted peers, and poll LayerZero Scan for delivery — without hosting a service. Bring your own RPC
and keys.

## Install

```sh
npm install @portage667/portage-sdk
# or from source:
git clone https://github.com/portage667/portage-sdk
cd portage-sdk && npm ci && npm run build
```

Requires Node 22.12 or later.

## 5-minute quick start

```ts
import {
  AddressKind,
  EID,
  MemoryRegistry,
  evmAddressToBytes32,
  prepareSend,
  getMessageStatus,
  planWirePeers,
} from "@portage667/portage-sdk";

const registry = new MemoryRegistry();
registry.setVerified("0x1111111111111111111111111111111111111111", true);

const prepared = await prepareSend(
  {
    sender: "0x1111111111111111111111111111111111111111",
    dstEid: EID.stellarTestnet,
    recipientKind: AddressKind.Raw,
    recipient: evmAddressToBytes32("0x2222222222222222222222222222222222222222"),
    amount: 1_000n,
  },
  {
    chain: "evm",
    adapter: "0x5555555555555555555555555555555555555555",
    registry,
    simulate: async () => ({ ok: true }), // on Stellar: simulate the transfer / send
  },
);

if (prepared.precheck.ok) {
  // submit prepared.evmCalldata via your wallet / cast
}

// After a real LayerZero send:
await getMessageStatus(guid, { network: "testnet" });
```

See [examples/stellar-to-sepolia.ts](examples/stellar-to-sepolia.ts) and
[examples/README.md](examples/README.md) for what runs locally versus what needs LayerZero.

## API reference

| Export | Role |
|---|---|
| `encodeMessage` / `decodeMessage` | Version-1 wire format (matches contracts) |
| `precheckSend` / `MemoryRegistry` | Identity + optional simulation gate |
| `prepareSend` | Pre-check + EVM calldata or Stellar CLI hint |
| `planWirePeers` / `evmAdapterAsPeer` / `stellarContractAsPeer` | Peer wiring |
| `buildUlnConfig` / `encodeUlnConfig` | DVN / ULN config helpers |
| `planDeploy` | Deployment checklist |
| `getMessageStatus` / `waitForDelivery` / `withRetry` | LayerZero Scan tracking |

### Status tracking

`getMessageStatus` calls the public LayerZero Scan HTTP API (`SCAN_BASE_URL.testnet` /
`mainnet`). Inject `fetch` in tests. When Scan returns 404, the SDK reports `INFLIGHT` (indexing
lag). For offline demos, pass a stub `fetch` as in the example.

## Configuration

| Env (see `.env.example`) | Purpose |
|---|---|
| `PORTAGE_STELLAR_ADAPTER` / `PORTAGE_EVM_ADAPTER` | Deployed adapter ids |
| `PORTAGE_GUID` | Message id for Scan polling |
| `STELLAR_RPC_URL` / `EVM_RPC_URL` | Integrator RPC (not used by pure helpers) |

Secrets are never accepted as library arguments; read them from env vars you name.

## Compatibility

| Component | Version |
|---|---|
| Node | ≥ 22.12 |
| `@stellar/stellar-sdk` | 17.5.0 |
| `viem` | 2.58.10 |
| Contracts | portage-contracts 0.1.x message layout |

## Security

Unaudited MVP. Cross-chain trust assumptions live in the contracts threat model. Never commit
`.env` files. Testnet only. See [SECURITY.md](SECURITY.md).

## License

Apache-2.0. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md). Wave backlog:
[docs/ISSUES.md](docs/ISSUES.md).
