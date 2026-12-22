const MAX_U128 = (1n << 128n) - 1n;

/**
 * Build LayerZero type 3 execution options with one executor `lzReceive` option.
 *
 * A send needs these unless the endpoint's defaults already set a gas limit. Portage messages carry
 * no native value, so only the gas limit is encoded.
 */
export function lzReceiveOptions(gasLimit: bigint | number): `0x${string}` {
  const gas = BigInt(gasLimit);
  if (gas <= 0n || gas > MAX_U128) throw new Error("gasLimit out of range (1..2^128-1)");
  // type 3 | worker 1 (executor) | length 17 | option type 1 (lzReceive) | gas as uint128
  return `0x0003${"01"}${"0011"}${"01"}${gas.toString(16).padStart(32, "0")}`;
}
