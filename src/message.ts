import { StrKey } from "@stellar/stellar-sdk";

/** Address kinds used in the Portage wire format. */
export const AddressKind = { Raw: 0, StellarAccount: 1, StellarContract: 2 } as const;
export type AddressKindValue = (typeof AddressKind)[keyof typeof AddressKind];

export const MESSAGE_VERSION = 1;
export const MESSAGE_MIN_LENGTH = 83;
/** Soroban amounts are i128, so a larger value could not be delivered on Stellar. */
const MAX_AMOUNT = (1n << 127n) - 1n;

export interface PortageMessage {
  recipientKind: AddressKindValue;
  senderKind: AddressKindValue;
  /** 32 bytes, hex with 0x prefix. */
  recipient: string;
  amount: bigint;
  /** 32 bytes, hex with 0x prefix. */
  sender: string;
}

function strip0x(hex: string): string {
  return hex.startsWith("0x") ? hex.slice(2) : hex;
}

function assertBytes32(hex: string, name: string): string {
  const h = strip0x(hex).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(h)) throw new Error(`${name} must be 32 bytes of hex`);
  return h;
}

/** Encode a version 1 message. Matches stellar/.../message.rs and evm/src/PortageMessage.sol. */
export function encodeMessage(m: PortageMessage): Uint8Array {
  if (m.amount <= 0n || m.amount > MAX_AMOUNT) throw new Error("amount out of range (1..2^127-1)");
  const recipient = assertBytes32(m.recipient, "recipient");
  const sender = assertBytes32(m.sender, "sender");
  const amountHex = m.amount.toString(16).padStart(32, "0");
  const head = [MESSAGE_VERSION, m.recipientKind, m.senderKind]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hexToBytes(head + recipient + amountHex + sender);
}

export function decodeMessage(raw: Uint8Array): PortageMessage {
  if (raw.length < MESSAGE_MIN_LENGTH || raw[0] !== MESSAGE_VERSION) {
    throw new Error("not a version 1 Portage message");
  }
  const kind = (b: number): AddressKindValue => {
    if (b > 2) throw new Error(`unknown address kind ${b}`);
    return b as AddressKindValue;
  };
  const hex = bytesToHex(raw);
  return {
    recipientKind: kind(raw[1]!),
    senderKind: kind(raw[2]!),
    recipient: "0x" + hex.slice(6, 70),
    amount: BigInt("0x" + hex.slice(70, 102)),
    sender: "0x" + hex.slice(102, 166),
  };
}

export function hexToBytes(hex: string): Uint8Array {
  const h = strip0x(hex);
  if (h.length % 2 !== 0 || /[^0-9a-fA-F]/.test(h)) throw new Error("invalid hex");
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Left-pad a 20-byte EVM address to bytes32. */
export function evmAddressToBytes32(address: string): string {
  const h = strip0x(address).toLowerCase();
  if (!/^[0-9a-f]{40}$/.test(h)) throw new Error("invalid EVM address");
  return "0x" + h.padStart(64, "0");
}

/** Convert a bytes32 back to an EVM address. Throws when the value is not a padded address. */
export function bytes32ToEvmAddress(b32: string): string {
  const h = assertBytes32(b32, "value");
  if (!h.startsWith("0".repeat(24))) throw new Error("not a left-padded EVM address");
  return "0x" + h.slice(24);
}

/** Convert a Stellar G... or C... strkey to its kind and bytes32 payload. */
export function stellarAddressToBytes32(strkey: string): { kind: AddressKindValue; bytes32: string } {
  if (StrKey.isValidEd25519PublicKey(strkey)) {
    return {
      kind: AddressKind.StellarAccount,
      bytes32: "0x" + bytesToHex(StrKey.decodeEd25519PublicKey(strkey)),
    };
  }
  if (StrKey.isValidContract(strkey)) {
    return {
      kind: AddressKind.StellarContract,
      bytes32: "0x" + bytesToHex(StrKey.decodeContract(strkey)),
    };
  }
  throw new Error("expected a Stellar G... account or C... contract address");
}

export function bytes32ToStellarAddress(kind: AddressKindValue, b32: string): string {
  const bytes = hexToBytes(assertBytes32(b32, "value"));
  if (kind === AddressKind.StellarAccount) return StrKey.encodeEd25519PublicKey(bytes as never);
  if (kind === AddressKind.StellarContract) return StrKey.encodeContract(bytes as never);
  throw new Error("kind is not a Stellar address kind");
}
