import { describe, expect, it } from "vitest";
import { Keypair } from "@stellar/stellar-sdk";
import { decodeFunctionData } from "viem";
import { AddressKind, decodeMessage, evmAddressToBytes32, stellarAddressToBytes32 } from "../src/message.js";
import { MemoryRegistry } from "../src/precheck.js";
import { EVM_SEND_ABI, prepareSend } from "../src/send.js";
import { planWirePeers, evmAdapterAsPeer } from "../src/wire.js";
import { buildUlnConfig } from "../src/dvn.js";
import { getMessageStatus, isTerminal } from "../src/status.js";
import { planDeploy } from "../src/deploy.js";
import { EID } from "../src/config.js";
import { lzReceiveOptions } from "../src/options.js";

describe("precheck and prepareSend", () => {
  it("blocks unverified senders", async () => {
    const registry = new MemoryRegistry();
    const prepared = await prepareSend(
      {
        sender: "0x1111111111111111111111111111111111111111",
        dstEid: EID.sepolia,
        recipientKind: AddressKind.Raw,
        recipient: evmAddressToBytes32("0x2222222222222222222222222222222222222222"),
        amount: 100n,
      },
      { chain: "evm", adapter: "0x3333333333333333333333333333333333333333", registry },
    );
    expect(prepared.precheck.ok).toBe(false);
    if (!prepared.precheck.ok) expect(prepared.precheck.reason).toBe("sender_not_verified");
    expect(prepared.evmCalldata).toBeUndefined();
  });

  it("builds EVM calldata after a passing pre-check", async () => {
    const sender = "0x1111111111111111111111111111111111111111";
    const registry = new MemoryRegistry();
    registry.setVerified(sender, true);
    const prepared = await prepareSend(
      {
        sender,
        dstEid: EID.stellarTestnet,
        recipientKind: AddressKind.StellarAccount,
        recipient: "0x" + "aa".repeat(32),
        amount: 50n,
      },
      {
        chain: "evm",
        adapter: "0x3333333333333333333333333333333333333333",
        registry,
        simulate: async () => ({ ok: true }),
      },
    );
    expect(prepared.precheck.ok).toBe(true);
    expect(prepared.evmCalldata?.startsWith("0x")).toBe(true);
    const decoded = decodeFunctionData({ abi: EVM_SEND_ABI, data: prepared.evmCalldata! });
    expect(decoded.functionName).toBe("send");
    expect(decoded.args?.[0]).toBe(EID.stellarTestnet);
    expect(decoded.args?.[3]).toBe(50n);
    expect(decoded.args?.[4]).toBe(50n); // minAmount defaults to amount
    expect(decoded.args?.[6]).toBe(sender); // refund address defaults to the sender
  });

  it("encodes the real Stellar sender into the message for refunds", async () => {
    const sender = Keypair.random().publicKey();
    const registry = new MemoryRegistry();
    registry.setVerified(sender, true);
    const prepared = await prepareSend(
      {
        sender,
        dstEid: EID.sepolia,
        recipientKind: AddressKind.Raw,
        recipient: evmAddressToBytes32("0x2222222222222222222222222222222222222222"),
        amount: 7n,
      },
      { chain: "stellar", adapter: "CPLACEHOLDER", registry },
    );
    expect(prepared.precheck.ok).toBe(true);
    expect(prepared.stellarInvokeHint).toMatch(/-- send --from G/);
    // The Stellar CLI rejects a 0x prefix on bytes arguments.
    expect(prepared.stellarInvokeHint).not.toMatch(/0x/);
    expect(prepared.stellarInvokeHint).toMatch(/--options ""$/);
    const m = decodeMessage(prepared.message);
    expect(m.senderKind).toBe(AddressKind.StellarAccount);
    expect(m.sender).toBe(stellarAddressToBytes32(sender).bytes32);
  });

  it("surfaces compliance simulation failures", async () => {
    const sender = Keypair.random().publicKey();
    const registry = new MemoryRegistry();
    registry.setVerified(sender, true);
    const prepared = await prepareSend(
      {
        sender,
        dstEid: EID.sepolia,
        recipientKind: AddressKind.Raw,
        recipient: evmAddressToBytes32("0x2222222222222222222222222222222222222222"),
        amount: 1n,
      },
      {
        chain: "stellar",
        adapter: "CPLACEHOLDER",
        registry,
        simulate: async () => ({ ok: false, error: "Transferred hook panic" }),
      },
    );
    expect(prepared.precheck.ok).toBe(false);
    if (!prepared.precheck.ok) expect(prepared.precheck.reason).toBe("compliance_rejected");
  });
});

