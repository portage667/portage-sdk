/**
 * Compliance pre-check before a Portage send.
 *
 * SEP-57 has no `can_transfer` view: on Stellar, pass a `simulate` that dry-runs the
 * lock/burn transfer (e.g. via RPC `simulateTransaction`) and treat failure as rejection.
 * On EVM, `IdentityLookup` typically wraps `isVerified` on the ERC-3643 registry.
 */

export type SimulateResult = { ok: true } | { ok: false; error?: string };
export type SimulateFn = () => Promise<SimulateResult | void> | SimulateResult | void;

/** Look up whether an address is a verified investor. */
export interface IdentityLookup {
  isVerified(account: string): Promise<boolean> | boolean;
}

export type PrecheckFailureReason = "sender_not_verified" | "compliance_rejected";

export type PrecheckResult =
  | { ok: true }
  | { ok: false; reason: PrecheckFailureReason; detail?: string };

export interface PrecheckInput {
  sender: string;
  registry: IdentityLookup;
  /** Optional dry-run of the token transfer / adapter send. */
  simulate?: SimulateFn;
}

/**
 * Pre-check a send: sender must be verified; optional simulation must succeed.
 * A simulate that returns `{ ok: false }` or throws is treated as compliance rejection.
 */
export async function precheckSend(input: PrecheckInput): Promise<PrecheckResult> {
  const verified = await input.registry.isVerified(input.sender);
  if (!verified) {
    return {
      ok: false,
      reason: "sender_not_verified",
      detail: "sender is not verified in the identity registry",
    };
  }
  if (input.simulate) {
    try {
      const result = await input.simulate();
      if (result && typeof result === "object" && "ok" in result && result.ok === false) {
        return {
          ok: false,
          reason: "compliance_rejected",
          detail: result.error ?? "simulation rejected",
        };
      }
    } catch (e) {
      return {
        ok: false,
        reason: "compliance_rejected",
        detail: e instanceof Error ? e.message : String(e),
      };
    }
  }
  return { ok: true };
}

/** In-memory registry for unit tests and local examples. */
export class MemoryRegistry implements IdentityLookup {
  private readonly verified = new Set<string>();

  setVerified(account: string, ok = true): void {
    const key = normalize(account);
    if (ok) this.verified.add(key);
    else this.verified.delete(key);
  }

  isVerified(account: string): boolean {
    return this.verified.has(normalize(account));
  }
}

function normalize(account: string): string {
  return account.startsWith("0x") || account.startsWith("0X")
    ? account.toLowerCase()
    : account;
}
