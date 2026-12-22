# Reviewers

* `src/message.ts` must stay byte-identical with the contracts. The test "matches the golden vector
  shared with the contracts" asserts the same 83 bytes as the Rust and Solidity tests.
* `src/precheck.ts` treats a missing verification, a `{ ok: false }` result and a thrown error as
  rejection, and never as success.
* `src/status.ts` takes `fetch`, `sleep` and `now` as parameters; nothing in it touches the network
  unless you let it.
* The SDK holds no keys. `package.json` has two runtime dependencies, `@stellar/stellar-sdk` and
  `viem`.
