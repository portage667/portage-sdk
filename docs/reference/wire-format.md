# Wire format

See the contracts documentation for the authoritative table. Summary of version 1:

| Offset | Size | Field |
|---|---|---|
| 0 | 1 | version `1` |
| 1 | 1 | recipient kind |
| 2 | 1 | sender kind |
| 3 | 32 | recipient |
| 35 | 16 | amount, big endian |
| 51 | 32 | origin sender |

`encodeMessage` rejects amounts outside 1 to 2^127 - 1 (the Soroban `i128` maximum) and values that are not 32-byte hex.
