/**
 * Deployment helpers for Portage adapters.
 *
 * Full on-chain deploy requires the Stellar CLI / Foundry and network keys. This module
 * documents constructor arguments and produces a checklist so integrators do not miss
 * quarantine binding or peer wiring.
 */

export type AdapterMode = "lock" | "burn-mint";

export interface StellarDeployArgs {
  admin: string;
  token: string;
  registry: string;
  endpoint: string;
  quarantine: string;
  mode: AdapterMode;
}

export interface EvmDeployArgs {
  owner: string;
  token: string;
  registry: string;
  endpoint: string;
  quarantine: string;
  mode: AdapterMode;
}

export interface DeployChecklist {
  mode: AdapterMode;
  steps: string[];
  stellarConstructor?: StellarDeployArgs;
  evmConstructor?: EvmDeployArgs;
}

/** Mode enum values matching the on-chain contracts (Lock = 0, BurnMint = 1). */
export function modeToEnum(mode: AdapterMode): number {
  return mode === "lock" ? 0 : 1;
}

/**
 * Build a deployment checklist for one chain. Deploy quarantine first, then the adapter,
 * then `set_adapter` / `setAdapter` on the quarantine, then wire peers.
 */
export function planDeploy(opts: {
  chain: "stellar" | "evm";
  args: StellarDeployArgs | EvmDeployArgs;
}): DeployChecklist {
  const mode = opts.args.mode;
  const common = [
    "Deploy Quarantine with the issuer as admin/owner",
    `Deploy Portage adapter in ${mode} mode with token, registry, endpoint, quarantine`,
    "Bind quarantine to the adapter (set_adapter / setAdapter) — one-time",
    mode === "lock"
      ? "Verify the adapter address in the identity registry (it must hold regulated tokens)"
      : "Grant the adapter the operator role that may mint and burn the regulated token",
    "Set the endpoint delegate (set_delegate / setDelegate) that will manage DVN settings",
    "Configure DVNs (recommend ≥2 required) — see buildUlnConfig and docs/threat-model.md",
    "Wire peers with planWirePeers on both chains (this opens the path, so do it last)",
  ];

  if (opts.chain === "stellar") {
    return {
      mode,
      steps: [
        ...common,
        "Build Wasm: `cd stellar && stellar contract build`",
        "Deploy with `stellar contract deploy` (testnet only for MVP)",
      ],
      stellarConstructor: opts.args as StellarDeployArgs,
    };
  }

  return {
    mode,
    steps: [
      ...common,
      "Build: `cd evm && forge build`",
      "Deploy with forge script / cast (Sepolia or local anvil for MVP)",
    ],
    evmConstructor: opts.args as EvmDeployArgs,
  };
}
