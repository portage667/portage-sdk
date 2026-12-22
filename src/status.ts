/** Message lifecycle as reported by the LayerZero Scan API. */
export type MessageState =
  | "INFLIGHT"
  | "CONFIRMING"
  | "DELIVERED"
  | "PAYLOAD_STORED"
  | "BLOCKED"
  | "FAILED"
  | "APPLICATION_BURNED"
  | "APPLICATION_SKIPPED"
  | "UNRESOLVABLE_COMMAND"
  | "MALFORMED_COMMAND"
  | "UNKNOWN";

export interface MessageStatus {
  guid: string;
  state: MessageState;
  /** Raw status message from the API, when present. */
  detail?: string;
}

export const SCAN_BASE_URL = {
  mainnet: "https://scan.layerzero-api.com/v1",
  testnet: "https://scan-testnet.layerzero-api.com/v1",
} as const;

export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export interface StatusOptions {
  baseUrl?: string;
  network?: keyof typeof SCAN_BASE_URL;
  fetch?: FetchLike;
}

/** Status names documented in the LayerZero Scan OpenAPI schema (`status.name`). */
const KNOWN: MessageState[] = [
  "INFLIGHT",
  "CONFIRMING",
  "DELIVERED",
  "PAYLOAD_STORED",
  "BLOCKED",
  "FAILED",
  "APPLICATION_BURNED",
  "APPLICATION_SKIPPED",
  "UNRESOLVABLE_COMMAND",
  "MALFORMED_COMMAND",
];

/** Terminal states: no further progress without intervention. Unrecognised names keep polling. */
export function isTerminal(state: MessageState): boolean {
  return state !== "INFLIGHT" && state !== "CONFIRMING" && state !== "UNKNOWN";
}

/**
 * Look up a message by GUID. Returns INFLIGHT when the scan API does not know the message yet
 * (indexing lags the source transaction by a short time).
 */
export async function getMessageStatus(guid: string, opts: StatusOptions = {}): Promise<MessageStatus> {
  const base = opts.baseUrl ?? SCAN_BASE_URL[opts.network ?? "testnet"];
  const doFetch: FetchLike = opts.fetch ?? ((u) => fetch(u));
  const res = await doFetch(`${base}/messages/guid/${encodeURIComponent(guid)}`);
  if (res.status === 404) return { guid, state: "INFLIGHT", detail: "not indexed yet" };
  if (!res.ok) throw new Error(`LayerZero Scan returned HTTP ${res.status}`);
  const body = (await res.json()) as { data?: Array<{ status?: { name?: string; message?: string } }> };
  const first = body.data?.[0];
  if (!first) return { guid, state: "INFLIGHT", detail: "not indexed yet" };
  const name = first.status?.name?.toUpperCase() as MessageState | undefined;
  const state = name && KNOWN.includes(name) ? name : "UNKNOWN";
  return { guid, state, detail: first.status?.message };
}

export interface WaitOptions extends StatusOptions {
  intervalMs?: number;
  timeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
}

/** Poll until the message reaches a terminal state. Throws on timeout. */
export async function waitForDelivery(guid: string, opts: WaitOptions = {}): Promise<MessageStatus> {
  const interval = opts.intervalMs ?? 5_000;
  const timeout = opts.timeoutMs ?? 10 * 60_000;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = opts.now ?? Date.now;
  const start = now();
  for (;;) {
    const s = await getMessageStatus(guid, opts);
    if (isTerminal(s.state)) return s;
    if (now() - start >= timeout) throw new Error(`timed out waiting for ${guid} (last state ${s.state})`);
    await sleep(interval);
  }
}

export interface RetryOptions {
  attempts?: number;
  baseDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

/** Retry a flaky async call (RPC, scan API) with exponential backoff. */
export async function withRetry<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T> {
  const attempts = opts.attempts ?? 4;
  const base = opts.baseDelayMs ?? 500;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      if (i < attempts - 1) await sleep(base * 2 ** i);
    }
  }
  throw lastError;
}
