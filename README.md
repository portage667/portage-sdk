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
  EID,
  MemoryRegistry,
  getMessageStatus,
  lzReceiveOptions,
  prepareSend,
  stellarAddressToBytes32,
} from "@portage667/portage-sdk";

const registry = new MemoryRegistry();
registry.setVerified("0x1111111111111111111111111111111111111111", true);

const to = stellarAddressToBytes32("GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7");
const prepared = await prepareSend(
  {
    sender: "0x1111111111111111111111111111111111111111",
    dstEid: EID.stellarTestnet,
    recipientKind: to.kind,
    recipient: to.bytes32,
    amount: 1_000n,
    options: lzReceiveOptions(200_000), // execution gas on the destination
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

// After a real LayerZero send, poll LayerZero Scan with the message GUID:
const guid = "0x..."; // returned by the adapter's send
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
| `lzReceiveOptions` | LayerZero type 3 execution options |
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
| Contracts | portage-contracts message version 1 |

## Current limitations

* The SDK returns calldata and command hints; it does not sign or submit transactions.
* The Stellar pre-check runs the `simulate` function you pass in. A built-in live Soroban
  simulation helper and on-chain registry lookups are open [Wave issues](docs/wave-issues.md).
* Status polling is verified against the documented LayerZero Scan response shape and one live
  read of the public mainnet API. A Portage transfer between two live chains has not been tracked yet.

## Documentation

The `docs/` folder is published as a GitBook site (`.gitbook.yaml`, `docs/SUMMARY.md`).

## Related projects

[LayerZero Scan](https://docs.layerzero.network/v2/tools/layerzeroscan/api) is the public status API
this SDK reads. [`@stellar/stellar-sdk`](https://www.npmjs.com/package/@stellar/stellar-sdk) and
[viem](https://viem.sh) are the underlying clients.

## Security

Unaudited MVP. Cross-chain trust assumptions live in the contracts threat model. Never commit
`.env` files. Testnet only. See [SECURITY.md](SECURITY.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), the open tasks in
[docs/wave-issues.md](docs/wave-issues.md) and [CHANGELOG.md](CHANGELOG.md).

## Maintainer

[@portage667](https://github.com/portage667)

## Contributors

[![Contributors](https://contrib.rocks/image?repo=portage667/portage-sdk)](https://github.com/portage667/portage-sdk/graphs/contributors)

## License

[Apache-2.0](LICENSE)
