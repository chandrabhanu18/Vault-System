// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

contract AuthorizationManager {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    address public immutable signer;
    mapping(bytes32 => bool) public used;

    event AuthorizationUsed(bytes32 indexed authHash);

    constructor(address _signer) {
        require(_signer != address(0), "Signer required");
        signer = _signer;
    }

    function verifyAuthorization(
        address vault,
        address recipient,
        uint256 amount,
        uint256 nonce,
        bytes calldata signature
    ) external returns (bool) {
        bytes32 hash = keccak256(
            abi.encodePacked(
                vault,
                block.chainid,
                recipient,
                amount,
                nonce
            )
        ).toEthSignedMessageHash();

        require(!used[hash], "Authorization already used");

        address recovered = ECDSA.recover(hash, signature);
        require(recovered == signer, "Invalid signature");

        used[hash] = true;

        emit AuthorizationUsed(hash);
        return true;
    }
}
