// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

/// The code people use: a jar for tips that remembers a name.
contract Jar {
    address public lastGiver; // the first variable of a contract is in storage slot 0

    function give(address name) external payable {
        lastGiver = name;
    }
}

/// Keeps the money and the data, and borrows its code from another contract. That way the code can be updated.
abstract contract Proxy {
    constructor() payable {}

    receive() external payable {}

    function code() internal view virtual returns (address);

    fallback() external payable {
        (bool ok, bytes memory answer) = code().delegatecall(msg.data); // their code, my storage and my money
        require(ok, "call failed");
        assembly {
            return(add(answer, 32), mload(answer))
        }
    }
}

contract BrokenProxy is Proxy {
    address private target; // slot 0 again

    constructor(address target_) payable {
        target = target_;
    }

    function code() internal view override returns (address) {
        return target;
    }
}

contract FixedProxy is Proxy {
    // ERC-1967: a slot number made by a hash, so far away that no variable lands on it by accident.
    bytes32 private constant SLOT = bytes32(uint256(keccak256("eip1967.proxy.implementation")) - 1);

    constructor(address target_) payable {
        bytes32 slot = SLOT;
        assembly {
            sstore(slot, target_)
        }
    }

    function code() internal view override returns (address target) {
        bytes32 slot = SLOT;
        assembly {
            target := sload(slot)
        }
    }
}
