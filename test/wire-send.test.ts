import { describe, expect, it } from "vitest";
import { StrKey } from "@stellar/stellar-sdk";
import { EID } from "../src/config.js";
import { planWirePeers, stellarContractAsPeer } from "../src/wire.js";
import { encodeMessage, AddressKind, MESSAGE_MIN_LENGTH } from "../src/message.js";

function fakeContractId(fill = 7): string {
  return StrKey.encodeContract(Buffer.alloc(32, fill));
}

describe("message + stellar peer encoding", () => {
  it("encodes a version-1 message at MIN_LENGTH", () => {
    const raw = encodeMessage({
      recipientKind: AddressKind.Raw,
      senderKind: AddressKind.StellarAccount,
      recipient: "0x" + "11".repeat(32),
      amount: 99n,
      sender: "0x" + "22".repeat(32),
    });
    expect(raw.length).toBe(MESSAGE_MIN_LENGTH);
  });

  it("builds stellar contract peer bytes for EVM wiring", () => {
    const peer = stellarContractAsPeer(fakeContractId(3));
    const plan = planWirePeers({
      localChain: "stellar",
      localAdapter: fakeContractId(4),
      remotePeer: peer,
      dstEid: EID.sepolia,
    });
    // The Stellar CLI rejects a 0x prefix on bytes arguments.
    expect(plan.stellarInvokeHint).toMatch(/set_peer --eid 40161 --peer [0-9a-f]{64}$/);
    expect(peer).toMatch(/^0x[0-9a-f]{64}$/);
  });
});
