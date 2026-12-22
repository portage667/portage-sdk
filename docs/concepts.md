# Concepts and worked numbers

## Pre-check before paying fees

A regulated token rejects a transfer from inside its own compliance hooks. SEP-57 v0.4 has no
`can_transfer` view, so the only way to know a Stellar transfer would pass is to simulate it. The
SDK therefore models the pre-check as two steps:

1. the sender must be verified (`IdentityLookup.isVerified`);
2. an optional `simulate` function must not report a rejection or throw.

If either fails, `prepareSend` returns `precheck.ok = false` with a reason
(`sender_not_verified` or `compliance_rejected`) and builds no calldata, so no messaging fee is
spent on a send that would revert.

## Worked example: pre-check and calldata

Sender `0x1111...1111` is verified. It sends 50 units to a Stellar account whose 32-byte key is
`0xaa...aa`, destination eid 40600 (Stellar testnet):

| Field | Value |
|---|---|
| `amount` | 50 |
| `minAmount` | 50 (defaults to `amount`) |
| `refundAddress` | the sender (default) |
| calldata | ABI encoding of `send(40600, 1, 0xaa..aa, 50, 50, 0x, 0x1111..1111)` |

The tests decode the calldata back with viem and check these arguments.

## Worked example: DVN configuration

LayerZero requires DVN arrays sorted ascending without duplicates. Given required DVNs
`0x...02` and `0x...01`, `buildUlnConfig` returns them as `0x...01, 0x...02` with
`requiredDVNCount = 2`. With one optional DVN list, `optionalDVNThreshold` must be between 1 and
the optional count; with none it must be 0. A DVN cannot be both required and optional.

## Message status

`getMessageStatus` reads `GET {scan}/messages/guid/{guid}` and maps `status.name`:

| Scan status | Terminal for `waitForDelivery`? |
|---|---|
| `INFLIGHT`, `CONFIRMING` | no, keep polling |
| `DELIVERED` | yes |
| `FAILED`, `BLOCKED`, `PAYLOAD_STORED` | yes, needs action |
| `APPLICATION_BURNED`, `APPLICATION_SKIPPED`, `UNRESOLVABLE_COMMAND`, `MALFORMED_COMMAND` | yes |
| any other name | `UNKNOWN`, keep polling until the timeout |

A 404 means Scan has not indexed the message yet and is reported as `INFLIGHT`. A Portage message
that is quarantined on the destination is expected to show `DELIVERED` in Scan, because the adapter
consumed it; the quarantine is visible in the adapter's `Quarantined` event.
