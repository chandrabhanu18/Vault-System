Authorization-Governed Vault System
-------------------------------------
This project implements a two-contract system where an `AuthorizationManager` validates off-chain authorizations and a `SecureVault` holds funds and executes withdrawals only after authorization.

Key properties:
--------------
- Authorizations are deterministic and bound to: vault address, chain id, recipient, amount, and nonce.
- Authorizations are signed off-chain by a configured signer and verified on-chain by `AuthorizationManager`.
- Each authorization is single-use; replay protection is enforced by tracking used authorization hashes.
- All state updates occur before transferring funds; external calls are performed after state changes.

Files of interest:
-----------------
- `contracts/AuthorizationManager.sol` — verifies signatures and marks authorizations consumed.
- `contracts/SecureVault.sol` — accepts deposits and performs withdrawals after authorization.
- `scripts/deploy.js` — deploys contracts and writes `deployments.json`.
- `scripts/demo.js` — demonstration script showing deposit, withdraw, and replay attempt.
- `tests/system.spec.js` — automated tests validating core requirements.
- `docker/Dockerfile`, `docker/entrypoint.sh`, `docker-compose.yml` — containerized local deployment.

How authorization is constructed (off-chain):
---------------------------------------------
1. Build the message as:
   ---------------------
   keccak256(abi.encodePacked(vaultAddress, chainId, recipientAddress, amount, nonce))

2. Sign the Ethereum signed message (i.e. `eth_sign` / `signMessage` using the arrayified hash).
-----------------------------------------------------------------------------------------------
Replay protection and uniqueness:
- The `AuthorizationManager` computes the same keccak and calls `toEthSignedMessageHash()` before recovering the signer.
- The manager stores the hashed value in `used` mapping and marks it consumed during verification. Because verification occurs within the same transaction as the withdrawal, if any later step reverts the entire transaction the consumption is reverted as well. This ensures authorizations are consumed exactly once for successful withdrawals.

Run tests locally in bash:
--------------------------

npm install
npx hardhat test


Run via Docker Compose (starts Ganache and deployer which will compile & deploy):


docker-compose up --build


Deployer will write `deployments.json` with addresses and chain id. The `demo.js` script can be run against the deployed vault by updating the vault address or reading `deployments.json`.

Assumptions & limitations:
--------------------------

- Uses `abi.encodePacked` for deterministic encoding — colliding encodings are unlikely with the chosen types but in complex cases consider `abi.encode` with strict typing.
- `AuthorizationManager` marks authorizations used during `verifyAuthorization`. Because the vault call and transfer occur in the same transaction, consumption is atomic with transfer success.

Security notes:
---------------
- Critical state updates happen before transfers.
- Initialization is performed via constructors and cannot be re-executed.
- The vault does not verify signatures; all verification is delegated to the authorization manager.

Authorization-Governed Vault System
-----------------------------------
Overview
--------
This system separates fund custody and authorization validation into two contracts to enforce secure withdrawals.

Contracts
---------
- SecureVault: Holds ETH and executes withdrawals
- AuthorizationManager: Validates off-chain signed authorizations

Authorization Flow
--------------------
1. Off-chain signer signs withdrawal data
2. User submits withdrawal with signature
3. AuthorizationManager validates and consumes authorization
4. SecureVault updates state and transfers ETH

Replay Protection
------------------
Each authorization includes a nonce and is marked as used on-chain.

Deploy
------
Run this command in git bash:
docker-compose up
