import { encodeFunctionData, type Hex } from "viem";
import { evmAddressToBytes32, stellarAddressToBytes32 } from "./message.js";
import type { PeerConfig } from "./config.js";

/** Minimal ABI for PortageAdapter.setPeer on EVM. */
export const EVM_SET_PEER_ABI = [
  {
    type: "function",
    name: "setPeer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "eid", type: "uint32" },
      { name: "peer", type: "bytes32" },
    ],
    outputs: [],
  },
] as const;

export interface WirePlan {
  /** Human-readable steps for the issuer agent. */
  steps: string[];
  /** EVM calldata for setPeer, when the local side is EVM. */
  evmCalldata?: Hex;
  /** Suggested Stellar CLI invoke for set_peer, when the local side is Stellar. */
  stellarInvokeHint?: string;
}

/**
 * Build the peer-wiring plan for one direction.
 * Actual signing/submission is left to the integrator (Stellar CLI, Foundry cast, or a wallet).
 */
export function planWirePeers(cfg: PeerConfig & { localChain: "stellar" | "evm" }): WirePlan {
  const peer = cfg.remotePeer.startsWith("0x") ? cfg.remotePeer : `0x${cfg.remotePeer}`;
  if (!/^0x[0-9a-fA-F]{64}$/.test(peer)) {
    throw new Error("remotePeer must be 32 bytes hex");
  }

  if (cfg.localChain === "evm") {
    const data = encodeFunctionData({
      abi: EVM_SET_PEER_ABI,
      functionName: "setPeer",
      args: [cfg.dstEid, peer as `0x${string}`],
    });
    return {
      steps: [
        `Call setPeer(${cfg.dstEid}, ${peer}) on EVM adapter ${cfg.localAdapter}`,
        "Repeat on the remote chain with this adapter's bytes32 address",
        "Configure DVNs / enforced options on both endpoints (see buildUlnConfig)",
      ],
      evmCalldata: data,
    };
  }

  return {
    steps: [
      `Invoke set_peer on Stellar adapter ${cfg.localAdapter} with eid=${cfg.dstEid} peer=${peer}`,
      "Repeat on the remote chain with this adapter's bytes32 address",
      "Configure DVNs / enforced options on both endpoints",
    ],
    stellarInvokeHint: [
      "stellar contract invoke",
      `--id ${cfg.localAdapter}`,
      "-- set_peer",
      `--eid ${cfg.dstEid}`,
      // The Stellar CLI takes bytes as hex without a 0x prefix.
      `--peer ${peer.slice(2)}`,
    ].join(" "),
  };
}

/** Convert an EVM adapter address to the bytes32 peer value Stellar expects. */
export function evmAdapterAsPeer(address: string): string {
  return evmAddressToBytes32(address);
}

/**
 * Convert a Stellar contract id (C...) to a bytes32 peer for the EVM adapter.
 * Uses the contract hash payload (same encoding as Portage messages).
 */
export function stellarContractAsPeer(contractId: string): string {
  return stellarAddressToBytes32(contractId).bytes32;
}
