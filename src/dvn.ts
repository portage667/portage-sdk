import { encodeAbiParameters, getAddress } from "viem";

export interface UlnConfigInput {
  confirmations: bigint | number;
  requiredDVNs: string[];
  optionalDVNs?: string[];
  optionalDVNThreshold?: number;
}

export interface UlnConfig {
  confirmations: bigint;
  requiredDVNCount: number;
  optionalDVNCount: number;
  optionalDVNThreshold: number;
  requiredDVNs: `0x${string}`[];
  optionalDVNs: `0x${string}`[];
}

/**
 * Build and validate a LayerZero V2 ULN config (EVM side). LayerZero requires DVN arrays to be
 * sorted ascending and free of duplicates; this helper sorts them and rejects bad thresholds.
 * Portage recommends at least two required DVNs for regulated tokens (see docs/threat-model.md).
 */
export function buildUlnConfig(input: UlnConfigInput): UlnConfig {
  const required = normalise(input.requiredDVNs);
  const optional = normalise(input.optionalDVNs ?? []);
  const threshold = input.optionalDVNThreshold ?? 0;
  if (required.length === 0 && optional.length === 0) {
    throw new Error("at least one DVN is required");
  }
  if (optional.length === 0 && threshold !== 0) {
    throw new Error("optionalDVNThreshold must be 0 without optional DVNs");
  }
  if (optional.length > 0 && (threshold < 1 || threshold > optional.length)) {
    throw new Error("optionalDVNThreshold must be between 1 and the optional DVN count");
  }
  if (required.some((a) => optional.includes(a))) {
    throw new Error("a DVN cannot be both required and optional");
  }
  if (required.length > 255 || optional.length > 255) throw new Error("too many DVNs");
  return {
    confirmations: BigInt(input.confirmations),
    requiredDVNCount: required.length,
    optionalDVNCount: optional.length,
    optionalDVNThreshold: threshold,
    requiredDVNs: required,
    optionalDVNs: optional,
  };
}

function normalise(addresses: string[]): `0x${string}`[] {
  const checksummed = addresses.map((a) => getAddress(a));
  if (new Set(checksummed.map((a) => a.toLowerCase())).size !== checksummed.length) {
    throw new Error("duplicate DVN address");
  }
  return checksummed.sort((a, b) => (a.toLowerCase() < b.toLowerCase() ? -1 : 1));
}

/** ABI-encode a ULN config as the endpoint's `setConfig` expects in its `config` bytes. */
export function encodeUlnConfig(c: UlnConfig): `0x${string}` {
  return encodeAbiParameters(
    [
      {
        type: "tuple",
        components: [
          { name: "confirmations", type: "uint64" },
          { name: "requiredDVNCount", type: "uint8" },
          { name: "optionalDVNCount", type: "uint8" },
          { name: "optionalDVNThreshold", type: "uint8" },
          { name: "requiredDVNs", type: "address[]" },
          { name: "optionalDVNs", type: "address[]" },
        ],
      },
    ],
    [c],
  );
}
