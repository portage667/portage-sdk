# Token issuers

The SDK helps you roll out and operate Portage adapters without writing glue code.

1. **Plan** each chain with `planDeploy`: it lists the order (quarantine, adapter, binding,
   registry or mint rights, peers, DVNs) and the constructor arguments.
2. **Wire** peers with `planWirePeers`. It returns the EVM `setPeer` calldata or the Stellar CLI
   `set_peer` command. Convert a Stellar contract id with `stellarContractAsPeer` and an EVM
   address with `evmAdapterAsPeer`.
3. **Configure DVNs** with `buildUlnConfig` and `encodeUlnConfig`. Use at least two independent
   required DVNs.
4. **Track** user transfers with `getMessageStatus` and `waitForDelivery`.
5. **Resolve** quarantine entries with the contract functions `release` / `refund` (see the
   contracts documentation).

The SDK produces plans and calldata; you sign and send them with your own tooling.
