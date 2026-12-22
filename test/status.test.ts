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
