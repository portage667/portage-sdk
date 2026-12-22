import { describe, expect, it } from "vitest";
import {
  AddressKind,
  decodeMessage,
  encodeMessage,
  evmAddressToBytes32,
  bytes32ToEvmAddress,
} from "../src/message.js";

describe("Portage message codec", () => {
  it("round-trips a version 1 message", () => {
    const m = {
      recipientKind: AddressKind.Raw,
      senderKind: AddressKind.StellarAccount,
      recipient: evmAddressToBytes32("0x1111111111111111111111111111111111111111"),
      amount: 123_456_789_012_345_678_901_234_567n,
      sender: "0x" + "ab".repeat(32),
    };
    const raw = encodeMessage(m);
    expect(raw.length).toBe(83);
    expect(decodeMessage(raw)).toEqual(m);
  });

  it("rejects zero amount", () => {
    expect(() =>
      encodeMessage({
        recipientKind: AddressKind.Raw,
        senderKind: AddressKind.Raw,
        recipient: "0x" + "11".repeat(32),
        amount: 0n,
        sender: "0x" + "22".repeat(32),
      }),
    ).toThrow(/amount/);
  });

  it("pads and unpads EVM addresses", () => {
    const addr = "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd";
    const b32 = evmAddressToBytes32(addr);
    expect(b32.startsWith("0x000000000000000000000000")).toBe(true);
    expect(bytes32ToEvmAddress(b32).toLowerCase()).toBe(addr.toLowerCase());
  });
});
