# Application developers

## Install

```sh
npm install @portage667/portage-sdk
```

Node 22.12 or later. The package is ESM only.

## Pre-check and prepare a send

```ts
import { AddressKind, EID, MemoryRegistry, evmAddressToBytes32, prepareSend } from "@portage667/portage-sdk";

const registry = new MemoryRegistry();
registry.setVerified("0x1111111111111111111111111111111111111111");

const prepared = await prepareSend(
  {
    sender: "0x1111111111111111111111111111111111111111",
    dstEid: EID.stellarTestnet,
    recipientKind: AddressKind.StellarAccount,
    recipient: "0x" + "aa".repeat(32),
    amount: 1_000n,
  },
  { chain: "evm", adapter: "0x5555555555555555555555555555555555555555", registry },
);

if (prepared.precheck.ok) {
  // send prepared.evmCalldata to the adapter with your wallet, paying the LayerZero fee
}
```

Replace `MemoryRegistry` with your own `IdentityLookup` (an `isVerified(account)` method) that
reads the issuer's registry. For a Stellar sender pass `chain: "stellar"` and a `simulate`
function that dry-runs the transfer through RPC `simulateTransaction`; a thrown error or
`{ ok: false }` is reported as `compliance_rejected`.

## Track a message

```ts
import { waitForDelivery } from "@portage667/portage-sdk";
const status = await waitForDelivery(guid, { network: "testnet" });
```

Pass `fetch`, `sleep` and `now` in tests to stay offline.

## Configuration

| Variable (see `.env.example`) | Used by |
|---|---|
| `PORTAGE_STELLAR_ADAPTER`, `PORTAGE_EVM_ADAPTER`, `PORTAGE_SENDER`, `PORTAGE_RECIPIENT`, `PORTAGE_GUID`, `PORTAGE_DVN_A`, `PORTAGE_DVN_B` | `examples/stellar-to-sepolia.ts` |
| `STELLAR_RPC_URL`, `EVM_RPC_URL` | your own RPC code; the library helpers do not read them |

Secret variables are never read by the library.
