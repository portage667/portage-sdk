import { describe, expect, it } from "vitest";
import {
  AddressKind,
  decodeMessage,
  bytesToHex,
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

  // The same bytes are asserted in portage-contracts (Rust `message_golden_vector` and Solidity
  // `test_message_goldenVector`), so a layout change in any implementation fails all three.
  it("matches the golden vector shared with the contracts", () => {
    const golden =
      "010100" +
      "aa".repeat(32) +
      "000000000000000000000000000f4240" +
      "000000000000000000000000" +
      "11".repeat(20);
    const raw = encodeMessage({
      recipientKind: AddressKind.StellarAccount,
      senderKind: AddressKind.Raw,
      recipient: "0x" + "aa".repeat(32),
      amount: 1_000_000n,
      sender: evmAddressToBytes32("0x1111111111111111111111111111111111111111"),
    });
    expect(bytesToHex(raw)).toBe(golden);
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
