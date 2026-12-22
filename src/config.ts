/** Well-known LayerZero endpoint IDs used in examples and docs. Confirm before mainnet. */
export const EID = {
  /** Stellar mainnet: https://docs.layerzero.network/v2/deployments/chains/stellar */
  stellarMainnet: 30600,
  /** Stellar testnet: https://docs.layerzero.network/v2/deployments/chains/stellar-testnet */
  stellarTestnet: 40600,
  /** Ethereum Sepolia. */
  sepolia: 40161,
  /** Ethereum mainnet. */
  ethereum: 30101,
} as const;

/** True for the LayerZero endpoint ids of Stellar mainnet and testnet. */
export function isStellarEid(eid: number): boolean {
  return eid === EID.stellarMainnet || eid === EID.stellarTestnet;
}

export type NetworkName = "stellar-testnet" | "sepolia" | "custom";

export interface PeerConfig {
  /** Local adapter address (Stellar C... or EVM 0x...). */
  localAdapter: string;
  /** Remote adapter as bytes32 hex (0x + 64 hex). */
  remotePeer: string;
  /** Destination LayerZero endpoint id. */
  dstEid: number;
}

export interface PortageConfig {
  /** Stellar RPC URL. Never hardcode secrets; RPC may be public. */
  stellarRpcUrl?: string;
  /** EVM JSON-RPC URL. */
  evmRpcUrl?: string;
  /** LayerZero Scan network. */
  scanNetwork?: "testnet" | "mainnet";
  peers?: PeerConfig[];
}
