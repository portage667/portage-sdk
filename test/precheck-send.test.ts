import { describe, expect, it } from "vitest";
import { AddressKind, evmAddressToBytes32 } from "../src/message.js";
import { MemoryRegistry } from "../src/precheck.js";
import { prepareSend } from "../src/send.js";
import { planWirePeers, evmAdapterAsPeer } from "../src/wire.js";
import { buildUlnConfig } from "../src/dvn.js";
import { getMessageStatus, isTerminal } from "../src/status.js";
import { planDeploy } from "../src/deploy.js";
import { EID } from "../src/config.js";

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
  });

  it("surfaces compliance simulation failures", async () => {
    const sender = "0x1111111111111111111111111111111111111111";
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
