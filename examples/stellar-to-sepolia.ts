/**
 * End-to-end walkthrough: Stellar testnet ↔ Sepolia for a regulated token.
 *
 * What runs locally without LayerZero:
 * - message encode/decode
 * - compliance pre-check against a memory (or RPC) registry
 * - peer-wiring calldata / CLI hints
 * - status polling against LayerZero Scan (or a stub fetch)
 *
 * What needs a live LayerZero path:
 * - real `send` / `lzReceive` across chains
 * - DVN verification and executor delivery
 *
 * Fill env vars from `.env.example`. Never put secrets in this file.
 *
 * Run: `npm run example`
 */

import {
  EID,
  MemoryRegistry,
  buildUlnConfig,
  getMessageStatus,
  lzReceiveOptions,
  planDeploy,
  planWirePeers,
  prepareSend,
  stellarAddressToBytes32,
  stellarContractAsPeer,
} from "../src/index.js";

async function main(): Promise<void> {
  const stellarAdapter = process.env.PORTAGE_STELLAR_ADAPTER ?? "CPLACEHOLDER_STELLAR_ADAPTER";
  const evmAdapter = process.env.PORTAGE_EVM_ADAPTER ?? "0x5555555555555555555555555555555555555555";
  const sender = process.env.PORTAGE_SENDER ?? "0x1111111111111111111111111111111111111111";
  const recipient = process.env.PORTAGE_RECIPIENT ?? "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7";

  console.log("=== Deploy checklist (Stellar lock mode) ===");
  console.log(
    planDeploy({
      chain: "stellar",
      args: {
        admin: process.env.PORTAGE_ADMIN ?? "GADMIN",
        token: process.env.PORTAGE_TOKEN ?? "CTOKEN",
        registry: process.env.PORTAGE_REGISTRY ?? "CREGISTRY",
        endpoint: process.env.PORTAGE_ENDPOINT ?? "CENDPOINT",
        quarantine: process.env.PORTAGE_QUARANTINE ?? "CQUARANTINE",
        mode: "lock",
      },
    }).steps.join("\n- "),
  );

  console.log("\n=== Wire peers (EVM side pointing at Stellar) ===");
  let stellarPeer: string;
  try {
    stellarPeer = stellarContractAsPeer(stellarAdapter);
  } catch {
    stellarPeer = "0x" + "cc".repeat(32);
    console.log("(using placeholder peer — set PORTAGE_STELLAR_ADAPTER to a real C... id)");
  }
  const wire = planWirePeers({
    localChain: "evm",
    localAdapter: evmAdapter,
    remotePeer: stellarPeer,
    dstEid: EID.stellarTestnet,
  });
  console.log(wire.steps.join("\n- "));
  console.log("calldata:", wire.evmCalldata);

  console.log("\n=== Recommended DVN config (≥2 required) ===");
  const dvnA = process.env.PORTAGE_DVN_A ?? "0x0000000000000000000000000000000000000001";
  const dvnB = process.env.PORTAGE_DVN_B ?? "0x0000000000000000000000000000000000000002";
  console.log(buildUlnConfig({ confirmations: 5, requiredDVNs: [dvnA, dvnB] }));

  console.log("\n=== Pre-check + prepare send (EVM → Stellar eid) ===");
  const registry = new MemoryRegistry();
  registry.setVerified(sender, true);
  const to = stellarAddressToBytes32(recipient);
  const prepared = await prepareSend(
    {
      sender,
      dstEid: EID.stellarTestnet,
      recipientKind: to.kind,
      recipient: to.bytes32,
      amount: 1_000_000n,
      options: lzReceiveOptions(200_000),
    },
    {
      chain: "evm",
      adapter: evmAdapter,
      registry,
      simulate: async () => ({ ok: true }),
    },
  );
  console.log("precheck:", prepared.precheck);
  console.log("evm calldata ready:", Boolean(prepared.evmCalldata));

  console.log("\n=== Status tracking (LayerZero Scan or stub) ===");
  const guid = process.env.PORTAGE_GUID;
  if (guid) {
    const status = await getMessageStatus(guid, { network: "testnet" });
    console.log(status);
  } else {
    const stub = await getMessageStatus("0xdead", {
      fetch: async () => ({ ok: false, status: 404, json: async () => ({}) }),
    });
    console.log("stub (no PORTAGE_GUID):", stub);
    console.log("Set PORTAGE_GUID after a real LayerZero send to poll Scan.");
  }

  console.log("\nDone. See examples/README.md for what is local vs what needs LZ.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
