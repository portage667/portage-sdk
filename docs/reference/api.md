# API reference

All exports come from `@portage667/portage-sdk`.

## Message

| Export | Description |
|---|---|
| `encodeMessage(m)` / `decodeMessage(bytes)` | version-1 codec, 83 bytes |
| `AddressKind` | `Raw 0`, `StellarAccount 1`, `StellarContract 2` |
| `MESSAGE_VERSION`, `MESSAGE_MIN_LENGTH` | `1`, `83` |
| `evmAddressToBytes32` / `bytes32ToEvmAddress` | pad and unpad EVM addresses |
| `stellarAddressToBytes32(strkey)` | `G...` or `C...` to `{ kind, bytes32 }` |
| `bytes32ToStellarAddress(kind, b32)` | inverse |
| `hexToBytes`, `bytesToHex` | helpers |

## Pre-check and send

| Export | Description |
|---|---|
| `precheckSend({ sender, registry, simulate? })` | returns `{ ok: true }` or `{ ok: false, reason, detail }` |
| `MemoryRegistry` | in-memory `IdentityLookup` |
| `prepareSend(params, { chain, adapter, registry, simulate? })` | pre-check plus `evmCalldata` or `stellarInvokeHint`, and the encoded `message` |
| `lzReceiveOptions(gasLimit)` | LayerZero type 3 options with one executor `lzReceive` gas limit |
| `EVM_SEND_ABI` | ABI fragment of `PortageAdapter.send` |

`prepareSend` throws when the recipient cannot exist on the destination: a `Raw` recipient on a
Stellar endpoint id, a `Raw` value that is not a left-padded EVM address, or the zero address. The
Stellar CLI hint writes bytes as hex without `0x`, which is the form the CLI accepts.

## Wiring, deployment, DVNs

| Export | Description |
|---|---|
| `planWirePeers({ localChain, localAdapter, remotePeer, dstEid })` | steps, `evmCalldata`, `stellarInvokeHint` |
| `evmAdapterAsPeer`, `stellarContractAsPeer` | 32-byte peer values |
| `EVM_SET_PEER_ABI` | ABI fragment of `setPeer` |
| `planDeploy({ chain, args })`, `modeToEnum` | deployment checklist; `lock` is 0, `burn-mint` is 1 |
| `buildUlnConfig`, `encodeUlnConfig` | validate, sort and ABI-encode a ULN config |
| `EID` | `stellarMainnet 30600`, `stellarTestnet 40600`, `sepolia 40161`, `ethereum 30101` |
| `isStellarEid(eid)` | true for the two Stellar endpoint ids |

## Status

| Export | Description |
|---|---|
| `getMessageStatus(guid, { network?, baseUrl?, fetch? })` | one lookup |
| `waitForDelivery(guid, { intervalMs?, timeoutMs?, sleep?, now?, ... })` | poll until terminal, throws on timeout |
| `withRetry(fn, { attempts?, baseDelayMs?, sleep? })` | exponential backoff |
| `isTerminal(state)`, `SCAN_BASE_URL` | helpers |