describe("recipient checks", () => {
  const sender = "0x1111111111111111111111111111111111111111";
  const base = { sender, amount: 1n };
  const registry = new MemoryRegistry();
  registry.setVerified(sender, true);
  const opts = { chain: "evm" as const, adapter: "0x3333333333333333333333333333333333333333", registry };

  it.each([
    ["an EVM recipient on Stellar", EID.stellarTestnet, evmAddressToBytes32(sender), /Stellar destination/],
    ["a raw value that is not an EVM address", EID.sepolia, "0x" + "aa".repeat(32), /not a left-padded/],
    ["the zero address", EID.sepolia, "0x" + "00".repeat(32), /zero address/],
  ])("rejects %s", async (_name, dstEid, recipient, message) => {
    const p = prepareSend({ ...base, dstEid, recipientKind: AddressKind.Raw, recipient }, opts);
    await expect(p).rejects.toThrow(message);
  });
});

describe("lzReceiveOptions", () => {
  it("matches LayerZero's documented encoding for 200000 gas", () => {
    expect(lzReceiveOptions(200_000)).toBe("0x00030100110100000000000000000000000000030d40");
  });

  it("rejects a zero gas limit", () => {
    expect(() => lzReceiveOptions(0)).toThrow(/out of range/);
  });
});

describe("wire and DVN helpers", () => {
  it("plans an EVM setPeer call", () => {
    const peer = evmAdapterAsPeer("0x4444444444444444444444444444444444444444");
    const plan = planWirePeers({
      localChain: "evm",
      localAdapter: "0x5555555555555555555555555555555555555555",
      remotePeer: peer,
      dstEid: EID.stellarTestnet,
    });
    expect(plan.evmCalldata?.startsWith("0x")).toBe(true);
    expect(plan.steps.length).toBeGreaterThan(0);
  });

  it("sorts required DVNs", () => {
    const cfg = buildUlnConfig({
      confirmations: 2,
      requiredDVNs: [
        "0x0000000000000000000000000000000000000002",
        "0x0000000000000000000000000000000000000001",
      ],
    });
    expect(cfg.requiredDVNs[0]!.toLowerCase()).toBe("0x0000000000000000000000000000000000000001");
  });
});

describe("status tracking", () => {
  it("maps scan responses and treats 404 as INFLIGHT", async () => {
    const fetch404 = async () => ({ ok: false, status: 404, json: async () => ({}) });
    const s = await getMessageStatus("0xguid", { fetch: fetch404 });
    expect(s.state).toBe("INFLIGHT");
    expect(isTerminal("DELIVERED")).toBe(true);
    expect(isTerminal("INFLIGHT")).toBe(false);
    expect(isTerminal("CONFIRMING")).toBe(false);
    expect(isTerminal("APPLICATION_BURNED")).toBe(true);
    expect(isTerminal("UNKNOWN")).toBe(false);
  });

  it("parses a delivered scan payload", async () => {
    const fetchOk = async () => ({
      ok: true,
      status: 200,
      json: async () => ({ data: [{ status: { name: "DELIVERED", message: "ok" } }] }),
    });
    const s = await getMessageStatus("0xguid", { fetch: fetchOk });
    expect(s.state).toBe("DELIVERED");
  });
});

describe("deploy checklist", () => {
  it("lists quarantine binding before peer wiring", () => {
    const plan = planDeploy({
      chain: "stellar",
      args: {
        admin: "GADMIN",
        token: "CTOKEN",
        registry: "CREG",
        endpoint: "CEND",
        quarantine: "CQ",
        mode: "lock",
      },
    });
    expect(plan.steps.some((s) => /quarantine/i.test(s))).toBe(true);
    expect(plan.steps.some((s) => /peer/i.test(s))).toBe(true);
  });
});
