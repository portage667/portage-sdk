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

The adapters in `portage-contracts` implement LayerZero's receiver interfaces and are tested against
mock endpoints with the same functions (see `portage-contracts/docs/design.md`).

```sh
cp .env.example .env   # fill names only; never commit secrets
npm ci
npm run example
```
