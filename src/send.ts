import { encodeFunctionData, type Hex } from "viem";
import {
  AddressKind,
  type AddressKindValue,
  bytes32ToEvmAddress,
  encodeMessage,
  stellarAddressToBytes32,
  type PortageMessage,
} from "./message.js";
import { isStellarEid } from "./config.js";
import { precheckSend, type IdentityLookup, type PrecheckResult, type SimulateFn } from "./precheck.js";

/** Minimal ABI for PortageAdapter.send on EVM. */
export const EVM_SEND_ABI = [
  {
    type: "function",
    name: "send",
    stateMutability: "payable",
    inputs: [
      { name: "dstEid", type: "uint32" },
      { name: "recipientKind", type: "uint8" },
      { name: "recipient", type: "bytes32" },
      { name: "amount", type: "uint256" },
      { name: "minAmount", type: "uint256" },
      { name: "options", type: "bytes" },
      { name: "refundAddress", type: "address" },
    ],
    outputs: [{ name: "guid", type: "bytes32" }],
  },
] as const;

export interface SendParams {
  sender: string;
  dstEid: number;
  recipientKind: AddressKindValue;
  /** 32-byte recipient hex. */
  recipient: string;
  amount: bigint;
  minAmount?: bigint;
  options?: Hex;
  refundAddress?: string;
}

export interface PreparedSend {
  precheck: PrecheckResult;
  /** Encoded Portage wire message (also embedded by the on-chain adapter). */
  message: Uint8Array;
  /** EVM calldata for adapter.send, when sending from EVM. */
  evmCalldata?: Hex;
  /** Stellar CLI hint for adapter.send. */
  stellarInvokeHint?: string;
}

/**
 * Pre-check compliance and prepare a send. Does not submit a transaction.
 * Pass a `simulate` that dry-runs the token transfer / adapter send on Stellar when available.
 */
export async function prepareSend(
  params: SendParams,
  opts: {
    chain: "stellar" | "evm";
    adapter: string;
    registry: IdentityLookup;
    simulate?: SimulateFn;
  },
): Promise<PreparedSend> {
  assertRecipient(params);
  const precheck = await precheckSend({
    sender: params.sender,
    registry: opts.registry,
    simulate: opts.simulate,
  });

  const origin =
    opts.chain === "evm"
      ? { kind: AddressKind.Raw as AddressKindValue, bytes32: padSender(params.sender) }
      : stellarAddressToBytes32(params.sender);
  const messageFields: PortageMessage = {
    recipientKind: params.recipientKind,
    senderKind: origin.kind,
    recipient: params.recipient,
    amount: params.amount,
    sender: origin.bytes32,
  };
  const message = encodeMessage(messageFields);

  if (!precheck.ok) {
    return { precheck, message };
  }

  const minAmount = params.minAmount ?? params.amount;
  const options = (params.options ?? "0x") as Hex;

  if (opts.chain === "evm") {
    const refund = (params.refundAddress ?? params.sender) as `0x${string}`;
    const data = encodeFunctionData({
      abi: EVM_SEND_ABI,
      functionName: "send",
      args: [
        params.dstEid,
        params.recipientKind,
        params.recipient as `0x${string}`,
        params.amount,
        minAmount,
        options,
        refund,
      ],
    });
    return { precheck, message, evmCalldata: data };
  }

  return {
    precheck,
    message,
    stellarInvokeHint: [
      "stellar contract invoke",
      `--id ${opts.adapter}`,
      "--source-account <identity>",
      "-- send",
      `--from ${params.sender}`,
      `--dst_eid ${params.dstEid}`,
      `--recipient_kind ${params.recipientKind}`,
      `--recipient ${strip0x(params.recipient)}`,
      `--amount ${params.amount}`,
      `--min_amount ${minAmount}`,
      `--options "${strip0x(options)}"`,
    ].join(" "),
  };
}

/**
 * A recipient the destination cannot represent is quarantined on arrival and has to be refunded, so
 * reject the mistakes that are visible before sending.
 */
function assertRecipient(params: SendParams): void {
  const raw = params.recipientKind === AddressKind.Raw;
  if (isStellarEid(params.dstEid) && raw) {
    throw new Error("a Stellar destination needs a StellarAccount or StellarContract recipient");
  }
  if (raw) {
    const evm = bytes32ToEvmAddress(params.recipient);
    if (/^0x0{40}$/.test(evm)) throw new Error("recipient is the zero address");
  }
}

/** The Stellar CLI takes bytes as hex without a 0x prefix. */
function strip0x(hex: string): string {
  return hex.startsWith("0x") ? hex.slice(2) : hex;
}

function padSender(evmAddress: string): string {
  const h = evmAddress.startsWith("0x") ? evmAddress.slice(2) : evmAddress;
  if (!/^[0-9a-fA-F]{40}$/.test(h)) throw new Error("invalid EVM sender for message encode");
  return "0x" + h.toLowerCase().padStart(64, "0");
}
