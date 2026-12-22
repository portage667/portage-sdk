import { describe, expect, it } from "vitest";
import { getMessageStatus, isTerminal, waitForDelivery, withRetry } from "../src/status.js";

describe("status", () => {
  it("maps scan API payloads", async () => {
    const status = await getMessageStatus("0xabc", {
      fetch: async () => ({
        ok: true,
        status: 200,
        json: async () => ({ data: [{ status: { name: "DELIVERED", message: "ok" } }] }),
      }),
    });
    expect(status).toEqual({ guid: "0xabc", state: "DELIVERED", detail: "ok" });
  });

  it("treats 404 as INFLIGHT", async () => {
    const status = await getMessageStatus("0xabc", {
      fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }),
    });
    expect(status.state).toBe("INFLIGHT");
  });

  it("maps every status name documented by LayerZero Scan and falls back to UNKNOWN", async () => {
    const names = [
      "INFLIGHT", "CONFIRMING", "FAILED", "DELIVERED", "BLOCKED", "PAYLOAD_STORED",
      "APPLICATION_BURNED", "APPLICATION_SKIPPED", "UNRESOLVABLE_COMMAND", "MALFORMED_COMMAND",
    ];
    for (const name of names) {
      const s = await getMessageStatus("g", {
        fetch: async () => ({ ok: true, status: 200, json: async () => ({ data: [{ status: { name } }] }) }),
      });
      expect(s.state).toBe(name);
    }
    const unknown = await getMessageStatus("g", {
      fetch: async () => ({ ok: true, status: 200, json: async () => ({ data: [{ status: { name: "SOMETHING_NEW" } }] }) }),
    });
    expect(unknown.state).toBe("UNKNOWN");
  });

  it("requests the GUID endpoint of the selected network", async () => {
    const urls: string[] = [];
    const fetch = async (u: string) => {
      urls.push(u);
      return { ok: false, status: 404, json: async () => ({}) };
    };
    await getMessageStatus("0xab", { network: "mainnet", fetch });
    await getMessageStatus("0xab", { network: "testnet", fetch });
    expect(urls).toEqual([
      "https://scan.layerzero-api.com/v1/messages/guid/0xab",
      "https://scan-testnet.layerzero-api.com/v1/messages/guid/0xab",
    ]);
  });

  it("throws on non-404 HTTP errors and on timeout", async () => {
    await expect(
      getMessageStatus("g", { fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }) }),
    ).rejects.toThrow(/HTTP 500/);
    let t = 0;
    await expect(
      waitForDelivery("g", {
        intervalMs: 1,
        timeoutMs: 10,
        sleep: async () => { t += 20; },
        now: () => t,
        fetch: async () => ({ ok: true, status: 200, json: async () => ({ data: [{ status: { name: "INFLIGHT" } }] }) }),
      }),
    ).rejects.toThrow(/timed out/);
  });

  it("waits until terminal", async () => {
    let n = 0;
    const status = await waitForDelivery("g", {
      intervalMs: 1,
      timeoutMs: 1000,
      sleep: async () => {},
      now: () => 0,
      fetch: async () => {
        n += 1;
        const name = n < 2 ? "INFLIGHT" : "DELIVERED";
        return {
          ok: true,
          status: 200,
          json: async () => ({ data: [{ status: { name } }] }),
        };
      },
    });
    expect(status.state).toBe("DELIVERED");
    expect(isTerminal("FAILED")).toBe(true);
  });

  it("retries flaky calls", async () => {
    let n = 0;
    const v = await withRetry(
      async () => {
        n += 1;
        if (n < 3) throw new Error("boom");
        return 42;
      },
      { sleep: async () => {} },
    );
    expect(v).toBe(42);
  });
});
