# Portage SDK examples

## `stellar-to-sepolia.ts`

Walks through deploy checklist → peer wiring → DVN config → compliance pre-check → status tracking
for a **Stellar testnet ↔ Sepolia** path.

### Runs locally (no LayerZero)

| Step | Needs network? |
|---|---|
| Message encode / decode | No |
| `planDeploy` / `planWirePeers` | No |
| `buildUlnConfig` | No |
| `precheckSend` with `MemoryRegistry` | No |
| `getMessageStatus` with a stub `fetch` | No |

### Needs live infrastructure

| Step | Needs |
|---|---|
| Deploy adapters + quarantine | Stellar testnet RPC + Sepolia RPC, funded keys |
| Real `setPeer` / `set_peer` | Same |
| Real `send` across chains | LayerZero V2 endpoints on both chains, DVNs, executor |
| Scan delivery tracking | A real message GUID + LayerZero Scan testnet API |

The Stellar and EVM adapters in `portage-contracts` are tested against **mocks** of the LayerZero
endpoint. Align the Stellar `Endpoint` trait and the EVM OApp hooks with LayerZero's published
contracts before expecting a mainnet-grade path (see `portage-contracts/docs/design.md`).

```sh
cp .env.example .env   # fill names only; never commit secrets
npm ci
npx tsx examples/stellar-to-sepolia.ts
```
